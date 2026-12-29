# Baby-game guide

The persistent hub lists every direct folder under `mini_games/` from the shared `Folders` configuration. It trusts folder names as page names: a folder ending in `-page` is used directly, and a snake_case folder maps to a hyphenated `-page` tag. Keep those page tags in sync when adding a game folder. Use unique snake_case game folders with paired hyphenated `*-page.html` and `*-page.js` files.

Mini-game pages should declare `persistOnClose: false` and `layout: "mini-game-layout"` to start fresh while reusing the Back button. Hub cards use `Page.open()`; the game Back button returns to `hub-page`.

The hub saves its horizontal scroll position while connected and restores it in page `onOpen`. Browsers reset `scrollLeft` when detached, so keep the last scroll value as it changes. It retains one drag controller and stops it in page `onClose`. The folder loop may use the enhanced object's `.all` getter for own key/value entries.

Weekdays uses English ordering, the shared `sortable` pointer-drag helper, and `Tts()`. Picture/sound quiz questions and shared illustrations live beside their game code. Cancel speech on removal and keep games playable when no speech voice is available. `tests/PageChecks.js` covers page navigation and lifecycle behavior.
