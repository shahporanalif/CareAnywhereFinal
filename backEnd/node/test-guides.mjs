import assert from 'node:assert/strict'
import { encoder, buildIndex } from './indexer.mjs'
import { search } from './search.mjs'
import { validSources } from '../../frontEnd/react/src/utils/ai/localBackend.js'
import { referenceTopic } from '../../frontEnd/react/src/utils/ai/referenceTopics.js'
import guides from '../../frontEnd/react/src/utils/whoGuides.json' with { type: 'json' }

// Exercise real local retrieval independently of Qwen's decision to abstain.
const engine = await encoder()
try {
    const records = await buildIndex(engine)
    for (const guide of guides) {
        const chunks = records.filter(record => record.documentHash === guide.hash)
        console.log(guide.isbn, chunks.length)
        assert.ok(chunks.length && chunks.every(r => r.vector.length === 384))
    }
    for (const [isbn, questions] of [
        ['9789241513081', ['Hypertension', 'উচ্চ রক্তচাপ', 'high preshar']],
        ['9789240009226', ['Diabetes', 'ডায়াবেটিস', 'diabetis']],
        ['9789240084278', ['Epilepsy', 'মৃগী', 'mrigi']],
        ['9789241513081', ['Burns']],
    ]) {
        for (const question of questions) {
            const topic = referenceTopic(question)
            assert.ok(topic)
            const result = await search(engine, records, question, 'en', new AbortController().signal, async () => null)
            const source = result.sources[0]
            console.log(question, source?.chunkId, source?.text.slice(0, 80))
            assert.ok(validSources(result, question, topic))
            assert.ok(source.chunkId.startsWith(isbn + '-'))
            assert.ok(records.some(r => r.id === source.chunkId && r.text.includes(source.text)))
        }
    }
} finally {
    await engine.close()
}
