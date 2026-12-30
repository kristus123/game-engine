# Baby-game guide

Use container queries where a page or component must respond to its available width. Mark the sizing parent with cq-parent.

The arcade hub lists every direct folder under `mini_games/` from the shared `Folders` configuration. It trusts folder names as page names: a folder ending in `-page` is used directly, and a snake_case folder maps to a hyphenated `-page` tag. Keep those page tags in sync when adding a game folder. Use unique game folders with paired hyphenated `*-page.html` and `*-page.js` files.

Mini-game pages should declare `persistOnClose: false` and `layout: "mini-game-layout"` to start fresh while reusing the Back button. Hub cards call `PlayMiniGame.start()`, which asks `SamiAnki.getWordsToPractice()` for random words and waits for the game page to close. Number games use `getNumberWordsToPractice()` to choose random number words. A win returns `{ won: true }` and opens `mini-game-success-page`; Back closes the game page without a result so the hub resumes.

The hub saves its horizontal scroll position while connected and restores it in page `onOpen`. Browsers reset `scrollLeft` when detached, so keep the last scroll value as it changes. It retains one drag controller and stops it in page `onClose`. The folder loop may use the enhanced object's `.all` getter for own key/value entries.

Weekdays uses English ordering, the shared `sortable` pointer-drag helper, and `Tts()`. Picture/sound quiz questions and shared illustrations live beside their game code. SamiDictionary chooses one random audio cue when a word has multiple cues. Cancel speech on removal and keep games playable when no speech voice is available. `tests/PageChecks.js` covers page navigation and lifecycle behavior.
