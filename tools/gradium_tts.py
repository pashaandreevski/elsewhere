"""Synthesize game voice lines with Gradium text-to-speech.

Reads voices/voice-lines-*.csv (id, speaker, text, file) and voices/voice-ids.json,
and writes one audio file per line to the path in the "file" column.

    python tools/gradium_tts.py --dry-run          # count lines, characters, credits; no key needed
    python tools/gradium_tts.py                    # synthesize everything that is missing
    python tools/gradium_tts.py voices/voice-lines-m1.csv
    python tools/gradium_tts.py --speaker ivanna --force   # redo one character after a voice swap

Output is Ogg Opus (.ogg) straight from the API, so ffmpeg is not needed.
Use --format wav for WAV files (same name, .wav extension).

Rules: existing files are skipped unless --force; a failed line is never retried
automatically (each call costs 1 credit per character). Failures are written to
voices/tts-failures.csv and the script exits with code 1.
"""
import argparse
import csv
import json
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from _gradium import KIT, GradiumError, tts

STATE = KIT / "voices" / "voice-ids.json"
CASTING = KIT / "voices" / "voice-casting.json"
FAILURES = KIT / "voices" / "tts-failures.csv"
FREE_PLAN_SESSION_CAP = 1500


def read_lines(csv_paths):
    lines = []
    for path in csv_paths:
        with open(path, newline="", encoding="utf-8") as f:
            lines += list(csv.DictReader(f))
    return lines


def target_path(line, fmt):
    path = KIT / line["file"]
    return path.with_suffix(".wav") if fmt == "wav" else path


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("csv", nargs="*", help="CSV files (default: voices/voice-lines-*.csv)")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--force", action="store_true", help="overwrite existing files")
    parser.add_argument("--speaker", default="", help="only lines of this speaker id")
    parser.add_argument("--format", choices=["opus", "wav"], default="opus")
    parser.add_argument("--concurrency", type=int, default=4, help="parallel requests (XS plan allows 5)")
    parser.add_argument("--limit", type=int, default=0, help="stop after N lines (for a quick test)")
    args = parser.parse_args()

    csv_paths = [Path(p) for p in args.csv] or sorted((KIT / "voices").glob("voice-lines-*.csv"))
    if not csv_paths:
        sys.exit("No voice-lines CSV found. Build one with tools/build_voice_lines.py.")
    lines = read_lines(csv_paths)
    if args.speaker:
        lines = [l for l in lines if l["speaker"] == args.speaker]
    todo = [l for l in lines if args.force or not target_path(l, args.format).exists()]
    if args.limit:
        todo = todo[: args.limit]

    state = json.loads(STATE.read_text(encoding="utf-8")) if STATE.exists() else {"voices": {}}
    voice_of = {vid: e.get("voice_id") for vid, e in state["voices"].items() if e.get("voice_id")}
    tts_config = json.loads(CASTING.read_text(encoding="utf-8")).get("tts_json_config", {})

    chars = sum(len(l["text"]) for l in todo)
    speakers = sorted({l["speaker"] for l in todo})
    missing = [s for s in speakers if s not in voice_of]
    long_lines = [l["id"] for l in todo if len(l["text"]) > FREE_PLAN_SESSION_CAP]
    print(f"CSV files: {', '.join(str(p.relative_to(KIT)) if p.is_absolute() else str(p) for p in csv_paths)}")
    print(f"Lines total: {len(lines)} · to synthesize: {len(todo)} · characters: {chars} · credits: ~{chars}")
    print(f"Speakers: {', '.join(speakers) or 'none'}")
    if missing:
        print(f"Missing voice_id for: {', '.join(missing)} (run tools/gradium_voice_design.py)")
    if long_lines:
        print(f"Lines over {FREE_PLAN_SESSION_CAP} characters (fail on the Free plan): {', '.join(long_lines)}")
    if args.dry_run or not todo:
        return
    if missing:
        sys.exit("Stopping: create the missing voices first.")

    def work(line):
        audio = tts(line["text"], voice_of[line["speaker"]], output_format=args.format, json_config=tts_config)
        out = target_path(line, args.format)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(audio)
        return line["id"]

    failures = []
    done = 0
    with ThreadPoolExecutor(max_workers=max(1, args.concurrency)) as pool:
        futures = {pool.submit(work, line): line for line in todo}
        for future in as_completed(futures):
            line = futures[future]
            try:
                future.result()
                done += 1
                if done % 10 == 0 or done == len(todo):
                    print(f"  {done}/{len(todo)} done")
            except GradiumError as err:
                failures.append((line["id"], line["speaker"], str(err)))
                print(f"  FAILED {line['id']}: {err}")

    if failures:
        with FAILURES.open("w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(["id", "speaker", "error"])
            writer.writerows(failures)
        sys.exit(f"{len(failures)} lines failed; see voices/tts-failures.csv. Nothing was retried.")
    print("All lines synthesized.")


if __name__ == "__main__":
    main()
