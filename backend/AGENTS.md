# Backend guide

The HTTP server, routes, WebSocket server, mediasoup services, token helpers, and integrations live under `backend/`. `backend/StartServer.js` enhances Node built-ins, imports endpoint modules to register handlers, starts HTTP and mediasoup, then attaches WebSocket handling to the HTTP server.

HTTP and WebSocket share port `3000`. Endpoint functions are registered on `AdminRoute`, `UserRoute`, or `UnsecureRoute`; WebSocket messages dispatch by action. Coordinate browser action names and payloads with `frontend/tools/network/`.

WebSocket messages use `data` for application payload and `metaHeaders` for message metadata. The server validates the complete token, derives the sender from the signed identity, and routes with `originUserId`, `targetUserId`, and `targetUserIds`. Multiple sockets for one user share a user ID. Do not trust sender identity supplied in client metadata.

The WebSocket server waits for the HTTP listener before startup completes, sends ping/pong heartbeats, and clears its timer on shutdown. Client and server close logs include WebSocket close codes and reasons; preserve these details when diagnosing connection loss.

Keep credentials in `Secrets.js`; never print or commit secrets. Shared code must use APIs available in both runtimes. See [`http/endpoints/hls/AGENTS.md`](http/endpoints/hls/AGENTS.md) for livestream persistence details.
