import { Link } from 'react-router'
import { useModels } from '../../../contexts/modelContext'
import { routePhoto } from '../../../utils/vision/runtime.js'
import { flags, assess } from '../../../utils/vision/urgency/index.js'
import { copy } from '../../../utils/vision/copy.js'
import { imageTypes, prepareAttachment } from '../../../utils/ai/skinImageInput.js'
import { useRef, useState } from 'react'
import { FiArrowUp, FiImage, FiSquare, FiX } from 'react-icons/fi'
import { toast } from 'react-toastify'
import { useWorkspace } from '../../../contexts/Workspace'

export default function Composer({ draft, setDraft, image, setImage, onSend, onStop, pending, saving, canSend, input }) {
    const fileInput = useRef(null)
    const { t, experimentalSkin, language } = useWorkspace()
    const { cached } = useModels()
    const camera = useRef(null)
    const v = copy[language]
    const [info, setInfo] = useState({ selected: [] })
    const fields = ['duration', 'pain', 'history']
    const context = fields.filter(k => info[k]?.trim()).map(k => v[k] + ' — ' + info[k]).join(', ')
    const check = assess({ ...info, text: draft + ' ' + context, image }, language)
    const update = (key, value) => setInfo({ ...info, [key]: value })
    const [preparing, setPreparing] = useState(false)
    const generation = useRef(0)
    const submitAllowed = canSend(context) && check.level < 3 && (!image || routePhoto(image.kind) === 'skin') && !pending && !saving && !preparing

    async function choose(event) {
        const original = event.dataTransfer?.files[0] ?? event.target.files?.[0]
        if (event.target.files) event.target.value = ''
        if (saving || pending || preparing) return
        if (!original) return
        const selection = ++generation.current
        setPreparing(true)
        setImage(null)
        try {
            const file = await prepareAttachment(original)
            if (selection === generation.current && fileInput.current) {
                setImage({ file, name: file.name, kind: '', url: URL.createObjectURL(file), confirmed: false })
            }
        } catch (error) {
            if (selection === generation.current && fileInput.current) toast.error((t[error.message] ?? t.skinInvalid) + ' ' + v.invalid)
        } finally {
            if (selection === generation.current && fileInput.current) setPreparing(false)
        }
    }

    return (
        <form className="composer" autoComplete="off" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); choose(e) }}
            onSubmit={async event => {
                event.preventDefault()
                if (submitAllowed && await onSend(context)) setInfo({ selected: [] })
            }}>
            {check.level >= 3 && <p className="vision-feedback" role="alert">
                {v.title} · {check.level}/4 — {check.message}
            </p>}
            <details className="vision-options">
                <summary>{v.title} · {info.selected.length}</summary>
                <p>{v.note}</p>
                {Object.entries(flags).map(([key, labels]) => <label key={key}>
                    <input type="checkbox" checked={info.selected.includes(key)}
                        onChange={e => update('selected', e.target.checked ? [...info.selected, key] : info.selected.filter(k => k !== key))} />
                    {labels[language === 'bn' ? 2 : 1]}
                </label>)}
                {fields.map(key => <label key={key}>{v[key]}
                    <input type="text" maxLength={100} value={info[key] ?? ''} onChange={e => update(key, e.target.value)} />
                </label>)}
                <label><input type="checkbox" checked={Boolean(info.general)} onChange={e => update('general', e.target.checked)} />{v.general}</label>
            </details>
            {check.level < 3 && (context || image || info.general) && <p className="vision-feedback" role="status">
                {v.title} · {check.level}/4 — {check.message}
            </p>}
            {image && <div className="vision-feedback">
                <p role="status">{v.quality}</p>
                <select aria-label={v.type} value={image.kind} disabled={saving}
                    onChange={e => setImage({ ...image, kind: e.target.value, confirmed: false, save: false })}>
                    <option value="">{v.type}</option>
                    {['skin', 'external', 'fundus'].map(k => <option key={k} value={k}>{v[k]}</option>)}
                </select>
                {routePhoto(image.kind) === 'unavailable' && <p role="alert">{v.eye}</p>}
                {image.kind === 'skin' && !experimentalSkin && <p role="status">
                    {t.phaseImageDisabled} <Link to="/settings">{t.phaseExperimental}</Link>
                </p>}
                {image.kind === 'skin' && !cached.vision && <p role="status">
                    <Link to="/resources#skin-model">{t.skinMissing}</Link>
                </p>}
                {image.kind === 'skin' && <label><input type="checkbox" checked={Boolean(image.save)}
                    onChange={e => setImage({ ...image, save: e.target.checked })} /> {v.save}</label>}
            </div>}
            {image && <div className="attachment">
                <img src={image.url} alt={t.attachment} />
                <span>{image.name}</span>
                <button type="button" className="icon-button" disabled={saving || preparing} onClick={() => setImage(null)} aria-label={t.remove}><FiX /></button>
            </div>}
            {image?.kind === 'skin' && experimentalSkin && <label className="attachment">
                <input type="checkbox" checked={image.confirmed} disabled={saving || pending || preparing}
                    onChange={(event) => setImage({ ...image, confirmed: event.target.checked })} />
                {t.skinConfirm}
            </label>}
            <textarea ref={input} aria-label={t.input} placeholder={t.input} value={draft} readOnly={saving} rows={1}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault()
                        if (submitAllowed) event.currentTarget.form.requestSubmit()
                    }
                }} />
            <div className="composer-tools">
                <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={choose} />
                <button type="button" className="attach-button" disabled={saving || preparing || pending} onClick={() => camera.current.click()}>{v.camera}</button>
                <input ref={fileInput} type="file" disabled={saving} accept={imageTypes.join(',')} hidden onChange={choose} />
                <button type="button" className="attach-button" disabled={saving || preparing || pending} onClick={() => fileInput.current?.click()}><FiImage />{t.attach}</button>
                {pending
                    ? <button type="button" className="send icon-button" aria-label={t.stop} onClick={onStop}><FiSquare /></button>
                    : <button type="submit" className="send icon-button" aria-label={t.send} disabled={!submitAllowed}><FiArrowUp /></button>}
            </div>
        </form>
    )
}



