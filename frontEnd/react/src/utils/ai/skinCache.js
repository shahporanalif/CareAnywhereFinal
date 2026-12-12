import { skinArtifact } from './skinArtifact.js'
import { checkResponse } from './transfer.js'

export const skinCache = 'careanywhere-vit-' + skinArtifact.sha256
const modelPath = '/aiModels/' + skinArtifact.sha256 + '.onnx'

function cacheKey() {
    return new URL(modelPath, globalThis.location.origin).href
}

export function cachedSkinModel() {
    return caches.match(cacheKey(), { cacheName: skinCache })
}

export async function installSkinModel(file, progress) {
    if (!file || file.size !== skinArtifact.bytes) throw new Error('skinArtifactInvalid')
    try {
        await checkResponse(new Response(file), { bytes: skinArtifact.bytes, hash: skinArtifact.sha256 })
    } catch {
        throw new Error('skinArtifactInvalid')
    }
    const cache = await caches.open(skinCache)
    let received = 0
    const stream = file.stream().pipeThrough(new TransformStream({
        transform(bytes, controller) {
            received += bytes.byteLength
            progress(received / file.size)
            controller.enqueue(bytes)
        },
    }))
    await cache.put(cacheKey(), new Response(stream, { headers: { 'Content-Type': 'application/octet-stream' } }))
}
