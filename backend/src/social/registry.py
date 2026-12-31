"""
Lookup of social providers by name.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional, Type

from ..config import Config, get_config
from .base import SocialProvider
from .facebook import FacebookProvider
from .instagram import InstagramProvider
from .youtube import YouTubeProvider

_PROVIDER_CLASSES: Dict[str, Type[SocialProvider]] = {
    "youtube": YouTubeProvider,
    "facebook": FacebookProvider,
    "instagram": InstagramProvider,
}

ACTIVE_PROVIDERS = ("youtube", "facebook", "instagram")

SETUP_PENDING_MESSAGE = "Connection setup pending — please try again soon"


def get_provider(name: str, config: Optional[Config] = None) -> SocialProvider:
    normalized = (name or "").strip().lower()
    provider_class = _PROVIDER_CLASSES.get(normalized)
    if provider_class is None:
        raise ValueError(f"Unsupported social provider: {name}")
    return provider_class(config or get_config())


def list_provider_status(config: Optional[Config] = None) -> List[Dict[str, Any]]:
    runtime_config = config or get_config()
    statuses = []
    for name in ACTIVE_PROVIDERS:
        provider = get_provider(name, runtime_config)
        enabled = name in runtime_config.social_publishing_providers
        configured = enabled and provider.is_configured
        statuses.append(
            {
                "provider": name,
                "display_name": provider.display_name,
                "configured": configured,
                "supported_privacy_levels": list(provider.supported_privacy_levels),
                "default_privacy_level": provider.default_privacy_level,
                "setup_hint": None if configured else SETUP_PENDING_MESSAGE,
            }
        )
    return statuses
