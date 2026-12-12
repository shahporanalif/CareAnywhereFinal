import test from 'node:test'
import assert from 'node:assert/strict'
import { streamLanguage } from '../src/utils/ai/languageWorkerClient.js'
import { languageFailure } from '../src/utils/ai/inferenceFailure.js'

test('streams real worker protocol tokens and terminates the client after completion using a worker fixture', async () => {
    let terminated = false
    globalThis.Worker = class {
        postMessage(job) {
            assert.equal(job.type, 'infer')
            queueMicrotask(() => {
                this.onmessage({ data: { type: 'token', text: 'first' } })
                this.onmessage({ data: { type: 'token', text: ' second' } })
                this.onmessage({ data: { type: 'done', metrics: { tokens: 2 } } })
            })
        }
        terminate() { terminated = true }
    }
    const chunks = []
    const result = await streamLanguage([{ role: 'user', content: 'Fixture' }], new AbortController().signal, (text) => chunks.push(text))
    assert.deepEqual(chunks, ['first', ' second'])
    assert.equal(result.tokens, 2)
    assert.equal(terminated, true)
})

test('aborting stops the worker and rejects generation using a worker fixture', async () => {
    let terminated = false
    globalThis.Worker = class {
        postMessage() {}
        terminate() { terminated = true }
    }
    const controller = new AbortController()
    const result = streamLanguage([], controller.signal, () => assert.fail('unexpected token'))
    controller.abort()
    await assert.rejects(result, { name: 'AbortError' })
    assert.equal(terminated, true)
})

test('GPU out-of-memory and other initialization failures map to distinct local errors', () => {
    assert.equal(languageFailure(new Error('No available adapters.')), 'compatNoAdapter')
    assert.equal(languageFailure(new Error('GPU buffer allocation failed')), 'languageMemory')
    assert.equal(languageFailure(new Error('Missing cached file')), 'languageUnavailable')
})
