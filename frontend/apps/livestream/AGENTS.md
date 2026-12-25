# Livestream guide

The broadcaster UI and media capture/record/upload pipeline live under `streamer/`; the viewer HLS player is under `viewer/`; `chat-page/` owns the shared chat UI and socket handler. Keep browser and backend protocol changes coordinated with `backend/http/endpoints/hls/`.

The streamer uses fixed MediaRecorder bitrates of 3.5 Mbps video and 64 kbps audio. Upload retries reuse sequence numbers; the server deduplicates them. Pending uploads protect against false stall detection, and queued recorder data is bounded. `SwappableMediaStream.prepare()` falls back to browser defaults when saved devices disappear; failure to obtain a microphone throws. The camera canvas uses a timeout loop so background tabs continue producing frames. Livestream audio cannot be muted in the UI.

HLS specifics, the one-hour reconnect window, and MP4 archive behavior are documented in [`backend/http/endpoints/hls/AGENTS.md`](../../../backend/http/endpoints/hls/AGENTS.md). The viewer receives its active playlist path from `streamOnline`, polls stream status, reconnects when playback revision changes, and reloads the player after ten seconds without playback progress while the stream is online. Give each viewer connection a unique playlist query parameter: a browser may keep serving a previously cached live manifest without requesting the server's new `no-store` response. This HLS flow is separate from mediasoup WebRTC calls and rooms.

Use the current component lifecycle rules in [`frontend/AGENTS.md`](../../AGENTS.md). `node dev/tests/HlsEncodingChecks.js` verifies real FFmpeg output; `node dev/tests/HlsArchiveChecks.js` verifies archive creation; `node dev/tests/LivestreamChecks.js` covers lifecycle and client behavior, though some older fixtures may need maintenance.
