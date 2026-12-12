import { checkShellEntries } from './checkShell.js'
import { cleanupOutdatedCaches, createHandlerBoundToURL, matchPrecache, precacheAndRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'

const manifest = self.__WB_MANIFEST
precacheAndRoute(manifest)
cleanupOutdatedCaches()

const root = new URL(self.registration.scope).pathname
const openShell = createHandlerBoundToURL(root + 'index.html')

// Serve only the versioned static shell. API and authentication requests bypass this route.
registerRoute(({ request, url, sameOrigin }) => {
    if (!sameOrigin || request.mode !== 'navigate' || !url.pathname.startsWith(root)) return false
    const relative = url.pathname.slice(root.length)
    return !/^(api|auth|oauth|aiModels|knowledge)(\/|$)/i.test(relative)
}, async ({ event }) => {
    try {
        return await openShell({ event })
    } catch {
        return (await matchPrecache(root + 'offline.html')) ?? Response.error()
    }
})

self.addEventListener('message', (event) => {
    if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting())
    if (event.data?.type !== 'CHECK_SHELL' || !event.ports[0]) return
    event.waitUntil((async () => {
        try {
            const entries = manifest.map((entry) => new URL(entry.url, self.registration.scope).href)
            const repair = event.data.repair
                ? (url) => createHandlerBoundToURL(url)({ event, request: new Request(url) })
                : undefined
            const ready = await checkShellEntries(entries, { match: matchPrecache, repair })
            event.ports[0].postMessage(ready)
        } catch {
            event.ports[0].postMessage(false)
        }
    })())
})

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

