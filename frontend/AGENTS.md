# Frontend guide

## Startup and assets

`frontend/index.js` loads enhancements, generated component/page records, CSS, fonts, and catalogued assets before initializing the canvas game. `frontend/index.html` loads the enhancement runtime and defines the browser import map. `frontend/Netlify.js` derives deploy names from `*.netlify.app`; custom domains return `null`. Other apps are opt-in unless the startup switch selects them.

Frontend templates, images, audio, and Aseprite assets are collected during generation. Keep template and source basenames unique. Use catalog references such as `Png.lavvo` and `Gif.reindeer`; ordinary URLs remain valid. CSS is concatenated and does not resolve catalog references. See `dev/AGENTS.md` for the generator and transpiler rules.

## Custom elements

Hyphenated HTML files become custom elements through `frontend/ui/html/register-custom-web-component/`; a same-basename JS module is optional. Keep registration, template projection, option binding, setup, and lifecycle behavior in their focused modules. Setup runs once per element. Supplied child nodes are projected into matching slots, and parent setup waits for nested custom elements to finish setup.

Store mutable per-element values directly on `html`, or use an options factory when the values belong in private per-instance closures. Exported options objects are shared.

Custom element lifecycle hooks receive `{ html, args }`; page args are also available as `html.args` and `html.openArgs`. `onFirstDomAdd` runs once; `onDomAdd` runs for each connection and receives `onDomRemove(callback)`. `onDomRemove` is awaited before `.remove()` detaches the element, so it can await exit animations. Direct removal by a parent runs it after disconnection. Registered `onDomRemove` callbacks run after the hook. Put one-time wiring in `onFirstDomAdd`, and stop timers/subscriptions in `onDomRemove`. Detached elements retain children, state, and handlers and can be reattached.

`CustomElementHelper.exposeChildElements()` exposes nested IDs and tag shortcuts directly on `html`. Two instances containing identical IDs cannot be placed under the same parent because those properties collide. Prefer one reusable modal with switched views over several `<modal-fixed>` instances in one parent.

## Pages and layouts

Page metadata is declared as `page: { persistOnClose: true|false, onOpen, onClose }`. `Page.open(tag, args)` and `Page.go(tag, args)` push a full-screen page layer above the visible stack; opening does not detach pages underneath. `Page.close(value)` removes only the top layer and reveals the page below it. `Page.visiblePages` holds layers from bottom to top. `PageTransition` automatically animates outgoing and incoming pages and layouts when the stack changes; a shared layout that stays in use is not reanimated. Keep generic entry and exit animation calls out of page callbacks. On a stack transition, the outgoing page's `page.onClose({ html, newHtml, layout })` and incoming page's `page.onOpen({ html, oldHtml, layout })` still run concurrently for page-specific cleanup and setup. Reserve DOM lifecycle hooks for one-time setup and actual element connection or disconnection. `layout` is always a connected layout element; pages without a named layout use a transparent default layout. The page remains connected until `page.onClose` completes; its DOM disconnection hooks then run during removal. Shared layouts stay connected while any visible layer uses them. `frontend/Url.js` exposes the current path as `Url.pageTag`; at startup, `frontend/index.js` opens `Url.pageTag` when nonempty; otherwise `BabyGame()` opens `hub-page`. Opening a page updates the path with `history.replaceState`, preserving the query and fragment without adding browser history entries. Closing a layer restores the underlying page's route; closing the last page returns to `/`. Navigation uses the full tag, including `-page`, and does not listen for `popstate`. The page receives `args` as both `html.args` and `html.openArgs`. Its `onToggle` callback is notified as pages become active or inactive; the open args are passed for the `"open"` event and the close result for `"close"`. `Page.openAndAwaitClose(tag, args)` opens a regular layer, waits until that layer closes, and resolves with the value passed to `Page.close(value)`. Closing through `on-click-close-page` resolves with `undefined`. Args default to `null`.

Pages may name a shared `layout`. `Layout.init(name)` reuses one viewport-sized layout element per named layout; `Layout.init(null)` returns the registered, transparent `default-page-layout` for pages without one, so it provides the same readiness hooks as named layouts. Page layers using the same layout stack in its retained page slot. Wait for a new layout's `whenReady()` before attaching a page. Keep the layout connected while any open layer uses it. Layout lifecycle hooks can animate the layout element itself.

Custom components whose tags end in `-overlay` are registered with `Overlay.init()` during startup. `Overlay.openTopLeft()`, `openTop()`, `openTopRight()`, `openLeft()`, `openMid()`, `openRight()`, `openBotLeft()`, `openBot()`, and `openBotRight()` create a fresh instance, set `args` and `openArgs`, and append a `div-fixed` layer; multiple overlays stack in DOM order. Empty layer space passes pointer input through to elements below; overlay content remains interactive. `Overlay.close()` closes the newest overlay; `Overlay.close(element)` and `on-click-close-overlay` close the overlay containing that element. For example, `Overlay.openMid("hello-overlay", "Hello")` passes the string to `html.args`; Hub Page includes a working hello overlay example. Keep overlay position attributes in `frontend/ui/css/attributes/overlay.css` and base `div-fixed` styles in `frontend/ui/css/elements/div/div.css`.

Custom components whose tags end in `-modal` are registered with `Modal.init()` during startup. `Modal.open(name, args)` adds a full-screen modal layer above the app and returns its component; `Modal.openAndAwaitClose(name, args)` waits for `Modal.close(value)` and resolves with that value. Modal layers block pointer input from reaching content underneath. `on-click-close-modal` closes the newest modal.

`frontend/index.js` creates the fixed `#pages`, `#overlays`, and `#modals` roots in that DOM order. Layout hosts and page layers mount in `#pages`; overlays and modals mount in their matching roots. Root containers pass pointer input through their empty space. Sibling overlays and modals stack in DOM insertion order; page layers use `Page.visiblePages` order.

`on-click="method"` invokes a component method when a button is clicked; `on-hover="method"` invokes one when the pointer enters an element. The generic `on-click-show`, `on-click-hide`, `on-hover-show`, and `on-hover-hide` bindings are handled by the global injection helpers. Their target may be a nearby element ID or tag name; ID targets can also resolve globally. `on-click-open-page` opens a page layer, `on-click-close-page` closes the active page, and `on-click-close-modal` closes the top modal. Popover targets must be `<pop-over>` components or native popover elements. See the components/helpers beside `frontend/ui/` for callback and `alwaysShow` behavior.

## Canvas and layout

`frontend/MainCanvas.js` owns the main canvas and render loop. `MainCanvas.init()` initializes input/camera/rendering; `MainCanvas.add()` inserts the canvas. `Palette` owns drawing layers, and `Camera` controls world transforms. Canvas and mouse coordinates use CSS pixels; backing-store scaling is applied by `Palette.resize()`.

Use `H.Canvas()` or `H.CanvasWithStream()` for DOM canvases. Offscreen drawing layers are separate. For flex columns, `flex-v` defaults to `space-evenly`; use `[close]` to start children at the top. `[place-top]` aligns children to the cross-axis start.

`phone-grid` stays within its containing page. A full-screen chat should set an explicit height and constrain its history to the middle row. Page hosts fill their parent and are flexible so headers/footers remain visible.

For images, `[fill]` fits the full image inside its box without cropping or changing its aspect ratio. `[fill-and-crop]` and `[cover]` fill the box by cropping while preserving the aspect ratio. `[stretch]` scales to the full box even when that changes the aspect ratio. `[contain]` preserves the full image.

See [`apps/livestream/AGENTS.md`](apps/livestream/AGENTS.md) and [`apps/baby_game/AGENTS.md`](apps/baby_game/AGENTS.md) for app-specific guidance.
