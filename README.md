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

### Song catalogue and artist credits

The catalogue snapshot is keyed by the 1,134 song numbers seen in the live DonderHiroba score lists on 24 December 2026. It contains only song-title and artist metadata, not scores, player details, audio, lyrics or charts.

- `translations/songs.json5` contains English titles. Unverified literal translations and the source's unofficial aliases/romanisation fields are intentionally excluded.
- `translations/artists.json5` contains English artist spellings where a published credit or an unambiguous music-related English artist label was found.
- `translations/catalogue.json5` supplies song-number-based titles and credited artist names; the script displays credits in the score/ranking song list, preserving original names when no English spelling is known.
- `translations/artist-sources.json5` distinguishes direct publisher credits and community English-name records.

Sources: [Taiko Wiki's song metadata](https://github.com/taikowiki/taiko-song-database/tree/4086235f6605002c2ca87d57f2dfc8eb86bb28b0) (the `titleEn` field, not the explicitly unofficial `aliasEn`), the Japanese Taiko wiki's [official English Namco-title index](https://wikiwiki.jp/taiko-fumen/%E5%8F%8E%E9%8C%B2%E6%9B%B2/%E3%83%8A%E3%83%A0%E3%82%B3%E3%82%AA%E3%83%AA%E3%82%B8%E3%83%8A%E3%83%AB/%E8%8B%B1%E8%AA%9E), [Bandai Namco Rhythm Festival](https://dondafulfestival-20th.taiko-ch.net/en/music/songlist.php), [PopTapBeat](https://poptapbeat.taiko-ch.net/en/list/), [Touhou 2026](https://taiko.namco-ch.net/taiko/en/special/touhou2026/index.php), [Crypton's official tour credits](https://piapro.net/japantour2025/special-report_en.html), and [Wikidata](https://www.wikidata.org/) (English labels matched to exact Japanese music-related artist names, not assumed to be official for every artist). Where official English names are still unconfirmed, Japanese is kept rather than invented.


### Image-based interface labels

Version 0.2.0 also includes 30 same-dimension SVG replacements for Japanese text baked into common UI graphics. Category colours and active/inactive tab states remain distinct, and the original image URLs and link behavior remain untouched. See [UI image replacements](ui/README.md) for the current scope; untranslated artwork falls back to the original image.

Run `npm ci && npm test` to validate the catalogue and UI rules locally.


### Legacy CDN reconciliation (0.5.0)

The CDN's earlier release was **DonderHiroba Patch 0.4** with namespace
`https://clockworkstudios.net/`, not the identity used in the early GitHub
copy. Both install identities are supported:

- [Original CDN identity (GitHub)](https://raw.githubusercontent.com/Clockwork-Studios/donderhiroba-patch/main/donderhiroba.user.js)
- [Earlier GitHub identity](https://raw.githubusercontent.com/Clockwork-Studios/donderhiroba-patch/main/donderhiroba-patch.user.js)

Both have the same 0.5.0 code, icon, and GitHub update/download URLs. If both
are installed, the page marker prevents a second copy from running.
The original CDN location is a migration bridge; old data and artwork
remain available to older installations. The six original JSON5 dictionaries
are preserved under `translations/legacy/`; merged translations are under
`translations/` (including the original media references, rewards and
reviewed regular-expression rules). The user-authored 640 × 146 header artwork
is preserved in `ui/images/top_16_640.png`. The official Taiko song-list
website match has also been restored.

This pass audits the homepage, scores and rankings, player profile, history,
friends, player search, Dan-i Dojo, campaigns, challenge forms, tournament
search, card selection, FAQ, wardrobe and title editor, favoured song
selection, all five reward categories, and settings. It translates browser
tab titles, option labels without changing their submitted values, accessible
labels and dynamic counts. Individual obscure reward titles and long notices
may still retain their original Japanese wording. Official English names
are preferred; existing legacy translations and the few remaining readable
fallbacks are marked as unverified on hover. A user's personal data is
not included in the catalogue.
