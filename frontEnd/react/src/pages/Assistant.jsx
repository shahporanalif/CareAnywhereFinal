import ReadReply from '../components/common/ReadReply'
import VoiceInput from '../components/common/VoiceInput'
import { answerLanguage } from '../utils/ai/multilingual.js'
import Review from '../components/common/Review'
import { libraryCopy } from '../utils/libraryCopy.js'
import { canSubmitOffline, fixtureBook } from '../utils/offline/readiness.js'
import { languageIssue } from '../utils/ai/brief.js'
import { copy } from '../utils/vision/copy.js'
import { runLocalInference } from '../utils/ai/localLifecycle.js'
import { useEffect, useRef, useState } from 'react'
import { FiActivity, FiArrowUpRight, FiBookOpen, FiBarChart2, FiDroplet, FiEye } from 'react-icons/fi'
import { useNavigate } from 'react-router'
import { toast } from 'react-toastify'
import { loadAttachment, saveMessage } from '../utils/database/localData'
import { answerWithImage } from '../utils/ai/answerWithImage.js'
import { useModels } from '../contexts/modelContext'
import ConversationControls from '../components/chatBot/ConversationControls'
import SavedAttachment from '../components/chatBot/responses/SavedAttachment'
import { useOffline } from '../contexts/offlineContext'
import { useWorkspace } from '../contexts/Workspace'
import Composer from '../components/chatBot/inputs/Composer'
import Response, { PdfReferences } from '../components/chatBot/responses/Response'

const promptIcons = [FiDroplet, FiEye, FiBookOpen, FiBarChart2]

export default function Assistant({ chatId, workspaceKey }) {
    const { updateAvailable, applyUpdate } = useOffline()
    const { chats, historyReady, databaseReady, refreshHistory, language, experimentalSkin, t } = useWorkspace()
    const navigate = useNavigate()
    const models = useModels()
    const { cached, device, reportGpuFailure } = models
    const latest = useRef(models)
    useEffect(() => { latest.current = models }, [models])
    const initialChat = chats.find(({ id }) => id === chatId)
    const [activeId, setActiveId] = useState(initialChat?.id)
    const [draft, setDraft] = useState('')
    const [image, setImage] = useState(null)
    const [previews,setPreviews]=useState([])
    const [saving, setSaving] = useState(false)
    const [processing, setProcessing] = useState(null)
    const [outcome, setOutcome] = useState(null)
    const [stream, setStream] = useState(null)
    const operation = useRef(null)
    const savePending = useRef(false)
    const urls = useRef(new Set())
    const textarea = useRef(null)
    const bottom = useRef(null)
    const chat = chats.find(({ id }) => id === activeId)

    function canSubmit(text, hasImage, confirmed, kind) {
        return canSubmitOffline({
            database: historyReady && databaseReady, text,
            imageReady: hasImage && confirmed && experimentalSkin && device.vision && (cached.vision || kind==='fundus' || kind==='external'),
        })
    }

    useEffect(() => {
        const imageUrls = urls.current
        return () => {
            operation.current?.abort()
            imageUrls.forEach((url) => URL.revokeObjectURL(url))
            imageUrls.clear()
        }
    }, [])

    useEffect(() => {
        bottom.current?.scrollIntoView({ block: 'nearest' })
    }, [chat?.messages.length, processing, outcome, stream])

    function updateImage(next) {
        if (image && image.url !== next?.url) {
            URL.revokeObjectURL(image.url)
            urls.current.delete(image.url)
        }
        if (next) urls.current.add(next.url)
        setImage(next)
    }

    async function respond(id, message, previous = [], transient) {
        if (operation.current || !canSubmit(message.text, message.imageName || transient, message.skinConfirmed, message.photoKind)) return
        const controller = new AbortController()
        operation.current = controller
        setOutcome(null)
        setStream(null)
        setProcessing('ragSearching')
        try {
            const photo = transient ?? (message.imageName ? await loadAttachment(message.id) : null)
            controller.signal.throwIfAborted()
            const response = await runLocalInference(controller.signal, () => answerWithImage({
                useBackend:true, pending: message.clarification, knowledgeReady: latest.current.knowledge,
                expectsPhoto: Boolean(message.imageName || message.photoKind), photoKind: message.photoKind ?? 'skin', selected: message.selected, question: message.text, history: previous, locale: language, signal: controller.signal,
                getLanguage: () => ({ ready: latest.current.gpuReady, reason: languageIssue(latest.current) }), embeddingReady: latest.current.embeddingReady, reportGpuFailure,
                publish: setStream, status: setProcessing,
            }, photo, message.skinConfirmed, experimentalSkin))
            controller.signal.throwIfAborted()
            const access = {
                offline:navigator.onLine===false,
                urgent:response.blocks.some(b=>b.urgent),
                cited:response.blocks.some(b=>b.type==='source'),
            }
            await saveMessage(id, { ...response, access, replyTo: message.id })
            await refreshHistory()
        } catch (error) {
            if (!controller.signal.aborted) {
                setOutcome({ message, reason: t[error.message] ? error.message : 'ragFailed' })
            }
        } finally {
            if (operation.current === controller) {
                operation.current = null
                setProcessing(null)
                setStream(null)
            }
        }
    }

    function stop() {
        operation.current?.abort()
        operation.current = null
        const message = chat?.messages.at(-1)
        setOutcome({ reason: 'stopped', message: message?.role === 'user' ? message : undefined })
        setProcessing(null)
        setStream(null)
    }

    async function send(textOnly = false, selected = []) {
        const photo = textOnly ? null : image
        const text = draft.trim()
        if (text.length > 1200) { toast.error(t.ragTooLong); return }
        if (!canSubmit(text, photo, photo?.confirmed, photo?.kind) || operation.current || savePending.current) return
        savePending.current = true
        setSaving(true)
        const id = activeId ?? crypto.randomUUID()
        const message = { id: crypto.randomUUID(), role: 'user', text, selected,
            clarification: photo ? undefined : chat?.messages.at(-1)?.pending, photoKind: photo?.kind, transientPhoto: Boolean(photo && !photo.save),
            imageName: photo?.save ? photo.name : undefined, skinConfirmed: photo?.confirmed }
        try {
            await saveMessage(id, message, { newTitle: activeId ? undefined : (text || photo.name).slice(0, 160), attachment: photo?.save ? photo.file : undefined })
            if (message.transientPhoto) setPreviews(old=>[...old.slice(-2),{id:message.id,file:photo.file}])
            await refreshHistory()
            setActiveId(id)
            if (!activeId) navigate('/chat/' + id, { replace: true, state: { workspaceKey } })
            setDraft('')
            updateImage(null)
            const previous = chat?.messages.filter(({ role, text: value }) => role === 'user' && value).map(({ text: value }) => value)
            void respond(id, message, previous, photo?.file)
            return true
        } catch {
            toast.error(t.storageError)
        } finally {
            savePending.current = false
            setSaving(false)
        }
    }

    const originalMessages = new Map(chat?.messages.filter(message=>message.role==='user').map(message=>[message.id,message]))
    const replyLanguage = message => {
        if (message.language || message.pending?.language) return message.language || message.pending.language
        const original = originalMessages.get(message.replyTo)
        return answerLanguage(original?.text ?? '', language, original?.clarification)
    }

    return (
        <div className="assistant">
            {chat ? (
                <><ConversationControls chat={chat} disabled={saving} /><div className="thread" role="log" aria-label={t.assistant}>
                    <div className="thread-inner">
                        {chat.messages.map((message) => <article key={message.id} className={'message ' + message.role}>
                            <h2>{message.role === 'user' ? t.you : t.assistant}</h2>

                            {import.meta.env.VITE_CAREANYWHERE_QA === 'true' && message.timing &&
                                <pre aria-label="QA timing">{JSON.stringify(message.timing)}</pre>}
                            {message.text && <Response block={{ type: 'text', text: message.text }} />}
                            {message.transientPhoto && <SavedAttachment id={message.id} name={t.attachment}
                                temporary file={previews.find(p=>p.id===message.id)?.file}
                                label={copy[language].temporary} expired={copy[language].removed} />}
                            {message.imageName && <SavedAttachment id={message.id} name={message.imageName} label={t.attachment} />}
                            {import.meta.env.VITE_CAREANYWHERE_QA !== 'true' &&
                                message.blocks?.some((block) => fixtureBook({ title: block.source?.title })) &&
                                <p className="warning">{t.phaseQaFixture}</p>}
                            {message.blocks?.filter(b=>b.type!=='source').map((block, index) => <Response key={index} block={block} language={replyLanguage(message)} onSelect={setDraft} />)}
                            {message.blocks?.some(b=>b.type==='source') && <footer className="pdf-footer">
                                <strong><FiBookOpen aria-hidden="true" /> {language==='bn'?'তথ্যসূত্র':'References'} · PDF</strong>
                                <PdfReferences blocks={message.blocks} />
                                <ReadReply message={message} language={replyLanguage(message)} />
                            </footer>}
                            {message.clinicianFollowup && <p className="plain-text">{replyLanguage(message)==='bn'
                                ? 'কারণ নিশ্চিত করতে এবং উপযুক্ত চিকিৎসার জন্য চিকিৎসক বা কাছের ক্লিনিকের সঙ্গে যোগাযোগ করুন।'
                                : 'Contact a clinician or a nearby clinic to confirm the cause and discuss appropriate care.'}</p>}
                        </article>)}
                        {processing && <p className="processing" role="status"><span />{t[processing]}</p>}
                        {stream && <article className="message assistant">
                            <h2>{t.assistant}</h2><p className="specialty">{t.ragAI}</p>
                            {stream.blocks.map((block, index) => <Response key={index} block={block} language={language} />)}
                        </article>}
                        {outcome && <div className="result" role="status">
                            <Response block={{ type: 'warning', text: t[outcome.reason] }} />
                            {outcome.message && <button className="secondary"
                                disabled={outcome.message.transientPhoto || !canSubmit(outcome.message.text, outcome.message.imageName, outcome.message.skinConfirmed, outcome.message.photoKind)}
                                onClick={() => respond(activeId, outcome.message)}>{t.retry}</button>}
                        </div>}
                        <div ref={bottom} />
                    </div>
                </div></>
            ) : (
                <section className="welcome" aria-labelledby="welcome-title">
                    <div className="welcome-inner">
                        <div className="hero-mark"><FiActivity /></div>
                        <p className="specialty">{t.specialty}</p>
                        <h1 id="welcome-title">{t.welcome}</h1>
                        <p className="intro">{libraryCopy[language].ask}</p>
                        <div className="suggestions">
                            {t.suggestions.map(([title, prompt], index) => {
                                const Icon = promptIcons[index]
                                return <button key={title} className="suggestion" onClick={() => { setDraft(prompt); textarea.current?.focus() }}>
                                    <span className="suggestion-icon"><Icon /></span>
                                    <span className="suggestion-copy"><strong>{title}</strong><small>{prompt}</small></span>
                                    <FiArrowUpRight className="prompt-arrow" />
                                </button>
                            })}
                        </div>
                    </div>
                </section>
            )}
            <div className="composer-area">
                {updateAvailable && !processing && !saving && !draft && !image && <button className="secondary" onClick={applyUpdate}>{t.updateApp}</button>}
                {historyReady && !databaseReady && <p role="alert">{t.storageError}</p>}
                <div className="care-actions">
                    <VoiceInput key={activeId ?? 'new'} language={language} setDraft={setDraft} disabled={saving||Boolean(processing)} />
                    <button type="button" className="secondary" onClick={()=>navigate('/resources#nearby')}>{libraryCopy[language].tabs[3]}</button>
                </div>
                <div className="care-tools"><Review key={activeId ?? 'new'} chat={chat} language={language}/></div>
                <Composer draft={draft} setDraft={setDraft} image={image} setImage={updateImage} onSend={send} onStop={stop}
                    pending={Boolean(processing)} saving={saving || !historyReady}
                    canSend={textOnly => canSubmit(draft.trim(), textOnly ? null : image, image?.confirmed, image?.kind)} input={textarea} />
                <Response block={{ type: 'warning', text: t.disclaimer }} />
            </div>
        </div>
    )
}










