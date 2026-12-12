import 'fake-indexeddb/auto'
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { syntheticPdf } from './fixturePdf.js'
import { extractPdf } from '../src/utils/ai/extractPdf.js'
import { pageChunks } from '../src/utils/ai/knowledgeText.js'
import { cosine, languageFor, retrieve, urgentQuestion, validateLine } from '../src/utils/ai/retrieval.js'
import { database, deleteMedicalData } from '../src/utils/database/localData.js'
import { beginKnowledge, getKnowledge, loadKnowledgeVectors, publishKnowledge, savedPage, savePage } from '../src/utils/database/knowledgeData.js'

after(() => database.delete())

test('real PDF.js extracts pages, hashes the document, and rejects invalid and textless PDFs', async () => {
    const pdf = syntheticPdf()
    const result = await extractPdf(pdf, pdfjs)
    assert.equal(result.hash.length, 64)
    assert.equal(result.pages.length, 2)
    assert.equal(result.pages[1].page, 2)
    assert.match(result.pages[1].text, /blue bicycle/)
    await assert.rejects(extractPdf(new Uint8Array([0, 1, 2]), pdfjs), /invalidPdf/)
    await assert.rejects(extractPdf(syntheticPdf(['']), pdfjs), /unreadablePdf/)
    const controller = new AbortController()
    controller.abort()
    await assert.rejects(extractPdf(syntheticPdf(), pdfjs, { signal: controller.signal }), { name: 'AbortError' })
})

test('token chunking retains page information, bounded length and overlapping words', () => {
    const text = Array.from({ length: 80 }, (_, index) => 'word' + index).join(' ')
    const chunks = pageChunks({ text, page: 22, heading: 'Heading' }, (input) => input.split(' ').length, { tokens: 32, overlap: 5 })
    assert.equal(chunks.length, 3)
    assert.equal(chunks[1].page, 22)
    assert.equal(chunks[1].heading, 'Heading')
    assert.equal(chunks[1].text.split(' ')[0], 'word27')
    assert.ok(chunks.every((chunk) => chunk.text.split(' ').length <= 32))
})

test('staged rows resume, publish once, and are removed with medical data', async () => {
    const book = { hash: 'fixture', title: 'Synthetic', pageCount: 2, tokens: 400, overlap: 64 }
    const { id } = await beginKnowledge(book)
    assert.equal(await getKnowledge(), null)
    const vector = new Float32Array(384)
    vector[1] = 1
    await savePage(id, 1, [{ ordinal: 0, page: 1, text: 'A fictional clock' }], [vector])
    assert.equal(await savedPage(id, 1), true)
    assert.equal(await savedPage(id, 2), false)
    await publishKnowledge(id)
    assert.equal((await loadKnowledgeVectors())[0].vector[1], 1)
    assert.equal((await beginKnowledge(book)).complete, true)
    await deleteMedicalData()
    assert.equal(await getKnowledge(), null)
    assert.equal(await loadKnowledgeVectors(), null)
})

test('retrieval ranking and threshold selection with fixture vectors', () => {
    const records = [
        { id: 'clock', page: 1, text: 'An amber clock', vector: [1, 0] },
        { id: 'duplicate', page: 1, text: 'An amber clock', vector: [1, 0] },
        { id: 'bicycle', page: 2, text: 'A blue bicycle', vector: [0, 1] },
    ]
    assert.equal(cosine([1, 0], [0, 1]), 0)
    assert.deepEqual(retrieve('clock', [1, 0], records).map((source) => source.chunkId), ['clock'])
    assert.equal(retrieve('unrelated', [-1, -1], records).length, 0)
})

test('validator rejects unmatched references, unsupported pages, instructions and dosage claims', () => {
    const sources = [{ id: 'S1', title: 'Synthetic', page: 2 }]
    assert.deepEqual(validateLine('The evidence is limited. [S1]', sources), { text: 'The evidence is limited.', ids: ['S1'] })
    assert.ok(validateLine('The evidence [S1] is limited.', sources))
    assert.ok(validateLine('The evidence is limited [S1].', sources))
    assert.equal(validateLine('Invented page 781. [S1]', sources), null)
    assert.equal(validateLine('Unknown reference. [S2]', sources), null)
    assert.equal(validateLine('Take 25 mg. [S1]', sources), null)
    assert.equal(languageFor('র‍্যাশের বর্ণনা কীভাবে দেব?', 'en'), 'bn')
    assert.equal(languageFor('What is this?', 'bn'), 'en')
    assert.equal(urgentQuestion('জিহ্বা ফুলে যাচ্ছে ও শ্বাস নিতে পারছি না'), true)
    assert.equal(urgentQuestion('How can I describe this?'), false)
})

