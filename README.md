# Wired

Wired began as a way to use [Stackboard](https://github.com/swole/stackboard) as a locally hosted start page in Mozilla Firefox, with a tile layout inspired by Firefox's own start page. It keeps Stackboard's spaces and stacks for organizing links while offering a resizable icon grid alongside the original column layout.

Wired also adds Firefox-specific features: an optional companion extension opens individual bookmarks in selected Firefox containers, and shows their container colors and icons on the board.

## Screenshots

### Tile view

![Wired tile view with sample bookmarks and container indicators](docs/screenshots/tile-view.png)

Arrange bookmarks in horizontal rows of tiles, adjust their size with the sidebar slider, and scroll longer rows. Colored frames and icons show assigned Firefox containers.

### Column view

![Wired column view with sample bookmarks](docs/screenshots/column-view.png)

Organize bookmarks in vertical stacks and switch between column and tile views from the sidebar.

### Bookmark settings

![Bookmark editing options](docs/screenshots/bookmark-settings.png)

Choose a custom icon, select a Firefox container, or set a bookmark to always open in a new tab.

These screenshots use sample bookmarks and simulated container details.

## Features

- Organize, reorder, search, and edit bookmarks across spaces and stacks.
- Switch between columns and a resizable icon grid.
- Choose themes, colors, and a custom background.
- Set a custom icon URL or open-in-new-tab preference for a bookmark.
- Export and import JSON backups, including bookmark preferences.
- Use the optional Firefox companion to open bookmarks in selected containers, with container icons and colored frames.
- Open selected bookmarks in a Firefox private window with companion version 1.1 or later.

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

Concealed spaces are excluded from the space list and search, but they are not encrypted or password protected. Their contents remain in browser storage and are included in JSON backups; keep backups private.

Site icons for public websites may be requested from Google's favicon service. Local network favicons are requested from the local site. Custom icon URLs are loaded from their specified hosts.

## Firefox containers

Install the optional [Wired Container Companion for Firefox](https://addons.mozilla.org/en-GB/firefox/addon/wired-container-companion/) to open bookmarks in containers. It requires access to Firefox containers and cookies. Edit a bookmark and choose a container; its icon and color appear on the bookmark. See the [companion README](firefox-container-companion/README.md) for installation and development details.

The **Private** choice in the concealed space requires companion version 1.1 or later and permission to run in private windows in Firefox's add-on settings. If the required companion or permission is unavailable, the bookmark is not opened in a regular window. The version in this repository may be newer than the published add-on. Container identifiers can differ between Firefox profiles, so reselect them after transferring a backup.

## Development

Run `npm run dev` for the development server. To check the build and standalone storage:

```bash
npm run build
node tests/bookmark-new-tab.test.mjs
node tests/container-companion.test.mjs
node tests/container-manifest.test.mjs
node tests/container-startup.test.mjs
node tests/hidden-space.test.mjs
```

The original Chrome extension's end-to-end tests do not target this standalone build.

## Credits and license

Wired is based on [Stackboard](https://github.com/swole/stackboard) by swole. The Love Letter Typewriter font is by [AKIRA-MIYAKE](https://github.com/AKIRA-MIYAKE/LoveLetterTypewriterTTL); its license is included alongside the font. The project is distributed under the [MIT License](LICENSE).
