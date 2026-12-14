import { installSkinModel } from '../ai/skinCache.js'
import { languageFailure } from '../ai/inferenceFailure.js'
import { MLCEngine } from '@mlc-ai/web-llm'
import { qwenId } from '../ai/catalog'
import { downloadEmbedding } from '../ai/embeddingCache'
import { hasLanguageModel } from '../ai/webllmCache'
import { appConfig, removeLanguageModel, verifyLanguageWeights } from '../ai/webllmRuntime'

self.onmessage = async ({ data: id }) => {
    const report = (fraction) => self.postMessage({ type: 'progress', fraction })
    try {
        if (id?.type === 'infer') {
            await infer(id.messages, id.configuration)
            return
        }
        if (id?.type === 'installSkin') {
            self.postMessage({ type: 'verifying' })
            await installSkinModel(id.file, report)
        } else if (id === 'embedding' || id?.type === 'embedding') {
            await downloadEmbedding(report, id?.tri)
        } else if (id === 'verifyLanguage') {
            self.fetch = () => Promise.reject(new Error('Verification network disabled'))
            self.postMessage({ type: 'verifying' })
            if (!appConfig || !await hasLanguageModel()) throw new Error('Language model cache incomplete')
            await verifyLanguageWeights()
        } else if (id === 'removeLanguage') {
            await removeLanguageModel()
        } else {
            if (!appConfig) throw new Error('WebLLM package does not match the verified model configuration')
            const engine = new MLCEngine({
                appConfig,
                initProgressCallback: ({ progress }) => report(progress),
            })
            try {
                await engine.reload(qwenId)
                self.postMessage({ type: 'verifying' })
                await verifyLanguageWeights()
            } finally {
                await engine.unload()
            }
        }
        self.postMessage({ type: 'done' })
    } catch (error) {
        self.postMessage({
            type: 'error',
            reason: id?.type === 'infer' ? languageFailure(error) : error.message === 'skinArtifactInvalid' ? error.message : (error.name === 'QuotaExceededError' ? 'lowStorage' : 'downloadFailed'),
            detail: id?.type === 'infer' && id.configuration?.diagnostic ? String(error.message).slice(0, 250) : undefined,
        })
    }
}

async function infer(messages, configuration = {}) {
    // All model resources must resolve from WebLLM's existing Cache Storage entries.
    self.fetch = () => Promise.reject(new Error('Inference network disabled'))
    if (!appConfig || !await hasLanguageModel()) throw new Error('Language model cache incomplete')
    const engine = new MLCEngine({ appConfig })
    const started = performance.now()
    try {
        await engine.reload(qwenId)
        const initMs = performance.now() - started
        const begin = performance.now()
        const stream = await engine.chat.completions.create({
            model: qwenId, messages, stream: true, temperature: 0, max_tokens: configuration.maxTokens ?? 120,
            stream_options: { include_usage: true },
            ...(configuration.grammar ? { response_format: { type: 'grammar', grammar: configuration.grammar } } : {}),
        })
        let usage
        let firstMs = null
        for await (const part of stream) {
            const text = part.choices[0]?.delta.content
            if (text) {
                firstMs ??= performance.now() - begin
                self.postMessage({ type: 'token', text })
            }
            if (part.usage) usage = part.usage
        }
        self.postMessage({ type: 'done', metrics: { ms: performance.now() - begin, initMs, firstMs, tokens: usage?.completion_tokens, prefillRate: usage?.extra?.prefill_tokens_per_s, decodeRate: usage?.extra?.decode_tokens_per_s } })
    } finally {
        await engine.unload().catch(() => {})
    }
}




