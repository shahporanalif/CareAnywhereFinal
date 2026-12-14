import { useTri } from './catalog.js'
import { fixtureBook } from '../offline/readiness.js'
import { runLocalInference } from './localLifecycle.js'
import * as pdfjs from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { beginKnowledge, publishKnowledge, savedPage, savePage } from '../database/knowledgeData.js'
import { openEmbeddingWorker } from './embeddingWorkerClient.js'
import { extractPdf } from './extractPdf.js'
import { chunkDefaults } from './knowledgeText.js'

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker

export async function indexKnowledge(blob, title, signal, progress, options = chunkDefaults) {
    if (useTri) options = { ...options, tokens: 120, overlap: 24 }
    if (blob.size > 80 * 1024 * 1024) throw new Error('invalidPdf')
    async function run() {
        const started = performance.now()
        let extracted
        try {
            extracted = await extractPdf(new Uint8Array(await blob.arrayBuffer()), pdfjs, {
                signal, progress: (done, total) => progress('extracting', done, total),
            })
        } catch (error) {
            signal.throwIfAborted()
            if (['unreadablePdf', 'pdfPageLimit', 'invalidPdf'].includes(error.message)) throw error
            throw new Error('invalidPdf')
        }
        const { hash, title: metadataTitle, pages, pageCount } = extracted
        const fixture = fixtureBook({ title }) || fixtureBook({ title: metadataTitle, sample: pages[0]?.text })
        if (fixture && import.meta.env.VITE_CAREANYWHERE_QA !== 'true') throw new Error('phaseFixtureRejected')
        const stage = await beginKnowledge({ hash, title: metadataTitle || title, pageCount, ...options, fixture })
        if (stage.complete) return { duplicate: true }
        progress('indexing', 0, pages.length)
        const worker = openEmbeddingWorker(signal)
        try {
            for (const [index, page] of pages.entries()) {
                signal.throwIfAborted()
                if (!await savedPage(stage.id, page.page)) {
                    const chunks = await worker.call('chunks', { page, options })
                    const vectors = []
                    for (let start = 0; start < chunks.length; start += 8) {
                        const texts = chunks.slice(start, start + 8).map((chunk) => chunk.text)
                        const batch = await worker.call('embed', { texts, kind: 'passage' })
                        vectors.push(...batch.vectors)
                    }
                    signal.throwIfAborted()
                    await savePage(stage.id, page.page, chunks, vectors)
                }
                progress('indexing', index + 1, pages.length)
            }
            signal.throwIfAborted()
            await publishKnowledge(stage.id)
            return { ms: performance.now() - started }
        } finally {
            worker.close()
        }
    }
    if (navigator.locks) {
        return navigator.locks.request('careanywhere-knowledge', { signal }, () => runLocalInference(signal, run))
    }
    return runLocalInference(signal, run)
}


