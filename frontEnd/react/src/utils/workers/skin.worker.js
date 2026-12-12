import * as ort from 'onnxruntime-web/webgpu'
import wasm from '../../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.wasm?url'
import factory from '../../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.mjs?url'
import { cachedSkinModel } from '../ai/skinCache.js'
import { checkedImage, resizeSkinPixels, skinTensor } from '../ai/skinImageInput.js'
import { rankSkin } from '../ai/skinRanking.js'

const runtimeAssets = {
    wasm: new URL(wasm, self.location.origin).href,
    mjs: new URL(factory, self.location.origin).href,
}
ort.env.wasm.numThreads = 1
ort.env.wasm.wasmPaths = runtimeAssets
const localFetch = self.fetch.bind(self)
self.fetch = (input, options) => {
    const url = new URL(input instanceof Request ? input.url : String(input), self.location.href)
    if (!Object.values(runtimeAssets).includes(url.href)) return Promise.reject(new Error('Inference network disabled'))
    return localFetch(input, options)
}

async function decode(file) {
    await checkedImage(file)
    let photo
    try {
        photo = await createImageBitmap(file)
    } catch {
        throw new Error('skinInvalid')
    }
    try {
        const canvas = new OffscreenCanvas(photo.width, photo.height)
        const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
        context.fillStyle = '#fff'
        context.fillRect(0, 0, photo.width, photo.height)
        context.drawImage(photo, 0, 0)
        const { data } = context.getImageData(0, 0, photo.width, photo.height)
        return skinTensor(resizeSkinPixels(data, photo.width, photo.height))
    } finally {
        photo.close()
    }
}

async function inference(bytes, pixels, provider) {
    const start = performance.now()
    const session = await ort.InferenceSession.create(bytes, {
        executionProviders: [provider], graphOptimizationLevel: 'basic',
    })
    const initMs = performance.now() - start
    const tensor = new ort.Tensor('float32', pixels, [1, 3, 224, 224])
    let logits
    try {
        const began = performance.now()
        const outputs = await session.run({ pixel_values: tensor })
        logits = outputs.logits
        const result = rankSkin(logits.data)
        return { ...result, inferenceMs: performance.now() - began, initMs, provider }
    } finally {
        logits?.dispose()
        tensor.dispose()
        await session.release()
    }
}

self.onmessage = async ({ data: { file, preferWasm } }) => {
    try {
        const pixels = await decode(file)
        const artifact = await cachedSkinModel()
        if (!artifact?.ok) throw new Error('skinMissing')
        const model = new Uint8Array(await artifact.arrayBuffer())
        const gpu = preferWasm ? null : await navigator.gpu?.requestAdapter().catch(() => null)
        let result
        if (gpu) {
            try {
                result = await inference(model, pixels, 'webgpu')
            } catch (error) {
                result = await inference(model, pixels, 'wasm')
                result.gpuFallback = String(error.message ?? error).slice(0, 250)
            }
        } else {
            result = await inference(model, pixels, 'wasm')
        }
        self.postMessage({ result })
    } catch (error) {
        const categories = ['skinInvalid', 'skinDimensions', 'skinLighting', 'skinBlur', 'skinMissing']
        self.postMessage({ error: categories.includes(error.message) ? error.message : 'skinInference' })
    }
}

