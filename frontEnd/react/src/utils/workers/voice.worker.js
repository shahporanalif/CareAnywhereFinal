import { env, pipeline } from '@huggingface/transformers'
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
const base = self.location.origin+'/aiModels/whisper/'
const name = 'care-voice-'+manifest.revision
async function verified(cache,file) {
    const url = base+file.path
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
    if (!manifest.files.some(f=>base+f.path===url.href)) return new Response(null,{status:404})
    return await (await caches.open(name)).match(url.href) ?? new Response(null,{status:404})
}

self.onmessage = async ({data}) => {
    try {
        const cache = await caches.open(name)
        for (const file of manifest.files) await verified(cache,file)
        if (!data.audio) return self.postMessage({ready:true})
        const model = await pipeline('automatic-speech-recognition','whisper',{device:'wasm',dtype:'q8'})
        const {text} = await model(data.audio,{language:data.language==='bn'?'bengali':'english',task:'transcribe',max_new_tokens:96})
        self.postMessage({text:text.trim()})
    } catch { self.postMessage({failed:true}) }
}
