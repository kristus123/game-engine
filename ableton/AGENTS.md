# Ableton projects

Each folder directly under `projects/` is a Live project. Keep its active set named `<project>/<project>.als`; put exported WAVs in `exported/` and prefix each filename with `<project> `, such as `dictionary norwegian.wav`. `AbletonParser` loads that set, derives locator metadata, and copies matching exports into the frontend asset catalog. Frontend generation refreshes `output.xml` from the active set.

The browser exposes each project as an `Ableton` property. Names containing spaces or hyphens also get camelCase aliases, so the `voice lines` project is `Ableton.voiceLines`; project metadata keeps the folder's exact name. Use `dictionary` for vocabulary and `voice lines` for feedback cues. Locators ending in `_array` group multiple cues. The `end` locator is a timeline boundary and should not become a practice word.
