export const indexVersion = 1
export const chunkDefaults = { tokens: 400, overlap: 64 }

export function normalizeText(text) {
    return text.normalize('NFC').replace(/[\u00AD\u200B\uFEFF]/g, '').replace(/\s+/g, ' ').trim()
}

export function pageHeading(items) {
    const line = []
    for (const item of items) {
        if (typeof item.str !== 'string' || !item.str.trim()) continue
        line.push(item)
        if (item.hasEOL || line.length >= 10) break
    }
    if (!line.at(-1)?.hasEOL) return null
    const title = normalizeText(line.map(({ str }) => str).join(' '))
    const average = (entries) => entries.reduce((sum, entry) => sum + Math.abs(entry.height ?? 0), 0) / entries.length
    const body = items.slice(items.indexOf(line.at(-1)) + 1).filter((item) => item.height > 0)
    return body.length && title.length >= 5 && title.length <= 110 && average(line) >= 1.28 * average(body) ? title : null
}

export function pageChunks({ text, page, heading }, tokenize, { tokens, overlap } = chunkDefaults) {
    if (!Number.isInteger(tokens) || !Number.isInteger(overlap) || tokens < 32 || tokens > 490 || overlap < 0 || overlap >= tokens) {
        throw new RangeError('Invalid chunk settings')
    }
    const words = text.split(' ').filter(Boolean)
    const result = []
    let start = 0
    while (start < words.length) {
        let end = Math.min(start + tokens, words.length)
        while (end > start + 1 && tokenize(words.slice(start, end).join(' ')) > tokens) {
            end = start + Math.max(1, Math.floor((end - start) * .85))
        }
        while (end < words.length && tokenize(words.slice(start, end + 1).join(' ')) <= tokens) end++
        const value = words.slice(start, end).join(' ')
        if (tokenize(value) <= tokens) result.push({ page, heading, text: value, ordinal: result.length })
        if (end >= words.length) break
        let next = end
        while (next > start + 1 && tokenize(words.slice(next - 1, end).join(' ')) <= overlap) next--
        start = next
    }
    return result
}

export async function sha256(bytes) {
    const hash = await crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(hash), (value) => value.toString(16).padStart(2, '0')).join('')
}

export function validatePdf(bytes) {
    if (!bytes.byteLength || bytes.byteLength > 80 * 1024 * 1024) throw new Error('invalidPdf')
    if (!new TextDecoder().decode(bytes.subarray(0, 8)).startsWith('%PDF-')) throw new Error('invalidPdf')
}
