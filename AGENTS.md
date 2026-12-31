# Repository guidance

Read the `AGENTS.md` nearest to the files you are changing. Keep this file for rules that apply across the repository; put subsystem details in their owning directories.

## Shared rules

- Inspect nearby source files and current Git changes before editing. Reuse existing helpers and preserve unrelated work.
- Agent guidance is part of the project: add, edit, move, split, or remove `AGENTS.md` files when that improves scope or accuracy. Keep this root guide concise and move subsystem details to the closest owning folder.
- Keep changes in their owning area: browser code in `frontend/`, server code in `backend/`, cross-runtime code in `shared/`, generators in `dev/`, and tests in `tests/`.
- Do not hand-edit generated `AllImports.js`, `dist/`, or `transpiledBackend/`. Follow the build notes in [`dev/AGENTS.md`](dev/AGENTS.md).
- Tests live in the root `tests/` directory; run the full suite with `npm test`.
- Source uses parenthesis-free `if condition {`, `switch value {`, and `for ... {` syntax for custom transpiled control flow. Parenthesized control-flow headers use standard JavaScript syntax and pass through without control-flow rewriting. Keep custom headers on one line. Review generated output when relying on transpiler behavior.
- Do not add ARIA attributes or roles to UI markup. Follow local formatting and naming patterns.
- Use Chrome DevTools MCP only with headless Chrome. Inspect scripts before running them; deployment, remote access, port cleanup, and project setup can have external side effects.
- Update the relevant `AGENTS.md` when repository behavior changes or you learn durable guidance.

## Guides by area

- [`frontend/AGENTS.md`](frontend/AGENTS.md): browser startup, custom elements, pages, layouts, canvas, assets.
- [`frontend/apps/livestream/AGENTS.md`](frontend/apps/livestream/AGENTS.md): broadcaster, viewer, HLS lifecycle, and archive behavior.
- [`frontend/apps/baby_game/AGENTS.md`](frontend/apps/baby_game/AGENTS.md): hub and minigame conventions.
- [`backend/AGENTS.md`](backend/AGENTS.md): HTTP, WebSocket, identity, and server lifecycle.
- [`backend/http/endpoints/hls/AGENTS.md`](backend/http/endpoints/hls/AGENTS.md): HLS input, recovery, and archive output.
- [`ableton/AGENTS.md`](ableton/AGENTS.md): Ableton project sets, exported audio, and loader-facing names.
- [`shared/AGENTS.md`](shared/AGENTS.md): code that runs in both browser and Node.
- [`dev/AGENTS.md`](dev/AGENTS.md): generation, watching, transpilation, and checks.
- [`documentation/AGENTS.md`](documentation/AGENTS.md): documentation and host-specific setup notes.

This is a browser game/app project with its design document in the separate [`sapmi-game` repository](https://github.com/kristus123/sapmi-game). The frontend's default local page is `translate-page`; startup can select other apps. Root runtime and build files such as `Paths.js`, `watch.js`, `start.js`, and `AllImports.js` are part of the architecture.
