import test from 'node:test'
import assert from 'node:assert/strict'
import { clarify, continueQuestion, vague } from '../src/utils/ai/clarification.js'
import { answerWithImage } from '../src/utils/ai/answerWithImage.js'
import { strings } from '../src/utils/locale.js'

test('text before setup asks for location and keeps details for the next retrieval', async () => {
    const opts = { locale: 'en', embeddingReady: false, question: 'i have pain' }
    const first = await answerWithImage(opts)
    assert.equal(first.blocks[0].text, strings.en.prompts.location)
    assert.equal(continueQuestion('on my arm', first.pending), 'i have pain — on my arm')
    const next = await answerWithImage({ ...opts, question: 'on my arm', pending: first.pending })
    assert.equal(next.blocks.at(-1).text, strings.en.prompts.onset)
    assert.equal(next.pending.question, 'i have pain — on my arm')
    const final = await answerWithImage({ ...opts, question: 'yesterday', pending: next.pending })
    assert.equal(final.pending, undefined)
    assert.equal(final.blocks[0].text, strings.en.embedMissing)
    assert.ok(vague('আমার ব্যথা হচ্ছে'))
    assert.ok(!vague('আমার হাতে ব্যথা হচ্ছে'))
})

test('only approved questions may be selected by the local language worker', async () => {
    const input = { question: 'pain', t: strings.bn, signal: new AbortController().signal,
        status() {}, ready: true }
    for (const [output, key] of [['change','change'],['unknown text','location']]) {
        const answer = await clarify({ ...input, generate: async (_, __, emit) => emit(output) })
        assert.equal(answer.blocks[0].text, strings.bn.prompts[key])
    }
})
