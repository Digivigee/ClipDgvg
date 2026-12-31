"""Per-user Google Gemini API key management routes (Bring Your Own Key).

Authenticated exclusively via signed session headers (never via API keys) so a
leaked workspace API key cannot read or replace a user's personal Gemini key.
"""

from __future__ import annotations

import logging
from typing import Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from ...auth_headers import resolve_auth_context
from ...config import get_config
from ...database import get_db
from ...user_ai_keys import (
    delete_user_gemini_key,
    get_user_gemini_key,
    get_user_gemini_status,
    normalize_gemini_model,
    save_user_gemini_key,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/account/ai-key", tags=["account"])


class SaveAiKeyPayload(BaseModel):
    api_key: Optional[str] = None
    model: Optional[str] = None
    verify: bool = False


async def _verify_gemini_key(api_key: str, model: str) -> tuple[bool, Optional[str]]:
    """Verify the Google Gemini API key works with the chosen model."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                url,
                params={"key": api_key},
                json={"contents": [{"parts": [{"text": "Reply OK"}]}]},
            )
        if response.status_code == 200:
            return True, None
        if response.status_code in {400, 401, 403}:
            return False, "Google Gemini rejected this API key. Please check the key in Google AI Studio."
        if response.status_code == 404:
            return False, f"Gemini model '{model}' is not available for this API key. Try Gemini 3.5 Flash Lite."
        if response.status_code == 503:
            return False, f"Gemini model '{model}' is temporarily busy. Try Gemini 3.5 Flash Lite or retry shortly."
        return False, f"Could not verify API key right now (HTTP {response.status_code})."
    except httpx.HTTPError as exc:
        logger.warning("Gemini key verification network error: %s", type(exc).__name__)
        return False, "Could not reach Google Gemini to verify the key. Try saving without verification."


@router.get("")
async def get_ai_key(request: Request, db: AsyncSession = Depends(get_db)):
    ctx = await resolve_auth_context(request, db, get_config(), session_only=True)
    return await get_user_gemini_status(db, ctx.user_id)


@router.put("")
async def put_ai_key(
    payload: SaveAiKeyPayload,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    ctx = await resolve_auth_context(request, db, get_config(), session_only=True)
    try:
        normalized_model = normalize_gemini_model(payload.model)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None

    cleaned_key = (payload.api_key or "").strip()
    if payload.verify:
        key_to_verify = cleaned_key
        if not key_to_verify:
            existing = await get_user_gemini_key(db, ctx.user_id)
            if not existing:
                raise HTTPException(status_code=400, detail="Please enter your Google Gemini API key.")
            key_to_verify = existing.api_key
        ok, error_message = await _verify_gemini_key(key_to_verify, normalized_model)
        if not ok:
            raise HTTPException(status_code=400, detail=error_message)

    try:
        status = await save_user_gemini_key(db, ctx.user_id, cleaned_key or None, payload.model)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from None
    return status


@router.delete("")
async def remove_ai_key(request: Request, db: AsyncSession = Depends(get_db)):
    ctx = await resolve_auth_context(request, db, get_config(), session_only=True)
    return await delete_user_gemini_key(db, ctx.user_id)
