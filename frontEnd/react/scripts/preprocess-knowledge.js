import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { env, pipeline } from '@huggingface/transformers'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { createEmbedder } from '../src/utils/ai/embeddingRuntime.js'
import { extractPdf } from '../src/utils/ai/extractPdf.js'
import { chunkDefaults, indexVersion, pageChunks } from '../src/utils/ai/knowledgeText.js'
import { embeddingFiles, resources } from '../src/utils/ai/catalog.js'
import { checkResponse } from '../src/utils/ai/transfer.js'

const [input, model, output] = process.argv.slice(2)
if (!input || !model || !output) throw new Error('Usage: node scripts/preprocess-knowledge.js <approved.pdf> <local-e5-folder> <new-index.json>')
for (const file of embeddingFiles) {
    await checkResponse(new Response(await readFile(resolve(model, file.path))), file)
}
env.allowRemoteModels = false
env.fetch = () => { throw new Error('Preprocessing network disabled') }
const book = await extractPdf(new Uint8Array(await readFile(input)), pdfjs)
const embedder = await createEmbedder(pipeline, resolve(model), { local_files_only: true })
try {
    const records = []
    for (const page of book.pages) {
        const chunks = pageChunks(page, embedder.count)
        for (let start = 0; start < chunks.length; start += 8) {
            const batch = chunks.slice(start, start + 8)
            const embeddings = await embedder.embed(batch.map(({ text }) => text), 'passage')
            records.push(...batch.map((chunk, index) => ({ ...chunk, vector: Array.from(embeddings[index]) })))
        }
        process.stderr.write('Indexed page ' + page.page + '/' + book.pageCount + '\n')
    }
    const { title, hash, pageCount } = book
    const metadata = { title, hash, pageCount, indexVersion, ...chunkDefaults, embeddingRevision: resources[1].revision }
    await writeFile(output, JSON.stringify({ metadata, records }), { flag: 'wx' })
} finally {
    await embedder.close()
}
