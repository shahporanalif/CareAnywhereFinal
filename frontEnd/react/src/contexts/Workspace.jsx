import { imageEnabled } from '../utils/offline/readiness.js'
import { createContext, useContext, useEffect, useState } from 'react'
import { liveQuery } from 'dexie'
import { toast } from 'react-toastify'
import { strings } from '../utils/locale'
import { loadHistory, migrateLegacyConversations } from '../utils/database/localData'

const Workspace = createContext(null)
const key = 'careanywhere-preferences-v1'
const experimentalBuild = import.meta.env.VITE_ENABLE_EXPERIMENTAL_SKIN === 'true' ||
    (import.meta.env.MODE === 'desktop' && ['localhost','127.0.0.1','[::1]'].includes(window.location.hostname))

function load() {
    try {
        return JSON.parse(localStorage.getItem(key) ?? localStorage.getItem('careanywhere-workspace-v1')) ?? {}
    } catch {
        return {}
    }
}

export function WorkspaceProvider({ children }) {
    const [initial] = useState(load)
    const [chats, setChats] = useState([])
    const [databaseReady, setDatabaseReady] = useState(false)
    const [experimentalSkin, setExperimentalSkin] = useState(initial.experimentalSkin === true)
    const [historyReady, setHistoryReady] = useState(false)
    const [theme, setTheme] = useState(initial.theme ?? 'system')
    const [language, setLanguage] = useState(initial.language ?? 'en')
    const [dark, setDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
    const t = strings[language] ?? strings.en

    useEffect(() => {
        let active = true
        let subscription
        const failed = () => {
            if (active) {
                setDatabaseReady(false)
                toast.error(t.storageError, { toastId: 'database' })
                setHistoryReady(true)
            }
        }
        migrateLegacyConversations().then(() => {
            if (!active) return
            subscription = liveQuery(loadHistory).subscribe({
                next({ conversations }) {
                    setDatabaseReady(true)
                    setChats(conversations)
                    setHistoryReady(true)
                },
                error: failed,
            })
        }, failed)
        return () => { active = false; subscription?.unsubscribe() }
    }, [t])

    useEffect(() => {
        const media = matchMedia('(prefers-color-scheme: dark)')
        const update = () => setDark(media.matches)
        media.addEventListener('change', update)
        return () => media.removeEventListener('change', update)
    }, [])

    useEffect(() => {
        document.documentElement.dataset.theme = theme === 'system' ? (dark ? 'dark' : 'light') : theme
        document.documentElement.lang = language
        try {
            localStorage.setItem(key, JSON.stringify({ theme, language, experimentalSkin }))
        } catch {
            toast.error(t.storageError, { toastId: 'preferences' })
        }
    }, [theme, dark, language, experimentalSkin, t])

    async function refreshHistory() {
        setChats((await loadHistory()).conversations)
    }

    return <Workspace.Provider value={{
        chats, historyReady, databaseReady, refreshHistory, theme, setTheme, language, setLanguage,
        experimentalBuild, setExperimentalSkin, experimentalSkin: imageEnabled(experimentalBuild, experimentalSkin),
        dark: theme === 'system' ? dark : theme === 'dark', t,
    }}>{children}</Workspace.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWorkspace() {
    return useContext(Workspace)
}


