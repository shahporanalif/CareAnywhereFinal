import { skinArtifact } from './skinArtifact.js'

import { limits, scores } from '../vision/scores.js'

export function rankSkin(logits, policy = limits, summary = scores(logits)) {
    if (logits.length !== skinArtifact.labels.length || !logits.every(Number.isFinite)) throw new Error('skinInference')
    const ranked = Array.from(logits, (value, index) => ({ value, index }))
        .sort((a, b) => b.value - a.value || a.index - b.index)
    const { entropy, score } = summary
    const uncertain = ranked[0].index === 17 || ranked[0].value - ranked[1].value < policy.gap ||
        score < policy.minScore || entropy > policy.maxEntropy
    return {
        uncertain,
        labels: uncertain ? [] : ranked.filter(({ index }) => index !== 17).slice(0, 3)
            .map(({ index }) => skinArtifact.labels[index]),
    }
}
