import { detectPhoto } from '../../../utils/ai/skinClient.js'
import { runLocalInference } from '../../../utils/ai/localLifecycle.js'
import { cachedRouter, prepareRouter, prepareModels } from '../../../utils/vision/routerCache.js'
import { useModels } from '../../../contexts/modelContext'
import { responseLanguage } from '../../../utils/ai/multilingual.js'
import { flags, assess } from '../../../utils/vision/urgency/index.js'
import { copy } from '../../../utils/vision/copy.js'
import { imageTypes, prepareAttachment } from '../../../utils/ai/skinImageInput.js'
import { useEffect, useRef, useState } from 'react'
import { FiArrowUp, FiCamera, FiImage, FiSquare, FiX } from 'react-icons/fi'
import { toast } from 'react-toastify'
import { useWorkspace } from '../../../contexts/Workspace'

export default function Composer({ draft, setDraft, image, setImage, onSend, onStop, pending, saving, canSend, input }) {
    const fileInput = useRef(null)
    const { t, experimentalBuild, setExperimentalSkin, language } = useWorkspace()
    const { cached, refresh } = useModels()
    const camera = useRef(null)
    const cameraVideo = useRef(null)
    const cameraSession = useRef({request:0, stream:null})
    const [cameraStatus, setCameraStatus] = useState('')
    const [cameraReady, setCameraReady] = useState(false)
    const v = copy[language]
    const details = useRef(null)
    const [info, setInfo] = useState({ selected: [] })
    const check = assess({ ...info, text: draft, image }, responseLanguage(draft, language))
    const update = (key, value) => setInfo({ ...info, [key]: value })
    const [preparing, setPreparing] = useState(false)
    const generation = useRef(0)
    const [stage, setStage] = useState('')
    const controller = useRef(null)
    useEffect(() => {
        const session = cameraSession.current
        return () => {
            controller.current?.abort()
            session.request++
            session.stream?.getTracks().forEach(track => track.stop())
        }
    }, [])
    useEffect(() => {
        if (cameraStatus === 'active' && cameraVideo.current) {
            cameraVideo.current.srcObject = cameraSession.current.stream
        }
    }, [cameraStatus])
    const idle = !pending && !saving && !preparing && !cameraStatus
    const submitAllowed = idle && canSend()
    const textOnlyAllowed = idle && image && check.level < 3 && canSend(true)

    async function inspect(preview) {
        const { file } = preview
        controller.current?.abort()
        const { signal } = controller.current = new AbortController()
        setPreparing(true)
        try {
            if (!experimentalBuild) { setStage('disabled'); return }
            if (!await cachedRouter()) {
                setStage('wait')
                await runLocalInference(signal, () => prepareRouter(signal))
                signal.throwIfAborted()
                await refresh()
            }
            signal.throwIfAborted()
            setExperimentalSkin(true)
            setStage('checking')
            const kind = await runLocalInference(signal, () => detectPhoto(file, signal))
            signal.throwIfAborted()
            if (kind==='skin' && !cached.vision) {
                setStage('wait')
                await runLocalInference(signal, () => prepareModels(signal))
                await refresh()
                signal.throwIfAborted()
            }
            if (details.current && ['external','fundus','skin'].includes(kind)) details.current.open=true
            setStage(kind === 'skin' ? 'skinReady' : kind === 'external' ? 'eyeFound' : kind === 'fundus' ? 'fundusFound' : kind === 'other' ? 'notSkinOrEye' : 'rejected')
            setImage({ ...preview, kind, confirmed: kind === 'skin' || kind === 'external' })
        } catch (error) {
            if (!signal.aborted) {
                setStage('retry')
                if (error.message === 'visionMemory') toast.error(v.memory)
            }
        } finally {
            if (!signal.aborted) setPreparing(false)
        }
    }

    async function choose(event) {
        const original = event.dataTransfer?.files[0] ?? event.target.files?.[0]
        if (event.target.files) event.target.value = ''
        if (original) await stagePhoto(original)
    }

    function closeCamera() {
        const session = cameraSession.current
        session.request++
        session.stream?.getTracks().forEach(track => track.stop())
        session.stream = null
        setCameraReady(false)
        setCameraStatus('')
    }

    async function openCamera() {
        if (!navigator.mediaDevices?.getUserMedia) return camera.current?.click()
        const session = cameraSession.current
        const request = ++session.request
        setCameraStatus('opening')
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio:false,
                video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},
            })
            if (session.request !== request) {
                stream.getTracks().forEach(track => track.stop())
                return
            }
            session.stream = stream
            setCameraStatus('active')
        } catch (error) {
            if (session.request !== request) return
            closeCamera()
            toast.error(error.name === 'NotAllowedError' ? v.cameraPermission : v.cameraUnavailable)
        }
    }

    async function capturePhoto() {
        const video = cameraVideo.current
        if (!video?.videoWidth || !video.videoHeight || cameraStatus !== 'active') return
        const request = cameraSession.current.request
        setCameraReady(false)
        try {
            const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight))
            const canvas = document.createElement('canvas')
            canvas.width = Math.round(video.videoWidth * scale)
            canvas.height = Math.round(video.videoHeight * scale)
            canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .92))
            if (request !== cameraSession.current.request) return
            if (!blob || blob.type !== 'image/jpeg') throw Error('capture')
            await stagePhoto(new File([blob], 'camera.jpg', {type:blob.type}))
        } catch {
            if (request === cameraSession.current.request) {
                setCameraReady(true)
                toast.error(v.cameraUnavailable)
            }
        }
    }

    async function stagePhoto(original) {
        if (saving || pending || preparing) return
        if (cameraStatus) closeCamera()
        const selection = ++generation.current
        setPreparing(true)
        setImage(null)
        setStage('checking')
        try {
            const file = await prepareAttachment(original)
            if (selection === generation.current && fileInput.current) {
                const preview = { file, name: file.name, kind: '', url: URL.createObjectURL(file), confirmed: false }
                setImage(preview)
                await inspect(preview)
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
                if (submitAllowed && await onSend(false, info.selected)) {
                    setInfo({ selected: [] })
                    if (details.current) details.current.open = false
                }
            }}>
            {check.level >= 3 && <p className="vision-feedback" role="alert">
                {v.title} · {check.level}/4 — {check.message}
            </p>}
            {image && ['external','fundus','skin'].includes(image.kind) && <p className="vision-feedback">{v.photoFlags}</p>}
            <details ref={details} className="vision-options">
                <summary>{v.optional}{info.selected.length > 0 && ' · ' + info.selected.length}</summary>
                <p>{v.note}</p>
                {Object.entries(flags).map(([key, labels]) => <label key={key}>
                    <input type="checkbox" checked={info.selected.includes(key)}
                        onChange={e => update('selected', e.target.checked ? [...info.selected, key] : info.selected.filter(k => k !== key))} />
                    {labels[language === 'bn' ? 2 : 1]}
                </label>)}
            </details>
            {cameraStatus && <section className="camera-preview" aria-label={v.camera}>
                {cameraStatus === 'active'
                    ? <video ref={cameraVideo} autoPlay muted playsInline onCanPlay={() => setCameraReady(true)} />
                    : <p role="status">{v.cameraOpening}</p>}
                <div className="care-actions">
                    <button className="secondary" type="button" disabled={!cameraReady} onClick={capturePhoto}>{v.takePhoto}</button>
                    <button className="secondary" type="button" onClick={closeCamera}>{v.closeCamera}</button>
                </div>
            </section>}
            {preparing && !image && <p role="status">{v.checking}</p>}
            {image && <div className="photo-preview">
                <img src={image.url} alt={t.attachment} />
                <div>
                    {stage === 'disabled' ? <p>{t.skinBuildUnavailable}</p> :
                        <p role="status">{v[stage]}</p>}
                    {stage === 'retry' && <button className="secondary" type="button" disabled={!idle} onClick={() => inspect(image)}>{v.retryPhoto}</button>}
                    {stage === 'rejected' && image.kind === 'unknown' && experimentalBuild &&
                        <button className="secondary" type="button" disabled={!idle} onClick={() => {
                            setImage({...image,kind:'external',confirmed:true})
                            setStage('externalSelected')
                            if (details.current) details.current.open=true
                        }}>{v.confirmExternal}</button>}
                    {image.kind === 'fundus' && <label><input type="checkbox" checked={Boolean(image.confirmed)}
                        onChange={e=>setImage({...image,confirmed:e.target.checked})}/> {v.retinaConsent}</label>}
                    {image.kind === 'skin' &&
                        <label><input type="checkbox" checked={Boolean(image.save)}
                            onChange={e => setImage({ ...image, save: e.target.checked })} /> {v.save}</label>
                    }
                </div>
                <button type="button" className="icon-button" disabled={saving}
                    onClick={() => { generation.current++; controller.current?.abort(); setPreparing(false); setImage(null) }}
                    aria-label={t.remove}><FiX /></button>
            </div>}
            {textOnlyAllowed && <button type="button" className="secondary"
                onClick={async () => { if (await onSend(true)) setInfo({ selected: [] }) }}>
                {v.textOnly}
            </button>}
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
                <button type="button" className="attach-button" disabled={!idle} onClick={openCamera}><FiCamera />{v.camera}</button>
                <input ref={fileInput} type="file" disabled={saving} accept={imageTypes.join(',')} hidden onChange={choose} />
                <button type="button" className="attach-button" disabled={saving || preparing || pending} onClick={() => fileInput.current?.click()}><FiImage />{t.attach}</button>
                {pending
                    ? <button type="button" className="send icon-button" aria-label={t.stop} onClick={onStop}><FiSquare /></button>
                    : <button type="submit" className="send icon-button" aria-label={t.send} disabled={!submitAllowed}><FiArrowUp /></button>}
            </div>
        </form>
    )
}



