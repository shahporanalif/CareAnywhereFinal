import guides from '../../utils/whoGuides.json'
import { researchCopy } from '../../utils/researchCopy.js'
import { checkResponse } from '../../utils/ai/transfer.js'
import { fixtureBook } from '../../utils/offline/readiness.js'
import { chunkDefaults } from '../../utils/ai/knowledgeText.js'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'react-toastify'
import { useWorkspace } from '../../contexts/Workspace'
import { useModels } from '../../contexts/modelContext'
import { useOffline } from '../../contexts/offlineContext'
import { removeKnowledge } from '../../utils/database/knowledgeData.js'

export default function KnowledgeSetup({ compact = false }) {
    const { t, language } = useWorkspace()
    const copy = researchCopy[language]
    const { cached, embeddingReady, book, knowledge, busy } = useModels()
    const { online } = useOffline()
    const [rebuild, setRebuild] = useState(false)
    const [duration, setDuration] = useState(null)
    const [job, setJob] = useState(null)
    const [error, setError] = useState(null)
    const [running, setRunning] = useState(false)
    const operation = useRef(null)
    const input = useRef(null)

    useEffect(() => () => operation.current?.abort(), [])

    const canIndex = embeddingReady && !busy && !running

    async function index(file, guide) {
        if (!canIndex || operation.current) return
        const controller = new AbortController()
        operation.current = controller
        setRunning(true)
        setError(null)
        setJob(null)
        try {
            if (guide) {
                const response = await fetch('/local-vision/' + guide.isbn, { signal: controller.signal, redirect: 'error' })
                if (!response.ok) throw Error('knowledgeMissing')
                const source = await response.blob()
                await checkResponse(new Response(source), guide)
                file = new File([source], 'WHO · ' + guide.title + '.pdf', { type: 'application/pdf' })
            }
            let blob = file
            if (!blob) {
                const url = new URL(import.meta.env.BASE_URL + 'knowledge/Medical_book.pdf', location.origin)
                const response = await fetch(url, { signal: controller.signal, redirect: 'error' })
                if (!response.ok || !response.headers.get('content-type')?.includes('application/pdf')) throw new Error('knowledgeMissing')
                blob = await response.blob()
            }
            const { indexKnowledge } = await import('../../utils/ai/indexKnowledge.js')
            const result = await indexKnowledge(blob, file?.name ?? 'Medical_book.pdf', controller.signal,
                (phase, count, total) => setJob({ phase, count, total }), { ...chunkDefaults, rebuild })
            if (result.duplicate) toast.info(t.phaseDuplicate)
            setDuration(result.ms ?? null)
        } catch (failure) {
            const key = controller.signal.aborted ? 'cancelled' : failure.message
            setError(t[key] ? key : 'indexFailed')
        } finally {
            if (operation.current === controller) {
                operation.current = null
                setRunning(false)
                setJob(null)
            }
        }
    }

    return <>
        {!compact && book && <><p>{book.title}</p><p>{t.ragIndexed.replace('{pages}', book.pageCount).replace('{chunks}', book.chunkCount)}</p></>}
        {knowledge === false && <div className="warning">
            <p role="status">{t.knowledgeMissing}</p>
            <div className="resource-actions">
                <button type="button" className="secondary" disabled={!canIndex} onClick={() => input.current?.click()}>{t.setupImport}</button>
                {cached.embedding === false && <Link className="secondary" to="/resources#models">{t.setupInstall}</Link>}
            </div>
        </div>}
        {!compact && fixtureBook(book) && <p className="warning">{t.phaseQaFixture}</p>}
        {!compact && book?.hash && <p>{t.phaseSha} <code>{book.hash.slice(0, 16)}</code></p>}
        {duration !== null && import.meta.env.VITE_CAREANYWHERE_QA === 'true' && <p>Indexing: {Math.round(duration)} ms</p>}
        {!compact && <p>{t.ragImportNotice}</p>}
        {!compact && book && <label><input type="checkbox" disabled={running} checked={rebuild}
            onChange={(event) => setRebuild(event.target.checked)} /> {t.phaseRebuild}</label>}
        {!compact && cached.embedding === false && <p>{t.embedMissing}</p>}
        {running && <div role="status" className="resource-progress">
            <p>{job ? t[job.phase] : t.setupPreparingBook} {job && job.total > 0 && `${job.count}/${job.total}`}</p>
            <progress value={job?.total > 0 ? job.count : undefined} max={job?.total || 1} aria-label={job ? t[job.phase] : t.setupPreparingBook} />
        </div>}
        {error && <p className="warning" role="alert">{t[error]}</p>}
        {!compact && <div>
            <p>{copy.guides}</p>
            {guides.map(guide => <div key={guide.isbn}>
                <button className="secondary" disabled={!canIndex} onClick={() => {
                    if (window.confirm(copy.consent)) void index(null, guide)
                }}>{guide.title} · {guide.searchable}/{guide.pageCount}</button>
                <a className="page-link" href={'https://www.who.int/publications/i/item/' + guide.isbn} target="_blank" rel="noreferrer">WHO · CC BY-NC-SA 3.0 IGO</a>
            </div>)}
        </div>}
        <input type="file"  accept="application/pdf,.pdf" hidden ref={input} onChange={(event) => {
            const file = event.target.files[0]
            event.target.value = ''
            if (file) void index(file)
        }} />
        {(!compact || running) && <div className="resource-actions">
            {!compact && knowledge !== false && <button className="secondary" disabled={!canIndex} onClick={() => input.current?.click()}>{t.ragImport}</button>}
            {!compact && <button className="secondary" disabled={!canIndex || !online} onClick={() => index()}>{t.ragIndexProvided}</button>}
            {running && <button className="secondary" onClick={() => operation.current?.abort()}>{t.cancel}</button>}
            {!compact && book && <button className="secondary" disabled={running} onClick={() => {
                if (window.confirm(t.ragRemoveConfirm)) removeKnowledge().catch(() => toast.error(t.storageError))
            }}>{t.ragRemove}</button>}
        </div>}
    </>
}

