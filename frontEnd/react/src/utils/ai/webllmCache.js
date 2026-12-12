import { modelFile, qwenShards, resources } from './catalog.js'

export const languageModel = resources.find(({ id }) => id === 'language')
export const modelCache = 'webllm/model'
export const configCache = 'webllm/config'
export const wasmCache = 'webllm/wasm'
export const modelLibrary =
    'https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/main/web-llm-models/v0_2_87/base/Qwen2-1.5B-Instruct-q4f16_1_cs1k-webgpu.wasm'

export async function hasLanguageModel() {
    const locations = [
        ...qwenShards.map(({ path }) => [modelFile(languageModel, path), modelCache]),
        [modelFile(languageModel, 'tensor-cache.json'), modelCache],
        [modelFile(languageModel, 'tokenizer.json'), modelCache],
        [modelFile(languageModel, 'mlc-chat-config.json'), configCache],
        [modelLibrary, wasmCache],
    ]
    const files = await Promise.all(locations.map(([url, cacheName]) => caches.match(url, { cacheName })))
    return files.every((file) => file?.ok)
}

export async function languageCompatibility(gpu = globalThis.navigator?.gpu) {
    if (!gpu) return false
    try {
        const adapter = await gpu.requestAdapter()
        return Boolean(adapter?.features.has('shader-f16'))
    } catch {
        return false
    }
}

