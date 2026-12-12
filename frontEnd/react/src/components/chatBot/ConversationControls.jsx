import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'react-toastify'
import { useWorkspace } from '../../contexts/Workspace'
import { deleteConversation, renameConversation } from '../../utils/database/localData'

export default function ConversationControls({ chat, disabled }) {
    const { t, refreshHistory } = useWorkspace()
    const navigate = useNavigate()
    const [title, setTitle] = useState(null)
    const [busy, setBusy] = useState(false)

    async function change(action) {
        setBusy(true)
        try {
            await action()
            await refreshHistory()
        } catch {
            toast.error(t.storageError)
        } finally {
            setBusy(false)
        }
    }

    return <div className="conversation-controls">
        {title === null
            ? <button className="secondary" disabled={disabled || busy} onClick={() => setTitle(chat.title)}>{t.renameChat}</button>
            : <form onSubmit={(event) => {
                event.preventDefault()
                change(async () => { await renameConversation(chat.id, title); setTitle(null) })
            }}>
                <input aria-label={t.conversationTitle} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} />
                <button className="secondary" type="submit" disabled={disabled || busy || !title.trim()}>{t.save}</button>
                <button className="secondary" type="button" onClick={() => setTitle(null)}>{t.cancel}</button>
            </form>}
        <button className="secondary danger" disabled={disabled || busy} onClick={() => {
            if (window.confirm(t.confirmDeleteChat)) {
                change(async () => { await deleteConversation(chat.id); navigate('/', { replace: true }) })
            }
        }}>{t.deleteChat}</button>
    </div>
}
