# Wired Firefox container companion

This optional companion lets Wired open individual bookmarks in Firefox containers. The source is included with the Wired repository. It only accepts requests from `http://127.0.0.1:8765` and requires Firefox's container and cookies permissions.

Install the signed [Wired Container Companion from Firefox Add-ons](https://addons.mozilla.org/en-GB/firefox/addon/wired-container-companion/). The published version may lag behind the source in this repository.

## Temporary installation

1. Run Wired at `http://127.0.0.1:8765/newtab.html`.
2. In Firefox, open `about:debugging#/runtime/this-firefox`.
3. Choose **Load Temporary Add-on** and select `manifest.json` from this directory.
4. Reload Wired, edit a bookmark, and select its container.

A configured bookmark opens a new tab in that container. Version 1.1 also supports opening selected bookmarks in a private window; allow the companion to run in private windows in Firefox add-on settings to use it. If the companion or selected container is unavailable, Wired reports an error instead of opening the bookmark in a different container. Container IDs can differ between Firefox profiles; reselect the container after transferring a backup.

Firefox removes temporarily loaded add-ons when it restarts. Standard Firefox requires Mozilla signing for permanent installation, including unlisted extensions. The source in this repository is not a signed installable extension.
