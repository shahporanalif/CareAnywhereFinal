import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import * as ort from 'onnxruntime-web/wasm'

const dir = '../../tools/modelConversion/work/clip/'
const bytes = await readFile(dir + 'text-verified.onnx')
if (createHash('sha256').update(bytes).digest('hex') !== '73baab855d406190da9faa498cfedf65f15cf309f4cc7385b7b032e6d08e5c3a') throw Error('Unexpected text encoder')
ort.env.wasm.numThreads = 1
const session = await ort.InferenceSession.create(bytes)
const rows = []
try {
    for (const [kind, tokens] of JSON.parse(await readFile(dir + 'tokens.json', 'utf8'))) {
        const feeds = Object.fromEntries(session.inputNames.map(name => [name,
            new ort.Tensor('int64', BigInt64Array.from(tokens, n => BigInt(name === 'input_ids' ? n : 1)), [1, tokens.length])]))
        const outputs = await session.run(feeds)
        const vector = outputs.text_embeds.data
        if (vector.length !== 512) throw Error('Unexpected feature dimensions')
        const scale = 127 / Math.max(...Array.from(vector, Math.abs))
        rows.push([kind, Array.from(vector, x => Math.round(x * scale))])
        Object.values(outputs).forEach(output => output.dispose())
    }
    await writeFile('src/utils/vision/prototypes.json', JSON.stringify(rows) + '\n')
} finally {
    await session.release()
}
