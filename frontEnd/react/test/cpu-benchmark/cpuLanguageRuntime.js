import { AutoModelForCausalLM, AutoTokenizer, env, LogitsProcessor, TextStreamer } from '@huggingface/transformers'
import wasm from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.wasm?url'
import factory from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.mjs?url'

export function configureCpuRuntime(cache) {
    const runtime = {
        wasm: new URL(wasm, self.location.origin).href,
        mjs: new URL(factory, self.location.origin).href,
    }
    env.allowRemoteModels = false
    env.allowLocalModels = true
    env.useBrowserCache = false
    env.useWasmCache = false
    env.useCustomCache = true
    env.customCache = cache
    env.fetch = () => Promise.resolve(new Response(null, { status: 404 }))
    env.backends.onnx.wasm.numThreads = 1
    env.backends.onnx.wasm.proxy = false
    env.backends.onnx.wasm.wasmPaths = runtime
    const fetchRuntime = self.fetch.bind(self)
    self.fetch = (input, options) => {
        const url = new URL(input instanceof Request ? input.url : String(input), self.location.href)
        return Object.values(runtime).includes(url.href)
            ? fetchRuntime(input, options) : Promise.reject(new Error('Inference network disabled'))
    }
}

export async function openCpuLanguage(name) {
    const started = performance.now()
    const tokenizer = await AutoTokenizer.from_pretrained(name, { local_files_only: true })
    const model = await AutoModelForCausalLM.from_pretrained(name, {
        device: 'wasm', dtype: 'int8', local_files_only: true,
    })
    const initMs = performance.now() - started
    return {
        close: () => model.dispose(),
        async generate(messages, emit, maxTokens = 10, choices) {
            const start = performance.now()
            let firstMs = null
            const inputs = tokenizer.apply_chat_template(messages, {
                add_generation_prompt: true, return_dict: true,
            })
            const ids = choices?.map((choice) => tokenizer.encode(choice, { add_special_tokens: false }))
            if (ids?.some((tokens) => tokens.length !== 1)) throw new Error('Choices must each encode to one token')
            class ChoiceMask extends LogitsProcessor {
                _call(_input, logits) {
                    const allowed = ids.map(([id]) => [id, logits.data[id]])
                    logits.data.fill(-Infinity)
                    for (const [id, score] of allowed) logits.data[id] = score
                    return logits
                }
            }
            const generation = await model.generate({
                ...inputs, max_new_tokens: maxTokens, do_sample: false,
                logits_processor: choices ? [new ChoiceMask()] : undefined,
                streamer: new TextStreamer(tokenizer, {
                    skip_prompt: true, skip_special_tokens: true,
                    token_callback_function() { firstMs ??= performance.now() - start },
                    callback_function: emit,
                }),
            })
            const tokens = generation.dims.at(-1) - inputs.input_ids.dims.at(-1)
            const ms = performance.now() - start
            return { initMs, firstMs, ms, tokens }
        },
    }
}
