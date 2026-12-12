const result = document.querySelector('#result')
const cacheName = 'careanywhere-cpu-benchmark'
const files = ['config.json', 'generation_config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model_int8.onnx']
const asset = (file) => new URL('/node_modules/.cache/careanywhere-cpu/' + file, location.origin).href
document.querySelector('#cache').onclick = async () => {
    try {
        const cache = await caches.open(cacheName)
        for (const file of files) {
            result.textContent += 'Caching ' + file + '\n'
            await cache.add(asset(file))
        }
        result.textContent += 'Cache complete\n'
    } catch (error) { result.textContent += String(error) }
}
document.querySelector('#run').onclick = () => {
    const worker = new Worker(new URL('./cpu-benchmark-worker.js', import.meta.url), { type: 'module' })
    let last = performance.now()
    let maxGap = 0
    const timer = setInterval(() => {
        const now = performance.now()
        maxGap = Math.max(maxGap, now - last)
        last = now
    }, 50)
    worker.onmessage = ({ data }) => {
        result.textContent += JSON.stringify(data) + '\n'
        if (data.done || data.error) {
            clearInterval(timer)
            worker.terminate()
            result.textContent += JSON.stringify({ mainThreadMaxGapMs: maxGap, intervalMs: 50,
                deviceMemoryHint: navigator.deviceMemory, logicalCores: navigator.hardwareConcurrency,
                heapUsed: performance.memory?.usedJSHeapSize }) + '\n'
        }
    }
    worker.onerror = (error) => { clearInterval(timer); result.textContent += error.message }
    worker.postMessage({ cacheName, noGpu: document.querySelector('#no-gpu').checked,
        paths: Object.fromEntries(files.map((file) => [file, asset(file)])) })
}
