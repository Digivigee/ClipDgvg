"""
Short-lived encrypted Redis storage for Meta (Facebook Page & Instagram Business)
OAuth account selection so the app NEVER auto-selects or auto-saves accounts
before the user explicitly picks them in the searchable UI modal.
"""

from __future__ import annotations

import json
import secrets
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

import redis.asyncio as redis
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import Config
from ..repositories.social_repository import SocialRepository
from ..runtime_settings import encrypt_setting_value
from .base import AccountProfile, OAuthTokens

SELECTION_TTL_SECONDS = 600  # 10 minutes
_KEY_PREFIX = "social_pending_select:"


def _redis_client(config: Config):
    return redis.Redis(
        host=config.redis_host,
        port=config.redis_port,
        password=config.redis_password,
        decode_responses=True,
    )


def _public_item(entry: Dict[str, Any]) -> Dict[str, Any]:
    meta = entry.get("metadata") or {}
    return {
        "id": entry["external_account_id"],
        "display_name": entry.get("display_name"),
        "username": entry.get("username"),
        "avatar_url": entry.get("avatar_url"),
        "category": meta.get("category"),
        "linked_ig_username": meta.get("linked_ig_username"),
        "page_name": meta.get("page_name"),
    }


async def save_pending_selection(
    config: Config,
    *,
    user_id: str,
    team_id: Optional[str],
    provider: str,
    account_pairs: List[Tuple[AccountProfile, OAuthTokens]],
) -> Dict[str, Any]:
    selection_id = secrets.token_urlsafe(24)
    entries: List[Dict[str, Any]] = []
    for profile, tokens in account_pairs:
        entries.append(
            {
                "external_account_id": profile.external_account_id,
                "display_name": profile.display_name,
                "username": profile.username,
                "avatar_url": profile.avatar_url,
                "metadata": profile.metadata or {},
                "access_token_encrypted": encrypt_setting_value(tokens.access_token),
                "refresh_token_encrypted": (
                    encrypt_setting_value(tokens.refresh_token)
                    if tokens.refresh_token
                    else None
                ),
                "token_expires_at": (
                    tokens.expires_at.isoformat() if tokens.expires_at else None
                ),
                "scopes": tokens.scopes,
            }
        )
    payload = {
        "selection_id": selection_id,
        "user_id": user_id,
        "team_id": team_id,
        "provider": provider,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "entries": entries,
    }
    client = _redis_client(config)
    try:
        await client.set(
            f"{_KEY_PREFIX}{selection_id}",
            json.dumps(payload),
            ex=SELECTION_TTL_SECONDS,
        )
    finally:
        await client.aclose()
    return {
        "selection_id": selection_id,
        "provider": provider,
        "count": len(entries),
        "accounts": [_public_item(item) for item in entries],
    }


async def load_pending_selection(
    config: Config,
    *,
    selection_id: str,
    user_id: str,
    team_id: Optional[str],
) -> Optional[Dict[str, Any]]:
    client = _redis_client(config)
    try:
        raw = await client.get(f"{_KEY_PREFIX}{selection_id}")
    finally:
        await client.aclose()
    if not raw:
        return None
    data = json.loads(raw)
    if data.get("user_id") != user_id or data.get("team_id") != team_id:
        return None
    return data


async def get_pending_selection_public(
    config: Config,
    *,
    selection_id: str,
    user_id: str,
    team_id: Optional[str],
) -> Optional[Dict[str, Any]]:
    data = await load_pending_selection(
        config, selection_id=selection_id, user_id=user_id, team_id=team_id
    )
    if not data:
        return None
    return {
        "selection_id": data["selection_id"],
        "provider": data["provider"],
        "accounts": [_public_item(item) for item in (data.get("entries") or [])],
    }


async def confirm_pending_selection(
    db: AsyncSession,
    config: Config,
    *,
    selection_id: str,
    user_id: str,
    team_id: Optional[str],
    selected_ids: List[str],
) -> List[Dict[str, Any]]:
    data = await load_pending_selection(
        config, selection_id=selection_id, user_id=user_id, team_id=team_id
    )
    if not data:
        raise LookupError("Selection expired or not found. Please reconnect to choose accounts again.")
    wanted = {str(item).strip() for item in selected_ids if str(item).strip()}
    if not wanted:
        raise ValueError("Please select at least one account to connect.")
    matches = [
        item
        for item in (data.get("entries") or [])
        if str(item.get("external_account_id")) in wanted
    ]
    if not matches:
        raise ValueError("Selected account(s) were not found in this login session.")

    repo = SocialRepository()
    saved: List[Dict[str, Any]] = []
    team_kw = {"team_id": team_id} if team_id else {}
    for entry in matches:
        expires_raw = entry.get("token_expires_at")
        expires_at = datetime.fromisoformat(expires_raw) if expires_raw else None
        account = await repo.upsert_account(
            db,
            user_id=user_id,
            provider=data["provider"],
            external_account_id=entry["external_account_id"],
            display_name=entry.get("display_name"),
            username=entry.get("username"),
            avatar_url=entry.get("avatar_url"),
            access_token_encrypted=entry["access_token_encrypted"],
            refresh_token_encrypted=entry.get("refresh_token_encrypted"),
            token_expires_at=expires_at,
            scopes=entry.get("scopes"),
            metadata=entry.get("metadata") or {},
            **team_kw,
        )
        saved.append(account)

    client = _redis_client(config)
    try:
        await client.delete(f"{_KEY_PREFIX}{selection_id}")
    finally:
        await client.aclose()
    return saved
