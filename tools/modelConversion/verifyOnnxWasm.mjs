import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import * as path from 'node:path'
import { performance } from 'node:perf_hooks'

const require = createRequire(new URL('../../frontEnd/react/package.json', import.meta.url))
const ort = require('onnxruntime-web/wasm')
ort.env.wasm.numThreads = 1
globalThis.fetch = () => { throw new Error('Verification network disabled') }

const [model, ...fixtures] = process.argv.slice(2)
const start = performance.now()
const session = await ort.InferenceSession.create(await readFile(model), {
    executionProviders: ['wasm'], graphOptimizationLevel: 'basic',
})
const initMs = performance.now() - start
try {
    const [input] = session.inputMetadata
    const [output] = session.outputMetadata
    if (input.name !== 'pixel_values' || input.type !== 'float32' || input.shape.join(',') !== '1,3,224,224' ||
        output.name !== 'logits' || output.type !== 'float32' || output.shape.join(',') !== '1,22') {
        throw new Error('ONNX tensor contract differs from expected ViT input and output')
    }
    const results = []
    for (const fixture of fixtures) {
        const bytes = await readFile(path.resolve(fixture))
        const tensor = new ort.Tensor('float32', new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4), [1, 3, 224, 224])
        const began = performance.now()
        const first = await session.run({ pixel_values: tensor })
        const inferenceMs = performance.now() - began
        const second = await session.run({ pixel_values: tensor })
        const repeatable = first.logits.data.every((value, index) => value === second.logits.data[index])
        results.push({ logits: Array.from(first.logits.data), repeatable, inferenceMs })
        first.logits.dispose()
        second.logits.dispose()
        tensor.dispose()
    }
    console.log(JSON.stringify({ version: ort.env.versions.web, initMs, results }))
} finally {
    await session.release()
}
