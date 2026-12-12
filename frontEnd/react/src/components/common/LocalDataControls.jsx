import { useState } from 'react'
import { toast } from 'react-toastify'
import { useWorkspace } from '../../contexts/Workspace'
import { deleteMedicalData, exportConversations } from '../../utils/database/localData'

export default function LocalDataControls() {
    const { t, refreshHistory, historyReady } = useWorkspace()
    const [busy, setBusy] = useState(false)

    async function execute(action) {
        setBusy(true)
        try {
            await action()
        } catch {
            toast.error(t.storageError)
        } finally {
            setBusy(false)
        }
    }

    async function download() {
        const data = await exportConversations()
        const blob = new Blob([JSON.stringify(data)], { type: 'application/json' })
        const href = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = href
        link.download = 'careanywhere-conversations.json'
        link.click()
        setTimeout(() => URL.revokeObjectURL(href), 1000)
    }

    async function erase() {
        if (!window.confirm(t.confirmClear)) return
        await deleteMedicalData()
        await refreshHistory()
        toast.success(t.dataCleared)
    }

    return <section className="settings-card">
        <h2>{t.localData}</h2>
        <p>{t.localDataInfo}</p>
        <div className="resource-actions">
            <button className="secondary" disabled={busy || !historyReady} onClick={() => execute(download)}>{t.exportChats}</button>
            <button className="secondary danger" disabled={busy || !historyReady} onClick={() => execute(erase)}>{t.clearData}</button>
        </div>
    </section>
}
