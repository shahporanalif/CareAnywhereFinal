import { prepareRouter } from '../vision/routerCache.js'
import { installFolds } from '../vision/fundus.js'

export async function compareRetina(file, signal) {
    await prepareRouter(signal)
    if (await detectPhoto(file, signal) !== 'fundus') throw Error('photoRejected')
    await installFolds(signal)
    return run(file, signal, true, false, true)
}

function run(file, signal, preferWasm, routeOnly, retina = false) {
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
        worker.postMessage({ file, preferWasm, routeOnly, retina })
    })
}

const routes = new WeakMap()

export async function detectPhoto(file, signal) {
    if (!routes.has(file)) routes.set(file, await run(file, signal, true, true))
    return routes.get(file)
}

export async function classifySkin(file, signal, preferWasm = false) {
    if (await detectPhoto(file, signal) !== 'skin') throw Error('photoRejected')
    return run(file, signal, preferWasm, false)
}
