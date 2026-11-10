export interface Container { id: string; name: string; color: string; icon?: string }

function request<T>(type: 'list' | 'open', payload: Record<string, unknown> = {}): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = crypto.randomUUID()
    const timeout = window.setTimeout(() => finish(new Error('Firefox container companion is not available.')), 1200)
    function finish(error?: Error, result?: T) {
      clearTimeout(timeout)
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
    window.postMessage({ source: 'wired-container-request', id, type, ...payload }, location.origin)
  })
}
let pendingList: Promise<Container[]> | null = null
export function listContainers(): Promise<Container[]> {
  if (!pendingList) {
    pendingList = request<Container[]>('list').finally(() => { pendingList = null })
  }
  return pendingList
}
export const openInContainer = (url: string, containerId: string, active = true) => request<boolean>('open', { url, containerId, active })
