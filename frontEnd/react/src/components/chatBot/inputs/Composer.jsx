import { imageTypes, prepareAttachment } from '../../../utils/ai/skinImageInput.js'
import { useRef, useState } from 'react'
import { FiArrowUp, FiImage, FiSquare, FiX } from 'react-icons/fi'
import { toast } from 'react-toastify'
import { useWorkspace } from '../../../contexts/Workspace'

export default function Composer({ draft, setDraft, image, setImage, onSend, onStop, pending, saving, canSend, input }) {
    const fileInput = useRef(null)
    const { t, experimentalSkin } = useWorkspace()
    const [preparing, setPreparing] = useState(false)
    const generation = useRef(0)
    const submitAllowed = canSend && !pending && !saving && !preparing

    async function choose(event) {
        const original = event.target.files[0]
        event.target.value = ''
        if (!original) return
        const selection = ++generation.current
        setPreparing(true)
        try {
            const file = await prepareAttachment(original)
            if (selection === generation.current && fileInput.current) {
                setImage({ file, name: file.name, url: URL.createObjectURL(file), confirmed: false })
            }
        } catch (error) {
            if (selection === generation.current && fileInput.current) toast.error(t[error.message] ?? t.skinInvalid)
        } finally {
            if (selection === generation.current && fileInput.current) setPreparing(false)
        }
    }

    return (
        <form className="composer" onSubmit={(event) => { event.preventDefault(); if (submitAllowed) onSend() }}>
            {image && <div className="attachment">
                <img src={image.url} alt={t.attachment} />
                <span>{image.name}</span>
                <button type="button" className="icon-button" disabled={saving || preparing} onClick={() => setImage(null)} aria-label={t.remove}><FiX /></button>
            </div>}
            {image && experimentalSkin && <label className="attachment">
                <input type="checkbox" checked={image.confirmed} disabled={saving || pending || preparing}
                    onChange={(event) => setImage({ ...image, confirmed: event.target.checked })} />
                {t.skinConfirm}
            </label>}
            <textarea ref={input} aria-label={t.input} placeholder={t.input} value={draft} readOnly={saving} rows={1}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault()
                        if (submitAllowed) onSend()
                    }
                }} />
            <div className="composer-tools">
                <input ref={fileInput} type="file" disabled={saving} accept={imageTypes.join(',')} hidden onChange={choose} />
                <button type="button" className="attach-button" disabled={saving || preparing} onClick={() => fileInput.current?.click()}><FiImage />{t.attach}</button>
                {pending
                    ? <button type="button" className="send icon-button" aria-label={t.stop} onClick={onStop}><FiSquare /></button>
                    : <button type="submit" className="send icon-button" aria-label={t.send} disabled={!submitAllowed}><FiArrowUp /></button>}
            </div>
        </form>
    )
}



