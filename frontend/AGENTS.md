# Frontend guide

## Startup and assets

`frontend/index.js` loads enhancements, generated component/page records, CSS, fonts, and catalogued assets before initializing the canvas game. `frontend/index.html` loads the enhancement runtime and defines the browser import map. `frontend/Netlify.js` derives deploy names from `*.netlify.app`; custom domains return `null`. Other apps are opt-in unless the startup switch selects them.

Frontend templates, images, audio, and Aseprite assets are collected during generation. Keep template and source basenames unique. Use catalog references such as `Png.lavvo` and `Gif.reindeer`; ordinary URLs remain valid. CSS is concatenated and does not resolve catalog references. See `dev/AGENTS.md` for the generator and transpiler rules.

## Custom elements

Hyphenated HTML files become custom elements through `frontend/ui/html/RegisterCustomWebComponent.js`; a same-basename JS module is optional. Setup runs once per element. Supplied child nodes are projected into matching slots, and parent setup waits for nested custom elements to finish setup.

Use a synchronous `fields()` factory for mutable per-instance values. Exported options objects are shared; use an options factory when callbacks, state, or methods need per-instance closures. `createFields` is only for fields that must exist before connection.

Lifecycle hooks receive `{ html, fields }`. `onFirstDomAdd` runs once; `onDomAdd` runs for each connection and receives `onDomRemove(callback)`; `onDomRemove` runs after pending add callbacks. Put one-time wiring in `onFirstDomAdd`, and stop timers/subscriptions on removal. Detached elements retain children, state, and handlers and can be reattached.

`CustomElementHelper.exposeFields()` walks nested component contents. Two instances containing identical IDs cannot be placed under the same parent because exposed fields collide. Prefer one reusable modal with switched views over several `<modal-fixed>` instances in one parent.

## Pages and layouts

Page metadata is declared as `page: { persistOnClose: true|false }`. `Page.open(tag)` switches pages; its first call reads the page tag from the URL path, falling back to `tag`, and repeated `modal` query parameters open initial overlays. `Page.openAsModalFixed(tag)` stacks a standalone page; `Page.close()` closes the active page. Navigation uses the full tag, including `-page`. Page navigation does not update browser history or listen for `popstate`.

Pages may name a shared `layout`. `Layout.init(name)` reuses one layout element per layout; pages with a shared layout cannot be custom modals. `Layout.attach()` inserts page elements before the layout's retained slot marker. Wait for a new layout's `whenReady()` before attaching a page. Navigation between pages with the same layout should keep the layout connected.

The generic `on-click-show`, `on-click-hide`, `on-hover-show`, and `on-hover-hide` bindings are handled by the global injection helpers. Their target may be a nearby element ID or tag name; ID targets can also resolve globally. `on-click-open-page` switches pages, `on-click-open-page-as-modal-fixed` opens a page as a modal, and `on-click-close-page` closes the active page. Popover targets must be `<pop-over>` components or native popover elements. See the components/helpers beside `frontend/ui/` for callback and `alwaysShow` behavior.

## Canvas and layout

`frontend/MainCanvas.js` owns the main canvas and render loop. `MainCanvas.init()` initializes input/camera/rendering; `MainCanvas.add()` inserts the canvas. `Palette` owns drawing layers, and `Camera` controls world transforms. Canvas and mouse coordinates use CSS pixels; backing-store scaling is applied by `Palette.resize()`.

Use `H.Canvas()` or `H.CanvasWithStream()` for DOM canvases. Offscreen drawing layers are separate. For flex columns, `flex-v` defaults to `space-evenly`; use `[close]` to start children at the top. `[place-top]` aligns children to the cross-axis start.

`phone-grid` stays within its containing page. A full-screen chat should set an explicit height and constrain its history to the middle row. Page hosts fill their parent and are flexible so headers/footers remain visible.

See [`apps/livestream/AGENTS.md`](apps/livestream/AGENTS.md) and [`apps/baby_game/AGENTS.md`](apps/baby_game/AGENTS.md) for app-specific guidance.
