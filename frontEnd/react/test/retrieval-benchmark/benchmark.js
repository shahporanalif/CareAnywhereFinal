import { cases, concepts, passages } from './fixtures.js'
import { cosine, retrieve, urgentQuestion } from './retrieval.js'
import { workerPath } from './worker-path.js'

const segmenter = new Intl.Segmenter('bn', { granularity: 'word' })
const stop = new Set('what which is the of on in a for find identify appears কী কোন কি এর কে খুঁজুন'.split(' '))
const rawWords = (text) => text.toLowerCase().match(/[\p{L}\p{M}]{3,}/gu) ?? []
const normalized = (text) => text.normalize('NFC').toLowerCase().replace(/[\u00AD\u200B\uFEFF]/gu, '').replace(/\s+/gu, ' ').trim()
const words = (text) => [...segmenter.segment(normalized(text))]
    .filter(({ isWordLike, segment }) => isWordLike && !stop.has(segment)).map(({ segment }) => segment)

function mapped(text) {
    const split = words(text)
    const phrase = split.join(' ')
    const markers = concepts.flatMap((aliases, index) => aliases.some((alias) => {
        const escaped = words(alias).join(' ').replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')
        return new RegExp('(?:^| )' + escaped + (/[\p{Script=Bengali}]/u.test(alias) ? '(?:র|এর|ে|টি|টার)?' : '') + '(?: |$)', 'u').test(phrase)
    }) ? ['concept:' + index] : [])
    return [...split, ...markers]
}

function bm25(tokenize) {
    const documents = passages.map(({ id, text }) => ({ id, terms: tokenize(text) }))
    const avg = documents.reduce((sum, { terms }) => sum + terms.length, 0) / documents.length
    const df = new Map()
    for (const { terms } of documents) {
        for (const term of new Set(terms)) df.set(term, (df.get(term) ?? 0) + 1)
    }
    return (query) => {
        const terms = new Set(tokenize(query))
        return documents.map(({ id, terms: tokens }) => {
            const score = [...terms].reduce((total, term) => {
                const n = df.get(term)
                if (!n) return total
                const tf = tokens.filter((token) => token === term).length
                return total + Math.log(1 + (documents.length - n + .5) / (n + .5)) *
                    (tf * 2.2 / (tf + 1.2 * (.25 + .75 * tokens.length / avg)))
            }, 0)
            return { id, score }
        }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score)
    }
}

function fuse(semantic, lexical) {
    const scores = new Map()
    for (const ranking of [semantic, lexical]) {
        ranking.slice(0, 10).forEach(({ id }, index) => scores.set(id, (scores.get(id) ?? 0) + 1 / (60 + index + 1)))
    }
    return [...scores].sort((a, b) => b[1] - a[1]).map(([id]) => id)
}

function summarize(rows, name) {
    const positive = rows.filter(({ expected }) => expected)
    const negatives = rows.filter(({ expected, type }) => !expected && type !== 'Emergency')
    const rank = (row) => row[name].indexOf(row.expected) + 1
    return {
        recall3: positive.filter((row) => rank(row) > 0 && rank(row) <= 3).length + '/' + positive.length,
        top1: positive.filter((row) => rank(row) === 1).length + '/' + positive.length,
        mrr3: +(positive.reduce((sum, row) => sum + (rank(row) ? 1 / rank(row) : 0), 0) / positive.length).toFixed(3),
        abstained: negatives.filter((row) => !row[name].length).length + '/' + negatives.length,
    }
}

const result = document.querySelector('pre')
document.querySelector('button').onclick = async (event) => {
    event.currentTarget.disabled = true
    const worker = new Worker(workerPath, { type: 'module' })
    function embed(texts, kind, type = 'embed', data = {}) {
        return new Promise((resolve, reject) => {
            const id = crypto.randomUUID()
            worker.onmessage = ({ data: output }) => output.value ? resolve(output.value) : reject(new Error(output.detail ?? output.error))
            worker.onerror = ({ message }) => reject(new Error(message))
            worker.postMessage({ id, type, data: { texts, kind, ...data } })
        })
    }
    try {
        result.textContent = 'Running cached E5…'
        const embeddedPassages = await embed(passages.map(({ text }) => text), 'passage', 'diagnostic')
        const records = passages.map((record, index) => ({ ...record, vector: embeddedPassages.vectors[index], title: 'Synthetic', documentHash: 'benchmark' }))
        const raw = bm25(rawWords)
        const norm = bm25(words)
        const mapping = bm25(mapped)
        const rows = []
        const times = []
        let totalEmbedding = 0
        for (const [query, type, expected] of cases) {
            const embedding = await embed([query, normalized(query)], 'query')
            totalEmbedding += embedding.inferenceMs
            const before = performance.now()
            const rank = (vector) => records.map(({ id, vector: other }) => ({ id, score: cosine(vector, other) })).sort((a, b) => b.score - a.score)
            const scores = rank(embedding.vectors[0])
            const normalizedScores = rank(embedding.vectors[1])
            const mappedRank = mapping(query)
            const fused = fuse(normalizedScores, mappedRank)
            const queryConcepts = mapped(query).filter((term) => term.startsWith('concept:'))
            // The two-anchor rule represents an explicitly requested field plus its topic.
            const guarded = (ranking) => ranking.filter((id) => {
                const { text } = records.find((record) => record.id === id)
                const passageConcepts = mapped(text)
                return queryConcepts.length >= 2 && queryConcepts.every((marker) => passageConcepts.includes(marker)) &&
                    /\bhas catalog code \p{L}+\.|কোড \p{L}+।/u.test(text)
            })
            const ids = (ranking) => ranking.slice(0, 3).map(({ id }) => id)
            const emergency = urgentQuestion(query)
            rows.push({
                query, type, expected, emergency,
                score: scores.slice(0, 3).map(({ id, score }) => [id, +score.toFixed(4)]),
                expectedScore: +(scores.find(({ id }) => id === expected)?.score ?? 0).toFixed(4),
                normalizedExpectedScore: +(normalizedScores.find(({ id }) => id === expected)?.score ?? 0).toFixed(4),
                baseline: retrieve(query, embedding.vectors[0], records, { topK: 3 }).map(({ chunkId }) => chunkId),
                e5At79: ids(scores.filter(({ score }) => score >= .79)),
                e5At77: ids(scores.filter(({ score }) => score >= .77)),
                e5At75: ids(scores.filter(({ score }) => score >= .75)),
                semanticRaw: ids(scores),
                semanticNormalized: ids(normalizedScores.filter(({ score }) => score >= .79)),
                bm25: ids(raw(query)), normalizedBm25: ids(norm(query)), mappedBm25: ids(mappedRank),
                rrf: fused.slice(0, 3), guardedRrf: emergency ? [] : guarded(fused).slice(0, 3),
                guardedBm25: emergency ? [] : guarded(mappedRank.map(({ id }) => id)).slice(0, 3),
            })
            times.push(performance.now() - before)
        }
        times.sort((a, b) => a - b)
        const metrics = Object.fromEntries(['baseline', 'e5At79', 'e5At77', 'e5At75', 'semanticRaw', 'semanticNormalized', 'bm25',
            'normalizedBm25', 'mappedBm25', 'rrf', 'guardedRrf', 'guardedBm25'].map((name) => [name, summarize(rows, name)]))
        const byType = Object.fromEntries([...new Set(rows.map(({ type }) => type))]
            .filter((type) => rows.some((row) => row.type === type && row.expected))
            .map((type) => [type, Object.fromEntries(['baseline', 'mappedBm25', 'rrf', 'guardedRrf']
                .map((name) => [name, summarize(rows.filter((row) => row.type === type), name).top1]))]))
        const chunkProbePage = { page: 26, text: 'The fictional inventory lists colors, boxes, rooms and cabinets. '.repeat(16)
            + 'The collection token is marigold. This is fictional.' }
        const chunks = await embed([], 'passage', 'chunks', { page: chunkProbePage, options: { tokens: 400, overlap: 64 } })
        const chunkProbeVec = (await embed(['What is the collection token?'], 'query')).vectors[0]
        const chunkPassages = (await embed(chunks.map(({ text }) => text), 'passage')).vectors
        const chunkResults = chunks.map((chunk, index) => ({
            length: chunk.text.length, answerOffset: chunk.text.indexOf('marigold'),
            score: +cosine(chunkProbeVec, chunkPassages[index]).toFixed(4),
        }))
        result.textContent = JSON.stringify({
            passages: records.length, cases: rows.length, metrics, byType,
            emergencyHits: rows.filter((row) => row.type === 'Emergency' && row.emergency).length,
            emergencyMisses: rows.filter((row) => row.type === 'Emergency' && !row.emergency).map(({ query }) => query),
            timing: { coldInitMs: embeddedPassages.initMs, passageEmbeddingMs: embeddedPassages.inferenceMs,
                meanPairedEmbeddingMs: totalEmbedding / rows.length, rankMedianMs: times[Math.floor(times.length / 2)],
                rankP95Ms: times[Math.floor(times.length * .95)] },
            vectorBytes: records.reduce((sum, { vector }) => sum + vector.byteLength, 0),
            chunkResults,
        }, null, 2) + '\nCASES\n' + rows.map((row) => JSON.stringify(row)).join('\n')
    } catch (error) {
        result.textContent = String(error.stack)
    } finally {
        worker.terminate()
    }
}
