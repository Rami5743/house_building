#!/usr/bin/env python3
"""Verify Gemini narration archives before keeping their files.

Files matching in bytes of PCM but assigned different script text are quarantined.
Identity of audio is not an assessment of words, tone, or pronunciation.
"""
import argparse
from array import array
from hashlib import sha256
import io
import json
from pathlib import Path
import sys
import wave
import zipfile

MAX_CLIP_BYTES = 24_000 * 2 * 120


def check_wave(data, name):
    with wave.open(io.BytesIO(data), "rb") as clipped:
        fmt = clipped.getframerate(), clipped.getsampwidth(), clipped.getnchannels(), clipped.getcomptype()
        if fmt != (24000, 2, 1, "NONE"):
            raise ValueError(f"{name}: expected 24 kHz mono PCM16; found {fmt}")
        count = clipped.getnframes()
        pcm = clipped.readframes(count)
    if count == 0 or len(pcm) != 2 * count:
        raise ValueError(f"{name}: empty or truncated audio")
    samples = array("h", pcm)
    if sys.byteorder == "big":
        samples.byteswap()
    peak = max(map(abs, samples))
    if peak < 64:
        raise ValueError(f"{name}: near-silent audio")
    return {"file": name, "samples": count, "peak": peak,
            "pcm_sha256": sha256(pcm).hexdigest()}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("archive", type=Path)
    cli.add_argument("--plan", type=Path, default=Path("narration/plan.json"))
    cli.add_argument("--expect", nargs="+", required=True, help="Exact WAV basenames")
    cli.add_argument("--against", type=Path, action="append", default=[], help="Directory of prior WAV takes")
    args = cli.parse_args()
    plan = json.loads(args.plan.read_text())
    sentences = {row["file"]: row["text"]
                 for chapter in plan["chapters"] for row in chapter["sentences"]}
    expected = set(args.expect)
    if len(expected) != len(args.expect) or expected - sentences.keys():
        raise ValueError(f"Duplicate or unknown expected members: {sorted(expected - sentences.keys())}")
    seen = {}
    def add(report):
        prior = seen.setdefault(report["pcm_sha256"], [])
        repeated = [f for f in prior if sentences[f] != sentences[report["file"]]]
        if repeated:
            raise ValueError(f'{report["file"]}: identical PCM to different script {", ".join(repeated)}')
        prior.append(report["file"])

    for folder in args.against:
        for f in folder.glob("*.wav"):
            if f.name not in sentences or f.stat().st_size > MAX_CLIP_BYTES:
                raise ValueError(f"Unexpected file in prior takes: {f.name}")
            add(check_wave(f.read_bytes(), f.name))
    reports = []
    with zipfile.ZipFile(args.archive) as archive:
        entries = archive.infolist()
        names = [m.filename for m in entries]
        if len(entries) != len(expected) or set(names) != expected:
            raise ValueError(f"Wrong or duplicate members; missing={sorted(expected - set(names))}; extra={sorted(set(names) - expected)}")
        for entry in entries:
            if not (44 <= entry.file_size <= MAX_CLIP_BYTES):
                raise ValueError(f"{entry.filename}: unexpected WAV size")
            report = check_wave(archive.read(entry), entry.filename)
            add(report)
            reports.append(report)
    print(json.dumps(reports, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, wave.Error, EOFError, zipfile.BadZipFile) as exc:
        sys.exit(str(exc))
