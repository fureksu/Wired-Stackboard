import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import vm from 'node:vm'

const values = new Map()
globalThis.localStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) }
globalThis.window = { addEventListener() {} }
vm.runInThisContext(await readFile(new URL('../public/standalone.js', import.meta.url), 'utf8'))
globalThis.chrome = window.chrome
const require = createRequire(import.meta.url)
const esbuild = createRequire(require.resolve('vite/package.json'))('esbuild')
const dir = await mkdtemp(join(tmpdir(), 'wired-hidden-test-'))
try {
  const bundle = join(dir, 'test.mjs')
  await esbuild.build({ stdin: { contents: "export * from './src/lib/bookmarks.ts'; export * from './src/lib/search.ts'", resolveDir: new URL('..', import.meta.url).pathname, loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', outfile: bundle })
  const { createSpace, ensureHiddenSpace, createStack, createBookmark, readTree, searchTree, exportBackup, importBackup } = await import(pathToFileURL(bundle).href)
  const visible = await createSpace('Visible', '🌟')
  const hidden = await ensureHiddenSpace()
  assert.equal(await ensureHiddenSpace(), hidden)
  const stack = await createStack(hidden, 'Hidden stack')
  await createBookmark(stack, 'Unique hidden bookmark', 'https://example.test/hidden', '', 'wired:private-window')
  const tree = await readTree()
  assert.equal(tree.spaces.find(s => s.id === hidden).hidden, true)
  assert.equal(tree.spaces.find(s => s.id === visible).hidden, false)
  assert.equal(searchTree(tree, 'Unique hidden bookmark').length, 0)
  const backup = await exportBackup()
  assert.equal(backup.spaces.find(s => s.hidden).stacks[0].bookmarks[0].title, 'Unique hidden bookmark')
  assert.equal(backup.spaces.find(s => s.hidden).stacks[0].bookmarks[0].containerId, 'wired:private-window')
  await importBackup(backup)
  const restored = await readTree()
  assert.equal(restored.spaces.filter(s => s.hidden).length, 1)
  assert.equal(restored.spaces.find(s => s.hidden).stacks.length, 2)
  assert.equal(restored.spaces.find(s => s.hidden).stacks[1].bookmarks[0].containerId, 'wired:private-window')
  assert.equal(searchTree(restored, 'Unique hidden bookmark').length, 0)
  console.log('Hidden space storage, search exclusion, backup and import: passed')
} finally { await rm(dir, { recursive: true, force: true }) }
