import { checkResponse } from '../ai/transfer.js'
import { skinCache, cachedSkinModel, installSkinModel } from '../ai/skinCache.js'

const graph = { bytes: 89117001, hash: '583fd1110a514667812fee7d684952aaf82a99b959760c8d7dca7e0ab9839299' }
const key = '/aiModels/' + graph.hash + '.onnx'

export function cachedRouter() {
    return caches.match(key, { cacheName: skinCache })
}

export async function prepareRouter(signal) {
    if (!await cachedRouter()) {
        const response = await fetch('/local-vision/router', { cache: 'no-store', signal })
        if (!response.ok) throw Error('routerMissing')
        const blob = await response.blob()
        await checkResponse(new Response(blob), graph)
        await (await caches.open(skinCache)).put(key, new Response(blob))
    }
}

export async function prepareModels(signal) {
    await prepareRouter(signal)
    if (!await cachedSkinModel()) {
        const response = await fetch('/local-vision/skin', { cache: 'no-store', signal })
        if (!response.ok) throw Error('skinMissing')
        await installSkinModel(await response.blob(), () => {})
    }
}
