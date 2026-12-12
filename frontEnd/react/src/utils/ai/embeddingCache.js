import { embeddingFiles, modelFile, resources } from './catalog.js'
import { downloadFile } from './transfer.js'

const resource = resources.find(({ id }) => id === 'embedding')
export const embeddingCache = 'careanywhere-embedding-' + resource.revision

export async function missingEmbeddingBytes() {
    const files = await Promise.all(embeddingFiles.map(async (file) => {
        const asset = await caches.match(modelFile(resource, file.path), { cacheName: embeddingCache })
        return asset?.ok ? 0 : file.bytes
    }))
    return files.reduce((total, size) => total + size, 0)
}

export async function downloadEmbedding(report) {
    const cache = await caches.open(embeddingCache)
    let saved = 0
    for (const file of embeddingFiles) {
        const url = modelFile(resource, file.path)
        if (!await cache.match(url)) {
            await downloadFile(url, file, cache, (received) => report((saved + received) / resource.bytes))
        }
        saved += file.bytes
        report(saved / resource.bytes)
    }
}

