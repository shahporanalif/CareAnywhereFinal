import { eligibleEvidence } from './grounding.js'

// Only complete, independently eligible sentences can become displayed claims.
// Keep the surrounding excerpt accessible for context and provenance.
export function candidates(sources, question) {
    const terms = new Set(question.toLowerCase().match(/[\p{L}\p{M}]{3,}/gu) ?? [])
    const seen = new Set()
    const options = []
    for (const source of eligibleEvidence(sources)) {
        const sentences = source.text.match(/[^.!?।]+[.!?।]+/gu) ?? []
        for (const part of sentences) {
            const text = part.trim()
            if (text.length < 24 || text.length > 290 || seen.has(text) ||
                /^(it|they|this|that|these|however|but|he|she|এটি|তবে)\s/iu.test(text) ||
                !eligibleEvidence([{ ...source, text }]).length) continue
            seen.add(text)
            const lower = text.toLowerCase()
            const hits = [...terms].filter(term => lower.includes(term)).length
            options.push({ source, text, hits })
        }
    }
    return options.sort((a,b) => b.hits - a.hits).slice(0, 5)
}

export function replyGrammar(options, reference = false) {
    const letters = options.map((_, i) => JSON.stringify(String.fromCharCode(65 + i)))
    if (reference) {
        const keys=options.map((_,i)=>String.fromCharCode(65+i))
        const choices=keys.flatMap(key=>[key,...keys.filter(k=>k!==key).map(k=>key+'+'+k)])
        return 'root ::= "NONE" | ('+choices.map(s=>JSON.stringify(s+' end')).join(' | ')+')'
    }
    return 'root ::= "NONE" | fact ("+" fact)? " " ("onset" | "location" | "change" | "other" | "end")\nfact ::= ' + letters.join(' | ')
}

export function readReply(value, options, t) {
    const match = /^([A-E])(?:\+([A-E]))? (onset|location|change|other|end)$/.exec(value.trim())
    if (!match || match[1] === match[2]) return null
    const facts = [match[1], match[2]].filter(Boolean).map(key => options[key.charCodeAt(0) - 65])
    if (facts.some(item => !item || !item.source.text.includes(item.text) ||
        !eligibleEvidence([item.source]).length || !eligibleEvidence([{ ...item.source, text:item.text }]).length)) return null
    const blocks = facts.map(({ source, text }) => ({ type: 'citedText', text, ids: [source.id] }))
    if (match[3] !== 'end') blocks.push({ type: 'text', text: t.prompts[match[3]] })
    return { blocks, sources: [...new Set(facts.map(f => f.source))] }
}

export function languageIssue({ device, cached, languageNeedsVerification, gpuStatus, gpuError }) {
    if (device.language === false) return 'languageUnsupported'
    if (languageNeedsVerification) return 'languageUnverified'
    if (!cached.language) return 'languageMissing'
    if (gpuStatus === 'failed') return gpuError || 'languageUnavailable'
    return 'languagePending'
}
