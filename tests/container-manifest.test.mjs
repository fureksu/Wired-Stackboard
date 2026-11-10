import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const manifest = JSON.parse(await readFile(new URL('../firefox-container-companion/manifest.json', import.meta.url)))
assert.ok(manifest.content_scripts.some(script => script.matches.includes('http://127.0.0.1/*')), 'Firefox must inject the bridge into 127.0.0.1 pages without a port in the match pattern')
assert.ok(manifest.permissions.includes('http://127.0.0.1/*'), 'Firefox host permission must omit the port')
console.log('Firefox localhost manifest patterns: passed')
