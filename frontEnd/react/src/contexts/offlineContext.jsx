import { createContext, useContext, useEffect, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'

const Offline = createContext(null)
let installEvent
const subscribers = new Set()

window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    installEvent = event
    subscribers.forEach((refresh) => refresh())
})
window.addEventListener('appinstalled', () => {
    installEvent = null
    subscribers.forEach((refresh) => refresh())
})

let registration
let refreshWorker
let shell = 'checking'
let updateAvailable = false

function publish() {
    subscribers.forEach((refresh) => refresh())
}

async function recheckShell(repair = false) {
    const worker = navigator.serviceWorker?.controller ?? registration?.active
    if (!worker) return
    const ready = await new Promise((resolve) => {
        const connection = new MessageChannel()
        function finish(value) {
            clearTimeout(timeout)
            connection.port1.close()
            resolve(value)
        }
        const timeout = setTimeout(() => finish(false), repair ? 30000 : 5000)
        connection.port1.onmessage = ({ data }) => finish(data === true)
        try {
            worker.postMessage({ type: 'CHECK_SHELL', repair }, [connection.port2])
        } catch {
            finish(false)
        }
    })
    shell = ready ? 'ready' : 'unavailable'
    publish()
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {

    refreshWorker = registerSW({
        immediate: true,
        onRegisteredSW(_url, result) {
            registration = result
            void recheckShell()
            if (registration?.waiting) updateAvailable = true
            publish()
        },
        onNeedRefresh() { updateAvailable = true; publish() },
        onOfflineReady() { shell = 'ready'; publish(); void recheckShell() },
        onRegisterError() { shell = 'unavailable'; publish() },
    })
} else {
    shell = 'unavailable'
}

export function OfflineProvider({ children }) {
    const [online, setOnline] = useState(navigator.onLine)
    const [, setVersion] = useState(0)
    useEffect(() => {
        const refresh = () => setVersion((value) => value + 1)
        const connection = () => setOnline(navigator.onLine)
        const check = () => {
            connection()
            registration?.update().catch(() => {})
        }
        subscribers.add(refresh)
        refresh()
        window.addEventListener('online', check)
        window.addEventListener('offline', connection)
        window.addEventListener('focus', check)
        return () => {
            subscribers.delete(refresh)
            window.removeEventListener('online', check)
            window.removeEventListener('offline', connection)
            window.removeEventListener('focus', check)
        }
    }, [])

    async function install() {
        if (!installEvent) return
        const event = installEvent
        installEvent = null
        setVersion((value) => value + 1)
        await event.prompt()
    }

    return <Offline.Provider value={{
        online, shell, updateAvailable, installable: Boolean(installEvent),
        install, recheckShell, applyUpdate: () => refreshWorker?.(true),
    }}>{children}</Offline.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOffline() {
    return useContext(Offline)
}


