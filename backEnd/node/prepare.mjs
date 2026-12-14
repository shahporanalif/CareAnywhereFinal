import { encoder,buildIndex } from './indexer.mjs'
const engine = await encoder()
try {
    const records = await buildIndex(engine)
    console.log('Library ready',records.length,records[0].vector.length)
} finally { await engine.close() }
