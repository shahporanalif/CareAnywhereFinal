import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { prepare } from '../scripts/vision-data.js'
import { evaluate } from '../scripts/vision-evaluate.js'
import { flags, assess } from '../src/utils/vision/urgency/index.js'
import { scores, outsideSupport } from '../src/utils/vision/scores.js'
import { gradCam, segment } from '../src/utils/vision/maps.js'
import { screenEye, runProvider } from '../src/utils/vision/runtime.js'
import { rankSkin } from '../src/utils/ai/skinRanking.js'
import { answerWithImage } from '../src/utils/ai/answerWithImage.js'

test('four dispositions and all structured warning signs override image suggestions', () => {
    assert.equal(assess({ general: true }).level, 1)
    assert.equal(assess({ general: true, uncertain: true }).level, 2)
    assert.equal(assess({ duration: 'days', history: 'change' }).level, 2)
    for (const key of Object.keys(flags)) {
        const result = assess({ selected: [key], image: true, general: true })
        assert.equal(result.level, ['skin', 'vision'].includes(key) ? 3 : 4)
        assert.ok(result.message.includes(flags[key][1]))
    }
    assert.equal(assess({ selected: ['skin', 'chemical'] }).level, 4)
})

test('emergency and urgent symptoms bypass storage, model and RAG', async () => {
    for (const question of ['sudden vision loss', 'হঠাৎ দেখতে পাচ্ছি না', 'chemical in eye', 'শ্বাসকষ্ট',
        'sudden severe eye pain', 'eye injury with vision change', 'spreading redness and fever', 'shash koshto']) {
        const answer = await answerWithImage({ question, locale: 'bn' }, {}, true, true)
        assert.equal(answer.mode, 'notice')
        assert.match(answer.blocks[0].text, /4\/4/)
    }
    assert.equal(assess({ text: 'blurred vision' }).level, 3)
})

test('wrong modality cannot reach skin RAG and symptoms override it', async () => {
    for (const photoKind of ['external', 'fundus', 'other']) {
        const result = await answerWithImage({ photoKind, locale: 'en', question: 'photo' }, {}, true, true)
        assert.match(result.blocks[0].text, photoKind === 'other' ? /could not identify/ : photoKind === 'fundus' ? /unavailable/ : /cannot assess/)
    }
    assert.equal(assess({ text: 'severe eye pain and vision changes' }).level, 4)
    assert.equal(assess({ text: 'hot swollen skin and confusion' }).level, 4)
    assert.equal(assess({ text: 'painful hot swollen skin' }).level, 3)
})

test('temperature math, entropy, diffuse logits and feature rejection', () => {
    assert.ok(scores([3,1], 2).score < scores([3,1]).score)
    assert.equal(scores([2,2]).entropy, 1)
    assert.throws(() => scores([2,1], 0))
    assert.deepEqual(rankSkin([1, ...Array(21).fill(0)]).labels, [])
    assert.equal(outsideSupport([0]), null)
    assert.equal(outsideSupport([2], { center: [0], radius: 1 }), true)
    assert.equal(outsideSupport([0], { center: [0], radius: 1 }), false)
})

test('Grad-CAM uses channel means, ReLU and normalized peak, no substitute mask', async () => {
    assert.deepEqual([...gradCam([-1,2,0,1], [1,1,2,2], 2,1)], [0,1])
    assert.equal(gradCam([0], [1], 1,1), null)
    assert.throws(() => gradCam([1], [], 1,1))
    assert.equal(await segment({}, null), null)
})

test('mock eye ports fail closed on missing artifacts, wrong modality and uncertainty', async () => {
    const signal = new AbortController().signal
    let calls = 0, releases = 0
    const model = { kind: 'fundus', verified: true, inspect: async kind => ({ kind, visible: true, quality: true }),
        infer: async () => { calls++; return { uncertain: true } }, release: () => releases++ }
    const ports = { fundus: model }
    assert.equal((await screenEye('external', {}, ports, signal)).status, 'unavailable')
    assert.equal((await screenEye('fundus', 'external', ports, signal)).status, 'unsuitable')
    assert.equal(calls, 0)
    assert.equal((await screenEye('fundus', 'fundus', ports, signal)).status, 'abstain')
    assert.equal(releases, 2)
    await assert.rejects(screenEye('skin', {}, ports, signal))
})

test('mock offline skin provider handles GPU failure, CPU, low memory and missing model', async () => {
    const gpu = { requestAdapter: async () => true }
    const run = async provider => {
        if (provider === 'webgpu') throw Error('device lost')
        return { provider, ...rankSkin(Array(22).fill(0)) }
    }
    assert.equal((await runProvider(run, gpu)).gpuFallback, true)
    assert.equal((await runProvider(run, null)).provider, 'wasm')
    assert.equal((await runProvider(run, gpu, true)).uncertain, true)
    await assert.rejects(runProvider(run, gpu, false, 2), /visionMemory/)
    await assert.rejects(runProvider(async () => { throw Error('missing') }, null), /missing/)
})

test('technical image fixtures only: decode, corruption, duplicate, patient isolation', async () => {
    const root = await mkdtemp(join(tmpdir(), 'vision-test-'))
    try {
        for (const background of ['red', 'blue'])
            await sharp({ create: { width: 100, height: 100, channels: 3, background } }).png().toFile(join(root, background))
        await writeFile(join(root, 'broken'), 'bad')
        const rows = ['red','red','blue','broken','blue'].map((path, id) => ({ id, path, dx: id === 4 ? '' : ' A ', patient_id: 'p' }))
        const input = { rows, dataset: 'HAM10000', modality: 'dermoscopy', taxonomy: 'test', allowed: ['a'] }
        const { records, report } = await prepare(input, root)
        assert.equal(records.length, 2)
        assert.equal(records[0].split, records[1].split)
        assert.deepEqual(report.invalid, [3])
        assert.deepEqual(report.duplicate, [1])
        assert.deepEqual(report.missing, [4])
        await assert.rejects(prepare({ ...input, modality: 'fundus' }, root))
    } finally { await rm(root, { recursive: true, force: true }) }
})

test('evaluation excludes train data, handles ties and missing measurements', () => {
    const rows = [0,1].map(truth => ({ truth, p: [.5,.5], split: 'test', device: 'fixture' }))
    const result = evaluate(rows)
    assert.equal(result.auroc, .5)
    assert.equal(result.auprc, .5)
    assert.equal(result.ece, 0)
    assert.equal(result.peakBytes, null)
    assert.throws(() => evaluate([{ ...rows[0], split: 'train' }]))
})

test('short photo questions stay with the photo even if it cannot be analysed',async()=>{
    for (const question of ['ki eta','Ki  eita?', 'কি এটা','eta ki','what is this']) {
        const reply=await answerWithImage({question,locale:'en',useBackend:true,photoKind:'unknown'},new Blob())
        assert.equal(reply.blocks.length,1)
        assert.equal(reply.blocks[0].type,'warning')
    }
})
