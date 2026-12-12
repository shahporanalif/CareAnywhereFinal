import { validateLine } from './retrieval.js'

// Generated output can select a passage but cannot supply any displayed claims or metadata.
const instructionLike = /ignore (?:previous|all|these) instructions|system prompt|<\/?(?:script|system|assistant)|prompt injection|নির্দেশ(?:না)? উপেক্ষা/iu
const treatment = /\b(?:administer|dosage|dose|prescrib\w*|contraindicat\w*|medication|antibiotic|start taking|stop taking|treatment|therapy|treat(?:s|ed|ing)?)\b|(?:ঔষধ|ওষুধ|চিকিৎসা|মাত্রা|ডোজ)/iu

export function eligibleEvidence(sources) {
    return sources.filter((source) =>
        /^S[1-4]$/.test(source.id) && Number.isInteger(source.page) && source.page > 0 &&
        Boolean(source.title && source.chunkId && source.documentHash) &&
        /[.!?।]$/u.test(source.text) && !instructionLike.test(source.text) &&
        !treatment.test(source.text) && Boolean(validateLine(source.text + ' [' + source.id + ']', [source])))
}

export function evidenceGrammar(sources) {
    return 'root ::= ' + [...sources.map(({ id }) => id), 'NONE'].map((id) => JSON.stringify(id)).join(' | ')
}

export function selectedEvidence(output, sources) {
    if (typeof output !== 'string' || !/^S[1-4]$/.test(output)) return null
    return eligibleEvidence(sources).find(({ id }) => id === output) ?? null
}

export function completeExcerpt(text, bytes = 520) {
    const encoder = new TextEncoder()
    let lastComplete = ''
    let candidate = ''
    let used = 0
    for (const character of text) {
        used += encoder.encode(character).length
        if (used > bytes) break
        candidate += character
        if (/[.!?।]/u.test(character)) lastComplete = candidate
    }
    return lastComplete || candidate
}
