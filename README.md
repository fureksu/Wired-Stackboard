# Wired

Wired is a locally hosted browser start page built from [Stackboard](https://github.com/swole/stackboard). Organize links into spaces and stacks, and choose between a column layout and an icon grid. An optional Firefox companion can open individual bookmarks in selected containers.

## Features

- Organize, reorder, search, and edit bookmarks across spaces and stacks.
- Switch between columns and a resizable icon grid.
- Choose themes, colors, and a custom background.
- Set a custom icon URL or open-in-new-tab preference for a bookmark.
- Export and import JSON backups, including bookmark preferences.
- Use the optional Firefox companion to open bookmarks in selected containers.

## Run locally

Install Node.js and Python 3. From the repository directory, run:

```bash
npm install
npm run build
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Open [http://127.0.0.1:8765/newtab.html](http://127.0.0.1:8765/newtab.html). Keep the server running while using Wired. To use it as a Firefox new-tab page, configure a compatible new-tab extension to open that address.

## Storage and backups

Wired stores bookmarks and preferences in the browser's local storage for the local server address. Each browser and profile has separate storage; data does not sync automatically. Use **Settings → Export JSON** to save a backup and **Import JSON** to restore or copy it. Clearing the site's browser data can remove your board.

Site icons for public websites may be requested from Google's favicon service. Local network favicons are requested from the local site. Custom icon URLs are loaded from their specified hosts.

## Firefox containers

The optional [Firefox container companion](firefox-container-companion/README.md) is included in this repository. It requires access to Firefox containers and cookies. After loading the companion, edit a bookmark to select its container.

Standard Firefox requires Mozilla signing for permanent extension installation. The included companion can be loaded temporarily for testing and must then be reloaded after Firefox restarts. Container identifiers can differ between Firefox profiles, so reselect them after transferring a backup.

## Development

Run `npm run dev` for the development server. To check the build and standalone storage:

```bash
npm run build
node tests/bookmark-new-tab.test.mjs
node tests/container-companion.test.mjs
node tests/container-manifest.test.mjs
```

The original Chrome extension's end-to-end tests do not target this standalone build.

## Credits and license

Wired is based on [Stackboard](https://github.com/swole/stackboard) by swole. The Love Letter Typewriter font is by [AKIRA-MIYAKE](https://github.com/AKIRA-MIYAKE/LoveLetterTypewriterTTL); its license is included alongside the font. The project is distributed under the [MIT License](LICENSE).
