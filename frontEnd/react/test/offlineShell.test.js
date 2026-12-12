import test from 'node:test'
import assert from 'node:assert/strict'
import { checkShellEntries } from '../src/utils/offline/checkShell.js'

test('recovery restores missing precache entries and preserves matching assets', async () => {
    const cache = new Set(['/index.html', '/app.js'])
    const urls = ['/index.html', '/app.js', '/worker.js']
    const match = async (url) => cache.has(url)
    assert.equal(await checkShellEntries(urls, { match }), false)
    const repaired = []
    const repair = async (url) => { repaired.push(url); cache.add(url) }
    assert.equal(await checkShellEntries(urls, { match, repair }), true)
    assert.deepEqual(repaired, ['/worker.js'])
    assert.equal(await checkShellEntries(urls, { match }), true)
})

test('recovery requires the repaired response to actually be cached', async () => {
    assert.equal(await checkShellEntries(['/index.html'], {
        match: async () => false,
        repair: async () => {},
    }), false)
})
