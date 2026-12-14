import { isWindows } from '../../../scripts/webgpu-windows.js'
import { env, pipeline } from '@huggingface/transformers'
import wasm from '../../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.wasm?url'
import factory from '../../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.mjs?url'
import { missingEmbeddingBytes } from '../ai/embeddingCache.js'
import { modelFile, profile } from '../ai/catalog.js'
import { createEmbedder } from '../ai/embeddingRuntime.js'
import { pageChunks } from '../ai/knowledgeText.js'

let assets
env.allowRemoteModels = false
env.allowLocalModels = true
env.useBrowserCache = false
env.useCustomCache = true
env.useWasmCache = false
env.customCache = {
    match(url) {
        if (typeof url !== 'string') return Promise.resolve(undefined)
        const { resource, cache: embeddingCache, files } = assets
        const file = files.find(({ path }) => url.endsWith('/' + path))
        return file ? caches.match(modelFile(resource, file.path), { cacheName: embeddingCache }) : Promise.resolve(undefined)
    },
    put() { throw new Error('Unexpected runtime cache write') },
}
env.fetch = () => Promise.resolve(new Response(null, { status: 404 }))
if (isWindows(navigator) && env.backends.onnx.webgpu) env.backends.onnx.webgpu.powerPreference = undefined
env.backends.onnx.wasm.numThreads = 1
env.backends.onnx.wasm.proxy = false
const runtimeAssets = {
    wasm: new URL(wasm, self.location.origin).href,
    mjs: new URL(factory, self.location.origin).href,
}

env.backends.onnx.wasm.wasmPaths = runtimeAssets
const localFetch = self.fetch.bind(self)
self.fetch = (input, options) => {
    const url = new URL(input instanceof Request ? input.url : String(input), self.location.href)
    if (!Object.values(runtimeAssets).includes(url.href)) return Promise.reject(new Error('Inference network disabled'))
    return localFetch(input, options)
}

let session
self.onmessage = async ({ data: { id, type, data, tri = false } }) => {
    const started = performance.now()
    try {
        const warm = Boolean(session)
        session ??= (async () => {
            assets = profile(tri)
            const { resource } = assets
            if (await missingEmbeddingBytes(tri)) throw new Error('embedMissing')
            return createEmbedder(pipeline, resource.name, {
                device: 'wasm', local_files_only: true, revision: resource.revision,
            })
        })()
        const engine = await session
        const initMs = warm ? 0 : performance.now() - started
        if (type === 'chunks') {
            self.postMessage({ id, value: pageChunks(data.page, engine.count, data.options) })
        } else {
            const inferStart = performance.now()
            const vectors = await engine.embed(data.texts, data.kind)
            self.postMessage({ id, value: { vectors, ms: performance.now() - started, initMs, inferenceMs: performance.now() - inferStart } }, vectors.map((vector) => vector.buffer))
        }
    } catch (error) {
        session = null
        const reason = error.message === 'embedMissing' ? 'embedMissing' : 'embedFailed'
        self.postMessage({ id, error: reason, detail: type === 'diagnostic' ? String(error.message).slice(0, 300) : undefined })
    }
}





