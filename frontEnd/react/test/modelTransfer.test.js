import test from 'node:test'
import assert from 'node:assert/strict'
import { checkDownload, checkResponse, downloadFile, storageEstimate } from '../src/utils/ai/transfer.js'
import { languageCompatibility } from '../src/utils/ai/webllmCache.js'

test('storage and device failures block downloads', async () => {
    const base = { online: true, compatible: true, required: 20, available: 30 }
    assert.equal(checkDownload(base), null)
    assert.equal(checkDownload({ ...base, compatible: false }), 'unsupported')
    assert.equal(checkDownload({ ...base, online: false }), 'offlineDownload')
    assert.equal(checkDownload({ ...base, available: 10 }), 'lowStorage')
    assert.equal((await storageEstimate({ estimate: async () => ({ quota: 100, usage: 90 }) })).available, 10)
    assert.equal((await storageEstimate({ estimate: async () => { throw new Error('Blocked') } })).available, null)
    assert.equal(await languageCompatibility(null), false)
    assert.equal(await languageCompatibility({ requestAdapter: async () => ({ features: new Set() }) }), false)
})

test('a failed download leaves no file and retry caches only the verified response', async (context) => {
    const saved = new Map()
    const cache = { put: async (url, response) => saved.set(url, response) }
    const url = 'https://example.test/model'
    const file = { bytes: 3, hash: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' }
    const statuses = [new Response(null, { status: 503 }), new Response('xyz'), new Response('abc')]
    context.mock.method(globalThis, 'fetch', async () => statuses.shift())
    const progress = []
    const run = () => downloadFile(url, file, cache, (bytes) => progress.push(bytes))
    await assert.rejects(run, /503/)
    await assert.rejects(run, /checksum mismatch/)
    assert.equal(saved.size, 0)
    await run()
    assert.equal(await saved.get(url).text(), 'abc')
    assert.deepEqual(progress, [3, 3])
    await assert.rejects(checkResponse(new Response('ab'), file), /size mismatch/)
})
