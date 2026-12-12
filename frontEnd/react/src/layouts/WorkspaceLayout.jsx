import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'
import { ToastContainer } from 'react-toastify'
import { useWorkspace } from '../contexts/Workspace'
import Header from '../components/header/Header'
import Sidebar from '../components/sidebar/Sidebar'

export default function WorkspaceLayout() {
    const [mobile, setMobile] = useState(() => matchMedia('(max-width: 800px)').matches)
    const [drawer, setDrawer] = useState(false)
    const [desktop, setDesktop] = useState(true)
    const { dark, t } = useWorkspace()
    const expanded = mobile ? drawer : desktop

    useEffect(() => {
        const media = matchMedia('(max-width: 800px)')
        const update = () => { setMobile(media.matches); setDrawer(false) }
        media.addEventListener('change', update)
        return () => media.removeEventListener('change', update)
    }, [])

    useEffect(() => {
        if (!drawer) return
        const close = (event) => {
            if (event.key === 'Escape') {
                setDrawer(false)
                document.querySelector('.nav-toggle')?.focus()
            }
        }
        window.addEventListener('keydown', close)
        return () => window.removeEventListener('keydown', close)
    }, [drawer])

    return (
        <div className="workspace">
            <Header expanded={expanded} onNavigate={() => setDrawer(false)} onToggle={() => mobile ? setDrawer(!drawer) : setDesktop(!desktop)} />
            <div className={expanded ? 'workspace-body expanded' : 'workspace-body'}>
                {drawer && <button className="scrim" onClick={() => setDrawer(false)} aria-label={t.closeNav} />}
                {expanded && <Sidebar onNavigate={() => setDrawer(false)} />}
                <main className="main" inert={drawer || undefined}><Outlet /></main>
            </div>
            <ToastContainer position="bottom-right" theme={dark ? 'dark' : 'light'} />
        </div>
    )
}
