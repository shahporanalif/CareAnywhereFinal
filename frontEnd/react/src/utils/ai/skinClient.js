export function classifySkin(file, signal, preferWasm = false) {
    if (navigator.deviceMemory <= 2) return Promise.reject(new Error('visionMemory'))
    return new Promise((resolve, reject) => {
        const worker = new Worker(new URL('../workers/skin.worker.js', import.meta.url), { type: 'module' })
        let finished = false
        function finish(error, value) {
            if (finished) return
            finished = true
            worker.terminate()
            signal.removeEventListener('abort', stop)
            if (error) reject(error)
            else resolve(value)
        }
        function stop() { finish(signal.reason) }
        if (signal.aborted) { stop(); return }
        signal.addEventListener('abort', stop, { once: true })
        worker.onmessage = ({ data }) => finish(data.error ? new Error(data.error) : null, data.result)
        worker.onerror = () => finish(new Error('skinInference'))
        worker.postMessage({ file, preferWasm })
    })
}
