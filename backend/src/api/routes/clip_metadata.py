"""AI YouTube Metadata Pack API routes for generated clips."""

from __future__ import annotations

import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import text as sa_text
from sqlalchemy.ext.asyncio import AsyncSession

from ...auth_headers import resolve_auth_context
from ...config import get_config
from ...database import get_db
from ...repositories.clip_repository import ClipRepository
from ...services.youtube_metadata_service import generate_youtube_metadata_pack

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/clips", tags=["clips"])


class GenerateMetadataPayload(BaseModel):
    language: Optional[str] = None


async def _load_owned_clip_and_task(db: AsyncSession, clip_id: str, user_id: str, team_id: Optional[str]):
    clip = await ClipRepository.get_clip_by_id(db, clip_id)
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
    task_row = (
        await db.execute(
            sa_text(
                """
                SELECT id, user_id, team_id, source_metadata
                FROM tasks
                WHERE id = :task_id
                """
            ),
            {"task_id": clip["task_id"]},
        )
    ).mappings().first()
    if not task_row:
        raise HTTPException(status_code=404, detail="Task not found")
    owns_personal = task_row["user_id"] == user_id
    owns_team = bool(team_id and task_row["team_id"] == team_id)
    if not (owns_personal or owns_team):
        raise HTTPException(status_code=403, detail="You do not have access to this clip")
    return clip, dict(task_row)


@router.get("/{clip_id}/metadata")
async def get_clip_metadata(
    clip_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    ctx = await resolve_auth_context(request, db, get_config())
    clip, _ = await _load_owned_clip_and_task(db, clip_id, ctx.user_id, ctx.team_id)
    return {
        "clip_id": clip_id,
        "youtube_metadata": clip.get("youtube_metadata"),
    }


@router.post("/{clip_id}/metadata")
async def generate_clip_metadata(
    clip_id: str,
    request: Request,
    payload: Optional[GenerateMetadataPayload] = None,
    db: AsyncSession = Depends(get_db),
):
    ctx = await resolve_auth_context(request, db, get_config())
    clip, task = await _load_owned_clip_and_task(db, clip_id, ctx.user_id, ctx.team_id)
    meta = task.get("source_metadata") if isinstance(task.get("source_metadata"), dict) else {}
    source_title = meta.get("title") or meta.get("video_title") or None
    language = payload.language if payload else None

    try:
        pack = await generate_youtube_metadata_pack(
            db,
            user_id=task["user_id"],
            transcript=clip.get("text") or "",
            duration_seconds=float(clip.get("duration") or 0),
            source_title=source_title,
            language=language,
            hook_title=clip.get("hook_title"),
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None
    except Exception as exc:
        logger.exception("Failed generating YouTube metadata for clip %s: %s", clip_id, exc)
        raise HTTPException(
            status_code=502,
            detail="Could not generate YouTube metadata from Gemini right now. Please try again.",
        ) from None

    await ClipRepository.update_youtube_metadata(db, clip_id, pack)
    return {
        "clip_id": clip_id,
        "youtube_metadata": pack,
    }
