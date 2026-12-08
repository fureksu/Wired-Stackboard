export interface Container { id: string; name: string; color: string; icon?: string }

export const PRIVATE_WINDOW = 'wired:private-window'

function request<T>(type: 'list' | 'open' | 'open-private', payload: Record<string, unknown> = {}): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = crypto.randomUUID()
    const timeout = window.setTimeout(() => finish(new Error('Firefox container companion is not available.')), type === 'list' ? 5000 : 1200)
    let retry: number | undefined
    function send() {
      window.postMessage({ source: 'wired-container-request', id, type, ...payload }, location.origin)
      if (type === 'list') retry = window.setTimeout(send, 250)
    }
    function finish(error?: Error, result?: T) {
      clearTimeout(timeout)
      clearTimeout(retry)
      window.removeEventListener('message', onMessage)
      if (error) reject(error)
      else resolve(result as T)
    }
    function onMessage(event: MessageEvent) {
      if (event.source !== window || event.origin !== location.origin || event.data?.source !== 'wired-container-response' || event.data.id !== id) return
      if (event.data.error) finish(new Error(event.data.error))
      else finish(undefined, event.data.result as T)
    }
    window.addEventListener('message', onMessage)
    send()
  })
}
let pendingList: Promise<Container[]> | null = null
export function listContainers(): Promise<Container[]> {
  if (!pendingList) {
    pendingList = request<Container[]>('list').finally(() => { pendingList = null })
  }
  return pendingList
}
export async function openInContainer(url: string, containerId: string, active = true): Promise<boolean> {
  const type = containerId === PRIVATE_WINDOW ? 'open-private' : 'open'
  try { return await request<boolean>(type, { url, containerId, active }) }
  catch (error) {
    if (type === 'open-private' && error instanceof Error && error.message === 'Firefox container companion is not available.') {
      throw new Error('Private windows require Wired Container Companion version 1.1 or later. Update the extension and reload this page.')
    }
    throw error
  }
}
