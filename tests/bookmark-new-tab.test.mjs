import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import vm from 'node:vm'

// Exercise the standalone storage in isolation, without touching browser data.
const values = new Map()
const localStorage = {
  getItem: key => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, String(value)),
  removeItem: key => values.delete(key),
}
const window = { addEventListener() {} }
Object.assign(globalThis, { localStorage, window })
vm.runInThisContext(await readFile(new URL('../public/standalone.js', import.meta.url), 'utf8'))
globalThis.chrome = window.chrome
const require = createRequire(import.meta.url)
const viteRequire = createRequire(require.resolve('vite/package.json'))
const esbuild = viteRequire('esbuild')
const dir = await mkdtemp(join(tmpdir(), 'stackboard-test-'))
const bundle = join(dir, 'bookmarks.mjs')
await esbuild.build({ entryPoints: [new URL('../src/lib/bookmarks.ts', import.meta.url).pathname], bundle: true, platform: 'node', format: 'esm', outfile: bundle })
const { ensureRoot, createSpace, createStack, createBookmark, updateBookmark, readTree, exportBackup, importBackup, snapshotNode, deleteBookmark, restoreSnapshot } = await import(pathToFileURL(bundle).href)
await ensureRoot()
const space = await createSpace('Test', '🧭')
const stack = await createStack(space, 'Links')
const bookmark = await createBookmark(stack, 'Example', 'https://example.com')
assert.equal((await readTree()).spaces[0].stacks[0].bookmarks[0].openInNewTab, false)
await updateBookmark(bookmark, 'Example', 'https://example.com', true, 'firefox-container-1')
assert.equal((await readTree()).spaces[0].stacks[0].bookmarks[0].openInNewTab, true)
assert.equal((await readTree()).spaces[0].stacks[0].bookmarks[0].containerId, 'firefox-container-1')
const backup = await exportBackup()
assert.equal(backup.spaces[0].stacks[0].bookmarks[0].containerId, 'firefox-container-1')
assert.equal(backup.spaces[0].stacks[0].bookmarks[0].openInNewTab, true)
const snapshot = await snapshotNode(bookmark)
await deleteBookmark(bookmark)
await restoreSnapshot(snapshot)
assert.equal((await readTree()).spaces[0].stacks[0].bookmarks[0].openInNewTab, true)
assert.equal((await readTree()).spaces[0].stacks[0].bookmarks[0].containerId, 'firefox-container-1')
await importBackup(backup)
assert.equal((await readTree()).spaces[1].stacks[0].bookmarks[0].containerId, 'firefox-container-1')
assert.equal((await readTree()).spaces[1].stacks[0].bookmarks[0].openInNewTab, true)
const restored = (await readTree()).spaces[0].stacks[0].bookmarks[0]
await updateBookmark(restored.id, restored.title, restored.url, false)
assert.equal((await readTree()).spaces[0].stacks[0].bookmarks[0].openInNewTab, false)
assert.equal((await readTree()).spaces[0].stacks[0].bookmarks[0].containerId, '')
const iconUrl = 'https://example.com/project/favicon.png'
const withIcon = await createBookmark(stack, 'Custom icon', 'https://example.com/project/', iconUrl)
const getIcon = async (id) => (await readTree()).spaces.flatMap(s => s.stacks).flatMap(s => s.bookmarks).find(b => b.id === id)?.faviconUrl
assert.equal(await getIcon(withIcon), iconUrl)
await updateBookmark(withIcon, 'Renamed', 'https://example.com/project/', false, '', iconUrl)
assert.equal(await getIcon(withIcon), iconUrl)
const iconBackup = await exportBackup()
assert.equal(iconBackup.spaces[0].stacks[0].bookmarks.find(b => b.title === 'Renamed').faviconUrl, iconUrl)
const iconSnapshot = await snapshotNode(withIcon)
await deleteBookmark(withIcon)
const iconRestored = await restoreSnapshot(iconSnapshot)
assert.equal(await getIcon(iconRestored), iconUrl)
await importBackup(iconBackup)
assert.equal((await readTree()).spaces[2].stacks[0].bookmarks.find(b => b.title === 'Renamed').faviconUrl, iconUrl)
await rm(dir, { recursive: true, force: true })
console.log('Bookmark new-tab storage, backup, import and undo: passed')
