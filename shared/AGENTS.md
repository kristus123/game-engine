# Shared-code guide

`shared/` is generated for both browser and backend. Put code here only when it can run in both environments. Browser startup loads `shared/enhance/EnhanceAll.js`; backend startup calls `EnhanceBackend()`.

Avoid runtime-specific APIs and verify inferred imports in both generated outputs. Shared source receives custom control-flow rewriting but not the frontend/backend class, constructor, or null-check transformations. Use `// allow-null` on each function signature that intentionally accepts nullish values.

Prototype enhancers extend `shared/enhance/NativeEnhancer.js` and are instantiated with `new`. Declare explicit `{ allowOverride, excludedMembers }` when needed. Enhancer methods run with the native target as `this`; do not use private fields or `super` in copied members. Node's Object enhancer excludes `path` and `all` for URL resolution and connection setup compatibility.

`LocalDate` is shared so frontend and backend date paths use the same UTC calendar conventions. Avoid ad hoc date formatting in either runtime.
