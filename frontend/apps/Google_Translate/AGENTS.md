# Translation app guide

`translate-page` is persistent and is available at `/translate`. Its single Start/Stop control records a phrase with `MediaRecorder`. Stop releases microphone tracks immediately; transcription and translation then run through `Transcribe()` and `/translateText`. English and Japanese are translated in either direction based on detected language. Missing or unsupported detection asks the user to retry. Show detected codes for debugging, with translated text prominent and original text smaller/grey. `Tts()` speaks the result automatically.

There is no direction picker, replay, clear button, or artificial playback delay. Recording requests `echoCancellation: false`, `noiseSuppression: false`, and `autoGainControl: false`; recording and playback are separate. Do not assume this fixes low initial TTS volume on Samsung Android without device confirmation.

The browser must never receive an OpenAI API key. Transcription uses server-only `Secrets.openAiToken`; do not expose secrets through frontend code. `dev/tests/TranslationChecks.js` predates the current flow and should be inspected before relying on it. `node dev/tests/VoiceChatChecks.js` covers shared transcription and voice chat behavior.
