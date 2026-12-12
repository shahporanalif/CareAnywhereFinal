import { canSubmitOffline, fixtureBook } from '../utils/offline/readiness.js'
import { languageIssue } from '../utils/ai/brief.js'
import { copy } from '../utils/vision/copy.js'
import { urgentQuestion } from '../utils/ai/retrieval.js'
import { runLocalInference } from '../utils/ai/localLifecycle.js'
import { useEffect, useRef, useState } from 'react'
import { FiActivity, FiArrowUpRight, FiBookOpen, FiClipboard, FiDroplet, FiEye } from 'react-icons/fi'
import { Link, useNavigate } from 'react-router'
import { toast } from 'react-toastify'
import { loadAttachment, saveMessage } from '../utils/database/localData'
import { answerWithImage } from '../utils/ai/answerWithImage.js'
import { useModels } from '../contexts/modelContext'
import ConversationControls from '../components/chatBot/ConversationControls'
import KnowledgeSetup from '../components/common/KnowledgeSetup'
import SavedAttachment from '../components/chatBot/responses/SavedAttachment'
import { useWorkspace } from '../contexts/Workspace'
import Composer from '../components/chatBot/inputs/Composer'
import Response from '../components/chatBot/responses/Response'

const promptIcons = [FiEye, FiDroplet, FiClipboard, FiBookOpen]

export default function Assistant({ chatId, workspaceKey }) {
    const { chats, historyReady, databaseReady, refreshHistory, language, experimentalSkin, t } = useWorkspace()
    const navigate = useNavigate()
    const models = useModels()
    const { cached, device, knowledge, busy, gpuReady, reportGpuFailure, embeddingReady, embeddingStatus } = models
    const issue = languageIssue(models)
    const latest = useRef(models)
    useEffect(() => { latest.current = models }, [models])
    const checking = !historyReady || cached.embedding === undefined || knowledge === undefined
    const ready = !checking && databaseReady && embeddingReady && knowledge
    const initialChat = chats.find(({ id }) => id === chatId)
    const [activeId, setActiveId] = useState(initialChat?.id)
    const [draft, setDraft] = useState('')
    const [image, setImage] = useState(null)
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

    function canSubmit(text, hasImage, confirmed) {
        return canSubmitOffline({
            database: historyReady && databaseReady, ready: ready && !busy, text,
            urgent: Boolean(text && urgentQuestion(text)),
            imageReady: hasImage && confirmed && experimentalSkin && cached.vision && device.vision,
        })
    }

    function setupActions(reason) {
        return <div className="resource-actions">
            {(knowledge === false || reason === 'knowledgeMissing') &&
                <Link className="secondary" to="/resources#medical-book">{t.setupImport}</Link>}
            {(cached.embedding === false || reason === 'embedMissing') &&
                <Link className="secondary" to="/resources#models">{t.setupInstall}</Link>}
        </div>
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
        if (operation.current || !canSubmit(message.text, message.imageName || transient, message.skinConfirmed)) return
        const controller = new AbortController()
        operation.current = controller
        setOutcome(null)
        setStream(null)
        setProcessing('ragSearching')
        try {
            const photo = transient ?? (message.imageName ? await loadAttachment(message.id) : null)
            controller.signal.throwIfAborted()
            const response = await runLocalInference(controller.signal, () => answerWithImage({
                expectsPhoto: Boolean(message.imageName || message.photoKind), photoKind: message.photoKind ?? 'skin', question: message.text, history: previous, locale: language, signal: controller.signal,
                getLanguage: () => ({ ready: latest.current.gpuReady, reason: languageIssue(latest.current) }), embeddingReady, reportGpuFailure,
                publish: setStream, status: setProcessing,
            }, photo, message.skinConfirmed, experimentalSkin))
            controller.signal.throwIfAborted()
            await saveMessage(id, { ...response, replyTo: message.id })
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

    async function send(context = '') {
        const text = [draft.trim(), context].filter(Boolean).join('\n')
        if (text.length > 1200) { toast.error(t.ragTooLong); return }
        if (!canSubmit(text, image, image?.confirmed) || operation.current || savePending.current) return
        savePending.current = true
        setSaving(true)
        const id = activeId ?? crypto.randomUUID()
        const message = { id: crypto.randomUUID(), role: 'user', text, photoKind: image?.kind, transientPhoto: Boolean(image && !image.save),
            imageName: image?.save ? image.name : undefined, skinConfirmed: image?.confirmed }
        try {
            await saveMessage(id, message, { newTitle: activeId ? undefined : (text || image.name).slice(0, 160), attachment: image?.save ? image.file : undefined })
            await refreshHistory()
            setActiveId(id)
            if (!activeId) navigate('/chat/' + id, { replace: true, state: { workspaceKey } })
            setDraft('')
            updateImage(null)
            const previous = chat?.messages.filter(({ role, text: value }) => role === 'user' && value).map(({ text: value }) => value)
            void respond(id, message, previous, image?.file)
            return true
        } catch {
            toast.error(t.storageError)
        } finally {
            savePending.current = false
            setSaving(false)
        }
    }

    return (
        <div className="assistant">
            {chat ? (
                <><ConversationControls chat={chat} disabled={saving} /><div className="thread" role="log" aria-label={t.assistant}>
                    <div className="thread-inner">
                        {chat.messages.map((message) => <article key={message.id} className={'message ' + message.role}>
                            <h2>{message.role === 'user' ? t.you : t.assistant}</h2>
                            {message.mode === 'ai' && <p className="specialty">{t.ragAI}</p>}
                            {message.mode === 'retrieval' && <p className="specialty">{t.ragRetrieval}</p>}
                            {import.meta.env.VITE_CAREANYWHERE_QA === 'true' && message.timing &&
                                <pre aria-label="QA timing">{JSON.stringify(message.timing)}</pre>}
                            {message.text && <Response block={{ type: 'text', text: message.text }} />}
                            {message.transientPhoto && <small>{copy[language].removed}</small>}
                            {message.imageName && <SavedAttachment id={message.id} name={message.imageName} label={t.attachment} />}
                            {import.meta.env.VITE_CAREANYWHERE_QA !== 'true' &&
                                message.blocks?.some((block) => fixtureBook({ title: block.source?.title })) &&
                                <p className="warning">{t.phaseQaFixture}</p>}
                            {message.blocks?.map((block, index) => <Response key={index} block={block} onSelect={setDraft} />)}
                        </article>)}
                        {processing && <p className="processing" role="status"><span />{t[processing]}</p>}
                        {stream && <article className="message assistant">
                            <h2>{t.assistant}</h2><p className="specialty">{t.ragAI}</p>
                            {stream.blocks.map((block, index) => <Response key={index} block={block} />)}
                        </article>}
                        {outcome && <div className="result" role="status">
                            <Response block={{ type: 'warning', text: t[outcome.reason] }} />
                            {setupActions(outcome.reason)}
                            {outcome.message && <button className="secondary"
                                disabled={outcome.message.transientPhoto || !canSubmit(outcome.message.text, outcome.message.imageName, outcome.message.skinConfirmed)}
                                onClick={() => respond(activeId, outcome.message)}>{t.retry}</button>}
                        </div>}
                        <div ref={bottom} />
                    </div>
                </div></>
            ) : !ready ? (
                <section className="welcome setup-welcome" aria-labelledby="setup-title">
                    <div className="welcome-inner">
                        <div className="hero-mark"><FiBookOpen /></div>
                        <h1 id="setup-title">{t.phaseSetup}</h1>
                        <p className="intro">{t.setupWelcome}</p>
                        <div className="settings-card">
                            <h2>{checking ? t.phaseChecking : t.modeMissing}</h2>
                            {historyReady && !databaseReady && <p className="warning">{t.storageError}</p>}
                            {!checking && !device.embedding && <p className="warning">{t.setupUnsupported}</p>}
                            {cached.embedding === false && <p>{t.embedMissing}</p>}
                            {cached.embedding && !embeddingReady && device.embedding &&
                                <p role="status">{embeddingStatus === 'failed' ? t.embedFailed : t.ragTesting}</p>}
                            {knowledge === false ? <KnowledgeSetup compact /> : setupActions()}
                            <p>{t.setupRetrievalHelp}</p>
                            <p>{t.setupFullHelp}</p>
                            <Link className="secondary" to="/resources">{t.resources}</Link>
                        </div>
                    </div>
                </section>
            ) : (
                <section className="welcome" aria-labelledby="welcome-title">
                    <div className="welcome-inner">
                        <div className="hero-mark"><FiActivity /></div>
                        <p className="specialty">{t.specialty}</p>
                        <h1 id="welcome-title">{t.welcome}</h1>
                        <p className="intro">{t.phaseAiIdentity} · {t.intro}</p><Link className="secondary" to="/resources">{t.phaseSetup}</Link>
                        {cached.language === false && device.language &&
                            <Link className="secondary" to="/resources#language-model">{t.setupInstall}</Link>}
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
                {chat && !ready && <div className="warning setup-help" role="status">
                    <p>{checking ? t.phaseChecking : t.modeMissing}</p>
                    {cached.embedding === false && <p>{t.embedMissing}</p>}
                    {knowledge === false ? <KnowledgeSetup compact /> : setupActions()}
                </div>}
                {ready && image && !draft.trim() && !canSubmit('', image, image.confirmed) && !busy &&
                    <p className="warning setup-help">{t.setupImageNeedsText}</p>}
                {ready && !gpuReady && <p className="vision-feedback" role="status">
                    {t[issue] ?? t.languageUnavailable} <Link to="/resources#language-model">{t.languageSetup}</Link>
                </p>}
                <Composer draft={draft} setDraft={setDraft} image={image} setImage={updateImage} onSend={send} onStop={stop}
                    pending={Boolean(processing)} saving={saving || !historyReady}
                    canSend={context => canSubmit(draft.trim() || context, image, image?.confirmed)} input={textarea} />
                <Response block={{ type: 'warning', text: t.disclaimer }} />
            </div>
        </div>
    )
}










