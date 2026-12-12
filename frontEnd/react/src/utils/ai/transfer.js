export async function storageEstimate(storage = globalThis.navigator?.storage) {
    const estimate = await storage?.estimate?.().catch(() => null)
    const { quota, usage } = estimate ?? {}
    return {
        quota, usage,
        available: Number.isFinite(quota) && Number.isFinite(usage) ? Math.max(0, quota - usage) : null,
    }
}

export function checkDownload({ online, available, required, compatible }) {
    if (!compatible) return 'unsupported'
    if (!online) return 'offlineDownload'
    if (available !== null && available < required) return 'lowStorage'
    return null
}

export async function checkResponse(response, file) {
    if (!response?.ok) throw new Error('Model asset unavailable')
    const bytes = await response.arrayBuffer()
    if (bytes.byteLength !== file.bytes) throw new Error('Model asset size mismatch')
    if (file.hash) {
        const hash = await crypto.subtle.digest('SHA-256', bytes)
        const actual = Array.from(new Uint8Array(hash), (value) => value.toString(16).padStart(2, '0')).join('')
        if (actual !== file.hash) throw new Error('Model asset checksum mismatch')
    }
}

export async function downloadFile(url, file, cache, progress) {
    const response = await fetch(url, { credentials: 'omit', cache: 'no-store' })
    if (!response.ok || !response.body) throw new Error('Model download failed (' + response.status + ')')
    let received = 0
    const reader = response.body.getReader()
    const chunks = []
    try {
        for (;;) {
            const { done, value } = await reader.read()
            if (done) break
            received += value.byteLength
            if (received > file.bytes) throw new Error('Model asset size mismatch')
            chunks.push(value)
            progress(received)
        }
    } finally {
        await reader.cancel()
    }
    const blob = new Blob(chunks, { type: response.headers.get('Content-Type') ?? 'application/octet-stream' })
    await checkResponse(new Response(blob), file)
    await cache.put(url, new Response(blob, { headers: { 'Content-Type': blob.type } }))
}
