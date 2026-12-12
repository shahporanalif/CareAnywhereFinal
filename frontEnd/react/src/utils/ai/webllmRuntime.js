import { deleteModelAllInfoInCache, hasModelInCache, prebuiltAppConfig, verifyIntegrity } from '@mlc-ai/web-llm'
import { modelFile, qwenId, qwenIntegrity, qwenShards, qwenTensorManifest } from './catalog'
import { configCache, languageModel, modelCache, modelLibrary, wasmCache } from './webllmCache'
import { checkResponse } from './transfer'

const record = prebuiltAppConfig.model_list.find(({ model_id }) => model_id === qwenId)
const base = modelFile(languageModel, '')
export const appConfig = record?.model_lib === modelLibrary ? {
    cacheBackend: 'cache',
    model_list: [{ ...record, model: base, integrity: qwenIntegrity }],
} : null

export async function verifyLanguageWeights() {
    if (!appConfig || !await hasModelInCache(qwenId, appConfig)) throw new Error('Qwen cache incomplete')
    const cache = await caches.open(modelCache)
    const url = base + 'tensor-cache.json'
    const manifest = await cache.match(url)
    if (!manifest?.ok) throw new Error('Qwen tensor manifest missing')
    await verifyIntegrity(await manifest.arrayBuffer(), qwenTensorManifest, url)
    for (const [file, cacheName, integrity] of [
        [base + 'mlc-chat-config.json', configCache, qwenIntegrity.config],
        [base + 'tokenizer.json', modelCache, qwenIntegrity.tokenizer['tokenizer.json']],
        [modelLibrary, wasmCache, qwenIntegrity.model_lib],
    ]) {
        const response = await caches.match(file, { cacheName })
        if (!response?.ok) throw new Error('Qwen runtime asset missing')
        await verifyIntegrity(await response.arrayBuffer(), integrity, file)
    }
    for (const file of qwenShards) await checkResponse(await cache.match(base + file.path), file)
}

export async function removeLanguageModel() {
    if (appConfig) await deleteModelAllInfoInCache(qwenId, appConfig).catch(() => {})
    const cache = await caches.open(modelCache)
    for (const file of [...qwenShards, { path: 'tensor-cache.json' }, { path: 'tokenizer.json' }]) {
        await cache.delete(base + file.path)
    }
    await (await caches.open(configCache)).delete(base + 'mlc-chat-config.json')
    await (await caches.open(wasmCache)).delete(modelLibrary)
}
