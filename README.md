# DonderHiroba Translation Patch

An experimental browser userscript that translates known text strings on [DonderHiroba](https://donderhiroba.jp/), using the dictionaries in `translations/`.

## Install

1. Install a userscript manager such as [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. [Install the DonderHiroba Translation Patch](https://raw.githubusercontent.com/Clockwork-Studios/donderhiroba-patch/main/donderhiroba-patch.user.js).
3. Review the script permissions in your userscript manager and confirm the installation. Open DonderHiroba.

## Updates

The script's `@updateURL` and `@downloadURL` point to the same public GitHub raw file on `main`. Userscript managers can check the metadata's `@version` and download newer versions automatically.

The previous `userscript.js` path remains available at version 0.1.1 as a migration bridge for installed copies. It contains the new update URLs and the same original script ID (`@name` and `@namespace`). If your existing manager does not migrate automatically, install from the link above once.

For releases, edit `donderhiroba-patch.user.js` and increase `@version` before pushing to `main`. Keep the update and download URLs stable. Translation files are fetched from this repository directly; dictionary-only updates do not require a script installation or version bump. The original `userscript.js` compatibility file does not need to track future releases.

## Translation dictionaries

- `translations/ui.json5` — UI text
- `translations/songs.json5` — song names
- `translations/rewards.json5` — rewards

This is not an official localisation.
