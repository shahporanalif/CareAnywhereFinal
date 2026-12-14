import { useTri } from './catalog.js'

export function openEmbeddingWorker(signal) {
    const worker = new Worker(new URL('../workers/embedding.worker.js', import.meta.url), { type: 'module' })
    let pending
    let closed = false
    function close(reason = new DOMException('Cancelled', 'AbortError')) {
        if (closed) return
        closed = true
        signal?.removeEventListener('abort', abort)
        worker.terminate()
        pending?.reject(reason)
        pending = null
    }
    function abort() { close(signal.reason) }
    signal?.addEventListener('abort', abort, { once: true })
    if (signal?.aborted) abort()
    worker.onerror = (event) => close(Object.assign(new Error('embedFailed'), { detail: event.message }))
    worker.onmessage = ({ data }) => {
        if (!pending || data.id !== pending.id) return
        const request = pending
        pending = null
        if (data.error) request.reject(Object.assign(new Error(data.error), { detail: data.detail }))
        else request.resolve(data.value)
    }
    return {
        call(type, data) {
            if (closed || pending) return Promise.reject(new Error('embedFailed'))
            return new Promise((resolve, reject) => {
                const id = crypto.randomUUID()
                pending = { id, resolve, reject }
                worker.postMessage({ id, type, data, tri: useTri })
            })
        },
        close,
    }
}

