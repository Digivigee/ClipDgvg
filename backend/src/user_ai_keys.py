"""Per-user encrypted Google Gemini API key storage (Bring Your Own Key).

Users store their own Google Gemini API key encrypted with AES-256-GCM using
``APP_SETTINGS_ENCRYPTION_KEY`` via ``runtime_settings.encrypt_setting_value``.
The plaintext key is never returned in API responses or written to ``os.environ``.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Optional

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from .runtime_settings import decrypt_setting_value, encrypt_setting_value

logger = logging.getLogger(__name__)

PROVIDER_GOOGLE = "google"
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"

ALLOWED_GEMINI_MODELS: tuple[str, ...] = (
    "gemini-3.5-flash-lite",
    "gemini-3-flash-preview",
    "gemini-3.5-flash",
    "gemini-3.8-flash",
    "gemini-3.1-pro-preview",
)

DEPRECATED_GEMINI_MODEL_ALIASES: dict[str, str] = {
    "gemini-2.5-flash": "gemini-3.5-flash-lite",
    "gemini-2.5-flash-lite": "gemini-3.5-flash-lite",
    "gemini-2.5-pro": "gemini-3.5-flash-lite",
    "gemini-2.0-flash": "gemini-3.5-flash-lite",
}

GEMINI_KEY_REQUIRED_MESSAGE = (
    "Please add your Google Gemini API key in Settings before generating clips."
)


@dataclass(frozen=True)
class UserGeminiKey:
    user_id: str
    api_key: str
    model: str
    provider: str = PROVIDER_GOOGLE


def mask_api_key(api_key: str) -> str:
    cleaned = api_key.strip()
    if len(cleaned) <= 8:
        return "••••••••"
    return f"{cleaned[:4]}••••••••{cleaned[-4:]}"


def normalize_gemini_model(model: Optional[str]) -> str:
    candidate = (model or "").strip()
    if candidate.startswith("google-gla:"):
        candidate = candidate.split(":", 1)[1].strip()
    elif candidate.startswith("google:"):
        candidate = candidate.split(":", 1)[1].strip()
    if not candidate:
        return DEFAULT_GEMINI_MODEL
    candidate = DEPRECATED_GEMINI_MODEL_ALIASES.get(candidate, candidate)
    if candidate in ALLOWED_GEMINI_MODELS:
        return candidate
    raise ValueError(
        f"Unsupported Gemini model '{candidate}'. Choose one of: {', '.join(ALLOWED_GEMINI_MODELS)}."
    )


async def get_user_gemini_key(db: AsyncSession, user_id: Optional[str]) -> Optional[UserGeminiKey]:
    if not user_id:
        return None
    row = (
        await db.execute(
            text(
                """
                SELECT user_id, provider, encrypted_api_key, model
                FROM user_ai_keys
                WHERE user_id = :user_id
                """
            ),
            {"user_id": user_id},
        )
    ).mappings().first()
    if not row:
        return None
    try:
        api_key = decrypt_setting_value(row["encrypted_api_key"]).strip()
    except Exception as exc:
        logger.warning("Failed to decrypt Gemini key for user %s: %s", user_id, type(exc).__name__)
        return None
    if not api_key:
        return None
    raw_model = (row["model"] or DEFAULT_GEMINI_MODEL).strip() or DEFAULT_GEMINI_MODEL
    model = DEPRECATED_GEMINI_MODEL_ALIASES.get(raw_model, raw_model)
    if model not in ALLOWED_GEMINI_MODELS:
        model = DEFAULT_GEMINI_MODEL
    return UserGeminiKey(
        user_id=str(row["user_id"]),
        api_key=api_key,
        model=model,
        provider=str(row["provider"] or PROVIDER_GOOGLE),
    )


async def get_user_gemini_status(db: AsyncSession, user_id: str) -> dict:
    row = (
        await db.execute(
            text(
                """
                SELECT provider, encrypted_api_key, model, updated_at
                FROM user_ai_keys
                WHERE user_id = :user_id
                """
            ),
            {"user_id": user_id},
        )
    ).mappings().first()
    if not row:
        return {
            "configured": False,
            "provider": PROVIDER_GOOGLE,
            "model": DEFAULT_GEMINI_MODEL,
            "masked_key": None,
            "updated_at": None,
            "available_models": list(ALLOWED_GEMINI_MODELS),
        }
    masked = None
    configured = False
    try:
        decrypted = decrypt_setting_value(row["encrypted_api_key"]).strip()
        if decrypted:
            masked = mask_api_key(decrypted)
            configured = True
    except Exception as exc:
        logger.warning("Failed to decrypt Gemini key status for user %s: %s", user_id, type(exc).__name__)
    raw_model = (row["model"] or DEFAULT_GEMINI_MODEL).strip() or DEFAULT_GEMINI_MODEL
    model = DEPRECATED_GEMINI_MODEL_ALIASES.get(raw_model, raw_model)
    updated_at = row["updated_at"].isoformat() if row["updated_at"] else None
    return {
        "configured": configured,
        "provider": PROVIDER_GOOGLE,
        "model": model if model in ALLOWED_GEMINI_MODELS else DEFAULT_GEMINI_MODEL,
        "masked_key": masked,
        "updated_at": updated_at,
        "available_models": list(ALLOWED_GEMINI_MODELS),
    }


async def save_user_gemini_key(
    db: AsyncSession,
    user_id: str,
    api_key: Optional[str],
    model: Optional[str] = None,
) -> dict:
    normalized_model = normalize_gemini_model(model)
    cleaned_key = (api_key or "").strip()

    if not cleaned_key:
        # Allow updating the model when a key is already saved.
        existing = await get_user_gemini_key(db, user_id)
        if not existing:
            raise ValueError("Please enter your Google Gemini API key.")
        await db.execute(
            text(
                """
                UPDATE user_ai_keys
                SET model = :model, updated_at = CURRENT_TIMESTAMP
                WHERE user_id = :user_id
                """
            ),
            {"user_id": user_id, "model": normalized_model},
        )
        await db.commit()
        return await get_user_gemini_status(db, user_id)

    if len(cleaned_key) < 20 or len(cleaned_key) > 256 or any(ch.isspace() for ch in cleaned_key):
        raise ValueError("Please enter a valid Google Gemini API key (no spaces).")

    encrypted = encrypt_setting_value(cleaned_key)
    await db.execute(
        text(
            """
            INSERT INTO user_ai_keys (user_id, provider, encrypted_api_key, model, updated_at)
            VALUES (:user_id, :provider, :encrypted_api_key, :model, CURRENT_TIMESTAMP)
            ON CONFLICT (user_id) DO UPDATE
            SET provider = EXCLUDED.provider,
                encrypted_api_key = EXCLUDED.encrypted_api_key,
                model = EXCLUDED.model,
                updated_at = CURRENT_TIMESTAMP
            """
        ),
        {
            "user_id": user_id,
            "provider": PROVIDER_GOOGLE,
            "encrypted_api_key": encrypted,
            "model": normalized_model,
        },
    )
    await db.commit()
    return await get_user_gemini_status(db, user_id)


async def delete_user_gemini_key(db: AsyncSession, user_id: str) -> dict:
    await db.execute(
        text("DELETE FROM user_ai_keys WHERE user_id = :user_id"),
        {"user_id": user_id},
    )
    await db.commit()
    return await get_user_gemini_status(db, user_id)
