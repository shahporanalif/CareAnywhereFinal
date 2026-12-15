import { env, pipeline, Tensor } from '@huggingface/transformers'
import wasm from '../../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.wasm?url'
import mjs from '../../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.mjs?url'
import manifest from '../whisper.json'

env.allowRemoteModels = false
env.allowLocalModels = true
env.localModelPath = '/aiModels/'
env.useBrowserCache = false
env.useWasmCache = false
env.backends.onnx.wasm.numThreads = 1
env.backends.onnx.wasm.proxy = false
env.backends.onnx.wasm.wasmPaths = {
    wasm:new URL(wasm,self.location.origin).href,
    mjs:new URL(mjs,self.location.origin).href,
}
const profiles = [manifest, manifest.bengali]
const baseUrl = profile => `${self.location.origin}/aiModels/${profile.model}/`
const profileCache = profile => caches.open('care-voice-' + profile.revision)
async function verified(cache, url, file) {
    const saved = await cache.match(url)
    const response = saved ?? await fetch(url,{redirect:'error',cache:'no-store'})
    if (!response.ok) throw Error('voiceAsset')
    const bytes = await response.arrayBuffer()
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
    if (Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==file.hash) {
        if (saved) await cache.delete(url)
        throw Error('voiceHash')
    }
    if (!saved) await cache.put(url,new Response(bytes))
}

env.fetch = async input => {
    const url = new URL(input instanceof Request ? input.url : input,self.location.origin)
    const profile = profiles.find(model => model.files.some(file => baseUrl(model) + file.path === url.href))
    if (!profile) return new Response(null, { status: 404 })
    return await (await profileCache(profile)).match(url.href) ?? new Response(null, { status: 404 })
}

async function detectSpeechLanguage(transcriber, audio) {
    // Use Whisper's first decoder step to compare the two supported language tokens.
    const { input_features } = await transcriber.processor(audio)
    const config = transcriber.model.generation_config
    const start = new Tensor('int64', [BigInt(config.decoder_start_token_id)], [1, 1])
    const { logits } = await transcriber.model.forward({ input_features, decoder_input_ids: start })
    const bengali = logits.data[config.lang_to_id['<|bn|>']]
    const english = logits.data[config.lang_to_id['<|en|>']]
    if (!Number.isFinite(bengali) || !Number.isFinite(english)) throw Error('voiceLanguage')
    return bengali > english ? 'bn' : 'en'
}

async function prepare(profile) {
    const cache = await profileCache(profile)
    for (const file of profile.files) await verified(cache, baseUrl(profile) + file.path, file)
}

async function load(profile) {
    await prepare(profile)
    return pipeline('automatic-speech-recognition', profile.model, { device: 'wasm', dtype: 'q8' })
}

self.onmessage = async ({data}) => {
    const profile = data.language === 'bn' ? manifest.bengali : manifest
    let model
    try {
        if (!data.audio) {
            await prepare(profile)
            return self.postMessage({ready:true})
        }
        model = await load(profile)
        const language = ['bn', 'en'].includes(data.language)
            ? data.language
            : await detectSpeechLanguage(model, data.audio)
        if (language === 'bn' && profile !== manifest.bengali) {
            await model.dispose()
            model = undefined
            model = await load(manifest.bengali)
        }
        const {text} = await model(data.audio,{language,task:'transcribe',max_new_tokens:96})
        self.postMessage({text:text.trim(),language})
    } catch {
        self.postMessage({failed:true})
    } finally {
        await model?.dispose()
    }
}
