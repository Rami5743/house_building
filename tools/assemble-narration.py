"""Assemble verified sentence WAVs at the film's caption times."""
import argparse
import json
from pathlib import Path
import wave

ROOT = Path(__file__).resolve().parents[1]
RATE = 24000
PAUSE = 3600   # 150 ms between sentences within one caption


def read_wav(path):
    with wave.open(str(path), "rb") as f:
        if (f.getnchannels(), f.getsampwidth(), f.getframerate()) != (1, 2, RATE):
            raise ValueError(f"{path.name}: expected mono 24 kHz, 16-bit WAV")
        samples = f.readframes(f.getnframes())
        if len(samples) != 2 * f.getnframes() or not samples:
            raise ValueError(f"{path.name}: empty or truncated WAV")
    return samples


def assemble(plan, takes, cuts, partial=False):
    output = bytearray(plan["durationMs"] * 24 * 2)
    cursor_by_cue = {}
    last = 0
    if partial:
        sentences = [s for chapter in plan["chapters"] for s in chapter["sentences"]]
        missing = {p["cue"] for s in sentences if not (takes / s["file"]).is_file() for p in s["parts"]}
        # A sentence spanning a blocked cue also blocks its other cues. Do
        # not play a fragment or advance past an absent earlier sentence.
        while True:
            expanded = missing | {
                p["cue"] for s in sentences
                if any(q["cue"] in missing for q in s["parts"]) for p in s["parts"]
            }
            if missing == expanded:
                break
            missing = expanded
        if not any(all(p["cue"] not in missing for p in s["parts"]) for s in sentences):
            raise ValueError("No complete verified cues to assemble")
    for chapter in plan["chapters"]:
        for s in chapter["sentences"]:
            if partial and any(p["cue"] in missing for p in s["parts"]):
                continue
            audio = read_wav(takes / s["file"])
            parts = s["parts"]
            # Boundaries come from listening or alignment, never from a word-count guess.
            intervals = cuts.get(s["id"], [[0, len(audio)//2]] if len(parts) == 1 else [])
            if len(intervals) != len(parts):
                raise ValueError(f"{s['id']}: supply one verified sample range per caption fragment")
            previous = 0
            for p, (lo, hi) in zip(parts, intervals):
                if not (isinstance(lo, int) and isinstance(hi, int)
                        and previous <= lo < hi <= len(audio)//2):
                    raise ValueError(f"{s['id']}: invalid sample range {lo}:{hi}")
                previous = hi
                start = cursor_by_cue.get(p["cue"], p["startMs"] * 24)
                end = start + hi - lo
                if start < last or end > min(p["endMs"] * 24, len(output)//2):
                    raise ValueError(f"{s['id']}: narration does not fit {p['cue']}; check the take")
                output[2*start:2*end] = audio[2*lo:2*hi]
                last = end
                cursor_by_cue[p["cue"]] = end + PAUSE
    return output


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--takes", type=Path, default=ROOT / "narration" / "takes")
    p.add_argument("--cuts", type=Path, help="JSON: sentence IDs to [start, end) sample ranges")
    p.add_argument("--partial", action="store_true", help="Leave incomplete cues silent; takes must contain only verified recordings")
    p.add_argument("--out", type=Path, required=True)
    args = p.parse_args()
    plan = json.loads((ROOT / "narration" / "plan.json").read_text(encoding="utf-8"))
    cuts = json.loads(args.cuts.read_text(encoding="utf-8")) if args.cuts else {}
    try:
        audio = assemble(plan, args.takes, cuts, args.partial)
    except (OSError, ValueError, wave.Error) as e:
        p.exit(1, f"{e}\n")
    with wave.open(str(args.out), "wb") as f:
        f.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        f.writeframes(audio)


if __name__ == "__main__":
    main()
