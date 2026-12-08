// Only the local Wired page may ask this extension to open a container tab.
browser.runtime.onMessage.addListener(async (message, sender) => {
  if (sender.id !== browser.runtime.id || !sender.url || new URL(sender.url).origin !== 'http://127.0.0.1:8765') return
  if (message?.type === 'list') {
    const identities = await browser.contextualIdentities.query({})
    return identities.map(({ cookieStoreId, name, color, icon }) => ({ id: cookieStoreId, name, color, icon }))
  }
  if (message?.type === 'open' || message?.type === 'open-private') {
    const target = new URL(message.url)
    if (!['http:', 'https:'].includes(target.protocol)) throw new Error('Only HTTP and HTTPS links can be opened')
    if (message.type === 'open-private') {
      if (!await browser.extension.isAllowedIncognitoAccess()) throw new Error('Allow Wired Container Companion to run in private windows in Firefox add-on settings')
      await browser.windows.create({ url: target.href, incognito: true, focused: message.active !== false })
      return true
    }
    if (typeof message.containerId !== 'string' || !await browser.contextualIdentities.get(message.containerId)) throw new Error('The selected container no longer exists')
    await browser.tabs.create({ url: target.href, cookieStoreId: message.containerId, active: message.active !== false })
    return true
  }
  throw new Error('Unknown request')
})
