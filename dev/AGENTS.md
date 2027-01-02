# Development tooling guide

## Watch and generation

`npm run dev` and `npm start` run `watch.js`. The watcher generates `AllImports.js`, validates filenames, rebuilds `dist/`, exports Aseprite assets, prepares the external bundle, and generates/starts the backend. Source changes are polled and grouped before rebuilding; frontend `.wgsl` shader edits are watched too. It calls `Swoo.KillPorts()` first, which force-kills listeners on ports 3000 and 5050; account for that before starting it. Ctrl-C stops its children and servers.

Aseprite full JSON exports include `meta.frameTags` for sprite initialization checks. `ExportAseprite` refreshes existing caches that lack this metadata.

`node dev/GenerateFrontend.js PRODUCTION` generates production browser output. `node start.js PRODUCTION` generates and starts the backend; `start.js` does not serve the frontend. Inspect deployment scripts before running them. They may publish externally, contact a host, or change a production machine.

Nested `AGENTS.md` files are source guidance, not app templates or runtime assets. Filename validation, frontend generation, and shared/backend generation must skip them; keep this exclusion when changing scanners or copy steps.

Do not hand-edit `AllImports.js`, `dist/`, or `transpiledBackend/`. Build utilities must not load parenthesis-free frontend/backend source through the lazy-import index before transpilation. `GenerateFrontend` uses `node:crypto` for its service-worker cache ID.

## Transpiler rules

`Transpiler.js` is source rewriting, not just syntax conversion. It infers imports by scanning identifiers, adds class inheritance, rewrites constructor-style factory calls, inserts null checks and constructor assignments, converts control flow, and substitutes environment markers. It can scan comments and strings, so avoid mentioning unrelated exported names in UI copy. Check generated output when a change depends on transformations.

Use parenthesis-free `if condition {`, `else if condition {`, `switch value {`, and `for ... {` headers for custom transpiled control flow. Parenthesized `if (...) {`, `switch (...) {`, and `for (...) {` headers use standard JavaScript syntax and pass through without control-flow rewriting, including when their conditions span lines. Keep custom headers on one line. Numeric values and callbacks need explicit comparisons/type checks as `IfCondition.validate` rejects them. Add `// allow-null` to each nullable signature; callers do not suppress checks in callees. `// disable-transpiling` opts a JS file out. ESLint keeps destructuring loop headers on one line.

`ConvertControlFlowSyntax.js --check` reports standard headers still needing conversion. The lint runner converts custom syntax in memory and restores it before writing fixes. `scripts/lint.sh` is an in-place fixer; inspect its diff and status rather than treating it as read-only.

Place `// disable-linter` on the first line of a JavaScript file to skip ESLint, lint-time conversion, and `ConvertControlFlowSyntax.js` source rewrites for that file. Use it when automated fixes would break runtime-required source syntax.

## Useful checks

- `npm test`: all checks in the root `tests/` directory.
- `node --test tests/ControlFlowSyntaxChecks.js`: control-flow conversion and generated execution.
- `node --test tests/ComponentLifecycleChecks.js`: custom-element lifecycle and options behavior.
- `node --test tests/ImageSourceChecks.js`: image source resolution and filename rescanning.
- `node --test tests/OverlayChecks.js`: overlay component registration, stacking, and close behavior.
- `node --test tests/HlsEncodingChecks.js` and `node --test tests/HlsArchiveChecks.js`: FFmpeg-backed HLS encoder and archive checks.

`scripts/check.sh` compares generated JS and bundle sizes; it is not a correctness test.
