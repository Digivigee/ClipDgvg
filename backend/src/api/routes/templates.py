"""Viral clip template catalog API."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Query

from ...viral_templates import TEMPLATE_CATEGORIES, list_templates

router = APIRouter(prefix="/templates", tags=["templates"])


@router.get("")
@router.get("/")
async def get_templates(category: Optional[str] = Query(default=None)):
    items = list_templates(category)
    return {
        "categories": TEMPLATE_CATEGORIES,
        "count": len(items),
        "templates": items,
    }
