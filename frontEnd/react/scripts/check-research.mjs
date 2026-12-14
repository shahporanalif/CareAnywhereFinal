// Local-only ONNX Runtime Web WASM smoke checks. Zero tensors are not clinical tests.
import * as ort from 'onnxruntime-web'
import { folds, foldSummary } from '../src/utils/vision/fundus.js'
import { skinArtifact } from '../src/utils/ai/skinArtifact.js'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
ort.env.wasm.numThreads = 1
const runs = []
for (const [index,hash] of [...folds, skinArtifact.sha256].entries()) {
    const eye = index < 5
    const model = readFileSync('../../tools/modelConversion/work/' + (eye ? 'eye/fold'+(index+1)+'.onnx' : 'export/skin-vit-fp32.onnx'))
    assert.equal(createHash('sha256').update(model).digest('hex'),hash)
    const session = await ort.InferenceSession.create(model,{executionProviders:['wasm'],graphOptimizationLevel:'basic'})
    const n = eye ? 384 : 224
    const input = new ort.Tensor('float32',new Float32Array(n*n*3),[1,3,n,n])
    try {
        const outputs = await session.run({[session.inputNames[0]]:input})
        const out = outputs[session.outputNames[0]]
        assert.equal(out.data.length,eye ? 1 : skinArtifact.labels.length)
        assert.ok(out.data.every(Number.isFinite))
        if (eye) runs.push(out.data[0])
        console.log(eye ? 'fold '+(index+1) : 'skin','OK',out.data.length)
        out.dispose()
    } finally {
        input.dispose()
        await session.release()
    }
}
foldSummary(runs)
