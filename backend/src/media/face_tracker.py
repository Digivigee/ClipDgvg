"""
Intelligent Multi-Face Detection, Locked Character Tracking, Active Speaker
Detection (ASD), and FFmpeg Viral Template Compositor.

Uses the bundled OpenCV YuNet ONNX model (5 facial landmarks including mouth
corners) together with FFmpeg audio RMS Voice Activity Detection (VAD).
All failures degrade gracefully so clip generation never stalls or crashes.
"""

from __future__ import annotations

import json
import logging
import math
import os
import shutil
import subprocess
import tempfile
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

import cv2
import numpy as np

from .face_detection import open_haar_cascade, open_yunet_detector

logger = logging.getLogger(__name__)

DEFAULT_SCAN_DIR = Path(os.getenv("TEMP_DIR", "/tmp")) / "face_scans"
THUMB_SIZE = 160
AUDIO_SAMPLE_RATE = 16000


def get_scan_dir(scan_id: str, base_dir: Optional[Path] = None) -> Path:
    safe = "".join(ch for ch in str(scan_id) if ch.isalnum() or ch in ("-", "_"))
    if not safe or safe != scan_id:
        raise ValueError("Invalid scan_id")
    root = (base_dir or DEFAULT_SCAN_DIR).resolve()
    target = (root / safe).resolve()
    if root not in target.parents:
        raise ValueError("Invalid scan_id path")
    return target


def _load_scan_metadata(scan_id: str, base_dir: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    try:
        meta_path = get_scan_dir(scan_id, base_dir) / "faces.json"
        if meta_path.is_file():
            return json.loads(meta_path.read_text(encoding="utf-8"))
    except Exception:
        logger.warning("Could not load face scan metadata for %s", scan_id, exc_info=True)
    return None


def _detect_faces_landmarks(frame_bgr: np.ndarray) -> List[Tuple[float, ...]]:
    """Return list of (x, y, w, h, score, rex, rey, lex, ley, nx, ny, rmx, rmy, lmx, lmy)."""
    detector = open_yunet_detector()
    if detector is not None:
        try:
            rows = detector.detect(frame_bgr, landmarks=True)
            if rows:
                return rows
        except Exception:
            logger.debug("YuNet landmark detection failed; falling back to Haar", exc_info=True)
    try:
        gray = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2GRAY)
        haar = open_haar_cascade()
        rects = haar.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(36, 36))
        out: List[Tuple[float, ...]] = []
        for x, y, w, h in rects:
            out.append((
                float(x), float(y), float(w), float(h), 0.75,
                float(x + w * 0.35), float(y + h * 0.38),
                float(x + w * 0.65), float(y + h * 0.38),
                float(x + w * 0.50), float(y + h * 0.55),
                float(x + w * 0.38), float(y + h * 0.74),
                float(x + w * 0.62), float(y + h * 0.74),
            ))
        return out
    except Exception:
        return []


def _crop_histogram(frame_bgr: np.ndarray, x: float, y: float, w: float, h: float) -> np.ndarray:
    """Compute a normalized HSV appearance vector (face + torso hint) for clustering."""
    fh, fw = frame_bgr.shape[:2]
    x0, y0 = max(0, int(round(x))), max(0, int(round(y)))
    x1, y1 = min(fw, int(round(x + w))), min(fh, int(round(y + h)))
    if x1 - x0 < 8 or y1 - y0 < 8:
        return np.zeros(64, dtype=np.float32)

    face_crop = frame_bgr[y0:y1, x0:x1]
    hsv_face = cv2.cvtColor(face_crop, cv2.COLOR_BGR2HSV)
    hist_fh = cv2.calcHist([hsv_face], [0], None, [16], [0, 180]).flatten()
    hist_fs = cv2.calcHist([hsv_face], [1], None, [16], [0, 256]).flatten()

    # Sample clothing region directly below chin for stronger multi-person separation.
    ty0 = min(fh - 1, y1)
    ty1 = min(fh, int(round(y1 + h * 0.9)))
    tx0 = max(0, int(round(x0 - w * 0.25)))
    tx1 = min(fw, int(round(x1 + w * 0.25)))
    if ty1 - ty0 >= 8 and tx1 - tx0 >= 8:
        torso = frame_bgr[ty0:ty1, tx0:tx1]
        hsv_torso = cv2.cvtColor(torso, cv2.COLOR_BGR2HSV)
        hist_th = cv2.calcHist([hsv_torso], [0], None, [16], [0, 180]).flatten()
        hist_ts = cv2.calcHist([hsv_torso], [1], None, [16], [0, 256]).flatten()
    else:
        hist_th = np.zeros(16, dtype=np.float32)
        hist_ts = np.zeros(16, dtype=np.float32)

    vec = np.concatenate([hist_fh, hist_fs, hist_th * 1.1, hist_ts * 1.1]).astype(np.float32)
    norm = float(np.linalg.norm(vec))
    return vec / norm if norm > 1e-6 else vec


def _vec_cosine(a: Sequence[float], b: Sequence[float]) -> float:
    va = np.asarray(a, dtype=np.float32)
    vb = np.asarray(b, dtype=np.float32)
    if va.shape != vb.shape or va.size == 0:
        return 0.0
    na = float(np.linalg.norm(va))
    nb = float(np.linalg.norm(vb))
    if na < 1e-6 or nb < 1e-6:
        return 0.0
    return float(np.dot(va, vb) / (na * nb))


def _save_face_thumbnail(frame_bgr: np.ndarray, box: Tuple[float, ...], out_path: Path) -> None:
    fh, fw = frame_bgr.shape[:2]
    x, y, w, h = box[:4]
    pad_x = w * 0.35
    pad_top = h * 0.40
    pad_bot = h * 0.35
    cx = x + w / 2.0
    cy = y + h / 2.0
    side = max(w + pad_x * 2, h + pad_top + pad_bot)
    x0 = max(0, int(round(cx - side / 2.0)))
    y0 = max(0, int(round(cy - (h * 0.55 + pad_top - (side - h) * 0.05))))
    x1 = min(fw, int(round(x0 + side)))
    y1 = min(fh, int(round(y0 + side)))
    if x1 <= x0 or y1 <= y0:
        return
    crop = frame_bgr[y0:y1, x0:x1]
    resized = cv2.resize(crop, (THUMB_SIZE, THUMB_SIZE), interpolation=cv2.INTER_AREA)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out_path), resized, [int(cv2.IMWRITE_JPEG_QUALITY), 88])


def _resolve_stream_and_meta(source: str) -> Tuple[str, float, int, int]:
    """Resolve local path or YouTube/HTTP URL to a seekable input + (duration, width, height)."""
    if os.path.isfile(source):
        cap = cv2.VideoCapture(source)
        fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
        frames = cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0.0
        w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
        h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
        cap.release()
        duration = float(frames / fps) if fps > 0 and frames > 0 else 0.0
        if duration <= 0 or w <= 0 or h <= 0:
            probe = _ffprobe_info(source)
            duration = duration or probe[0]
            w = w or probe[1]
            h = h or probe[2]
        return source, duration, w, h

    # Remote URL (YouTube, Vimeo, etc.) -> resolve lightweight <=480p direct URL with yt-dlp.
    import sys
    cmd = [
        sys.executable, "-m", "yt_dlp",
        "--no-playlist",
        "--no-warnings",
        "-f",
        "best[height<=480][ext=mp4]/best[height<=480]/best",
        "-j",
        source,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=35, check=False)
    if proc.returncode != 0 or not proc.stdout.strip():
        raise RuntimeError(proc.stderr.strip()[:240] or "Could not inspect video URL")
    info = json.loads(proc.stdout.splitlines()[0])
    stream_url = str(info.get("url") or "").strip()
    if not stream_url:
        raise RuntimeError("No playable stream URL returned for face scan")
    duration = float(info.get("duration") or 0.0)
    w = int(info.get("width") or 640)
    h = int(info.get("height") or 360)
    return stream_url, duration, w, h


def _ffprobe_info(path: str) -> Tuple[float, int, int]:
    cmd = [
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height:format=duration",
        "-of", "json", path,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=20, check=False)
    if proc.returncode != 0:
        return 0.0, 0, 0
    try:
        data = json.loads(proc.stdout)
        dur = float((data.get("format") or {}).get("duration") or 0.0)
        streams = data.get("streams") or [{}]
        w = int(streams[0].get("width") or 0)
        h = int(streams[0].get("height") or 0)
        return dur, w, h
    except Exception:
        return 0.0, 0, 0


def _grab_frame_ffmpeg(media_src: str, ts_seconds: float, max_width: int = 854) -> Optional[np.ndarray]:
    cmd = [
        "ffmpeg", "-hide_banner", "-loglevel", "error",
        "-ss", f"{max(0.0, ts_seconds):.2f}",
        "-i", media_src,
        "-frames:v", "1",
        "-vf", f"scale='min({max_width},iw)':-2",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "pipe:1",
    ]
    proc = subprocess.run(cmd, capture_output=True, timeout=25, check=False)
    if proc.returncode != 0 or not proc.stdout:
        return None
    arr = np.frombuffer(proc.stdout, dtype=np.uint8)
    return cv2.imdecode(arr, cv2.IMREAD_COLOR)


def detect_faces_in_video(
    source: str,
    *,
    max_samples: int = 12,
    max_faces: int = 8,
    scan_id: Optional[str] = None,
    base_dir: Optional[Path] = None,
) -> Dict[str, Any]:
    """Scan evenly spaced keyframes, cluster unique characters, and save face thumbnails."""
    scan_id = scan_id or str(uuid.uuid4())
    scan_dir = get_scan_dir(scan_id, base_dir)
    scan_dir.mkdir(parents=True, exist_ok=True)

    media_src, duration, width, height = _resolve_stream_and_meta(source)
    if duration <= 1.0:
        timestamps = [0.5]
    else:
        n = max(4, min(max_samples, int(duration // 4) or 4))
        pad = min(2.0, duration * 0.05)
        span = max(0.5, duration - pad * 2)
        timestamps = [pad + (span * i / max(1, n - 1)) for i in range(n)]

    # Each cluster tracks member detections, mean descriptor, best frame+box, and frames seen.
    clusters: List[Dict[str, Any]] = []

    for frame_idx, ts in enumerate(timestamps):
        frame = _grab_frame_ffmpeg(media_src, ts)
        if frame is None or frame.size == 0:
            continue
        fh, fw = frame.shape[:2]
        detections = _detect_faces_landmarks(frame)
        # Filter tiny background faces (<3.5% frame height).
        valid = [d for d in detections if d[3] >= fh * 0.045 and d[4] >= 0.62]
        if not valid:
            continue

        # Sort biggest first so primary speakers establish clusters cleanly.
        valid.sort(key=lambda d: d[2] * d[3] * d[4], reverse=True)
        used_cluster_ids: set[int] = set()

        for det in valid[:6]:
            x, y, w, h, score = det[:5]
            vec = _crop_histogram(frame, x, y, w, h)
            cx_n = (x + w * 0.5) / fw
            cy_n = (y + h * 0.5) / fh
            sharpness = _face_sharpness(frame, x, y, w, h)
            quality = float(score) * float(w * h) * (0.5 + min(sharpness, 400.0) / 400.0)

            best_cid = -1
            best_sim = 0.0
            for cid, cl in enumerate(clusters):
                if cid in used_cluster_ids:
                    continue
                app_sim = _vec_cosine(vec, cl["vec"])
                dist = math.hypot(cx_n - cl["cx"], cy_n - cl["cy"])
                pos_bonus = max(0.0, 0.16 * (1.0 - dist / 0.35))
                total = app_sim + pos_bonus
                if app_sim >= 0.66 and total > best_sim:
                    best_sim = total
                    best_cid = cid

            if best_cid >= 0:
                cl = clusters[best_cid]
                used_cluster_ids.add(best_cid)
                n_prev = cl["count"]
                new_vec = (np.asarray(cl["vec"]) * n_prev + vec) / (n_prev + 1)
                nn = float(np.linalg.norm(new_vec))
                cl["vec"] = (new_vec / nn if nn > 1e-6 else new_vec).tolist()
                cl["cx"] = (cl["cx"] * n_prev + cx_n) / (n_prev + 1)
                cl["cy"] = (cl["cy"] * n_prev + cy_n) / (n_prev + 1)
                cl["count"] += 1
                cl["max_score"] = max(cl["max_score"], float(score))
                if quality > cl["best_quality"]:
                    cl["best_quality"] = quality
                    cl["best_frame"] = frame.copy()
                    cl["best_box"] = det
                    cl["best_box_norm"] = {
                        "x": round(x / fw, 4),
                        "y": round(y / fh, 4),
                        "w": round(w / fw, 4),
                        "h": round(h / fh, 4),
                    }
            else:
                new_cid = len(clusters)
                used_cluster_ids.add(new_cid)
                clusters.append({
                    "vec": vec.tolist(),
                    "cx": cx_n,
                    "cy": cy_n,
                    "count": 1,
                    "max_score": float(score),
                    "best_quality": quality,
                    "best_frame": frame.copy(),
                    "best_box": det,
                    "best_box_norm": {
                        "x": round(x / fw, 4),
                        "y": round(y / fh, 4),
                        "w": round(w / fw, 4),
                        "h": round(h / fh, 4),
                    },
                })

    # Prioritize recurring prominent characters, cap at max_faces.
    clusters.sort(key=lambda c: (c["count"], c["best_quality"]), reverse=True)
    kept = clusters[:max_faces]

    faces_public: List[Dict[str, Any]] = []
    faces_full: List[Dict[str, Any]] = []
    for idx, cl in enumerate(kept, start=1):
        face_id = f"person_{idx}"
        thumb_file = f"{face_id}.jpg"
        _save_face_thumbnail(cl["best_frame"], cl["best_box"], scan_dir / thumb_file)
        item = {
            "id": face_id,
            "label": f"Person {idx}",
            "thumbnail_url": f"/api/faces/{scan_id}/{thumb_file}",
            "appearances": int(cl["count"]),
            "confidence": round(float(cl["max_score"]), 3),
            "sample_box": cl["best_box_norm"],
        }
        faces_public.append(item)
        faces_full.append({**item, "signature": cl["vec"]})

    meta = {
        "scan_id": scan_id,
        "duration_seconds": round(duration, 2),
        "width": width,
        "height": height,
        "faces": faces_full,
    }
    (scan_dir / "faces.json").write_text(json.dumps(meta), encoding="utf-8")

    return {
        "scan_id": scan_id,
        "duration_seconds": round(duration, 2),
        "width": width,
        "height": height,
        "faces": faces_public,
    }


def _face_sharpness(frame_bgr: np.ndarray, x: float, y: float, w: float, h: float) -> float:
    fh, fw = frame_bgr.shape[:2]
    x0, y0 = max(0, int(round(x))), max(0, int(round(y)))
    x1, y1 = min(fw, int(round(x + w))), min(fh, int(round(y + h)))
    if x1 - x0 < 8 or y1 - y0 < 8:
        return 0.0
    gray = cv2.cvtColor(frame_bgr[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY)
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


# ----------------------------------------------------------------------
# Clip Tracking & Active Speaker Detection (Mode A: Locked, Mode B: ASD)
# ----------------------------------------------------------------------
def _extract_audio_vad(
    video_path: str, start_s: float, duration_s: float, sample_fps: float
) -> List[bool]:
    """Compute per-frame voice activity flags via adaptive audio RMS energy."""
    n_steps = max(1, int(math.ceil(duration_s * sample_fps)))
    cmd = [
        "ffmpeg", "-hide_banner", "-loglevel", "error",
        "-ss", f"{max(0.0, start_s):.3f}",
        "-t", f"{max(0.2, duration_s):.3f}",
        "-i", video_path,
        "-vn", "-ac", "1", "-ar", str(AUDIO_SAMPLE_RATE),
        "-f", "s16le", "pipe:1",
    ]
    proc = subprocess.run(cmd, capture_output=True, timeout=60, check=False)
    if proc.returncode != 0 or not proc.stdout:
        return [True] * n_steps
    samples = np.frombuffer(proc.stdout, dtype=np.int16).astype(np.float32) / 32768.0
    win = max(1, int(AUDIO_SAMPLE_RATE / sample_fps))
    rms_values: List[float] = []
    for i in range(n_steps):
        chunk = samples[i * win : (i + 1) * win]
        rms_values.append(float(np.sqrt(np.mean(chunk * chunk))) if chunk.size else 0.0)
    if not rms_values:
        return [True] * n_steps
    arr = np.asarray(rms_values, dtype=np.float32)
    noise_floor = float(np.percentile(arr, 20))
    peak = float(np.percentile(arr, 90))
    threshold = max(0.008, noise_floor * 2.2, peak * 0.22)
    return [bool(v >= threshold) for v in rms_values]


def _mouth_patch(frame_gray: np.ndarray, det: Tuple[float, ...]) -> Optional[np.ndarray]:
    """Extract normalized mouth-region patch using YuNet mouth corner landmarks."""
    fh, fw = frame_gray.shape[:2]
    x, y, w, h = det[:4]
    if len(det) >= 15:
        rex, rey, lex, ley, _, _, rmx, rmy, lmx, lmy = det[5:15]
        mcx = (rmx + lmx) * 0.5
        mcy = (rmy + lmy) * 0.5
        mw = max(abs(lmx - rmx) * 1.4, w * 0.42)
        mh = max(abs(mcy - (rey + ley) * 0.5) * 0.55, h * 0.26)
    else:
        mcx = x + w * 0.5
        mcy = y + h * 0.74
        mw = w * 0.46
        mh = h * 0.26
    x0 = max(0, int(round(mcx - mw * 0.5)))
    y0 = max(0, int(round(mcy - mh * 0.5)))
    x1 = min(fw, int(round(mcx + mw * 0.5)))
    y1 = min(fh, int(round(mcy + mh * 0.5)))
    if x1 - x0 < 6 or y1 - y0 < 6:
        return None
    patch = frame_gray[y0:y1, x0:x1]
    return cv2.resize(patch, (28, 18), interpolation=cv2.INTER_AREA).astype(np.float32)


def track_clip_faces_and_speaker(
    video_path: str,
    start_s: float = 0.0,
    end_s: Optional[float] = None,
    *,
    mode: str = "auto",
    scan_id: Optional[str] = None,
    selected_face_ids: Optional[Sequence[str]] = None,
    sample_fps: float = 4.0,
    debounce_s: float = 0.95,
) -> Dict[str, Any]:
    """Track selected face(s) or active speaker across [start_s, end_s]."""
    dur_total, src_w, src_h = _ffprobe_info(video_path)
    if end_s is None or end_s <= start_s:
        end_s = dur_total
    clip_dur = max(0.5, float(end_s - start_s))

    signatures: Dict[str, Dict[str, Any]] = {}
    if scan_id:
        meta = _load_scan_metadata(scan_id)
        if meta:
            for item in meta.get("faces") or []:
                signatures[item["id"]] = item

    selected_ids = [fid for fid in (selected_face_ids or []) if fid in signatures]
    if mode == "locked" and len(selected_ids) == 1:
        active_mode = "locked"
    elif len(selected_ids) > 1 or mode == "active_speaker":
        active_mode = "active_speaker"
    elif len(selected_ids) == 1:
        active_mode = "locked"
    else:
        active_mode = "auto"

    vad_flags = _extract_audio_vad(video_path, start_s, clip_dur, sample_fps)

    cap = cv2.VideoCapture(video_path)
    native_fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    step_frames = max(1, int(round(native_fps / sample_fps)))
    start_frame = int(round(max(0.0, start_s) * native_fps))
    end_frame = int(round(end_s * native_fps))
    cap.set(cv2.CAP_PROP_POS_FRAMES, start_frame)

    prev_mouths: Dict[str, np.ndarray] = {}
    last_boxes: Dict[str, Tuple[float, float]] = {
        fid: (
            signatures[fid]["sample_box"]["x"] + signatures[fid]["sample_box"]["w"] * 0.5,
            signatures[fid]["sample_box"]["y"] + signatures[fid]["sample_box"]["h"] * 0.5,
        )
        for fid in selected_ids
        if "sample_box" in signatures[fid]
    }
    raw_centers: List[Tuple[float, float, float, str]] = []  # (t, cx, cy, label)
    secondary_centers: List[Tuple[float, float]] = []

    current_speaker: Optional[str] = selected_ids[0] if selected_ids else None
    pending_speaker: Optional[str] = None
    pending_since = 0.0
    last_valid_cx, last_valid_cy = 0.5, 0.42
    last_valid_t = -10.0

    idx = start_frame
    step_i = 0
    while idx < end_frame:
        ok, frame = cap.read()
        if not ok or frame is None:
            break
        if (idx - start_frame) % step_frames != 0:
            idx += 1
            continue

        t_rel = (idx - start_frame) / native_fps
        fh, fw = frame.shape[:2]
        small_w = min(640, fw)
        scale = small_w / float(fw)
        small = cv2.resize(frame, (small_w, max(1, int(round(fh * scale)))), interpolation=cv2.INTER_AREA) if scale < 1.0 else frame
        sh, sw = small.shape[:2]
        gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
        dets = _detect_faces_landmarks(small)
        dets = [d for d in dets if d[3] >= sh * 0.045 and d[4] >= 0.55]

        speech_on = vad_flags[step_i] if step_i < len(vad_flags) else True
        step_i += 1

        # Match detections to known selected identities (or auto tracks).
        matched: Dict[str, Tuple[float, ...]] = {}
        used_det: set[int] = set()
        if selected_ids and dets:
            for fid in selected_ids:
                sig = signatures[fid].get("signature") or []
                best_j, best_score = -1, -1.0
                for j, d in enumerate(dets):
                    if j in used_det:
                        continue
                    vec = _crop_histogram(small, d[0], d[1], d[2], d[3])
                    sim = _vec_cosine(vec, sig)
                    dcx = (d[0] + d[2] * 0.5) / sw
                    dcy = (d[1] + d[3] * 0.5) / sh
                    if fid in last_boxes:
                        dist = math.hypot(dcx - last_boxes[fid][0], dcy - last_boxes[fid][1])
                        sim += max(0.0, 0.25 * (1.0 - dist / 0.35))
                    if sim > best_score and sim >= 0.48:
                        best_score = sim
                        best_j = j
                if best_j >= 0:
                    used_det.add(best_j)
                    matched[fid] = dets[best_j]
                    last_boxes[fid] = (
                        (dets[best_j][0] + dets[best_j][2] * 0.5) / sw,
                        (dets[best_j][1] + dets[best_j][3] * 0.5) / sh,
                    )
        elif dets:
            # Auto mode: track top 2 largest faces by horizontal order.
            ordered = sorted(dets, key=lambda d: d[2] * d[3], reverse=True)[:3]
            ordered.sort(key=lambda d: d[0])
            for k, d in enumerate(ordered, start=1):
                matched[f"auto_{k}"] = d

        # Determine active target center for this timestamp.
        layout_hint = "single"
        target_cx, target_cy = last_valid_cx, last_valid_cy

        if active_mode == "locked" and selected_ids:
            fid = selected_ids[0]
            det = matched.get(fid)
            if det is not None:
                target_cx = (det[0] + det[2] * 0.5) / sw
                target_cy = (det[1] + det[3] * 0.5) / sh
                last_valid_cx, last_valid_cy, last_valid_t = target_cx, target_cy, t_rel
            elif t_rel - last_valid_t > 2.5:
                target_cx, target_cy = 0.5, 0.45
        else:
            # Active Speaker Detection using mouth patch motion * audio VAD gate.
            scores: Dict[str, float] = {}
            for fid, det in matched.items():
                mp = _mouth_patch(gray, det)
                motion = 0.0
                if mp is not None and fid in prev_mouths:
                    diff = np.abs(mp - prev_mouths[fid])
                    motion = float(np.mean(diff))
                if mp is not None:
                    prev_mouths[fid] = mp
                scores[fid] = motion * (1.0 if speech_on else 0.12)

            if len(matched) >= 2:
                all_c = [((d[0] + d[2] * 0.5) / sw, (d[1] + d[3] * 0.5) / sh) for d in matched.values()]
                all_c.sort(key=lambda p: p[0])
                secondary_centers.append(all_c[1])

            if scores:
                top_id, top_score = max(scores.items(), key=lambda kv: kv[1])
                sorted_scores = sorted(scores.values(), reverse=True)
                # Simultaneous crosstalk detection -> wide/split layout hint.
                if speech_on and len(sorted_scores) >= 2 and sorted_scores[1] > max(1.8, sorted_scores[0] * 0.65):
                    layout_hint = "crosstalk"
                    target_cx = sum((d[0] + d[2] * 0.5) / sw for d in matched.values()) / len(matched)
                    target_cy = sum((d[1] + d[3] * 0.5) / sh for d in matched.values()) / len(matched)
                    last_valid_cx, last_valid_cy, last_valid_t = target_cx, target_cy, t_rel
                else:
                    if current_speaker not in matched:
                        current_speaker = top_id
                        pending_speaker = None
                    elif top_id != current_speaker and top_score > scores.get(current_speaker, 0.0) * 1.25 + 0.6:
                        if pending_speaker != top_id:
                            pending_speaker = top_id
                            pending_since = t_rel
                        elif (t_rel - pending_since) >= debounce_s:
                            current_speaker = top_id
                            pending_speaker = None
                    else:
                        pending_speaker = None

                    det = matched.get(current_speaker) or next(iter(matched.values()))
                    target_cx = (det[0] + det[2] * 0.5) / sw
                    target_cy = (det[1] + det[3] * 0.5) / sh
                    last_valid_cx, last_valid_cy, last_valid_t = target_cx, target_cy, t_rel
            elif t_rel - last_valid_t > 2.5:
                target_cx, target_cy = 0.5, 0.45

        raw_centers.append((round(t_rel, 3), float(target_cx), float(target_cy), layout_hint))
        idx += 1

    cap.release()

    # Exponential smoothing + deadzone to eliminate jitter.
    smoothed: List[Dict[str, Any]] = []
    sx, sy = 0.5, 0.42
    alpha = 0.28 if active_mode == "locked" else 0.34
    for i, (t_rel, cx, cy, hint) in enumerate(raw_centers):
        if i == 0:
            sx, sy = cx, cy
        else:
            if abs(cx - sx) > 0.018:
                sx = sx * (1.0 - alpha) + cx * alpha
            if abs(cy - sy) > 0.022:
                sy = sy * (1.0 - alpha) + cy * alpha
        smoothed.append({
            "t": t_rel,
            "cx": round(max(0.05, min(0.95, sx)), 4),
            "cy": round(max(0.08, min(0.92, sy)), 4),
            "layout": hint,
        })

    if not smoothed:
        smoothed = [{"t": 0.0, "cx": 0.5, "cy": 0.45, "layout": "single"}]

    mean_cx = sum(p["cx"] for p in smoothed) / len(smoothed)
    mean_cy = sum(p["cy"] for p in smoothed) / len(smoothed)
    sec_cx = sum(p[0] for p in secondary_centers) / len(secondary_centers) if secondary_centers else (0.75 if mean_cx < 0.5 else 0.25)
    sec_cy = sum(p[1] for p in secondary_centers) / len(secondary_centers) if secondary_centers else 0.42

    return {
        "mode": active_mode,
        "duration": round(clip_dur, 3),
        "source_width": src_w,
        "source_height": src_h,
        "mean_cx": round(mean_cx, 4),
        "mean_cy": round(mean_cy, 4),
        "secondary_cx": round(sec_cx, 4),
        "secondary_cy": round(sec_cy, 4),
        "points": smoothed,
        "has_secondary_face": bool(secondary_centers),
    }


# ----------------------------------------------------------------------
# FFmpeg Template + Tracking Overlay Compositor
# ----------------------------------------------------------------------
def _find_font_file() -> Optional[str]:
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
    ]
    for path in candidates:
        if os.path.isfile(path):
            return path
    return None


def _escape_drawtext(text: str) -> str:
    clean = (text or "").replace("\n", " ").strip()[:64]
    return (
        clean.replace("\\", "\\\\")
        .replace(":", "\\:")
        .replace("'", "\\'")
        .replace("%", "\\%")
    )


def _hex_to_ffmpeg(color: Optional[str], default: str = "0xFFFFFF") -> str:
    if not color:
        return default
    raw = color.strip().lstrip("#")
    if len(raw) == 6:
        return f"0x{raw}"
    if len(raw) == 8:
        rgb, aa = raw[:6], int(raw[6:8], 16) / 255.0
        return f"0x{rgb}@{aa:.2f}"
    return default


def _build_crop_x_expr(points: List[Dict[str, Any]], max_offset_expr: str) -> str:
    """Build a compact piecewise-linear FFmpeg crop x(t) expression (capped at 18 knots)."""
    if not points:
        return f"({max_offset_expr})/2"
    step = max(1, len(points) // 16)
    knots = points[::step]
    if knots[-1]["t"] != points[-1]["t"]:
        knots.append(points[-1])
    if len(knots) == 1:
        f = knots[0]["cx"]
        return f"clip(iw*{f:.3f}-ow/2,0,{max_offset_expr})"
    expr = f"{knots[-1]['cx']:.3f}"
    for i in range(len(knots) - 2, -1, -1):
        t0, x0 = float(knots[i]["t"]), float(knots[i]["cx"])
        t1, x1 = float(knots[i + 1]["t"]), float(knots[i + 1]["cx"])
        dt = max(0.05, t1 - t0)
        lerp = f"({x0:.3f}+({x1 - x0:.3f})*(t-{t0:.2f})/{dt:.2f})"
        expr = f"if(lt(t,{t1:.2f}),{lerp},{expr})"
    return f"clip(iw*({expr})-ow/2,0,{max_offset_expr})"


def _hex_to_ass(color: Optional[str], default: str = "&H00FFFFFF") -> str:
    """Convert #RRGGBB or #RRGGBBAA to ASS &HAABBGGRR."""
    if not color:
        return default
    raw = color.strip().lstrip("#")
    if len(raw) == 6:
        r, g, b = raw[0:2], raw[2:4], raw[4:6]
        return f"&H00{b}{g}{r}".upper()
    if len(raw) == 8:
        r, g, b, a = raw[0:2], raw[2:4], raw[4:6], int(raw[6:8], 16)
        ass_a = f"{255 - a:02X}"
        return f"&H{ass_a}{b}{g}{r}".upper()
    return default


def _ass_time(seconds: float) -> str:
    s = max(0.0, float(seconds))
    h = int(s // 3600)
    m = int((s % 3600) // 60)
    sec = s % 60
    return f"{h}:{m:02d}:{sec:05.2f}"


def write_template_ass_file(
    words: Sequence[Dict[str, Any]],
    *,
    template: Dict[str, Any],
    out_path: Path,
    out_w: int = 1080,
    out_h: int = 1920,
    clip_start: float = 0.0,
) -> Optional[Path]:
    """Generate a styled ASS karaoke subtitle file driven by template captionStyle."""
    if not words:
        return None
    cs = template.get("captionStyle") or {}
    font_name = "DejaVu Sans"
    font_size = max(40, int(round(float(cs.get("fontSize") or 30) * 2.15)))
    primary = _hex_to_ass(cs.get("fontColor"), "&H00FFFFFF")
    highlight = _hex_to_ass(cs.get("highlightColor"), "&H0000E0FF")
    stroke_col = _hex_to_ass(cs.get("strokeColor"), "&H00000000")
    stroke_w = max(0, int(cs.get("strokeWidth") or 0))
    bg_col = _hex_to_ass(cs.get("backgroundColor"), "&H80000000") if cs.get("backgroundColor") else "&H00000000"
    border_style = 3 if cs.get("backgroundColor") else 1
    uppercase = bool(cs.get("uppercase", False))
    max_words = max(2, min(6, int(cs.get("maxWordsPerLine") or 3)))
    pos_y = float(cs.get("positionY") or 0.78)
    margin_v = max(80, min(out_h - 160, int(round(out_h * (1.0 - pos_y)))))

    header = (
        "[Script Info]\n"
        "ScriptType: v4.00+\n"
        f"PlayResX: {out_w}\n"
        f"PlayResY: {out_h}\n"
        "WrapStyle: 0\n\n"
        "[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
        "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
        "Alignment, MarginL, MarginR, MarginV, Encoding\n"
        f"Style: Default,{font_name},{font_size},{primary},{highlight},{stroke_col if border_style == 1 else bg_col},{bg_col},"
        f"-1,0,0,0,100,100,0,0,{border_style},{max(2, stroke_w) if border_style == 1 else 12},1,2,60,60,{margin_v},1\n\n"
        "[Events]\n"
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
    )

    events: List[str] = []
    # Group words into short punchy lines.
    normalized: List[Tuple[float, float, str]] = []
    for w in words:
        txt = str(w.get("word") or w.get("text") or "").strip()
        if not txt:
            continue
        ws = max(0.0, float(w.get("start") or 0.0) - clip_start)
        we = max(ws + 0.08, float(w.get("end") or ws + 0.25) - clip_start)
        if uppercase:
            txt = txt.upper()
        txt = txt.replace("{", "").replace("}", "").replace("\\", "")
        normalized.append((ws, we, txt))
    if not normalized:
        return None

    for i in range(0, len(normalized), max_words):
        chunk = normalized[i : i + max_words]
        line_start = chunk[0][0]
        line_end = chunk[-1][1]
        # Highlight active word inside the chunk with karaoke color change.
        for active_idx, (ws, we, _) in enumerate(chunk):
            parts = []
            for j, (_, _, word_txt) in enumerate(chunk):
                if j == active_idx:
                    parts.append(f"{{\\c{highlight}\\fscx108\\fscy108}}{word_txt}{{\\c{primary}\\fscx100\\fscy100}}")
                else:
                    parts.append(word_txt)
            seg_end = chunk[active_idx + 1][0] if active_idx + 1 < len(chunk) else line_end
            if seg_end <= ws:
                seg_end = we
            events.append(f"Dialogue: 0,{_ass_time(ws)},{_ass_time(seg_end)},Default,,0,0,0,,{' '.join(parts)}")
        _ = line_start

    out_path.write_text(header + "\n".join(events) + "\n", encoding="utf-8")
    return out_path


def apply_viral_template_and_tracking(
    input_clip_path: Path,
    output_clip_path: Path,
    *,
    template: Dict[str, Any],
    tracking_plan: Optional[Dict[str, Any]] = None,
    hook_title: Optional[str] = None,
    subtitle_words: Optional[Sequence[Dict[str, Any]]] = None,
    clip_start: float = 0.0,
    out_w: int = 1080,
    out_h: int = 1920,
) -> bool:
    """Apply template layout, tracked crop trajectory, overlays, and ASS captions via FFmpeg.

    Returns True on success, False if the caller should keep the original clip untouched.
    """
    dur, src_w, src_h = _ffprobe_info(str(input_clip_path))
    if dur <= 0.1 or src_w <= 0 or src_h <= 0:
        return False

    layout = template.get("layoutType", "single_focus")
    ov = template.get("overlayElements") or {}
    points = (tracking_plan or {}).get("points") or []
    cx1 = float((tracking_plan or {}).get("mean_cx", 0.5))
    cx2 = float((tracking_plan or {}).get("secondary_cx", 0.75 if cx1 < 0.5 else 0.25))
    ratio = float(ov.get("splitRatio", 0.5))
    ratio = max(0.25, min(0.65, ratio))

    filter_parts: List[str] = []

    if layout == "blurred_bg":
        filter_parts.append(
            f"[0:v]split=2[bg][fg];"
            f"[bg]scale={out_w}:{out_h}:force_original_aspect_ratio=increase,"
            f"crop={out_w}:{out_h},gblur=sigma=24,eq=brightness=-0.12[bg2];"
            f"[fg]scale={out_w}:{out_h}:force_original_aspect_ratio=decrease[fg2];"
            f"[bg2][fg2]overlay=(W-w)/2:(H-h)/2[vbase]"
        )
    elif layout == "split_vertical" and src_w >= src_h:
        top_h = int(round(out_h * ratio / 2)) * 2
        bot_h = out_h - top_h
        filter_parts.append(
            f"[0:v]split=2[t_in][b_in];"
            f"[t_in]scale={out_w}:{top_h}:force_original_aspect_ratio=increase,"
            f"crop={out_w}:{top_h}:clip(iw*{cx1:.3f}-ow/2,0,iw-ow):(ih-oh)/3[top];"
            f"[b_in]scale={out_w}:{bot_h}:force_original_aspect_ratio=increase,"
            f"crop={out_w}:{bot_h}:clip(iw*{cx2:.3f}-ow/2,0,iw-ow):(ih-oh)/2[bot];"
            f"[top][bot]vstack=inputs=2[vbase]"
        )
    elif layout == "pip_facecam" and src_w >= src_h:
        pip_w = int(round(out_w * 0.36 / 2)) * 2
        pip_h = int(round(pip_w * 0.78 / 2)) * 2
        filter_parts.append(
            f"[0:v]split=2[main_in][pip_in];"
            f"[main_in]scale={out_w}:{out_h}:force_original_aspect_ratio=increase,"
            f"crop={out_w}:{out_h}[main];"
            f"[pip_in]scale={pip_w}:{pip_h}:force_original_aspect_ratio=increase,"
            f"crop={pip_w}:{pip_h}:clip(iw*{cx1:.3f}-ow/2,0,iw-ow):(ih-oh)/3,"
            f"drawbox=x=0:y=0:w=iw:h=ih:color=white@0.85:t=5[pip];"
            f"[main][pip]overlay=W-w-36:96[vbase]"
        )
    elif layout == "grid" and src_w >= src_h:
        half_w = out_w // 2
        filter_parts.append(
            f"[0:v]split=2[l_in][r_in];"
            f"[l_in]scale={half_w}:{out_h}:force_original_aspect_ratio=increase,"
            f"crop={half_w}:{out_h}:clip(iw*{cx1:.3f}-ow/2,0,iw-ow):(ih-oh)/3[left];"
            f"[r_in]scale={half_w}:{out_h}:force_original_aspect_ratio=increase,"
            f"crop={half_w}:{out_h}:clip(iw*{cx2:.3f}-ow/2,0,iw-ow):(ih-oh)/3[right];"
            f"[left][right]hstack=inputs=2[vbase]"
        )
    else:
        if src_w / float(src_h) > (out_w / float(out_h)) + 0.08:
            crop_x = _build_crop_x_expr(points, "iw-ow")
            filter_parts.append(
                f"[0:v]scale=-2:{out_h},crop={out_w}:{out_h}:x='{crop_x}':y=0[vbase]"
            )
        else:
            filter_parts.append(
                f"[0:v]scale={out_w}:{out_h}:force_original_aspect_ratio=increase,"
                f"crop={out_w}:{out_h}[vbase]"
            )

    post_ops: List[str] = []
    if ov.get("grayscale"):
        post_ops.append("hue=s=0,eq=contrast=1.22:brightness=-0.03")
    if ov.get("vignette"):
        post_ops.append("vignette=PI/4")
    if ov.get("letterbox"):
        bar_h = int(out_h * 0.14)
        post_ops.append(f"drawbox=x=0:y=0:w=iw:h={bar_h}:color=black:t=fill")
        post_ops.append(f"drawbox=x=0:y=ih-{bar_h}:w=iw:h={bar_h}:color=black:t=fill")
    if ov.get("borderWidth") and int(ov["borderWidth"]) > 0:
        bw = min(20, int(ov["borderWidth"]))
        bc = _hex_to_ffmpeg(ov.get("borderColor"), "0x06d002")
        post_ops.append(f"drawbox=x=0:y=0:w=iw:h=ih:color={bc}:t={bw}")
    if ov.get("lowerThirdBar"):
        ac = _hex_to_ffmpeg(template.get("accentColor"), "0x06d002")
        post_ops.append(f"drawbox=x=48:y=ih-320:w=iw-96:h=10:color={ac}:t=fill")
        post_ops.append("drawbox=x=48:y=ih-310:w=iw-96:h=92:color=black@0.65:t=fill")
    if ov.get("memeTopBar"):
        post_ops.append("drawbox=x=0:y=0:w=iw:h=210:color=white:t=fill")
        font_file = _find_font_file()
        if font_file and hook_title:
            safe_txt = _escape_drawtext(hook_title)
            post_ops.append(
                f"drawtext=fontfile='{font_file}':text='{safe_txt}':"
                f"fontcolor=black:fontsize=46:x=(w-text_w)/2:y=(210-text_h)/2"
            )
    elif ov.get("topHookBar"):
        hbg = _hex_to_ffmpeg(ov.get("topHookBg"), "0x000000CC")
        htxt = _hex_to_ffmpeg(ov.get("topHookTextColor"), "0xFFFFFF")
        post_ops.append(f"drawbox=x=0:y=0:w=iw:h=170:color={hbg}:t=fill")
        font_file = _find_font_file()
        if font_file and hook_title:
            safe_txt = _escape_drawtext(hook_title)
            post_ops.append(
                f"drawtext=fontfile='{font_file}':text='{safe_txt}':"
                f"fontcolor={htxt}:fontsize=44:x=(w-text_w)/2:y=(170-text_h)/2"
            )
    if ov.get("progressBar"):
        pc = _hex_to_ffmpeg(ov.get("progressBarColor"), "0x06d002")
        post_ops.append(
            f"drawbox=x=0:y=ih-14:w='iw*min(1,t/{max(0.5, dur):.2f})':h=14:color={pc}:t=fill"
        )

    ass_tmp: Optional[Path] = None
    if subtitle_words:
        ass_tmp = output_clip_path.with_suffix(".tpl.ass")
        if write_template_ass_file(
            subtitle_words,
            template=template,
            out_path=ass_tmp,
            out_w=out_w,
            out_h=out_h,
            clip_start=clip_start,
        ):
            esc_ass = str(ass_tmp).replace("\\", "\\\\").replace(":", "\\:").replace("'", "\\'")
            post_ops.append(f"ass='{esc_ass}'")
        else:
            ass_tmp = None

    post_chain = ",".join(post_ops) if post_ops else "null"
    filter_complex = f"{';'.join(filter_parts)};[vbase]{post_chain}[vout]"

    tmp_out = output_clip_path.with_suffix(".tpl.mp4")
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(input_clip_path),
        "-filter_complex", filter_complex,
        "-map", "[vout]",
        "-map", "0:a?",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "22",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k",
        "-movflags", "+faststart",
        str(tmp_out),
    ]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=300, check=False)
        if proc.returncode != 0 or not tmp_out.is_file() or tmp_out.stat().st_size == 0:
            logger.warning("Template overlay pass failed for %s: %s", template.get("id"), proc.stderr[:240])
            if tmp_out.exists():
                tmp_out.unlink(missing_ok=True)
            return False
        shutil.move(str(tmp_out), str(output_clip_path))
        return True
    finally:
        if ass_tmp and ass_tmp.exists():
            ass_tmp.unlink(missing_ok=True)
