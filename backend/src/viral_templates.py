"""
Pre-made Viral Clip Template Registry (42 templates across 5 categories).

Each template defines:
  - id, name, category, description, badge, accentColor, previewGradient
  - layoutType: single_focus | split_vertical | pip_facecam | blurred_bg | grid
  - captionStyle: fontFamily, fontSize, fontColor, highlightColor, strokeColor,
      strokeWidth, backgroundColor, position (top|center|bottom), positionY,
      animation (pop|karaoke|fade|bounce|slide), uppercase, wordBox,
      wordBoxColor, glow, emoji, maxWordsPerLine
  - overlayElements: topHookBar, topHookBg, topHookTextColor, progressBar,
      progressBarColor, borderColor, borderWidth, vignette, grayscale,
      letterbox, lowerThirdBar, memeTopBar, waveformBar, shakeHighlight,
      splitRatio (top fraction for split_vertical)
  - baseCaptionTemplate: fallback legacy caption template id
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

TEMPLATE_CATEGORIES: List[Dict[str, str]] = [
    {"id": "all", "label": "All"},
    {"id": "trending", "label": "Trending"},
    {"id": "gaming", "label": "Gaming"},
    {"id": "podcast", "label": "Podcast"},
    {"id": "business", "label": "Business"},
    {"id": "reaction", "label": "Reaction"},
]


def _tpl(
    id: str,
    name: str,
    category: str,
    description: str,
    layout_type: str,
    *,
    badge: str = "",
    accent: str = "#06d002",
    gradient: str = "linear-gradient(160deg, #111827 0%, #0f172a 100%)",
    base_caption: str = "default",
    font: str = "THEBOLDFONT",
    font_size: int = 32,
    font_color: str = "#FFFFFF",
    highlight: str = "#FFE000",
    stroke: str | None = "#000000",
    stroke_w: int = 4,
    bg_color: str | None = None,
    position: str = "bottom",
    position_y: float = 0.78,
    animation: str = "pop",
    uppercase: bool = True,
    word_box: bool = False,
    word_box_color: str | None = None,
    glow: bool = False,
    emoji: bool = False,
    max_words: int = 3,
    top_hook_bar: bool = False,
    top_hook_bg: str = "#000000CC",
    top_hook_text: str = "#FFFFFF",
    progress_bar: bool = True,
    progress_color: str | None = None,
    border_color: str | None = None,
    border_width: int = 0,
    vignette: bool = False,
    grayscale: bool = False,
    letterbox: bool = False,
    lower_third_bar: bool = False,
    meme_top_bar: bool = False,
    waveform_bar: bool = False,
    shake_highlight: bool = False,
    split_ratio: float = 0.5,
) -> Dict[str, Any]:
    return {
        "id": id,
        "name": name,
        "category": category,
        "description": description,
        "badge": badge,
        "accentColor": accent,
        "previewGradient": gradient,
        "layoutType": layout_type,
        "baseCaptionTemplate": base_caption,
        "captionStyle": {
            "fontFamily": font,
            "fontSize": font_size,
            "fontColor": font_color,
            "highlightColor": highlight,
            "strokeColor": stroke,
            "strokeWidth": stroke_w,
            "backgroundColor": bg_color,
            "position": position,
            "positionY": position_y,
            "animation": animation,
            "uppercase": uppercase,
            "wordBox": word_box,
            "wordBoxColor": word_box_color,
            "glow": glow,
            "emoji": emoji,
            "maxWordsPerLine": max_words,
        },
        "overlayElements": {
            "topHookBar": top_hook_bar,
            "topHookBg": top_hook_bg,
            "topHookTextColor": top_hook_text,
            "progressBar": progress_bar,
            "progressBarColor": progress_color or accent,
            "borderColor": border_color,
            "borderWidth": border_width,
            "vignette": vignette,
            "grayscale": grayscale,
            "letterbox": letterbox,
            "lowerThirdBar": lower_third_bar,
            "memeTopBar": meme_top_bar,
            "waveformBar": waveform_bar,
            "shakeHighlight": shake_highlight,
            "splitRatio": split_ratio,
        },
    }


VIRAL_TEMPLATES: List[Dict[str, Any]] = [
    # ------------------------------------------------------------------
    # TRENDING / VIRAL REELS & SHORTS (10 templates)
    # ------------------------------------------------------------------
    _tpl(
        "hormozi_pop", "Hormozi Bold Pop", "trending",
        "High-contrast uppercase captions with emerald active-word pill.",
        "single_focus", badge="POPULAR", accent="#00FF66",
        gradient="linear-gradient(160deg, #052e16 0%, #09090b 100%)",
        base_caption="hormozi", highlight="#00FF66", word_box=True,
        word_box_color="#00BF49", position_y=0.74, max_words=3,
    ),
    _tpl(
        "ali_abdaal_clean", "Ali Abdaal Clean Minimal", "trending",
        "Airy clean white sans captions with subtle soft pill backdrop.",
        "single_focus", badge="CLEAN", accent="#38BDF8",
        gradient="linear-gradient(160deg, #0c4a6e 0%, #0f172a 100%)",
        base_caption="minimal", font="TikTokSans-Regular", font_size=26,
        highlight="#FFFFFF", stroke=None, stroke_w=0, bg_color="#00000088",
        animation="fade", uppercase=False, position_y=0.80, max_words=5,
        progress_bar=False,
    ),
    _tpl(
        "iman_gadzhi_dark", "Iman Gadzhi Dark Cinematic", "trending",
        "Moody dark vignette with warm gold serif-feel emphasis words.",
        "single_focus", badge="LUXE", accent="#EAB308",
        gradient="linear-gradient(160deg, #27272a 0%, #09090b 100%)",
        base_caption="podcast", font_size=28, highlight="#FACC15",
        stroke_w=2, animation="fade", uppercase=False, vignette=True,
        position_y=0.78, max_words=4, progress_color="#EAB308",
    ),
    _tpl(
        "karaoke_word_glow", "Karaoke Word-by-Word", "trending",
        "Active word lights up smoothly in electric cyan as it is spoken.",
        "single_focus", accent="#22D3EE",
        gradient="linear-gradient(160deg, #164e63 0%, #09090b 100%)",
        base_caption="default", highlight="#22D3EE", animation="karaoke",
        glow=True, position_y=0.76, max_words=4,
    ),
    _tpl(
        "neon_kinetic", "Neon Glow Kinetic Text", "trending",
        "Vibrant magenta/cyan neon glow text built for viral hooks.",
        "single_focus", badge="GLOW", accent="#EC4899",
        gradient="linear-gradient(160deg, #500724 0%, #09090b 100%)",
        base_caption="neon", highlight="#F472B6", stroke="#701A75",
        stroke_w=3, animation="bounce", glow=True, position_y=0.72,
        max_words=3, border_color="#EC4899", border_width=4,
    ),
    _tpl(
        "boxed_captions", "Boxed Background Captions", "trending",
        "Solid high-readability black caption cards on every line.",
        "single_focus", accent="#F8FAFC",
        gradient="linear-gradient(160deg, #1e293b 0%, #020617 100%)",
        base_caption="minimal", font_size=28, highlight="#FDE047",
        stroke=None, stroke_w=0, bg_color="#000000D9", animation="slide",
        position_y=0.78, max_words=4,
    ),
    _tpl(
        "emoji_reactive", "Emoji-Reactive Captions", "trending",
        "Expressive punchy subtitles paired with keyword emojis.",
        "single_focus", badge="HOT", accent="#FB923C",
        gradient="linear-gradient(160deg, #431407 0%, #09090b 100%)",
        base_caption="default", highlight="#FB923C", emoji=True,
        animation="pop", position_y=0.74, max_words=3,
    ),
    _tpl(
        "podcast_gold", "Podcast Gold-Accent", "trending",
        "Refined studio look with gold active highlight and thin progress line.",
        "single_focus", accent="#F59E0B",
        gradient="linear-gradient(160deg, #451a03 0%, #09090b 100%)",
        base_caption="podcast", font_size=29, highlight="#FBBF24",
        stroke_w=3, vignette=True, position_y=0.77, max_words=4,
        progress_color="#F59E0B",
    ),
    _tpl(
        "mrbeast_fastcut", "Fast-Cut MrBeast Style", "trending",
        "Oversized yellow punch text with red pop highlight and heavy stroke.",
        "single_focus", badge="VIRAL", accent="#EF4444",
        gradient="linear-gradient(160deg, #7f1d1d 0%, #09090b 100%)",
        base_caption="mrbeast", font_size=36, font_color="#FFFF00",
        highlight="#FF2D2D", stroke_w=5, emoji=True, animation="bounce",
        position_y=0.70, max_words=2, progress_color="#EF4444",
    ),
    _tpl(
        "aesthetic_softblur", "Aesthetic Soft-Blur", "trending",
        "16:9 clip centered over soft blurred backdrop with clean subtitles.",
        "blurred_bg", accent="#C4B5FD",
        gradient="linear-gradient(160deg, #2e1065 0%, #0f172a 100%)",
        base_caption="minimal", font="TikTokSans-Regular", font_size=26,
        highlight="#DDD6FE", stroke_w=1, bg_color="#00000066",
        animation="fade", uppercase=False, position_y=0.82, max_words=5,
        progress_bar=False,
    ),

    # ------------------------------------------------------------------
    # GAMING CLIP STYLES (10 templates)
    # ------------------------------------------------------------------
    _tpl(
        "gaming_facecam_top", "Facecam Top + Gameplay (30/70)", "gaming",
        "Streamer facecam anchored on top 30% over crisp vertical gameplay.",
        "split_vertical", badge="META", accent="#22C55E",
        gradient="linear-gradient(160deg, #14532d 0%, #09090b 100%)",
        base_caption="hormozi", font_size=30, highlight="#4ADE80",
        position="center", position_y=0.66, split_ratio=0.30, max_words=3,
    ),
    _tpl(
        "gaming_facecam_pip", "Facecam Corner + Fullscreen", "gaming",
        "Fullscreen gameplay action with streamer facecam floating in corner.",
        "pip_facecam", badge="PRO", accent="#06B6D4",
        gradient="linear-gradient(160deg, #083344 0%, #09090b 100%)",
        base_caption="default", font_size=30, highlight="#22D3EE",
        position_y=0.80, max_words=3,
    ),
    _tpl(
        "gaming_killfeed_zoom", "Kill-Feed Zoom + Hype", "gaming",
        "Action-centered crop with red hype captions for clutch moments.",
        "single_focus", accent="#F43F5E",
        gradient="linear-gradient(160deg, #4c0519 0%, #09090b 100%)",
        base_caption="mrbeast", font_size=34, font_color="#FFFFFF",
        highlight="#FB7185", stroke_w=5, shake_highlight=True,
        position_y=0.72, max_words=2,
    ),
    _tpl(
        "gaming_rgb_border", "RGB Neon Gaming Frame", "gaming",
        "Glowing neon RGB frame with crisp bold esports captions.",
        "single_focus", badge="RGB", accent="#A855F7",
        gradient="linear-gradient(160deg, #3b0764 0%, #0f172a 100%)",
        base_caption="neon", highlight="#C084FC", glow=True,
        border_color="#A855F7", border_width=8, position_y=0.76, max_words=3,
    ),
    _tpl(
        "gaming_dual_screen", "Vertical Dual-Screen", "gaming",
        "Top reaction frame and bottom gameplay action split evenly 50/50.",
        "split_vertical", accent="#3B82F6",
        gradient="linear-gradient(160deg, #1e3a8a 0%, #09090b 100%)",
        base_caption="default", font_size=28, highlight="#60A5FA",
        position="center", position_y=0.50, split_ratio=0.50, max_words=3,
    ),
    _tpl(
        "gaming_rage_shake", "Streamer Rage / Highlight", "gaming",
        "High-energy crimson framing with bold oversized center pop words.",
        "single_focus", badge="HYPE", accent="#EF4444",
        gradient="linear-gradient(160deg, #7f1d1d 0%, #020617 100%)",
        base_caption="mrbeast", font_size=36, font_color="#FDE047",
        highlight="#EF4444", stroke_w=5, shake_highlight=True,
        border_color="#EF4444", border_width=6, position="center",
        position_y=0.60, max_words=2,
    ),
    _tpl(
        "gaming_minimal_esports", "Minimal Esports HUD", "gaming",
        "Clean competitive framing with slim lime progress bar and crisp text.",
        "single_focus", accent="#84CC16",
        gradient="linear-gradient(160deg, #1a2e05 0%, #09090b 100%)",
        base_caption="minimal", font_size=27, highlight="#A3E635",
        stroke_w=3, position_y=0.80, max_words=4, progress_color="#84CC16",
    ),
    _tpl(
        "gaming_meme_reaction", "Meme-Reaction Gaming Cut", "gaming",
        "Top reaction caption banner with punchy bottom gameplay subtitles.",
        "single_focus", accent="#FACC15",
        gradient="linear-gradient(160deg, #422006 0%, #09090b 100%)",
        base_caption="mrbeast", highlight="#FACC15", meme_top_bar=True,
        emoji=True, position_y=0.80, max_words=3,
    ),
    _tpl(
        "gaming_clean_crop", "Valorant / BGMI / GTA Clean", "gaming",
        "Full-bleed 9:16 crisp gameplay crop with zero clutter.",
        "blurred_bg", accent="#10B981",
        gradient="linear-gradient(160deg, #064e3b 0%, #09090b 100%)",
        base_caption="default", font_size=28, highlight="#34D399",
        position_y=0.82, max_words=3,
    ),
    _tpl(
        "gaming_arcade_center", "Subtitles-Center Arcade", "gaming",
        "Retro arcade neon glow subtitles centered straight on the action.",
        "single_focus", accent="#F97316",
        gradient="linear-gradient(160deg, #7c2d12 0%, #09090b 100%)",
        base_caption="neon", font_size=34, font_color="#FEF08A",
        highlight="#F97316", glow=True, position="center",
        position_y=0.52, max_words=2, border_color="#F97316", border_width=4,
    ),

    # ------------------------------------------------------------------
    # PODCAST & INTERVIEW STYLES (8 templates)
    # ------------------------------------------------------------------
    _tpl(
        "podcast_split_50_50", "2-Person Split Screen (50/50)", "podcast",
        "Host and guest stacked 50/50 vertically with centered subtitles.",
        "split_vertical", badge="POPULAR", accent="#F59E0B",
        gradient="linear-gradient(160deg, #292524 0%, #0c0a09 100%)",
        base_caption="podcast", font_size=28, highlight="#FBBF24",
        position="center", position_y=0.50, split_ratio=0.50, max_words=3,
    ),
    _tpl(
        "podcast_grid_3", "3-Person Grid Layout", "podcast",
        "Balanced 3-speaker panel layout for roundtable podcasts.",
        "grid", accent="#A78BFA",
        gradient="linear-gradient(160deg, #1e1b4b 0%, #09090b 100%)",
        base_caption="podcast", font_size=26, highlight="#C4B5FD",
        position_y=0.82, max_words=4,
    ),
    _tpl(
        "podcast_active_speaker", "Active Speaker Full-Frame", "podcast",
        "Auto-switches crisp 9:16 crop to whichever guest is speaking.",
        "single_focus", badge="AUTO", accent="#06d002",
        gradient="linear-gradient(160deg, #052e16 0%, #18181b 100%)",
        base_caption="podcast", font_size=30, highlight="#4ADE80",
        vignette=True, position_y=0.78, max_words=4,
    ),
    _tpl(
        "podcast_waveform_title", "Waveform + Bold Title", "podcast",
        "Top bold episode hook with audio waveform accent bar at bottom.",
        "single_focus", accent="#14B8A6",
        gradient="linear-gradient(160deg, #134e4a 0%, #09090b 100%)",
        base_caption="podcast", font_size=27, highlight="#2DD4BF",
        top_hook_bar=True, waveform_bar=True, position_y=0.74, max_words=4,
    ),
    _tpl(
        "podcast_dark_vignette", "Dark Studio Vignette", "podcast",
        "Rich studio edge vignette framing the speaker with calm captions.",
        "single_focus", accent="#E2E8F0",
        gradient="linear-gradient(160deg, #1f2937 0%, #030712 100%)",
        base_caption="minimal", font_size=27, highlight="#FFFFFF",
        stroke_w=2, vignette=True, uppercase=False, animation="fade",
        position_y=0.79, max_words=5, progress_bar=False,
    ),
    _tpl(
        "podcast_news_debate", "News / Debate Headline Bar", "podcast",
        "Bold top debate headline strip for intense studio back-and-forth.",
        "split_vertical", accent="#DC2626",
        gradient="linear-gradient(160deg, #450a0a 0%, #09090b 100%)",
        base_caption="default", font_size=28, highlight="#FDE047",
        top_hook_bar=True, top_hook_bg="#DC2626", split_ratio=0.50,
        position="center", position_y=0.52, max_words=3,
    ),
    _tpl(
        "podcast_quote_card", "Quote-Card Style", "podcast",
        "Editorial boxed frame highlighting quotable interview soundbites.",
        "blurred_bg", accent="#FDE68A",
        gradient="linear-gradient(160deg, #3f3f46 0%, #09090b 100%)",
        base_caption="minimal", font_size=28, highlight="#FDE68A",
        stroke_w=0, bg_color="#000000B3", border_color="#FDE68A",
        border_width=4, uppercase=False, position_y=0.76, max_words=5,
    ),
    _tpl(
        "podcast_doc_lowerthird", "Documentary Lower-Third", "podcast",
        "Refined documentary speaker bar with clean editorial subtitles.",
        "single_focus", accent="#94A3B8",
        gradient="linear-gradient(160deg, #1e293b 0%, #020617 100%)",
        base_caption="minimal", font_size=26, highlight="#F8FAFC",
        stroke_w=2, lower_third_bar=True, uppercase=False,
        animation="fade", position_y=0.80, max_words=5,
    ),

    # ------------------------------------------------------------------
    # EDUCATIONAL, BUSINESS & MOTIVATIONAL (8 templates)
    # ------------------------------------------------------------------
    _tpl(
        "edu_top_hook", "Top Hook + Video + Captions", "business",
        "Sticky high-retention hook headline above crisp vertical framing.",
        "single_focus", badge="PRO", accent="#0EA5E9",
        gradient="linear-gradient(160deg, #0c4a6e 0%, #020617 100%)",
        base_caption="hormozi", font_size=30, highlight="#38BDF8",
        top_hook_bar=True, top_hook_bg="#0F172AE6", position_y=0.78,
        max_words=3,
    ),
    _tpl(
        "edu_whiteboard_pip", "Whiteboard / Slide + PiP", "business",
        "Full presentation or board with presenter tucked cleanly in PiP.",
        "pip_facecam", accent="#6366F1",
        gradient="linear-gradient(160deg, #1e1b4b 0%, #0f172a 100%)",
        base_caption="minimal", font_size=26, highlight="#818CF8",
        bg_color="#000000B3", uppercase=False, position_y=0.82, max_words=5,
    ),
    _tpl(
        "edu_dark_motivational", "Dark Motivational B&W", "business",
        "Dramatic high-contrast black & white look with white/gold words.",
        "single_focus", badge="BOLD", accent="#F8FAFC",
        gradient="linear-gradient(160deg, #27272a 0%, #000000 100%)",
        base_caption="podcast", font_size=33, highlight="#FACC15",
        grayscale=True, vignette=True, stroke_w=4, position="center",
        position_y=0.62, max_words=3, progress_color="#FFFFFF",
    ),
    _tpl(
        "edu_finance_clean", "Finance / Chart Clean Frame", "business",
        "Crisp emerald-accented business frame ideal for charts and breakdowns.",
        "blurred_bg", accent="#10B981",
        gradient="linear-gradient(160deg, #064e3b 0%, #020617 100%)",
        base_caption="minimal", font_size=27, highlight="#34D399",
        border_color="#10B981", border_width=4, bg_color="#00000099",
        position_y=0.80, max_words=4,
    ),
    _tpl(
        "edu_expert_banner", "Expert Authority Banner", "business",
        "Lower-third authority strip highlighting speaker name and title.",
        "single_focus", accent="#2563EB",
        gradient="linear-gradient(160deg, #1e3a8a 0%, #020617 100%)",
        base_caption="minimal", font_size=27, highlight="#60A5FA",
        lower_third_bar=True, top_hook_bar=True, top_hook_bg="#1E3A8AE6",
        position_y=0.76, max_words=4,
    ),
    _tpl(
        "edu_listicle_steps", "Listicle Step-Counter", "business",
        "Structured explainer framing with bold top title and step progress bar.",
        "single_focus", accent="#F59E0B",
        gradient="linear-gradient(160deg, #78350f 0%, #09090b 100%)",
        base_caption="default", font_size=30, highlight="#FBBF24",
        top_hook_bar=True, top_hook_bg="#F59E0B", top_hook_text="#000000",
        progress_color="#F59E0B", position_y=0.78, max_words=3,
    ),
    _tpl(
        "edu_storytime_pastel", "Storytime Pastel Frame", "business",
        "Warm soft-bordered layout tailored for narrative and creator tips.",
        "blurred_bg", accent="#FDA4AF",
        gradient="linear-gradient(160deg, #4c0519 0%, #1e1b4b 100%)",
        base_caption="minimal", font_size=27, highlight="#FECDD3",
        border_color="#FDA4AF", border_width=6, uppercase=False,
        animation="fade", position_y=0.80, max_words=4,
    ),
    _tpl(
        "edu_split_broll", "Split B-Roll + Speaker", "business",
        "Visual context on top half paired with the speaker on the bottom.",
        "split_vertical", accent="#14B8A6",
        gradient="linear-gradient(160deg, #115e59 0%, #09090b 100%)",
        base_caption="default", font_size=28, highlight="#5EEAD4",
        split_ratio=0.45, position="center", position_y=0.50, max_words=3,
    ),

    # ------------------------------------------------------------------
    # REACTION & ENTERTAINMENT (6 templates)
    # ------------------------------------------------------------------
    _tpl(
        "react_top_bottom", "Top Reaction + Bottom Content", "reaction",
        "Reactor face stacked on top over the clip they are watching below.",
        "split_vertical", badge="POPULAR", accent="#EC4899",
        gradient="linear-gradient(160deg, #831843 0%, #09090b 100%)",
        base_caption="default", font_size=29, highlight="#F472B6",
        split_ratio=0.40, position="center", position_y=0.44, max_words=3,
    ),
    _tpl(
        "react_greenscreen", "Green-Screen Overlay Style", "reaction",
        "Content fills the backdrop while the commentator pops in PiP cutout.",
        "pip_facecam", accent="#22C55E",
        gradient="linear-gradient(160deg, #166534 0%, #09090b 100%)",
        base_caption="hormozi", font_size=30, highlight="#4ADE80",
        position_y=0.80, max_words=3,
    ),
    _tpl(
        "react_meme_topbar", "Meme Top-White-Bar Caption", "reaction",
        "Classic viral white top caption bar above bold centered video.",
        "blurred_bg", badge="MEME", accent="#FFFFFF",
        gradient="linear-gradient(160deg, #27272a 0%, #09090b 100%)",
        base_caption="minimal", font_size=28, highlight="#FDE047",
        meme_top_bar=True, position_y=0.82, max_words=4, progress_bar=False,
    ),
    _tpl(
        "react_breaking_bar", "News Breaking-Bar Style", "reaction",
        "High-urgency red breaking banner for drama, news, and hot takes.",
        "single_focus", accent="#DC2626",
        gradient="linear-gradient(160deg, #7f1d1d 0%, #09090b 100%)",
        base_caption="mrbeast", font_size=30, font_color="#FFFFFF",
        highlight="#FACC15", top_hook_bar=True, top_hook_bg="#DC2626",
        lower_third_bar=True, position_y=0.76, max_words=3,
    ),
    _tpl(
        "react_duet_side", "Duet Side-by-Side", "reaction",
        "Dual vertical panels showcasing both participants side by side.",
        "grid", accent="#06B6D4",
        gradient="linear-gradient(160deg, #155e75 0%, #09090b 100%)",
        base_caption="default", font_size=28, highlight="#22D3EE",
        position_y=0.78, max_words=3,
    ),
    _tpl(
        "react_cinema_letterbox", "Cinema Letterbox (16:9)", "reaction",
        "Crisp widescreen 16:9 inside blurred 9:16 canvas with film bars.",
        "blurred_bg", accent="#F59E0B",
        gradient="linear-gradient(160deg, #18181b 0%, #000000 100%)",
        base_caption="podcast", font_size=26, highlight="#FBBF24",
        letterbox=True, vignette=True, uppercase=False, animation="fade",
        position_y=0.82, max_words=5, progress_bar=False,
    ),
]

TEMPLATES_BY_ID: Dict[str, Dict[str, Any]] = {tpl["id"]: tpl for tpl in VIRAL_TEMPLATES}


def list_templates(category: Optional[str] = None) -> List[Dict[str, Any]]:
    if not category or category.strip().lower() == "all":
        return list(VIRAL_TEMPLATES)
    cat = category.strip().lower()
    return [tpl for tpl in VIRAL_TEMPLATES if tpl["category"] == cat]


def get_viral_template(template_id: Optional[str]) -> Optional[Dict[str, Any]]:
    if not template_id:
        return None
    return TEMPLATES_BY_ID.get(template_id.strip())
