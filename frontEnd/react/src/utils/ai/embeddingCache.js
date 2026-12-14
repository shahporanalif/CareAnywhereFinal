import { profile, modelFile } from './catalog.js'
import { downloadFile } from './transfer.js'

export const embeddingCache = profile().cache

export async function missingEmbeddingBytes(tri) {
    const { resource, files: embeddingFiles, cache: cacheName } = profile(tri)
    const files = await Promise.all(embeddingFiles.map(async (file) => {
        const asset = await caches.match(modelFile(resource, file.path), { cacheName })
        return asset?.ok ? 0 : file.bytes
    }))
    return files.reduce((total, size) => total + size, 0)
}

export async function downloadEmbedding(report, tri) {
    const { resource, files: embeddingFiles, cache: cacheName } = profile(tri)
    const cache = await caches.open(cacheName)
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

