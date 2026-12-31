"""
Instagram Reels publishing via Meta Unified Login (Graph API v21.0) with
backward-compatible fallback for standalone Instagram Login.

Meta Unified Login flow (preferred when FACEBOOK_APP_ID, FACEBOOK_APP_SECRET
and INSTAGRAM_CONFIG_ID are configured):
- OAuth: ``facebook.com/v21.0/dialog/oauth`` with ``config_id`` -> short-lived
  token -> long-lived token (60 days) -> linked Instagram Business/Creator
  account via ``graph.facebook.com/v21.0``.
- Publishing: ``/{ig_user_id}/media`` -> poll container -> ``/{ig_user_id}/media_publish``.

Upload: Instagram fetches the video from a public URL, so the caller must
supply ``PublishRequest.public_media_url``.
"""

from __future__ import annotations

import logging
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlencode

from ..config import Config, get_config
from .base import (
    DEFAULT_HTTP_TIMEOUT,
    AccountProfile,
    OAuthTokens,
    PostMetrics,
    PublishRequest,
    PublishResult,
    SocialProvider,
    SocialProviderError,
    ambiguous_outcome,
    build_caption,
)

logger = logging.getLogger(__name__)

# Meta Unified Login (Graph API v21.0)
META_API_VERSION = "v21.0"
META_AUTHORIZE_URL = "https://www.facebook.com/dialog/oauth"
META_GRAPH_API = f"https://graph.facebook.com/{META_API_VERSION}"
META_TOKEN_URL = "https://graph.facebook.com/oauth/access_token"

# Legacy standalone Instagram Login fallback
API_VERSION = "v26.0"
AUTHORIZE_URL = "https://www.instagram.com/oauth/authorize"
SHORT_TOKEN_URL = "https://api.instagram.com/oauth/access_token"
GRAPH_BASE = "https://graph.instagram.com"
GRAPH_API = f"{GRAPH_BASE}/{API_VERSION}"

SCOPES = (
    "instagram_basic",
    "instagram_content_publish",
    "instagram_manage_comments",
    "instagram_manage_messages",
)

CAPTION_MAX_LENGTH = 2200
CONTAINER_POLL_INTERVAL_SECONDS = 5
CONTAINER_POLL_TIMEOUT_SECONDS = 600

INSIGHT_METRIC_SETS = (
    "views,reach,shares,saved",
    "plays,reach,shares,saved",
)


class InstagramProvider(SocialProvider):
    name = "instagram"
    display_name = "Instagram Reels"
    supported_privacy_levels = ("public",)
    needs_local_file = False

    def __init__(self, config: Optional[Config] = None, session=None, sleep=time.sleep):
        super().__init__(session)
        self.config = config or get_config()
        self._sleep = sleep

    @property
    def uses_unified_login(self) -> bool:
        return bool(
            self.config.facebook_app_id
            and self.config.facebook_app_secret
            and self.config.instagram_config_id
        )

    @property
    def is_configured(self) -> bool:
        if self.uses_unified_login:
            return True
        return bool(self.config.instagram_app_id and self.config.instagram_app_secret)

    # -- OAuth ----------------------------------------------------------
    def build_authorize_url(
        self, *, state: str, redirect_uri: str, code_challenge: Optional[str] = None
    ) -> str:
        if self.uses_unified_login:
            params = {
                "client_id": self.config.facebook_app_id,
                "redirect_uri": redirect_uri,
                "config_id": self.config.instagram_config_id,
                "response_type": "code",
                "override_default_response_type": "true",
                "state": state,
            }
            return f"{META_AUTHORIZE_URL}?{urlencode(params)}"

        params = {
            "client_id": self.config.instagram_app_id,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": ",".join(SCOPES),
            "state": state,
        }
        return f"{AUTHORIZE_URL}?{urlencode(params)}"

    def exchange_code(
        self, *, code: str, redirect_uri: str, code_verifier: Optional[str] = None
    ) -> OAuthTokens:
        # Meta / Instagram appends "#_" to the code in some redirects.
        code = (code or "").split("#")[0].strip()
        if not code:
            raise SocialProviderError("Instagram did not return an authorization code")

        if self.uses_unified_login:
            return self._exchange_code_unified(code=code, redirect_uri=redirect_uri)

        response = self.http.post(
            SHORT_TOKEN_URL,
            data={
                "client_id": self.config.instagram_app_id,
                "client_secret": self.config.instagram_app_secret,
                "grant_type": "authorization_code",
                "redirect_uri": redirect_uri,
                "code": code,
            },
            timeout=DEFAULT_HTTP_TIMEOUT,
        )
        if response.status_code >= 400:
            raise SocialProviderError(
                f"Instagram token exchange failed: {self._extract_error(response)}"
            )
        short_payload = response.json()
        short_token = short_payload.get("access_token")
        if not short_token:
            raise SocialProviderError("Instagram did not return an access token")

        long_response = self.http.get(
            f"{GRAPH_BASE}/access_token",
            params={
                "grant_type": "ig_exchange_token",
                "client_secret": self.config.instagram_app_secret,
                "access_token": short_token,
            },
            timeout=DEFAULT_HTTP_TIMEOUT,
        )
        if long_response.status_code >= 400:
            raise SocialProviderError(
                "Instagram long-lived token exchange failed: "
                f"{self._extract_error(long_response)}"
            )
        long_payload = long_response.json()
        tokens = self._parse_long_lived(long_payload)
        tokens.raw["user_id"] = short_payload.get("user_id")
        tokens.scopes = ",".join(SCOPES)
        return tokens

    def _exchange_code_unified(self, *, code: str, redirect_uri: str) -> OAuthTokens:
        token_response = self.http.get(
            META_TOKEN_URL,
            params={
                "client_id": self.config.facebook_app_id,
                "redirect_uri": redirect_uri,
                "client_secret": self.config.facebook_app_secret,
                "code": code,
            },
            timeout=DEFAULT_HTTP_TIMEOUT,
        )
        if token_response.status_code >= 400:
            raise SocialProviderError(
                f"Instagram (Meta) token exchange failed: {self._extract_error(token_response)}"
            )
        payload = token_response.json()
        token = payload.get("access_token")
        if not token:
            raise SocialProviderError("Instagram did not return an access token")

        # Configuration 2239033473315879 returns a System-User Access Token (SUAT)
        # with Never expiration (no expires_in). Keep it directly without exchanging.
        if not payload.get("expires_in"):
            return OAuthTokens(
                access_token=token,
                refresh_token=None,
                expires_at=None,
                scopes=",".join(SCOPES),
                raw={"auth_mode": "meta_unified", "token_type": payload.get("token_type"), "suat": True},
            )

        # If a short-lived user token was returned instead, upgrade to long-lived (~60d).
        long_response = self.http.get(
            META_TOKEN_URL,
            params={
                "grant_type": "fb_exchange_token",
                "client_id": self.config.facebook_app_id,
                "client_secret": self.config.facebook_app_secret,
                "fb_exchange_token": token,
            },
            timeout=DEFAULT_HTTP_TIMEOUT,
        )
        if long_response.status_code >= 400:
            logger.warning("Instagram long-lived exchange skipped: %s", self._extract_error(long_response))
            expires_in = payload.get("expires_in")
            return OAuthTokens(
                access_token=token,
                refresh_token=token,
                expires_at=(
                    datetime.now(timezone.utc) + timedelta(seconds=int(expires_in))
                    if expires_in
                    else None
                ),
                scopes=",".join(SCOPES),
                raw={"auth_mode": "meta_unified", "token_type": payload.get("token_type")},
            )
        long_payload = long_response.json()
        long_token = long_payload.get("access_token") or token
        expires_in = long_payload.get("expires_in")
        expires_at = (
            datetime.now(timezone.utc) + timedelta(seconds=int(expires_in))
            if expires_in
            else None
        )
        return OAuthTokens(
            access_token=long_token,
            refresh_token=long_token,
            expires_at=expires_at,
            scopes=",".join(SCOPES),
            raw={"auth_mode": "meta_unified", "token_type": long_payload.get("token_type")},
        )

    def refresh_tokens(self, refresh_token: str) -> OAuthTokens:
        if self.uses_unified_login:
            response = self.http.get(
                META_TOKEN_URL,
                params={
                    "grant_type": "fb_exchange_token",
                    "client_id": self.config.facebook_app_id,
                    "client_secret": self.config.facebook_app_secret,
                    "fb_exchange_token": refresh_token,
                },
                timeout=DEFAULT_HTTP_TIMEOUT,
            )
            if response.status_code >= 400:
                raise SocialProviderError(
                    f"Instagram token refresh failed: {self._extract_error(response)}",
                    reauth=True,
                )
            return self._parse_long_lived(response.json())

        response = self.http.get(
            f"{GRAPH_BASE}/refresh_access_token",
            params={"grant_type": "ig_refresh_token", "access_token": refresh_token},
            timeout=DEFAULT_HTTP_TIMEOUT,
        )
        if response.status_code >= 400:
            raise SocialProviderError(
                f"Instagram token refresh failed: {self._extract_error(response)}",
                reauth=True,
            )
        return self._parse_long_lived(response.json())

    @staticmethod
    def _parse_long_lived(payload: Dict[str, Any]) -> OAuthTokens:
        token = payload.get("access_token")
        if not token:
            raise SocialProviderError("Instagram did not return a long-lived token")
        expires_in = payload.get("expires_in")
        expires_at = None
        if expires_in:
            expires_at = datetime.now(timezone.utc) + timedelta(seconds=int(expires_in))
        return OAuthTokens(
            access_token=token,
            refresh_token=token,
            expires_at=expires_at,
            raw={"token_type": payload.get("token_type")},
        )

    def fetch_accounts(self, access_token: str) -> List[Tuple[AccountProfile, OAuthTokens]]:
        """Discover all linked Instagram Business/Creator accounts."""
        if not self.uses_unified_login:
            profile = self.fetch_profile(access_token)
            return [
                (
                    profile,
                    OAuthTokens(
                        access_token=access_token,
                        refresh_token=access_token,
                        scopes=",".join(SCOPES),
                    ),
                )
            ]

        found: Dict[str, Tuple[AccountProfile, OAuthTokens]] = {}

        # Strategy 1: Linked IG Business/Creator accounts on managed Facebook Pages.
        pages_response = self.http.get(
            f"{META_GRAPH_API}/me/accounts",
            params={
                "fields": (
                    "id,name,access_token,"
                    "instagram_business_account{id,username,name,profile_picture_url},"
                    "connected_instagram_account{id,username,name,profile_picture_url}"
                ),
                "limit": 100,
            },
            headers=self._auth_headers(access_token),
            timeout=DEFAULT_HTTP_TIMEOUT,
        )
        if pages_response.status_code < 400:
            for page in pages_response.json().get("data") or []:
                ig = page.get("instagram_business_account") or page.get("connected_instagram_account")
                if not ig or not ig.get("id"):
                    continue
                ig_id = str(ig["id"])
                page_id = str(page.get("id") or "")
                # Page Access Token derived from long-lived user token does not expire.
                page_token = str(page.get("access_token") or "").strip()
                use_token = page_token or access_token
                profile = AccountProfile(
                    external_account_id=ig_id,
                    display_name=ig.get("name") or ig.get("username") or f"Instagram {ig_id}",
                    username=ig.get("username"),
                    avatar_url=ig.get("profile_picture_url"),
                    metadata={
                        "ig_user_id": ig_id,
                        "page_id": page_id or None,
                        "page_name": page.get("name"),
                        "auth_mode": "meta_unified",
                        "graph_base": META_GRAPH_API,
                    },
                )
                tokens = OAuthTokens(
                    access_token=use_token,
                    refresh_token=None,
                    expires_at=None,
                    scopes=",".join(SCOPES),
                    raw={"auth_mode": "meta_unified", "ig_user_id": ig_id, "page_id": page_id},
                )
                found[ig_id] = (profile, tokens)

        # Strategy 1b: System-User assigned Pages (/me/assigned_pages).
        if not found:
            assigned_res = self.http.get(
                f"{META_GRAPH_API}/me/assigned_pages",
                params={
                    "fields": (
                        "id,name,access_token,"
                        "instagram_business_account{id,username,name,profile_picture_url},"
                        "connected_instagram_account{id,username,name,profile_picture_url}"
                    ),
                    "limit": 100,
                },
                headers=self._auth_headers(access_token),
                timeout=DEFAULT_HTTP_TIMEOUT,
            )
            if assigned_res.status_code < 400:
                for page in assigned_res.json().get("data") or []:
                    ig = page.get("instagram_business_account") or page.get("connected_instagram_account")
                    if not ig or not ig.get("id"):
                        continue
                    ig_id = str(ig["id"])
                    page_id = str(page.get("id") or "")
                    page_token = str(page.get("access_token") or "").strip()
                    use_token = page_token or access_token
                    found[ig_id] = (
                        AccountProfile(
                            external_account_id=ig_id,
                            display_name=ig.get("name") or ig.get("username") or f"Instagram {ig_id}",
                            username=ig.get("username"),
                            avatar_url=ig.get("profile_picture_url"),
                            metadata={
                                "ig_user_id": ig_id,
                                "page_id": page_id or None,
                                "page_name": page.get("name"),
                                "auth_mode": "meta_unified",
                                "graph_base": META_GRAPH_API,
                            },
                        ),
                        OAuthTokens(
                            access_token=use_token,
                            refresh_token=None,
                            expires_at=None,
                            scopes=",".join(SCOPES),
                            raw={"auth_mode": "meta_unified", "ig_user_id": ig_id, "page_id": page_id, "suat": True},
                        ),
                    )

        # Strategy 1c: Business portfolio assets (/me/businesses) for SUAT grants.
        if not found:
            biz_res = self.http.get(
                f"{META_GRAPH_API}/me/businesses",
                params={
                    "fields": (
                        "id,name,"
                        "owned_instagram_accounts{id,username,name,profile_picture_url},"
                        "client_instagram_accounts{id,username,name,profile_picture_url},"
                        "owned_pages{id,name,access_token,instagram_business_account{id,username,name,profile_picture_url}}"
                    ),
                    "limit": 50,
                },
                headers=self._auth_headers(access_token),
                timeout=DEFAULT_HTTP_TIMEOUT,
            )
            if biz_res.status_code < 400:
                for biz in biz_res.json().get("data") or []:
                    direct_igs = list((biz.get("owned_instagram_accounts") or {}).get("data") or [])
                    direct_igs.extend((biz.get("client_instagram_accounts") or {}).get("data") or [])
                    for ig in direct_igs:
                        ig_id = str(ig.get("id") or "").strip()
                        if not ig_id:
                            continue
                        found[ig_id] = (
                            AccountProfile(
                                external_account_id=ig_id,
                                display_name=ig.get("name") or ig.get("username") or f"Instagram {ig_id}",
                                username=ig.get("username"),
                                avatar_url=ig.get("profile_picture_url"),
                                metadata={
                                    "ig_user_id": ig_id,
                                    "business_id": biz.get("id"),
                                    "auth_mode": "meta_unified",
                                    "graph_base": META_GRAPH_API,
                                },
                            ),
                            OAuthTokens(
                                access_token=access_token,
                                refresh_token=None,
                                expires_at=None,
                                scopes=",".join(SCOPES),
                                raw={"auth_mode": "meta_unified", "ig_user_id": ig_id, "suat": True},
                            ),
                        )
                    for page in (biz.get("owned_pages") or {}).get("data") or []:
                        ig = page.get("instagram_business_account")
                        if not ig or not ig.get("id"):
                            continue
                        ig_id = str(ig["id"])
                        page_token = str(page.get("access_token") or "").strip()
                        use_token = page_token or access_token
                        found[ig_id] = (
                            AccountProfile(
                                external_account_id=ig_id,
                                display_name=ig.get("name") or ig.get("username") or f"Instagram {ig_id}",
                                username=ig.get("username"),
                                avatar_url=ig.get("profile_picture_url"),
                                metadata={
                                    "ig_user_id": ig_id,
                                    "page_id": str(page.get("id") or "") or None,
                                    "page_name": page.get("name"),
                                    "auth_mode": "meta_unified",
                                    "graph_base": META_GRAPH_API,
                                },
                            ),
                            OAuthTokens(
                                access_token=use_token,
                                refresh_token=None,
                                expires_at=None,
                                scopes=",".join(SCOPES),
                                raw={"auth_mode": "meta_unified", "ig_user_id": ig_id, "suat": True},
                            ),
                        )

        # Strategy 2: Inspect granular_scopes target_ids (Unified Login direct IG grant).
        if not found:
            app_token = f"{self.config.facebook_app_id}|{self.config.facebook_app_secret}"
            debug_res = self.http.get(
                f"{META_GRAPH_API}/debug_token",
                params={"input_token": access_token, "access_token": app_token},
                timeout=DEFAULT_HTTP_TIMEOUT,
            )
            if debug_res.status_code < 400:
                scopes_list = ((debug_res.json().get("data") or {}).get("granular_scopes")) or []
                ig_target_ids: List[str] = []
                for item in scopes_list:
                    scope_name = str(item.get("scope") or "")
                    if "instagram" in scope_name:
                        for tid in item.get("target_ids") or []:
                            tid_str = str(tid).strip()
                            if tid_str and tid_str not in ig_target_ids:
                                ig_target_ids.append(tid_str)
                for ig_id in ig_target_ids:
                    ig_res = self.http.get(
                        f"{META_GRAPH_API}/{ig_id}",
                        params={"fields": "id,username,name,profile_picture_url"},
                        headers=self._auth_headers(access_token),
                        timeout=DEFAULT_HTTP_TIMEOUT,
                    )
                    if ig_res.status_code >= 400:
                        continue
                    ig = ig_res.json()
                    profile = AccountProfile(
                        external_account_id=str(ig.get("id") or ig_id),
                        display_name=ig.get("name") or ig.get("username") or f"Instagram {ig_id}",
                        username=ig.get("username"),
                        avatar_url=ig.get("profile_picture_url"),
                        metadata={
                            "ig_user_id": str(ig.get("id") or ig_id),
                            "auth_mode": "meta_unified",
                            "graph_base": META_GRAPH_API,
                        },
                    )
                    tokens = OAuthTokens(
                        access_token=access_token,
                        refresh_token=None,
                        expires_at=None,
                        scopes=",".join(SCOPES),
                        raw={"auth_mode": "meta_unified", "ig_user_id": str(ig.get("id") or ig_id), "suat": True},
                    )
                    found[profile.external_account_id] = (profile, tokens)

        # Strategy 3: Direct graph.instagram.com /me check (in case Meta returned IG-scoped token).
        if not found:
            me_res = self.http.get(
                f"https://graph.instagram.com/{META_API_VERSION}/me",
                params={"fields": "id,user_id,username,name,profile_picture_url,account_type"},
                headers=self._auth_headers(access_token),
                timeout=DEFAULT_HTTP_TIMEOUT,
            )
            if me_res.status_code < 400:
                payload = me_res.json()
                ig_id = str(payload.get("user_id") or payload.get("id") or "")
                if ig_id:
                    profile = AccountProfile(
                        external_account_id=ig_id,
                        display_name=payload.get("name") or payload.get("username"),
                        username=payload.get("username"),
                        avatar_url=payload.get("profile_picture_url"),
                        metadata={
                            "ig_user_id": ig_id,
                            "app_scoped_id": payload.get("id"),
                            "account_type": payload.get("account_type"),
                            "auth_mode": "instagram_login",
                            "graph_base": f"https://graph.instagram.com/{META_API_VERSION}",
                        },
                    )
                    tokens = OAuthTokens(
                        access_token=access_token,
                        refresh_token=access_token,
                        expires_at=datetime.now(timezone.utc) + timedelta(days=59),
                        scopes=",".join(SCOPES),
                        raw={"auth_mode": "instagram_login", "ig_user_id": ig_id},
                    )
                    found[ig_id] = (profile, tokens)

        if not found:
            raise SocialProviderError(
                "No Instagram Business or Creator account was found. "
                "Make sure your Instagram account is a Business or Creator account linked to "
                "a Facebook Page and selected during login."
            )
        return list(found.values())

    def fetch_profile(self, access_token: str) -> AccountProfile:
        if self.uses_unified_login:
            return self.fetch_accounts(access_token)[0][0]

        response = self.http.get(
            f"{GRAPH_API}/me",
            params={"fields": "id,user_id,username,name,profile_picture_url,account_type"},
            headers=self._auth_headers(access_token),
            timeout=DEFAULT_HTTP_TIMEOUT,
        )
        self._raise_for_status(response, "load the Instagram profile")
        payload = response.json()
        ig_id = str(payload.get("user_id") or payload.get("id") or "")
        if not ig_id:
            raise SocialProviderError("Instagram did not return an account id")
        account_type = payload.get("account_type")
        if account_type and account_type.upper() not in {"BUSINESS", "MEDIA_CREATOR", "CREATOR"}:
            raise SocialProviderError(
                "Instagram publishing requires a professional (Business or Creator) "
                f"account; this account is '{account_type}'."
            )
        return AccountProfile(
            external_account_id=ig_id,
            display_name=payload.get("name") or payload.get("username"),
            username=payload.get("username"),
            avatar_url=payload.get("profile_picture_url"),
            metadata={
                "ig_user_id": ig_id,
                "app_scoped_id": payload.get("id"),
                "account_type": account_type,
            },
        )

    # -- publishing -----------------------------------------------------
    def _graph_api_and_subject(self, account_metadata: Dict[str, Any]) -> Tuple[str, str]:
        if account_metadata.get("auth_mode") == "meta_unified":
            ig_id = str(account_metadata.get("ig_user_id") or "").strip()
            if not ig_id:
                raise SocialProviderError(
                    "Instagram account ID is missing. Reconnect your Instagram account.",
                    reauth=True,
                )
            return str(account_metadata.get("graph_base") or META_GRAPH_API), ig_id
        base = str(account_metadata.get("graph_base") or GRAPH_API)
        return base, "me"

    def publish(self, access_token: str, request: PublishRequest) -> PublishResult:
        if not request.public_media_url:
            raise SocialProviderError(
                "Instagram needs a publicly reachable video URL. Set NEXT_PUBLIC_APP_URL "
                "(or SOCIAL_PUBLIC_MEDIA_BASE_URL) to a URL Instagram can fetch."
            )
        graph_api, subject = self._graph_api_and_subject(request.account_metadata)
        caption = build_caption(request.caption or request.title, request.hashtags, CAPTION_MAX_LENGTH)

        create_response = self.http.post(
            f"{graph_api}/{subject}/media",
            data={
                "media_type": "REELS",
                "video_url": request.public_media_url,
                "caption": caption,
                "share_to_feed": "true",
            },
            headers=self._auth_headers(access_token),
            timeout=DEFAULT_HTTP_TIMEOUT,
        )
        self._raise_for_status(create_response, "create the Instagram media container")
        container_id = create_response.json().get("id")
        if not container_id:
            raise SocialProviderError("Instagram did not return a media container id")

        self._wait_for_container(access_token, container_id, graph_api=graph_api)

        with ambiguous_outcome("publish the Instagram reel"):
            publish_response = self.http.post(
                f"{graph_api}/{subject}/media_publish",
                data={"creation_id": container_id},
                headers=self._auth_headers(access_token),
                timeout=DEFAULT_HTTP_TIMEOUT,
            )
            self._raise_for_status(publish_response, "publish the Instagram reel")
            media_id = publish_response.json().get("id")
        if not media_id:
            raise SocialProviderError("Instagram publish finished without a media id")

        permalink = None
        try:
            link_response = self.http.get(
                f"{graph_api}/{media_id}",
                params={"fields": "permalink"},
                headers=self._auth_headers(access_token),
                timeout=DEFAULT_HTTP_TIMEOUT,
            )
            if link_response.status_code < 400:
                permalink = link_response.json().get("permalink")
        except Exception:  # pragma: no cover - best effort
            logger.debug("Could not load Instagram permalink", exc_info=True)

        return PublishResult(
            external_post_id=str(media_id),
            external_url=permalink,
            raw={"container_id": container_id},
        )

    def _wait_for_container(
        self, access_token: str, container_id: str, *, graph_api: str = GRAPH_API
    ) -> None:
        deadline = time.monotonic() + CONTAINER_POLL_TIMEOUT_SECONDS
        while True:
            response = self.http.get(
                f"{graph_api}/{container_id}",
                params={"fields": "status_code,status"},
                headers=self._auth_headers(access_token),
                timeout=DEFAULT_HTTP_TIMEOUT,
            )
            self._raise_for_status(response, "check the Instagram media container")
            payload = response.json()
            status_code = payload.get("status_code")
            if status_code == "FINISHED":
                return
            if status_code in {"ERROR", "EXPIRED"}:
                raise SocialProviderError(
                    f"Instagram could not process the video: {payload.get('status') or status_code}"
                )
            if time.monotonic() > deadline:
                raise SocialProviderError(
                    "Timed out waiting for Instagram to process the video", retryable=True
                )
            self._sleep(CONTAINER_POLL_INTERVAL_SECONDS)

    # -- analytics ------------------------------------------------------
    def fetch_metrics(
        self, access_token: str, external_post_id: str, account_metadata: Dict[str, Any]
    ) -> PostMetrics:
        graph_api, _ = self._graph_api_and_subject(account_metadata)
        response = self.http.get(
            f"{graph_api}/{external_post_id}",
            params={"fields": "like_count,comments_count,permalink"},
            headers=self._auth_headers(access_token),
            timeout=DEFAULT_HTTP_TIMEOUT,
        )
        self._raise_for_status(response, "load Instagram media statistics")
        basic = response.json()
        metrics = PostMetrics(
            likes=_to_int(basic.get("like_count")),
            comments=_to_int(basic.get("comments_count")),
            raw={"basic": basic},
        )

        for metric_set in INSIGHT_METRIC_SETS:
            insight_response = self.http.get(
                f"{graph_api}/{external_post_id}/insights",
                params={"metric": metric_set},
                headers=self._auth_headers(access_token),
                timeout=DEFAULT_HTTP_TIMEOUT,
            )
            if insight_response.status_code >= 400:
                continue
            values: Dict[str, Optional[int]] = {}
            for entry in insight_response.json().get("data") or []:
                name = entry.get("name")
                entry_values = entry.get("values") or []
                value = entry_values[0].get("value") if entry_values else entry.get("value")
                values[name] = _to_int(value)
            metrics.views = values.get("views", values.get("plays"))
            metrics.shares = values.get("shares")
            metrics.saves = values.get("saved")
            metrics.raw["insights"] = values
            break
        return metrics

    # -- helpers --------------------------------------------------------
    @staticmethod
    def _auth_headers(access_token: str) -> Dict[str, str]:
        return {"Authorization": f"Bearer {access_token}"}

    def _raise_for_status(self, response, action: str) -> None:
        if response.status_code < 400:
            return
        message = self._extract_error(response)
        lowered = message.lower()
        if (
            response.status_code in (401,)
            or "oauth" in lowered
            or "session has expired" in lowered
            or "(190)" in message
        ):
            raise SocialProviderError(
                f"Instagram rejected the credentials while trying to {action}: {message}",
                reauth=True,
            )
        retryable = (
            response.status_code >= 500
            or "(4)" in message
            or "(17)" in message
            or "(32)" in message
        )
        raise SocialProviderError(f"Failed to {action}: {message}", retryable=retryable)


def _to_int(value: Any) -> Optional[int]:
    if value is None or value == "":
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None
