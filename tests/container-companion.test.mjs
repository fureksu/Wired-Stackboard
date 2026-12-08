import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

let handler
const opened = []
const privateWindows = []
let allowPrivate = true
const browser = {
  runtime: { id: 'companion', onMessage: { addListener(fn) { handler = fn } } },
  contextualIdentities: {
    async query() { return [{ cookieStoreId: 'firefox-container-1', name: 'Work', color: 'blue', icon: 'briefcase' }] },
    async get(id) { return id === 'firefox-container-1' ? { cookieStoreId: id } : null },
  },
  tabs: { async create(options) { opened.push(options) } },
  extension: { async isAllowedIncognitoAccess() { return allowPrivate } },
  windows: { async create(options) { privateWindows.push(options) } },
}
vm.runInNewContext(await readFile(new URL('../firefox-container-companion/background.js', import.meta.url), 'utf8'), { browser, URL, Error })
const sender = { id: 'companion', url: 'http://127.0.0.1:8765/newtab.html' }
const container = (await handler({ type: 'list' }, sender))[0]
assert.equal(container.name, 'Work')
assert.equal(container.icon, 'briefcase')
assert.equal(container.color, 'blue')
await handler({ type: 'open', url: 'https://example.com/', containerId: 'firefox-container-1' }, sender)
assert.equal(opened[0].cookieStoreId, 'firefox-container-1')
await assert.rejects(handler({ type: 'open', url: 'javascript:alert(1)', containerId: 'firefox-container-1' }, sender))
await assert.rejects(handler({ type: 'open', url: 'https://example.com', containerId: 'missing' }, sender))
await handler({ type: 'open-private', url: 'https://example.com/private' }, sender)
assert.equal(privateWindows.length, 1)
assert.equal(privateWindows[0].incognito, true)
assert.equal(privateWindows[0].url, 'https://example.com/private')
allowPrivate = false
await assert.rejects(handler({ type: 'open-private', url: 'https://example.com/private' }, sender), /Allow Wired Container Companion/)
await assert.rejects(handler({ type: 'open-private', url: 'javascript:alert(1)' }, sender))
assert.equal(privateWindows.length, 1)
assert.equal(opened.length, 1)
assert.equal(await handler({ type: 'list' }, { ...sender, url: 'https://example.com/' }), undefined)
console.log('Container companion request validation: passed')
