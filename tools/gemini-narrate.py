"""Render one independent Gemini WAV per selected narration sentence."""
import argparse
import base64
import io
import json
import os
from pathlib import Path
import re
import urllib.error
import urllib.request
import wave

ROOT = Path(__file__).resolve().parents[1]
ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions"
MODEL = "gemini-3.8-flash-tts"
STYLE = (
    "עברית ישראלית טבעית, קול גברי רגוע וניטרלי, בעוצמת דיבור רגילה ובקצב שיחה ברור. "
    "קריאה עניינית בגוון אחיד. שינוי קטן וטבעי בלבד על פי תחביר והקשר. "
    "בלי לחישות, בלי משחק, בלי התלהבות מוגזמת, בלי למשוך הברות, בלי אפקטים ומוזיקה. "
    "הקרא רק את הטקסט, בדיוק כפי שנמסר, בלי תוספות, השמטות או חזרות. "
    "הערות ההגייה אינן חלק מהטקסט להקראה."
)


def request_for(sentence, voice, model):
    style = STYLE
    if sentence["pronunciation"]:
        style += " הגייה: " + "; ".join(f"{word}: {hint}" for word, hint in sentence["pronunciation"])
    return {
        "model": model,
        "input": [{"type": "user_input", "content": [{
            "type": "text", "text": sentence["text"],
            "annotations": [{"type": "speech_metadata", "style": style}],
        }]}],
        "response_format": {"type": "audio"},
        "generation_config": {"speech_config": [{"voice": voice}]},
    }


def validated_wav(result):
    clips = [c for step in result.get("steps", []) if step.get("type") == "model_output"
             for c in step.get("content", []) if c.get("type") == "audio" and c.get("data")]
    if len(clips) != 1:
        raise ValueError(f"Expected one audio block, got {len(clips)}")
    data = base64.b64decode(clips[0]["data"], validate=True)
    with wave.open(io.BytesIO(data), "rb") as audio:
        params = audio.getnchannels(), audio.getsampwidth(), audio.getframerate()
        frames = audio.getnframes()
        if params != (1, 2, 24000) or frames < 2400 or len(audio.readframes(frames)) != 2 * frames:
            raise ValueError(f"Unexpected WAV format, or incomplete audio: {params}")
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT / "narration" / "takes")
    parser.add_argument("--model", default=MODEL)
    parser.add_argument("--only", action="append", default=[], metavar="ID_OR_PREFIX")
    parser.add_argument("--force", action="store_true", help="rerecord the explicitly selected sentences")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    plan = json.loads((ROOT / "narration" / "plan.json").read_text(encoding="utf-8"))
    selected = [s for c in plan["chapters"] for s in c["sentences"]
                if not args.only or any(s["id"].startswith(prefix) for prefix in args.only)]
    if not selected or args.force and not args.only:
        parser.error("Select existing sentence IDs/prefixes; --force requires an explicit selection.")
    if not re.fullmatch(r"gemini-[a-z0-9.-]+", args.model):
        parser.error("Expected a Gemini model name.")
    key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not args.dry_run and not key:
        parser.error("A Gemini API credential is required in the environment (GEMINI_API_KEY).")
    if not args.dry_run:
        args.out.mkdir(parents=True, exist_ok=True)
    for s in selected:
        dest = args.out / s["file"]
        payload = request_for(s, plan["voice"], args.model)
        if args.dry_run:
            print(s["id"], payload["input"][0]["content"][0]["text"])
            continue
        if dest.exists() and not args.force:
            print(f"Exists: {dest.name}", flush=True)
            continue
        req = urllib.request.Request(ENDPOINT, data=json.dumps(payload, ensure_ascii=False).encode(),
                                     headers={"x-goog-api-key": key, "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=120) as response:
                data = validated_wav(json.load(response))
        except urllib.error.HTTPError as error:
            raise SystemExit(f"{s['id']}: Gemini HTTP {error.code}. Existing WAVs were kept.") from None
        except (OSError, ValueError, wave.Error) as error:
            raise SystemExit(f"{s['id']}: invalid or missing audio: {error}") from None
        staged = dest.with_suffix(".wav.part")
        staged.write_bytes(data)
        staged.replace(dest)
        print(dest.name, flush=True)


if __name__ == "__main__":
    main()
