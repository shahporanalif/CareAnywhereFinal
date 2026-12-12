import { runLocalInference } from './localLifecycle.js'
import { openEmbeddingWorker } from './embeddingWorkerClient.js'
import { streamLanguage } from './languageWorkerClient.js'
import { replyGrammar, readReply } from './brief.js'
import { strings } from '../locale.js'

export function testOfflineModel(id, signal) {
    return runLocalInference(signal, () => verifyOfflineModel(id, signal))
}

async function verifyOfflineModel(id, signal) {
    if (id === 'embedding') {
        const worker = openEmbeddingWorker(signal)
        try {
            const { vectors, ms } = await worker.call('diagnostic', { texts: ['How do I describe a rash?', 'র‍্যাশের বর্ণনা কীভাবে দেব?'], kind: 'query' })
            if (vectors.length !== 2 || vectors.some((vector) =>
                vector.length !== 384 || Math.abs(Math.hypot(...vector) - 1) > .002)) throw new Error('embedFailed')
            return { ms, dimensions: vectors[0].length }
        } finally {
            worker.close()
        }
    }

    const evidence = [{ id: 'S1', chunkId: 'smoke-1', documentHash: 'smoke', title: 'Diagnostic', page: 1, text: 'The lantern is amber.' }]
    const options = [{ source: evidence[0], text: evidence[0].text }]
    let text = ''
    const metrics = await streamLanguage(
        [
            { role: 'system', content: 'Choose the supporting fact letter followed by end. For example A end. Return NONE only if unsupported.' },
            { role: 'user', content: JSON.stringify({
                question: 'What color is the lantern?', previous: [], unverifiedImageSuggestions: [],
                facts: ['A ' + evidence[0].text],
            }) },
        ], signal, (token) => { text += token }, { grammar: replyGrammar(options), maxTokens: 16, diagnostic: true },
    )
    if (!readReply(text, options, strings.en)) throw new Error('compatSmokeRejected')
    return metrics
}


