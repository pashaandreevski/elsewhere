# /// script
# requires-python = ">=3.10"
# dependencies = [
#   "google-genai>=3.5.0",
#   "pillow>=10.0.0",
#   "imageio-ffmpeg>=0.5.1",
# ]
# ///
"""Generate all visual, video, and music assets from assets/asset-list.csv.

Copied from Bootcamp/gta-missions/game-kit/tools/ and adapted for the trailer kit:
music prompts are framed as trailer cues and trimmed to the length in the `size`
column; video transcodes start at CRF 18 to keep quality for the final edit.

Models (current Interactions API via google-genai >= 3.5.0):
  - Images: gemini-nano-banana-2.1 (with reference image editing & aspect ratios)
  - Video:  gemini-omni-1.2-flash (with Files API reference images + H.264 < 8 MB)
  - Music:  lyria-3.5 (converted to compact Ogg Vorbis for offline playback)

Usage:
  uv run tools/generate_assets.py --type image --priority P0 --force
  uv run tools/generate_assets.py --type image --priority P1 --force
  uv run tools/generate_assets.py --type image --priority P2 --force
  uv run tools/generate_assets.py --type video
  uv run tools/generate_assets.py --type music --force
  uv run tools/generate_assets.py --only bg_title,char_ivanna_skeptical --force
"""
import argparse
import base64
import csv
import io
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from PIL import Image

KIT = Path(__file__).resolve().parent.parent
ASSET_CSV = KIT / "assets" / "asset-list.csv"

IMAGE_MODEL = "gemini-nano-banana-2.1"
VIDEO_MODEL = "gemini-omni-1.2-flash"
MUSIC_MODEL = "lyria-3.5"

MAX_VIDEO_BYTES = 7_800_000  # Keep every MP4 strictly under 8 MB


def load_env():
    env_file = KIT / ".env"
    if not env_file.exists():
        return
    for raw in env_file.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        val = v.strip().strip('"').strip("'")
        if val:
            os.environ.setdefault(k.strip(), val)


def get_ffmpeg():
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def parse_aspect_ratio(size_str: str) -> str:
    s = size_str or ""
    m = re.search(r"\((\d+:\d+)\)", s)
    if m:
        ar = m.group(1)
        if ar == "5:7":
            return "2:3"
        return ar
    if "1920x1080" in s:
        return "16:9"
    if "2400x1600" in s:
        return "3:2"
    if "864x1152" in s:
        return "3:4"
    if "512x512" in s:
        return "1:1"
    if "600x840" in s:
        return "2:3"
    return "16:9"


def parse_duration(size_str: str) -> str:
    m = re.search(r"(\d+)\s*s", size_str or "")
    if m:
        sec = max(3, min(15, int(m.group(1))))
        return f"{sec}s"
    return "6s"


def extract_bytes_from_media(obj) -> bytes | None:
    if obj is None:
        return None
    data = getattr(obj, "data", None)
    if not data:
        return None
    if isinstance(data, bytes):
        return data
    return base64.b64decode(data)


def generate_image_row(client, row: dict, out_path: Path, model: str = IMAGE_MODEL):
    ar = parse_aspect_ratio(row.get("size", ""))
    prompt = row["prompt"].strip()
    ref_rel = (row.get("reference") or "").strip()

    input_parts = []
    if ref_rel:
        ref_path = KIT / ref_rel
        if ref_path.exists():
            mime = "image/png" if ref_path.suffix.lower() == ".png" else "image/jpeg"
            b64 = base64.b64encode(ref_path.read_bytes()).decode("utf-8")
            input_parts.append({"type": "image", "data": b64, "mime_type": mime})
    input_parts.append({"type": "text", "text": prompt})

    image_size = "1K"
    if ar in ("16:9", "3:2"):
        image_size = "2K"

    interaction = client.interactions.create(
        model=model,
        input=input_parts if len(input_parts) > 1 else prompt,
        response_format={
            "type": "image",
            "aspect_ratio": ar,
            "image_size": image_size,
        },
    )

    raw_bytes = extract_bytes_from_media(getattr(interaction, "output_image", None))
    if not raw_bytes:
        # Fallback scan through steps
        for step in getattr(interaction, "steps", None) or []:
            for c in getattr(step, "content", None) or []:
                if getattr(c, "type", None) == "image":
                    raw_bytes = extract_bytes_from_media(c)
                    if raw_bytes:
                        break
            if raw_bytes:
                break
    if not raw_bytes:
        raise RuntimeError(f"No image bytes returned for {row['id']}")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    img = Image.open(io.BytesIO(raw_bytes))
    if out_path.suffix.lower() in (".jpg", ".jpeg"):
        img = img.convert("RGB")
        # Normalize large images cleanly to target web-friendly size
        if ar == "3:4" and img.width > 960:
            img.thumbnail((960, 1280), Image.Resampling.LANCZOS)
        elif ar in ("16:9", "3:2") and img.width > 1920:
            img.thumbnail((1920, 1280), Image.Resampling.LANCZOS)
        img.save(out_path, format="JPEG", quality=90, optimize=True)
    else:
        if ar == "1:1" and img.width > 512:
            img.thumbnail((512, 512), Image.Resampling.LANCZOS)
        elif ar == "2:3" and img.width > 640:
            img.thumbnail((640, 960), Image.Resampling.LANCZOS)
        img.save(out_path, format="PNG", optimize=True)
    return f"{img.width}x{img.height} ({out_path.stat().st_size // 1024} KB)"


def compress_video_under_8mb(src_mp4: Path, dst_mp4: Path):
    ffmpeg = get_ffmpeg()
    dst_mp4.parent.mkdir(parents=True, exist_ok=True)
    if src_mp4.stat().st_size <= MAX_VIDEO_BYTES and not ffmpeg:
        shutil.copy2(src_mp4, dst_mp4)
        return
    if not ffmpeg:
        shutil.copy2(src_mp4, dst_mp4)
        return
    # Always transcode to browser-universal H.264 + AAC + faststart under 8 MB
    for crf in ("18", "24", "28"):
        cmd = [
            ffmpeg, "-y", "-i", str(src_mp4),
            "-c:v", "libx264", "-preset", "fast", "-crf", crf,
            "-pix_fmt", "yuv420p", "-movflags", "+faststart",
            "-vf", "scale='min(1280,iw)':-2",
            "-c:a", "aac", "-b:a", "96k",
            str(dst_mp4),
        ]
        r = subprocess.run(cmd, capture_output=True)
        if r.returncode == 0 and dst_mp4.exists() and dst_mp4.stat().st_size <= MAX_VIDEO_BYTES:
            return
    if not dst_mp4.exists():
        shutil.copy2(src_mp4, dst_mp4)


def generate_video_row(client, row: dict, out_path: Path, model: str = VIDEO_MODEL):
    duration = parse_duration(row.get("size", ""))
    prompt = row["prompt"].strip()
    ref_rel = (row.get("reference") or "").strip()

    input_parts = []
    if ref_rel:
        ref_path = KIT / ref_rel
        if ref_path.exists():
            uploaded = client.files.upload(file=str(ref_path))
            # Poll until ACTIVE
            deadline = time.monotonic() + 90
            while getattr(uploaded, "state", None) and str(uploaded.state).upper().endswith("PROCESSING"):
                if time.monotonic() > deadline:
                    break
                time.sleep(2)
                uploaded = client.files.get(name=uploaded.name)
            uri = getattr(uploaded, "uri", None)
            mime = getattr(uploaded, "mime_type", None) or "image/jpeg"
            if uri:
                input_parts.append({"type": "image", "uri": uri, "mime_type": mime})
                prompt = f"{prompt} Use this image as a style and environment reference."

    input_parts.append({"type": "text", "text": prompt})

    interaction = client.interactions.create(
        model=model,
        input=input_parts,
        response_format={
            "type": "video",
            "delivery": "uri",
            "aspect_ratio": "16:9",
            "resolution": "720p",
            "duration": duration,
        },
    )

    out_vid = getattr(interaction, "output_video", None)
    vid_uri = getattr(out_vid, "uri", None) if out_vid else None
    if not vid_uri:
        raise RuntimeError(f"No video URI returned for {row['id']}")

    video_bytes = client.files.download(file=vid_uri)
    with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as tmp:
        tmp_path = Path(tmp.name)
        tmp.write(video_bytes)
    try:
        compress_video_under_8mb(tmp_path, out_path)
    finally:
        tmp_path.unlink(missing_ok=True)
    return f"{duration} ({out_path.stat().st_size / (1024 * 1024):.2f} MB)"


def generate_music_row(client, row: dict, out_path: Path, model: str = MUSIC_MODEL):
    prompt = row["prompt"].strip()
    size_hint = row.get("size", "")
    if "4s" in size_hint:
        prompt = f"Short 4-second audio logo sting, strictly no vocals: {prompt}"
    else:
        prompt = f"Seamless ambient focus instrumental loop, strictly no vocals, no singing: {prompt}"

    interaction = client.interactions.create(
        model=model,
        input=prompt,
    )
    out_audio = getattr(interaction, "output_audio", None)
    raw_bytes = extract_bytes_from_media(out_audio)
    mime = getattr(out_audio, "mime_type", "audio/mp3") if out_audio else "audio/mp3"
    if not raw_bytes:
        for step in getattr(interaction, "steps", None) or []:
            for c in getattr(step, "content", None) or []:
                if getattr(c, "type", None) == "audio":
                    raw_bytes = extract_bytes_from_media(c)
                    mime = getattr(c, "mime_type", mime)
                    if raw_bytes:
                        break
            if raw_bytes:
                break
    if not raw_bytes:
        raise RuntimeError(f"No audio bytes returned for {row['id']}")

    ext = ".wav" if "wav" in (mime or "").lower() else ".mp3"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg = get_ffmpeg()
    with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
        tmp_path = Path(tmp.name)
        tmp.write(raw_bytes)
    try:
        if ffmpeg and out_path.suffix.lower() == ".ogg":
            cmd = [ffmpeg, "-y", "-i", str(tmp_path)]
            # Trim sting cleanly to ~5s if model returned full track
            if "4s" in size_hint:
                cmd += ["-t", "5", "-af", "afade=t=out:st=4.2:d=0.8"]
            else:
                m = re.search(r"(\d+)\s*s", size_hint)
                secs = int(m.group(1)) + 5 if m else 65
                cmd += ["-t", str(secs), "-af", f"afade=t=in:st=0:d=0.4,afade=t=out:st={secs - 1.5}:d=1.5"]
            cmd += ["-c:a", "libvorbis", "-q:a", "5", str(out_path)]
            r = subprocess.run(cmd, capture_output=True)
            if r.returncode != 0:
                raise RuntimeError(f"ffmpeg failed converting {row['id']}: {r.stderr.decode('utf-8', 'replace')[-200:]}")
        else:
            shutil.copy2(tmp_path, out_path)
    finally:
        tmp_path.unlink(missing_ok=True)
    return f"{out_path.stat().st_size // 1024} KB (from {mime})"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--type", dest="asset_type", choices=["all", "image", "video", "music", "copy"], default="all")
    parser.add_argument("--priority", default="", help="Filter by priority (P0, P1, P2)")
    parser.add_argument("--only", default="", help="Comma-separated asset ids")
    parser.add_argument("--force", action="store_true", help="Overwrite existing files")
    parser.add_argument("--workers", type=int, default=4, help="Parallel generation workers")
    parser.add_argument("--candidates", type=int, default=1, help="Generate N candidates to scratch/ for style lock")
    parser.add_argument("--out-dir", default="", help="Optional alternate output dir (for style-lock candidates)")
    args = parser.parse_args()

    load_env()
    only = {x.strip() for x in args.only.split(",") if x.strip()}
    rows = []
    with ASSET_CSV.open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if args.priority and row["priority"] != args.priority:
                continue
            if only and row["id"] not in only:
                continue
            if args.asset_type == "copy" and row["tool"] != "copy":
                continue
            if args.asset_type == "image" and row["tool"] != "gemini-image":
                continue
            if args.asset_type == "video" and row["type"] != "video":
                continue
            if args.asset_type == "music" and row["type"] != "music":
                continue
            rows.append(row)

    # Always process tool=copy rows first if included
    for row in rows:
        if row["tool"] != "copy":
            continue
        dst = KIT / row["file"]
        src = KIT / row["reference"]
        if dst.exists() and not args.force:
            continue
        if src.exists():
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
            print(f"[copy] {row['id']} -> {row['file']}")

    if args.asset_type == "copy":
        return

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        sys.exit("GEMINI_API_KEY is missing in .env.")

    from google import genai
    from google.genai import types

    timeout_ms = 600_000 if args.asset_type in ("video", "all") else 180_000
    client = genai.Client(api_key=api_key, http_options=types.HttpOptions(api_version="v1beta", timeout=timeout_ms))

    gen_rows = [r for r in rows if r["tool"] != "copy" and r["type"] in ("image", "video", "music")]
    tasks = []
    for r in gen_rows:
        if args.candidates > 1 and args.out_dir:
            base_dir = Path(args.out_dir)
            ext = Path(r["file"]).suffix
            for c in range(1, args.candidates + 1):
                dst = base_dir / f"{r['id']}_cand{c}{ext}"
                if args.force or not dst.exists():
                    tasks.append((r, dst))
        else:
            dst = KIT / r["file"]
            if args.force or not dst.exists():
                tasks.append((r, dst))

    print(f"Tasks queued: {len(tasks)} (type={args.asset_type}, priority={args.priority or 'all'}, workers={args.workers})")
    if not tasks:
        print("Nothing to generate (all files exist; pass --force to overwrite).")
        return

    def run_one(row, dst):
        t0 = time.monotonic()
        if row["type"] == "image":
            info = generate_image_row(client, row, dst)
        elif row["type"] == "video":
            info = generate_video_row(client, row, dst)
        elif row["type"] == "music":
            info = generate_music_row(client, row, dst)
        else:
            return row["id"], "skipped"
        dt = time.monotonic() - t0
        return row["id"], f"{info} in {dt:.1f}s -> {dst}"

    failures = []
    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        futs = {pool.submit(run_one, r, dst): (r, dst) for r, dst in tasks}
        for fut in as_completed(futs):
            r, dst = futs[fut]
            try:
                aid, info = fut.result()
                print(f"[OK] {aid}: {info}", flush=True)
            except Exception as err:
                msg = str(err)[:300]
                failures.append((r["id"], msg))
                print(f"[FAIL] {r['id']}: {msg}", file=sys.stderr, flush=True)

    print(f"\nFinished: {len(tasks) - len(failures)}/{len(tasks)} succeeded, {len(failures)} failed.")
    if failures:
        for aid, msg in failures:
            print(f"  - {aid}: {msg}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
