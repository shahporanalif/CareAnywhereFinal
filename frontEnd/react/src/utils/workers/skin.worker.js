import { compareFolds } from '../vision/fundus.js'
import prototypes from '../vision/prototypes.json'
import { clipPixels, imageKind } from '../vision/photoRouter.js'
import { cachedRouter } from '../vision/routerCache.js'
import * as ort from 'onnxruntime-web/webgpu'
import { runProvider } from '../vision/runtime.js'
import { scores, limits } from '../vision/scores.js'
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

async function decode(file, routeOnly) {
    await checkedImage(file)
    let photo
    try {
        photo = await createImageBitmap(file)
    } catch {
        throw new Error('skinInvalid')
    }
    try {
        if (routeOnly) {
            const side = Math.min(photo.width, photo.height)
            const canvas = new OffscreenCanvas(224, 224)
            const ctx = canvas.getContext('2d')
            ctx.imageSmoothingQuality = 'high'
            ctx.drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 0, 0, 224, 224)
            return clipPixels(ctx.getImageData(0, 0, 224, 224).data)
        }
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
        const summary = scores(logits.data)
        const result = rankSkin(logits.data, undefined, summary)
        const { score, entropy } = summary
        const [first,second]=Array.from(logits.data).sort((a,b)=>b-a)
        return { ...result, closeScores:first-second<limits.gap, score, entropy, inferenceMs: performance.now() - began, initMs, provider }
    } finally {
        logits?.dispose()
        tensor.dispose()
        await session.release()
    }
}

async function detectRegion(pixels) {
    const response = await cachedRouter()
    if (!response?.ok) throw Error('routerMissing')
    const session = await ort.InferenceSession.create(new Uint8Array(await response.arrayBuffer()), {
        executionProviders: ['wasm'], graphOptimizationLevel: 'basic',
    })
    const tensor = new ort.Tensor('float32', pixels, [1, 3, 224, 224])
    let outputs
    try {
        outputs = await session.run({ pixel_values: tensor })
        return imageKind(outputs.image_embeds.data, prototypes)
    } finally {
        tensor.dispose()
        Object.values(outputs ?? {}).forEach(output => output.dispose())
        await session.release()
    }
}

self.onmessage = async ({ data: { file, preferWasm, routeOnly, retina } }) => {
    try {
        if (retina) {
            if (await detectRegion(await decode(file,true)) !== 'fundus') throw Error('photoRejected')
            self.postMessage({ result: await compareFolds(file,ort) })
            return
        }
        const pixels = await decode(file, routeOnly)
        if (routeOnly) {
            self.postMessage({ result: await detectRegion(pixels) })
            return
        }
        const artifact = await cachedSkinModel()
        if (!artifact?.ok) throw new Error('skinMissing')
        const model = new Uint8Array(await artifact.arrayBuffer())
        const result = await runProvider(provider => inference(model, pixels, provider),
            navigator.gpu, preferWasm, navigator.deviceMemory)
        self.postMessage({ result })
    } catch (error) {
        const categories = ['routerMissing', 'skinInvalid', 'skinDimensions', 'skinLighting', 'skinBlur', 'skinMissing', 'visionMemory']
        self.postMessage({ error: categories.includes(error.message) ? error.message : 'skinInference' })
    }
}

