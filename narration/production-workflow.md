# Gemini narration production

Use the script and timing from [the reading guide](gemini-reading-guide.md) and [the narration plan](plan.json). Keep the spoken text unchanged. Choose one neutral male voice (Charon) for the entire film. Give the voice calm, plain delivery directions separately from the lines it should read.

## Produce and transfer a pilot

1. Start with a small group of whole sentences. Give Gemini each exact WAV filename and the text it should read. Request an actual ZIP containing one PCM16 mono WAV at 24 kHz for each sentence. Do not count a filename, a code example, or a statement that recording is complete as a file.
2. Once a real ZIP appears, download it. If the direct download does not transfer the file, use a separate request in the **same** Gemini conversation:
   > אל תקליט מחדש. שמור את קובץ הזיפ שכבר יצרת בדרייב הפרטי של החשבון המחובר והחזר קישור לקובץ. אל תשנה את הרשאות השיתוף ואל תפרסם אותו. אם כלי השמירה לא זמין, אמור זאת במפורש.
3. Open the Drive result in that account. Check that it is a real ZIP with the expected WAV members; then download it to the workspace. If the preview button does not transfer the file, open `https://drive.google.com/uc?export=download&id=FILE_ID` in the same signed-in browser, with the download listener already attached. Use the download event's completed file path, not the navigation status (a successful download can abort navigation). Verify the ZIP itself; an HTML login page, preview or link is not an audio file. Do not change sharing to make a download work. If the Gemini chat has no file tool or local transfer does not work, use an approved, securely configured Gemini API credential with [the narration tools](README.md) rather than running a larger batch in a blocked path.
4. Check the downloaded ZIP for integrity and exact sentence IDs, then verify the audio format and listen to the actual WAVs. Check words, stress, pronunciation, normal speaking intensity, and whether the takes fit their windows. Retake any failed sentence as a whole; do not patch a word in isolation. Only proceed to the remaining chapters after the pilot passes.

5. Before opening the next batch, commit the actual downloaded WAV files under `narration/raw-takes/<batch>/` on `main`; do not use links, and keep alternate takes in separately named batches. Confirm the committed files by comparing their Git blob IDs with the local WAVs. This is a backup of unedited takes, not an approval or a change to the published soundtrack. Record the filenames and keep later mix and QA separate.

## Run without a browser session

- Create a dedicated Gemini API key for this project on the free tier. Do not enable billing for the pilot. Add the key as the repository Actions secret `GEMINI_API_KEY`, not as a repository file, workflow input, or chat message. The key does not grant access to Drive.
- In Actions, select **Generate Hebrew narration** on `main`. Run one exact sentence with synthesis off to check the selected script. Then run one sentence with synthesis enabled and validate the resulting WAV before selecting more. Each run accepts at most 12 sentences. Draft upload is a separate choice: uploaded artifacts can be downloaded by repository readers. Keep that switch off unless that audience is authorized; for private takes, run `tools/gemini-narrate.py` in a workspace with secure key injection and use the private transfer path.
- Check existing WAVs before generating replacements. If Google rejects the key or the quota is exhausted, keep completed files and resolve access or quota before retrying. A dry run checks the script only, not Gemini access or voice quality.

## Integrate on the site

Assemble the verified takes against the caption timings. Verify any split across adjacent captions against the actual audio, and preserve all intentional silence, including the final 24.1 seconds. Keep the caption text and animation unchanged. A verified take that overruns by less than 250 ms may use an explicit caption-end extension into the existing gap. Do not move the next cue or shorten speech. Drive the site's picture and captions from the same media clock as the audio, and verify start, pause, seeking, speed changes, and the ending on the published site. Do not use an unverified take in the live soundtrack.
