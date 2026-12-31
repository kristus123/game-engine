# Shared-code guide

The control-flow transpiler deliberately skips if-header rewriting in IfCondition.js to avoid recursive validation. Keep its if headers parenthesized so the shared source remains valid JavaScript in both generated runtimes.

Use a parenthesized standard control-flow header when it has a trailing comment; the custom-header rewriter does not handle that form.

`shared/` is generated for both browser and backend. Put code here only when it can run in both environments. Browser startup loads `shared/enhance/EnhanceAll.js`; backend startup calls `EnhanceBackend()`.

Avoid runtime-specific APIs and verify inferred imports in both generated outputs. Shared source receives custom control-flow rewriting but not the frontend/backend class, constructor, or null-check transformations. Use `// allow-null` on each function signature that intentionally accepts nullish values.

Prototype enhancers extend `shared/enhance/NativeEnhancer.js` and are instantiated with `new`. Declare explicit `{ allowOverride, excludedMembers }` when needed. Enhancer methods run with the native target as `this`; do not use private fields or `super` in copied members. Node's Object enhancer excludes `path` and `all` for URL resolution and connection setup compatibility.

Enhanced HTML `.walk(action)` visits descendants in depth-first postorder and excludes the root element. `.play()` invokes `onHalf` once after half of the CSS animation duration when an animation starts.

The Object enhancer's `.values` getter returns own values; `.all` returns key/value pairs.

Array `.cap(amount)` returns a shallow copy of the first `amount` items.

`LocalDate` is shared so frontend and backend date paths use the same UTC calendar conventions. Avoid ad hoc date formatting in either runtime.

`Folders` is a generated frontend-only directory index. `Folders.frontend` exposes the full nested frontend tree, and unique folder names can be accessed directly from `Folders` (for example, `Folders.mini_games`). `dev/GenerateIndexJs.js` fills the tree from the frontend source during generation. Backend folder indexing is not supported yet, so the backend copy keeps an empty frontend map.

`ProxyObject` accepts `target`, `onPropertySet`, and `__onGetMissing` hook options; any other properties in its options object are copied onto the target. Use those top-level properties for proxy methods and fields.

`Getter(target, name, fn)` adds a non-enumerable, non-configurable accessor and rejects names that already exist on the target.
