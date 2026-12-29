# HLS stream guide

`HlsEndpoint.js` owns HTTP route handlers. `HlsStream.js` serializes start, upload, stop, and expiry operations. Routes should await stream methods directly; serialization belongs inside the stream lifecycle methods. `Ffmpeg.js` owns encoder arguments, `Spawn.js` owns child-process handling, and `HlsOutput.js` owns dated paths, segment checks, and archive creation.

FFmpeg child output is consumed but suppressed from server logs for both live encoding and archive creation. Keep listeners attached when changing output logging so child stderr cannot block on a full pipe.

The browser uploads WebM chunks with revision and sequence values. Commit complete request bodies in order, deduplicate retries, and derive `userId` from the authenticated request. Starting a resumed revision creates a new HLS part while keeping it in the same logical session. The server lease allows one hour after the media stall window; media writes renew it, while start requests and duplicate chunks do not.

Live HLS playlists keep the rolling `Config.hlsListSize` (60) entries. Do not use FFmpeg's `delete_segments` flag: the playlist rolls while old segment files remain available for archive assembly. On explicit stop or lease expiry, concatenate the session's retained MPEG-TS parts into one MP4 at `public_folder/streams/YYYY/MM/DD/<userId>-<startedAt>.mp4`, then remove temporary HLS parts. Date folders use `LocalDate` and UTC. Do not clear the HLS or stream roots at backend startup; completed archives must survive restarts.

Serve every live `.m3u8` response with `Cache-Control: no-store`, and give each viewer connection a unique playlist query parameter. The playlist changes in place; a cached copy strands viewers at its old final segment and causes low-buffer stalls. The unique query also bypasses a stale browser entry that was cached before the no-store header was added.

`node --test tests/HlsEncodingChecks.js` checks encoder output. `node --test tests/HlsArchiveChecks.js` runs a two-part FFmpeg fixture through the actual archive helper and probes the resulting MP4. `node --test tests/LivestreamChecks.js` covers stream lease/revision behavior alongside browser fixtures.
