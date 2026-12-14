// Only bundled by scripts/tri-offline.js in a dedicated temporary browser profile.
import { syntheticPdf } from './fixturePdf.js'
import rows from './multilingual.json' with { type: 'json' }
import { downloadEmbedding } from '../src/utils/ai/embeddingCache.js'
import { indexKnowledge } from '../src/utils/ai/indexKnowledge.js'
import { openEmbeddingWorker } from '../src/utils/ai/embeddingWorkerClient.js'
import { loadKnowledgeVectors } from '../src/utils/database/knowledgeData.js'
import { retrieve } from '../src/utils/ai/retrieval.js'
import { answerQuestion } from '../src/utils/ai/answerQuestion.js'
import { useTri } from '../src/utils/ai/catalog.js'

const report = value => fetch('/report', { method:'POST', body: JSON.stringify(value) })
const signal = AbortSignal.timeout(180000)
async function run() {
    if (!useTri) {
        localStorage.setItem('careanywhere-embedding-profile', 'tri')
        location.reload()
        return
    }
    if (!sessionStorage.armed) {
        await navigator.serviceWorker.register('/service-worker.js', { type: 'module' })
        await navigator.serviceWorker.ready
        await downloadEmbedding(() => {})
        sessionStorage.armed = 'yes'
        await report({ offline: true })
        location.reload()
        return
    }
    if (!navigator.serviceWorker.controller) throw Error('No service worker')
    const worker = openEmbeddingWorker(signal)
    try {
        const result = await worker.call('diagnostic', { texts: rows[0].slice(1,4), kind: 'query' })
        await report({ dimensions: result.vectors.map(v => v.length), init: result.initMs })
    } finally { worker.close() }
    const pdf = new Blob([syntheticPdf(rows.map(row => row[0]))])
    await indexKnowledge(pdf, 'Synthetic QA fixture.pdf', signal, () => {})
    const repeat = await indexKnowledge(pdf, 'Synthetic QA fixture.pdf', signal, () => {})
    if (!repeat.duplicate) throw Error('Index was not reused')
    const docs = await loadKnowledgeVectors(true)
    if (docs?.length !== rows.length) throw Error('Incomplete PDF index')
    const queries = rows.flatMap((row, i) => row.slice(1).map((text,j) => ({ page:i+1, text, group:['bn','banglish','en'][j] ?? 'variants' })))
    const test = openEmbeddingWorker(signal)
    const groups = {}
    let ms = 0
    try {
        for (const { page, text, group } of queries) {
            const result = await test.call('embed', { texts:[text], kind:'query' })
            ms += result.inferenceMs
            const ranked = retrieve(text, result.vectors[0], docs, { tri:true, topK:10 })
            const rank = ranked.findIndex(item => item.page === page) + 1
            for (const name of ['all',group]) (groups[name] ??= []).push(rank)
        }
    } finally { test.close() }
    const scores = Object.fromEntries(Object.entries(groups).map(([name, ranks]) => [name, [
        ranks.filter(r => r && r<=5).length / ranks.length, ranks.reduce((s,r) => s+(r ? 1/r : 0),0)/ranks.length,
    ]]))
    await report({ scores, avgMs: ms / queries.length, first:groups.all.slice(0,6) })
    const pages = []
    for (const question of rows[0].slice(1,4)) {
        const answer = await answerQuestion({ question, locale:'en', signal, status() {}, languageReady:false })
        const source = answer.blocks.find(block => block.type === 'source')?.source
        if (source?.page !== 1 || !source.documentHash || !source.title || !answer.blocks.some(b => b.ids?.includes(source.id)))
            throw Error('Missing or incorrect source for ' + question)
        pages.push(source.page)
    }
    const reference = new Blob([syntheticPdf(['The chapter index includes an entry for eczema.', 'The glossary includes a section on cataract.'])])
    await indexKnowledge(reference, 'Synthetic QA fixture.pdf', signal, () => {})
    const references = []
    for (const question of ['একজিমা কী?', 'ekzima ki', 'Eczema', 'ছানি', 'chani ki', 'Cataract']) {
        const answer = await answerQuestion({ question, locale:'en', signal, status() {}, languageReady:false })
        const source = answer.blocks.find(block => block.type === 'source')?.source
        if (source?.page !== (references.length < 3 ? 1 : 2) || !answer.blocks.some(b => b.ids?.includes(source.id)))
            throw Error('Missing topic reference for ' + question)
        references.push(source.page)
    }
    await report({ done:true, pages, references })
}
run().catch(error => report({ error:String(error), detail:error.detail, stack:error.stack?.slice(0,450) }))
