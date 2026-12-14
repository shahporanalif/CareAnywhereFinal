const mean = [.48145466, .4578275, .40821073]
const std = [.26862954, .26130258, .27577711]

export function clipPixels(data) {
    const size = 224 * 224
    if (data.length !== size * 4) throw Error('skinInvalid')
    const tensor = new Float32Array(size * 3)
    for (let i = 0; i < size; i++) {
        for (let c = 0; c < 3; c++) tensor[c * size + i] = (data[4 * i + c] / 255 - mean[c]) / std[c]
    }
    return tensor
}

export function imageKind(vector, prototypes) {
    if (vector.length !== 512 || !vector.every(Number.isFinite)) return 'unknown'
    const norm = Math.hypot(...vector)
    if (!norm) return 'unknown'
    const best = new Map()
    for (const [kind, reference] of prototypes) {
        const dot = reference.reduce((sum, v, i) => sum + v * vector[i], 0)
        best.set(kind, Math.max(best.get(kind) ?? -1, dot / (norm * Math.hypot(...reference))))
    }
    const sorted = [...best].sort((a, b) => b[1] - a[1])
    if (sorted.length !== 4 || sorted.some(([,score]) => !Number.isFinite(score))) return 'unknown'
    const [[kind, score], [, runner]] = sorted
    // Experimental similarity gates, never a medical confidence score.
    if (score < .20 || score - runner < .015) return 'unknown'
    return kind
}
