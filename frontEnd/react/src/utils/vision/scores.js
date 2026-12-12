// Research gates only. A fitted temperature must be supplied by a held-out calibration study.
export const limits = { gap: .35, minScore: .35, maxEntropy: .75 }

export function scores(logits, temperature = 1) {
    if (logits.length < 2 || !logits.every(Number.isFinite) || !Number.isFinite(temperature) || temperature <= 0)
        throw new Error('skinInference')
    const max = Math.max(...logits)
    const weights = Array.from(logits, x => Math.exp((x - max) / temperature))
    const sum = weights.reduce((a, b) => a + b)
    const probabilities = weights.map(x => x / sum)
    const entropy = -probabilities.reduce((h, p) => p ? h + p * Math.log(p) : h, 0) / Math.log(weights.length)
    return { probabilities, entropy, score: Math.max(...probabilities) }
}

export function outsideSupport(features, reference) {
    if (!reference) return null
    const { center, radius } = reference
    if (!Number.isFinite(radius) || radius <= 0 || !features?.length || center?.length !== features.length ||
        !features.every(Number.isFinite) || !center.every(Number.isFinite)) return true
    return features.reduce((d, x, i) => d + (x - center[i]) ** 2, 0) > radius ** 2
}
