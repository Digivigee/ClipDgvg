"""AI YouTube Metadata Pack generator (Title, Description, Hashtags, Tags, Thumbnail Prompt).

Reuses the user's encrypted BYOK Google Gemini API key via ``use_user_gemini_config``
and enforces structured JSON output with Pydantic.
"""

from __future__ import annotations

import logging
import re
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field
from pydantic_ai import Agent
from pydantic_ai.models.google import GoogleModel
from pydantic_ai.providers.google import GoogleProvider
from sqlalchemy.ext.asyncio import AsyncSession

from ..user_ai_keys import DEFAULT_GEMINI_MODEL, get_user_gemini_key

logger = logging.getLogger(__name__)

TITLE_MAX_CHARS = 70
MAX_HASHTAGS = 6
MAX_TAGS = 12


class YouTubeMetadataPack(BaseModel):
    title: str = Field(
        ...,
        description="Catchy SEO-friendly YouTube Shorts title (max 70 chars, no clickbait spam).",
    )
    description: str = Field(
        ...,
        description="Concise 2-3 sentence summary + relevant keywords + subtle CTA + blank line for links.",
    )
    hashtags: List[str] = Field(
        default_factory=list,
        description="4-6 relevant hashtags starting with # (always include #shorts).",
    )
    tags: List[str] = Field(
        default_factory=list,
        description="5-12 concise SEO keyword tags without # prefix.",
    )
    thumbnail_prompt: str = Field(
        ...,
        description=(
            "Detailed visual prompt for AI image generators covering composition, subject expression, "
            "lighting, high contrast, short bold text idea if helpful, and 9:16 or 16:9 framing."
        ),
    )


def _clean_title(raw: str) -> str:
    cleaned = re.sub(r"\s+", " ", (raw or "").strip()).strip('"\'')
    if len(cleaned) <= TITLE_MAX_CHARS:
        return cleaned or "Watch this clip"
    # Trim on word boundary when possible.
    cut = cleaned[:TITLE_MAX_CHARS].rstrip()
    if " " in cut and len(cut) > 40:
        cut = cut.rsplit(" ", 1)[0].rstrip(" ,;:-–—")
    return cut or cleaned[:TITLE_MAX_CHARS]


def _clean_hashtags(items: List[str]) -> List[str]:
    seen: set[str] = set()
    out: List[str] = []
    for item in items or []:
        token = re.sub(r"\s+", "", str(item or "").strip())
        if not token:
            continue
        if not token.startswith("#"):
            token = f"#{token}"
        token = re.sub(r"[^#\w\u0900-\u097F]", "", token)
        if len(token) <= 1:
            continue
        key = token.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append(token)
    if "#shorts" not in seen:
        out.insert(0, "#shorts")
    return out[:MAX_HASHTAGS]


def _clean_tags(items: List[str], hashtags: List[str]) -> List[str]:
    seen: set[str] = set()
    out: List[str] = []
    for item in list(items or []) + [h.lstrip("#") for h in hashtags]:
        token = re.sub(r"\s+", " ", str(item or "").strip().lstrip("#")).strip(",.")
        if not token or len(token) < 2:
            continue
        key = token.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append(token[:40])
        if len(out) >= MAX_TAGS:
            break
    return out


def _clean_description(raw: str) -> str:
    desc = (raw or "").strip()
    if not desc:
        return "Check out this key takeaway from the full video. Subscribe for more crisp clips!\n\n"
    if not desc.endswith("\n\n"):
        desc = desc.rstrip() + "\n\n"
    return desc


def normalize_metadata_pack(pack: YouTubeMetadataPack) -> Dict[str, Any]:
    title = _clean_title(pack.title)
    hashtags = _clean_hashtags(pack.hashtags)
    tags = _clean_tags(pack.tags, hashtags)
    description = _clean_description(pack.description)
    thumb = re.sub(r"\s+", " ", (pack.thumbnail_prompt or "").strip())
    if not thumb:
        thumb = (
            "Vertical 9:16 high-contrast YouTube Shorts thumbnail, expressive speaker close-up on dark navy background, "
            "crisp rim lighting, bold vibrant green accent text summarizing the key hook, ultra-sharp editorial photo style."
        )
    return {
        "title": title,
        "description": description,
        "hashtags": hashtags,
        "tags": tags,
        "thumbnail_prompt": thumb,
    }


async def generate_youtube_metadata_pack(
    db: AsyncSession,
    *,
    user_id: Optional[str],
    transcript: str,
    duration_seconds: float,
    source_title: Optional[str] = None,
    language: Optional[str] = None,
    hook_title: Optional[str] = None,
) -> Dict[str, Any]:
    """Generate a structured YouTube SEO metadata pack for one clip using the user's Gemini key."""
    if not user_id:
        raise ValueError("Missing user account for Gemini metadata generation.")
    user_key = await get_user_gemini_key(db, user_id)
    if not user_key:
        raise ValueError("Please add your Google Gemini API key in Settings before generating YouTube metadata.")

    model_name = user_key.model or DEFAULT_GEMINI_MODEL
    model = GoogleModel(
        model_name,
        provider=GoogleProvider(api_key=user_key.api_key),
    )

    clip_text = (transcript or "").strip()[:3500]
    if not clip_text and hook_title:
        clip_text = hook_title.strip()
    if not clip_text:
        raise ValueError("This clip has no transcript text to generate metadata from.")

    lang_instruction = (
        f"Write title, description, hashtags, and tags in {language}."
        if language and language.strip()
        else "Match the exact language/script of the clip transcript (e.g., Hindi/Hinglish if transcript is Hindi/Hinglish, English if English). Keep thumbnail_prompt in English for best image-generator compatibility."
    )

    prompt = (
        f"Create a YouTube Shorts SEO metadata pack for this video clip.\n\n"
        f"Source video title: {(source_title or 'Unknown').strip()}\n"
        f"Existing hook headline: {(hook_title or 'None').strip()}\n"
        f"Clip duration: {round(float(duration_seconds or 0), 1)} seconds\n"
        f"Language rule: {lang_instruction}\n\n"
        f"Clip transcript:\n\"\"\"\n{clip_text}\n\"\"\"\n\n"
        "Requirements:\n"
        "- title: catchy, curiosity-driven, SEO-friendly, <= 70 characters, NO ALL-CAPS spam or fake clickbait.\n"
        "- description: concise 2-3 sentence summary weaving in natural keywords, one subtle subscribe/watch CTA, and end with a blank line for links.\n"
        "- hashtags: 4 to 6 relevant hashtags starting with #, always include #shorts.\n"
        "- tags: 6 to 10 concise YouTube Studio keyword tags (no # symbol).\n"
        "- thumbnail_prompt: detailed prompt for an AI image generator specifying composition, subject expression, lighting, high contrast, short bold text idea, and 9:16 vertical framing."
    )

    agent = Agent(
        model=model,
        output_type=YouTubeMetadataPack,
        system_prompt=(
            "You are an expert YouTube Shorts strategist and SEO copywriter. "
            "Return accurate, engaging, policy-safe metadata strictly matching the requested schema."
        ),
    )

    result = await agent.run(prompt)
    return normalize_metadata_pack(result.output)
