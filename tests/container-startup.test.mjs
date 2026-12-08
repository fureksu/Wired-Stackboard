import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import ts from 'typescript'
import { randomUUID } from 'node:crypto'

const source = await readFile(new URL('../src/lib/containers.ts', import.meta.url), 'utf8')
const code = ts.transpile(source, { module: ts.ModuleKind.CommonJS })
const listeners = new Set()
let bridgeReady = false
let requests = 0
const window = {
  setTimeout, clearTimeout,
  addEventListener(type, fn) { if (type === 'message') listeners.add(fn) },
  removeEventListener(type, fn) { if (type === 'message') listeners.delete(fn) },
  postMessage(message) {
    requests++
    if (!bridgeReady) return
    queueMicrotask(() => {
      for (const listener of listeners) listener({ source: window, origin: 'http://127.0.0.1:8765', data: { source: 'wired-container-response', id: message.id, result: [{ id: 'firefox-container-1', name: 'Work', color: 'blue' }] } })
    })
  },
}
const context = { exports: {}, window, location: { origin: 'http://127.0.0.1:8765' }, crypto: { randomUUID }, clearTimeout, setTimeout, Error }
vm.runInNewContext(code, context)
setTimeout(() => { bridgeReady = true }, 150)
const containers = await context.exports.listContainers()
assert.equal(containers[0].name, 'Work', 'container indicators should load after the bridge starts late')
assert.ok(requests > 1, 'the list request should be retried')
assert.equal(listeners.size, 0, 'completed requests should remove their listener')
console.log('Delayed container bridge: passed')
