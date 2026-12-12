export function streamLanguage(messages, signal, onToken, configuration) {
    return new Promise((resolve, reject) => {
        const worker = new Worker(new URL('../workers/model.worker.js', import.meta.url), { type: 'module' })
        let done = false
        function finish(error, value) {
            if (done) return
            done = true
            signal?.removeEventListener('abort', abort)
            worker.terminate()
            if (error) reject(error)
            else resolve(value)
        }
        function abort() { finish(signal.reason) }
        signal?.addEventListener('abort', abort, { once: true })
        if (signal?.aborted) { abort(); return }
        worker.onmessage = ({ data }) => {
            if (data.type === 'token') onToken(data.text)
            if (data.type === 'done') finish(null, data.metrics)
            if (data.type === 'error') finish(Object.assign(new Error(data.reason), { detail: data.detail }))
        }
        worker.onerror = () => finish(new Error('languageUnavailable'))
        worker.onmessageerror = () => finish(new Error('languageUnavailable'))
        worker.postMessage({ type: 'infer', messages, configuration })
    })
}

