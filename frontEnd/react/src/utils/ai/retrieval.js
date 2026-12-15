import { topicScore } from './symptomTerms.js'
export function cosine(left, right) {
    if (!left.length || left.length !== right.length) return -1
    let product = 0
    let a = 0
    let b = 0
    for (let index = 0; index < left.length; index++) {
        product += left[index] * right[index]
        a += left[index] ** 2
        b += right[index] ** 2
    }
    return a && b && Number.isFinite(product) ? product / Math.sqrt(a * b) : -1
}

function terms(text) {
    return new Set(text.toLowerCase().match(/[\p{L}\p{M}]{3,}/gu) ?? [])
}

export function retrieve(question, vector, records, { topK = 4, tri = false, threshold = tri ? .32 : .79, keywords = true } = {}) {
    const queryTerms = terms(question)
    const ranked = []
    for (const record of records) {
        const score = cosine(vector, record.vector)
        const topic = tri ? topicScore(question, record.text) : null
        if (topic === 0 || score < (topic ? Math.min(.08, threshold) : threshold)) continue
        const sourceTerms = keywords ? terms(record.text) : new Set()
        const overlap = [...queryTerms].filter((term) => sourceTerms.has(term)).length
        ranked.push({ record, score: score + (topic ?? 0) * .12 + Math.min(.04, overlap * .01), sourceTerms })
    }
    ranked.sort((left, right) => right.score - left.score)
    const accepted = []
    for (const candidate of ranked) {
        const duplicate = accepted.some((entry) => {
            if (entry.record.text === candidate.record.text) return true
            if (entry.record.page !== candidate.record.page || !candidate.sourceTerms.size || !entry.sourceTerms.size) return false
            const overlap = [...candidate.sourceTerms].filter((term) => entry.sourceTerms.has(term)).length
            return overlap / Math.max(entry.sourceTerms.size, candidate.sourceTerms.size) > .75
        })
        if (!duplicate) accepted.push(candidate)
        if (accepted.length >= topK) break
    }
    return accepted.map(({ record }, index) => ({
        id: 'S' + (index + 1), page: record.page, heading: record.heading, title: record.title,
        text: record.text.slice(0, 650), chunkId: record.id, documentHash: record.documentHash,
    }))
}

const citationPattern = /\[S\d+\]/g
const unsupportedClaim = /\b(?:pages?\s*\d+|https?:|doi:|take\b|apply\b|prescrib\w*|increase (?:your|the) dose|you (?:definitely )?have|your diagnosis is)\b|(?:\d|[০-৯])\s*(?:mg|mcg|ml|মিগ্রা|মিলিগ্রাম)\b|(?:খেয়ে নিন|খেয়ে নিন|সেবন করুন|লাগিয়ে নিন|আপনার রোগ নিশ্চিত|পৃষ্ঠা\s*[\d০-৯])/iu

export function validateLine(value, sources) {
    const line = value.trim()
    if (!line || line.length > 520 || unsupportedClaim.test(line)) return null
    const ids = [...new Set(Array.from(line.matchAll(citationPattern), ([id]) => id.slice(1, -1)))]
    const inlineText = line.replace(citationPattern, '').replace(/\s+([.!?;,।])/g, '$1').trim()
    if (!ids.length || !inlineText || /[[\]<>]|\b(?:et al\.|section\s+\d|see chapter|S\d+)\b/i.test(inlineText)) return null
    if (!ids.every((id) => sources.some((source) => source.id === id))) return null
    return { text: inlineText, ids }
}

export { responseLanguage as languageFor } from './multilingual.js'

export function urgentQuestion(question) {
    question = question.normalize('NFC').replace(/[‘’]/gu, "'")
    // The split form covers the observed Bengali speech-recognition output.
    if (/(?:নিঃশ্বা(?:স|\s+শ)?|নিশ্বাস|শ্বাস|দম)\s*(?:নিতে\s*(?:পারছি|পারতেছি|পারি)\s*না|(?:আটকে|আটকা|াটকা)\s*(?:এ?গেছে|পড়েছে|পড়েছে)|বন্ধ\s*হয়ে\s*গেছে)|নিঃশ্বা\s+শাটকা\s+এ?গেছে/iu.test(question)) return true
    if (/\b(?:unable to breathe|(?:i am|i'm) choking|gasping for air|(?:dom|shash|nishshash|nishash)\s*(?:nite\s*(?:par(?:chi|chhi|tesi|techi|i)\s*na)|atke\s*(?:geche|gese|gache)|atka\s*(?:geche|gese|gache)))\b/iu.test(question)) return true
    if (/\b(?:shash|shas|sas|nishshash)\s*(?:nite\s*)?(?:koshto|kosto|parchi na|parchhi na)|(?:thot|jib|gola)\s*(?:fule|phule|fulche)/iu.test(question)) return true
    return /(?:struggl\w* to breathe|can(?:not|'t) breathe|difficulty breathing|trouble breathing|(?:lip|tongue|throat)s? (?:are |is )?(?:swelling|swollen)|(?:swollen|swelling of (?:the |my )?)(?:lips?|tongue|throat)|শ্বাস\s*(?:কষ্ট|নিতে\s*(?:কষ্ট|পারছি না))|(?:ঠোঁট|জিহ্বা|গলা)(?:\s*ফুলে|\s*ফোলা))/iu.test(question)
}

