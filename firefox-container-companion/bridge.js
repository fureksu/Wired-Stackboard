// The page can request only the two restricted operations implemented in background.js.
window.addEventListener('message', async (event) => {
  if (event.source !== window || event.origin !== 'http://127.0.0.1:8765') return
  const request = event.data
  if (!request || request.source !== 'wired-container-request' || typeof request.id !== 'string') return
  if (request.type !== 'list' && request.type !== 'open' && request.type !== 'open-private') return
  try {
    const result = await browser.runtime.sendMessage({ type: request.type, url: request.url, containerId: request.containerId, active: request.active })
    window.postMessage({ source: 'wired-container-response', id: request.id, result }, event.origin)
  } catch (error) {
    window.postMessage({ source: 'wired-container-response', id: request.id, error: String(error.message || error) }, event.origin)
  }
})
