import { runLocalInference } from '../utils/ai/localLifecycle.js'
import { cachedSkinModel, skinCache } from '../utils/ai/skinCache.js'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { liveQuery } from 'dexie'
import { activeBook } from '../utils/offline/readiness'
import { embeddingRevision, getKnowledge } from '../utils/database/knowledgeData'
import { database } from '../utils/database/localData'
import { resources, useTri } from '../utils/ai/catalog'
import { embeddingCache, missingEmbeddingBytes } from '../utils/ai/embeddingCache'
import { checkDownload, storageEstimate } from '../utils/ai/transfer'
import { hasLanguageModel, languageCompatibility } from '../utils/ai/webllmCache'
import { testOfflineModel } from '../utils/ai/modelDiagnostics'

const ModelContext = createContext(null)
const resourceLock = 'careanywhere-model-cache'

function runWorker(id, signal, update) {
    return new Promise((resolve, reject) => {
        const worker = new Worker(new URL('../utils/workers/model.worker.js', import.meta.url), { type: 'module' })
        let finished = false
        function finish(error) {
            if (finished) return
            finished = true
            worker.terminate()
            signal.removeEventListener('abort', cancel)
            if (error) reject(error)
            else resolve()
        }
        function cancel() { finish('cancelled') }
        signal.addEventListener('abort', cancel, { once: true })
        if (signal.aborted) { cancel(); return }
        worker.onmessage = ({ data }) => {
            if (data.type === 'done') finish()
            if (data.type === 'error') finish(data.reason)
            if (data.type === 'verifying') update({ status: 'verifying' })
            if (data.type === 'progress') {
                const progress = Number.isFinite(data.fraction) ? Math.max(0, Math.min(1, data.fraction)) : null
                update({ status: 'downloading', progress })
            }
        }
        worker.onerror = () => finish('downloadFailed')
        worker.onmessageerror = () => finish('downloadFailed')
        worker.postMessage(id)
    })
}

export function ModelProvider({ children }) {
    const [device, setDevice] = useState({})
    const [cached, setCached] = useState({})
    const [storage, setStorage] = useState({ available: null })
    const [jobs, setJobs] = useState({})
    const [embeddingBytes, setEmbeddingBytes] = useState(null)
    const [book, setBook] = useState(undefined)
    const [languageNeedsVerification, setLanguageNeedsVerification] = useState(false)
    const [gpuError, setGpuError] = useState('')
    const [gpuStatus, setGpuStatus] = useState('unchecked')
    const [embeddingStatus, setEmbeddingStatus] = useState('unchecked')
    const action = useRef(null)
    const check = useRef(0)

    async function refresh() {
        const request = ++check.current
        const [estimate, language, missing, present, metadata, vision] = await Promise.all([
            storageEstimate(), languageCompatibility(), missingEmbeddingBytes().catch(() => null),
            hasLanguageModel().catch(() => false), database.modelMetadata.get('language').catch(() => null), cachedSkinModel().catch(() => null),
        ])
        if (request !== check.current) return
        setEmbeddingBytes(missing)
        setLanguageNeedsVerification(present && metadata?.revision !== resources.find(({ id }) => id === 'language').revision)
        setStorage(estimate)
        setDevice({
            embedding: typeof WebAssembly !== 'undefined' && Boolean(globalThis.caches && crypto.subtle),
            language,
            vision: typeof WebAssembly !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && Boolean(globalThis.caches && crypto.subtle),
        })
        setCached({
            embedding: missing === 0,
            vision: Boolean(vision?.ok),
            language: present && metadata?.revision === resources.find(({ id }) => id === 'language').revision,
        })
    }

    useEffect(() => {
        const sync = () => refresh()
        const observer = liveQuery(getKnowledge).subscribe({ next: setBook, error: () => setBook(null) })
        queueMicrotask(sync)
        window.addEventListener('focus', sync)
        return () => {
            observer.unsubscribe()
            window.removeEventListener('focus', sync)
        }
    }, [])

    function setJob(id, job) {
        setJobs((previous) => ({ ...previous, [id]: job }))
    }

    async function perform(id, removing, file, verify = false) {
        if (action.current) return
        const model = resources.find((entry) => entry.id === id)
        if (!model || model.blocked) return
        const controller = new AbortController()
        action.current = controller
        setJob(id, { status: removing ? 'removing' : 'preparing' })
        const clearCache = () => id === 'language' ? runWorker('removeLanguage', new AbortController().signal, () => {}) : caches.delete(id === 'vision' ? skinCache : embeddingCache)

        async function work() {
            if (removing) {
                await clearCache()
                await database.modelMetadata.delete(id)
                if (id === 'language') setGpuStatus('unchecked')
                if (id === 'embedding') setEmbeddingStatus('unchecked')
                return
            }
            if (verify) {
                await runWorker('verifyLanguage', controller.signal, (job) => setJob(id, job))
                await database.modelMetadata.put({ id, revision: model.revision, verifiedAt: Date.now() })
                return
            }
            const required = id === 'embedding' ? await missingEmbeddingBytes() : model.bytes
            const compatible = id === 'language' ? await languageCompatibility() : device[id]
            const { available } = await storageEstimate()
            const reason = checkDownload({ online: id === 'vision' || navigator.onLine, available, required, compatible })
            if (reason) throw reason
            if (controller.signal.aborted) throw 'cancelled'

            await runWorker(id === 'vision' ? { type: 'installSkin', file } : id === 'embedding' ? { type: id, tri: useTri } : id, controller.signal, (job) => setJob(id, job))
            await database.modelMetadata.put({ id, revision: model.revision, verifiedAt: Date.now() })
            if (id === 'language') setGpuStatus('unchecked')
            if (id === 'embedding') setEmbeddingStatus('unchecked')
        }

        try {
            if (navigator.locks) {
                await navigator.locks.request(resourceLock, { ifAvailable: true }, (lock) => {
                    if (!lock) throw 'busyElsewhere'
                    return runLocalInference(controller.signal, work)
                })
            } else {
                await runLocalInference(controller.signal, work)
            }
            await refresh()
            setJob(id, null)
            return true
        } catch (error) {
            const reason = typeof error === 'string' ? error : error.name === 'QuotaExceededError' ? 'lowStorage' : 'downloadFailed'
            setJob(id, { status: 'failed', reason })
            await refresh()
            return false
        } finally {
            action.current = null
        }
    }

    async function verifyModel(id, signal) {
        const setStatus = id === 'language' ? setGpuStatus : setEmbeddingStatus
        if (id === 'language') setGpuError('')
        setStatus('checking')
        try {
            const metrics = await testOfflineModel(id, signal)
            signal?.throwIfAborted()
            setStatus('verified')
            return metrics
        } catch (error) {
            if (id === 'language') setGpuError(error.name === 'TimeoutError' ? 'languageTimeout' : error.message)
            setStatus(signal?.reason?.name === 'AbortError' ? 'unchecked' : 'failed')
            throw error
        }
    }

    const gpuReady = cached.language && device.language && gpuStatus === 'verified'
    const embeddingReady = cached.embedding && device.embedding && embeddingStatus === 'verified'
    useEffect(() => {
        if (!cached.embedding || !device.embedding) return
        const controller = new AbortController()
        queueMicrotask(() => {
            if (!controller.signal.aborted) {
                void verifyModel('embedding', AbortSignal.any([controller.signal, AbortSignal.timeout(20000)])).catch(() => {})
            }
        })
        return () => controller.abort()
    }, [cached.embedding, device.embedding])
    useEffect(() => {
        if (!cached.language || !device.language || languageNeedsVerification) return
        const controller = new AbortController()
        queueMicrotask(() => {
            if (!controller.signal.aborted) {
                void verifyModel('language', AbortSignal.any([controller.signal, AbortSignal.timeout(90000)])).catch(() => {})
            }
        })
        return () => controller.abort()
    }, [cached.language, device.language, languageNeedsVerification])

    return <ModelContext.Provider value={{
        resources, cached, device, storage, jobs, refresh, book, languageNeedsVerification, gpuReady, gpuStatus, gpuError,
        embeddingReady, embeddingStatus, verifyModel, embeddingBytes,
        reportGpuFailure: reason => {
            setGpuError(reason)
            setGpuStatus('failed')
        },
        knowledge: book === undefined ? undefined : activeBook(book, import.meta.env.VITE_CAREANYWHERE_QA === 'true', embeddingRevision),
        verifyLanguage: () => perform('language', false, undefined, true),
        busy: Object.values(jobs).some((job) => job && job.status !== 'failed'),
        download: (id) => perform(id, false), installVision: (file) => perform('vision', false, file), remove: (id) => perform(id, true),
        cancel: () => action.current?.abort(),
    }}>{children}</ModelContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useModels() {
    return useContext(ModelContext)
}





