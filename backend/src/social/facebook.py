"""
Facebook Page Reels publishing via Meta Unified Login (Graph API v21.0).

OAuth: ``facebook.com/v21.0/dialog/oauth`` with ``config_id`` -> short-lived
user access token -> long-lived user access token -> ``/me/accounts`` managed
Pages with permanent Page Access Tokens.
Upload: Facebook Reels 3-step resumable upload via
``/{page_id}/video_reels`` + ``rupload.facebook.com``.
"""

from __future__ import annotations

import logging
import os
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

API_VERSION = "v21.0"
AUTHORIZE_URL = "https://www.facebook.com/dialog/oauth"
GRAPH_API = f"https://graph.facebook.com/{API_VERSION}"
TOKEN_URL = "https://graph.facebook.com/oauth/access_token"
RUPLOAD_BASE = f"https://rupload.facebook.com/video-upload/{API_VERSION}"

SCOPES = (
    "pages_show_list",
    "pages_read_engagement",
    "pages_manage_posts",
)

CAPTION_MAX_LENGTH = 2200
UPLOAD_TIMEOUT_SECONDS = 300


class FacebookProvider(SocialProvider):
    name = "facebook"
    display_name = "Facebook Page"
    supported_privacy_levels = ("public",)
    needs_local_file = True

    def __init__(self, config: Optional[Config] = None, session=None):
        super().__init__(session)
        self.config = config or get_config()

    @property
    def is_configured(self) -> bool:
        return bool(
            self.config.facebook_app_id
            and self.config.facebook_app_secret
            and self.config.facebook_config_id
        )

    # -- OAuth ----------------------------------------------------------
    def build_authorize_url(
        self, *, state: str, redirect_uri: str, code_challenge: Optional[str] = None
    ) -> str:
        params = {
            "client_id": self.config.facebook_app_id,
            "redirect_uri": redirect_uri,
            "config_id": self.config.facebook_config_id,
            "response_type": "code",
            "override_default_response_type": "true",
            "auth_type": "rerequest",
            "state": state,
        }
        return f"{AUTHORIZE_URL}?{urlencode(params)}"

    def exchange_code(
        self, *, code: str, redirect_uri: str, code_verifier: Optional[str] = None
    ) -> OAuthTokens:
        code = (code or "").split("#")[0].strip()
        if not code:
            raise SocialProviderError("Facebook did not return an authorization code")

        # 1. Exchange code for access token (exact redirect_uri match).
        short_response = self.http.get(
            TOKEN_URL,
            params={
                "client_id": self.config.facebook_app_id,
                "redirect_uri": redirect_uri,
                "client_secret": self.config.facebook_app_secret,
                "code": code,
            },
            timeout=DEFAULT_HTTP_TIMEOUT,
        )
        if short_response.status_code >= 400:
            raise SocialProviderError(
                f"Facebook token exchange failed: {self._extract_error(short_response)}"
            )
        short_payload = short_response.json()
        short_token = short_payload.get("access_token")
        if not short_token:
            raise SocialProviderError("Facebook did not return an access token")

        # 2. If Meta returned a System-User Access Token (no expires_in), keep it directly.
        if not short_payload.get("expires_in"):
            return OAuthTokens(
                access_token=short_token,
                refresh_token=None,
                expires_at=None,
                scopes=",".join(SCOPES),
                raw={"auth_mode": "meta_unified", "token_type": short_payload.get("token_type"), "suat": True},
            )

        # Otherwise exchange short-lived user token for long-lived token (~60 days).
        long_response = self.http.get(
            TOKEN_URL,
            params={
                "grant_type": "fb_exchange_token",
                "client_id": self.config.facebook_app_id,
                "client_secret": self.config.facebook_app_secret,
                "fb_exchange_token": short_token,
            },
            timeout=DEFAULT_HTTP_TIMEOUT,
        )
        if long_response.status_code >= 400:
            logger.warning("Facebook long-lived exchange skipped: %s", self._extract_error(long_response))
            expires_in = short_payload.get("expires_in")
            return OAuthTokens(
                access_token=short_token,
                refresh_token=short_token,
                expires_at=(
                    datetime.now(timezone.utc) + timedelta(seconds=int(expires_in))
                    if expires_in
                    else None
                ),
                scopes=",".join(SCOPES),
                raw={"auth_mode": "meta_unified", "token_type": short_payload.get("token_type")},
            )
        long_payload = long_response.json()
        long_token = long_payload.get("access_token") or short_token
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
        # Page Access Tokens obtained from a long-lived user token do not expire.
        # If a refresh is ever requested for a user token, exchange it again.
        response = self.http.get(
            TOKEN_URL,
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
                f"Facebook token refresh failed: {self._extract_error(response)}",
                reauth=True,
            )
        payload = response.json()
        token = payload.get("access_token")
        if not token:
            raise SocialProviderError("Facebook did not return a refreshed token", reauth=True)
        expires_in = payload.get("expires_in")
        expires_at = (
            datetime.now(timezone.utc) + timedelta(seconds=int(expires_in))
            if expires_in
            else None
        )
        return OAuthTokens(
            access_token=token,
            refresh_token=token,
            expires_at=expires_at,
            scopes=",".join(SCOPES),
        )

    def _fetch_all_graph_items(
        self,
        url: str,
        *,
        params: Dict[str, Any],
        headers: Dict[str, str],
        max_pages: int = 50,
    ) -> tuple[List[Dict[str, Any]], int]:
        """Follow Meta Graph API paging.next until all items are collected."""
        items: List[Dict[str, Any]] = []
        next_url: Optional[str] = url
        next_params: Optional[Dict[str, Any]] = params
        last_status = 200
        for _ in range(max_pages):
            if not next_url:
                break
            response = self.http.get(
                next_url,
                params=next_params,
                headers=headers,
                timeout=DEFAULT_HTTP_TIMEOUT,
            )
            last_status = response.status_code
            if response.status_code >= 400:
                if not items:
                    return [], last_status
                logger.warning("Facebook pagination stopped at HTTP %s", response.status_code)
                break
            payload = response.json()
            batch = payload.get("data") or []
            if isinstance(batch, list):
                items.extend(batch)
            paging = payload.get("paging") or {}
            next_url = str(paging.get("next") or "").strip() or None
            # paging.next already includes signed cursor/fields query parameters.
            next_params = None
        return items, last_status

    def fetch_accounts(self, access_token: str) -> List[Tuple[AccountProfile, OAuthTokens]]:
        """Fetch ALL managed Facebook Pages (with pagination) and their Page Access Tokens."""
        headers = self._auth_headers(access_token)
        fields = (
            "id,name,picture{url},access_token,category,link,tasks,"
            "instagram_business_account{id,username,name,profile_picture_url}"
        )
        pages, status_code = self._fetch_all_graph_items(
            f"{GRAPH_API}/me/accounts",
            params={"fields": fields, "limit": 100},
            headers=headers,
        )
        if status_code >= 400 and not pages:
            logger.warning("Facebook /me/accounts returned HTTP %s; trying /me/assigned_pages", status_code)

        if not pages:
            pages, _ = self._fetch_all_graph_items(
                f"{GRAPH_API}/me/assigned_pages",
                params={"fields": fields, "limit": 100},
                headers=headers,
            )

        deduped: Dict[str, Tuple[AccountProfile, OAuthTokens]] = {}
        for page in pages:
            page_id = str(page.get("id") or "").strip()
            page_token = str(page.get("access_token") or "").strip()
            if not page_id or not page_token:
                continue
            picture_data = (page.get("picture") or {}).get("data") or {}
            avatar_url = picture_data.get("url")
            page_name = page.get("name") or f"Facebook Page {page_id}"
            ig_acct = page.get("instagram_business_account") or {}
            ig_username = str(ig_acct.get("username") or "").strip() or None
            ig_id = str(ig_acct.get("id") or "").strip() or None
            profile = AccountProfile(
                external_account_id=page_id,
                display_name=page_name,
                username=None,
                avatar_url=avatar_url,
                metadata={
                    "page_id": page_id,
                    "page_name": page_name,
                    "category": page.get("category"),
                    "link": page.get("link"),
                    "tasks": page.get("tasks") or [],
                    "linked_ig_id": ig_id,
                    "linked_ig_username": ig_username,
                    "auth_mode": "meta_unified",
                },
            )
            tokens = OAuthTokens(
                access_token=page_token,
                refresh_token=None,
                expires_at=None,
                scopes=",".join(SCOPES),
                raw={"auth_mode": "meta_unified", "page_id": page_id},
            )
            deduped[page_id] = (profile, tokens)

        logger.info("Facebook fetched %d unique managed Page(s) from %d raw item(s)", len(deduped), len(pages))
        if not deduped:
            raise SocialProviderError(
                "No managed Facebook Page was found for this account. "
                "Make sure you are an admin of a Facebook Page, click Reconnect, and select your Page(s) in the popup."
            )
        return list(deduped.values())

    def fetch_profile(self, access_token: str) -> AccountProfile:
        return self.fetch_accounts(access_token)[0][0]

    # -- publishing -----------------------------------------------------
    def publish(self, access_token: str, request: PublishRequest) -> PublishResult:
        page_id = str(request.account_metadata.get("page_id") or "").strip()
        if not page_id:
            raise SocialProviderError(
                "Facebook Page ID is missing. Reconnect your Facebook Page and try again.",
                reauth=True,
            )
        file_path = request.file_path
        if not file_path or not os.path.exists(file_path):
            raise SocialProviderError("The clip file is missing; regenerate it before publishing.")
        file_size = os.path.getsize(file_path)
        if file_size <= 0:
            raise SocialProviderError("The clip file is empty; regenerate it before publishing.")

        caption = build_caption(request.caption or request.title, request.hashtags, CAPTION_MAX_LENGTH)

        # Step 1: Initialize Reels upload session.
        start_response = self.http.post(
            f"{GRAPH_API}/{page_id}/video_reels",
            data={"upload_phase": "start"},
            headers=self._auth_headers(access_token),
            timeout=DEFAULT_HTTP_TIMEOUT,
        )
        self._raise_for_status(start_response, "start the Facebook Reel upload")
        start_payload = start_response.json()
        video_id = str(start_payload.get("video_id") or "").strip()
        upload_url = str(start_payload.get("upload_url") or f"{RUPLOAD_BASE}/{video_id}").strip()
        if not video_id:
            raise SocialProviderError("Facebook did not return a Reel video id")

        # Step 2: Upload raw MP4 bytes to Meta's rupload endpoint.
        with open(file_path, "rb") as media_file:
            upload_response = self.http.post(
                upload_url,
                headers={
                    "Authorization": f"OAuth {access_token}",
                    "offset": "0",
                    "file_size": str(file_size),
                    "Content-Type": "application/octet-stream",
                },
                data=media_file,
                timeout=UPLOAD_TIMEOUT_SECONDS,
            )
        self._raise_for_status(upload_response, "upload the Facebook Reel video")

        # Step 3: Finish and publish the Reel.
        finish_data: Dict[str, Any] = {
            "upload_phase": "finish",
            "video_id": video_id,
            "video_state": "PUBLISHED",
            "description": caption,
        }
        if request.title and request.title.strip():
            finish_data["title"] = request.title.strip()[:255]

        with ambiguous_outcome("publish the Facebook Reel"):
            finish_response = self.http.post(
                f"{GRAPH_API}/{page_id}/video_reels",
                data=finish_data,
                headers=self._auth_headers(access_token),
                timeout=DEFAULT_HTTP_TIMEOUT,
            )
            self._raise_for_status(finish_response, "publish the Facebook Reel")

        reel_url = f"https://www.facebook.com/reel/{video_id}"
        return PublishResult(
            external_post_id=video_id,
            external_url=reel_url,
            raw={"page_id": page_id, "video_id": video_id},
        )

    # -- analytics ------------------------------------------------------
    def fetch_metrics(
        self, access_token: str, external_post_id: str, account_metadata: Dict[str, Any]
    ) -> PostMetrics:
        response = self.http.get(
            f"{GRAPH_API}/{external_post_id}",
            params={
                "fields": "likes.summary(true),comments.summary(true),views,permalink_url",
            },
            headers=self._auth_headers(access_token),
            timeout=DEFAULT_HTTP_TIMEOUT,
        )
        self._raise_for_status(response, "load Facebook Reel statistics")
        payload = response.json()
        likes_summary = (payload.get("likes") or {}).get("summary") or {}
        comments_summary = (payload.get("comments") or {}).get("summary") or {}
        return PostMetrics(
            views=_to_int(payload.get("views")),
            likes=_to_int(likes_summary.get("total_count")),
            comments=_to_int(comments_summary.get("total_count")),
            raw={"basic": payload},
        )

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
                f"Facebook rejected the credentials while trying to {action}: {message}",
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
