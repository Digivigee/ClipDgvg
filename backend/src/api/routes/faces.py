"""Multi-face detection and thumbnail serving API for character tracking."""

from __future__ import annotations

import logging
import re
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from ...database import get_db
from ...media.face_tracker import DEFAULT_SCAN_DIR, detect_faces_in_video, get_scan_dir
from ...utils.async_helpers import run_in_thread

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/faces", tags=["faces"])

_THUMB_RE = re.compile(r"^person_\d{1,2}\.jpg$")


@router.post("/scan")
async def scan_faces(request: Request, db: AsyncSession = Depends(get_db)):
    try:
        body = await request.json()
    except Exception:
        body = {}
    url = str((body or {}).get("url") or "").strip()
    if not url:
        raise HTTPException(status_code=400, detail="Video URL is required")
    if not (url.startswith(("http://", "https://")) or url.startswith("upload://")):
        raise HTTPException(status_code=422, detail="Only video links and uploaded videos can be scanned")

    source = url
    if url.startswith("upload://"):
        try:
            from ...services.video_service import VideoService, resolve_upload_for_edit

            local_path = await resolve_upload_for_edit(VideoService(), url)
            if local_path and Path(local_path).is_file():
                source = str(local_path)
        except Exception:
            logger.debug("Could not resolve upload path for face scan", exc_info=True)

    try:
        result = await run_in_thread(
            detect_faces_in_video,
            source,
            max_samples=12,
            max_faces=8,
            base_dir=DEFAULT_SCAN_DIR,
        )
        return result
    except Exception as exc:
        logger.warning("Face scan failed for source: %s", exc)
        return {
            "scan_id": None,
            "duration_seconds": 0,
            "width": 0,
            "height": 0,
            "faces": [],
            "message": "Could not scan faces automatically — Auto Active Speaker tracking will be used.",
        }


@router.get("/{scan_id}/{filename}")
async def get_face_thumbnail(scan_id: str, filename: str):
    if not _THUMB_RE.match(filename):
        raise HTTPException(status_code=404, detail="Not found")
    try:
        scan_dir = get_scan_dir(scan_id, DEFAULT_SCAN_DIR)
    except ValueError:
        raise HTTPException(status_code=404, detail="Not found")
    thumb_path = (scan_dir / filename).resolve()
    if scan_dir not in thumb_path.parents or not thumb_path.is_file():
        raise HTTPException(status_code=404, detail="Face thumbnail not found")
    return FileResponse(str(thumb_path), media_type="image/jpeg")
