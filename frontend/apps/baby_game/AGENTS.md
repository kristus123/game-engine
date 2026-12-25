# Baby-game guide

The persistent hub discovers every direct folder under `mini_games/`. A folder with `*-page.html` gets an enabled card; a folder without one gets a disabled card. Use unique snake_case game folders with paired hyphenated `*-page.html` and `*-page.js` files.

Mini-game pages should declare `persistOnClose: false` and `layout: "mini-game-layout"` to start fresh while reusing the Back button. Hub cards use `Page.open()`; the game Back button returns to `hub-page`.

The hub saves its horizontal scroll position while connected and restores it on add. Browsers reset `scrollLeft` when detached, so do not save from `onDomRemove`. It retains one drag controller and stops it on removal. The folder loop may use the enhanced object's `.all` getter for own key/value entries.

Weekdays uses English ordering, the shared `sortable` pointer-drag helper, and `Tts()`. Picture/sound quiz questions and shared illustrations live beside their game code. Cancel speech on removal and keep games playable when no speech voice is available. `node dev/tests/BabyGameChecks.js` checks game behavior.
