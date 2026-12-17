# Narration track

The narration follows the caption source in `js/chapters/`. Regenerate the timed
plan and the [Hebrew reading guide](gemini-reading-guide.md) after caption edits:

```sh
node tools/narration-plan.mjs
python3 tools/gemini-narrate.py --dry-run
```

For [Gemini speech generation](https://ai.google.dev/gemini-api/docs/speech-generation),
provide `GEMINI_API_KEY` via the environment. Do not commit credentials. Generate
and check a sample before rendering the batch, keeping the same voice throughout:

```sh
python3 tools/gemini-narrate.py --only 00-intro
python3 tools/gemini-narrate.py
```

Compare each decoded take against its exact text, checking pronunciation, stress,
clipped or added words, tone, and timing. Use `--only ID --force` for a targeted
whole-sentence retake. Keep the source WAVs. For sentences spanning several cues,
write one independently verified audio range per fragment in a JSON file, keyed
by sentence ID. Ranges are half-open sample indexes at 24 kHz. The same file can
trim unwanted edge silence in single-cue takes. The assembler refuses missing
takes, unresolved cross-cue boundaries, overlaps and audio exceeding a cue.

```sh
python3 tools/assemble-narration.py --cuts cuts.json --out narration.wav
node tools/video.mjs --audio narration.wav --out house-building.mp4
```

The assembled track retains the film's silent holds. The export uses the same
offset for picture and speech when exporting a time range. Check the decoded
video for timing and continuity before release.
