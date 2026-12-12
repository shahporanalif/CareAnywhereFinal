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

export function retrieve(question, vector, records, { topK = 4, threshold = .79, keywords = true } = {}) {
    const queryTerms = terms(question)
    const ranked = []
    for (const record of records) {
        const score = cosine(vector, record.vector)
        if (score < threshold) continue
        const sourceTerms = keywords ? terms(record.text) : new Set()
        const overlap = [...queryTerms].filter((term) => sourceTerms.has(term)).length
        ranked.push({ record, score: score + Math.min(.04, overlap * .01), sourceTerms })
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

export function languageFor(question, locale) {
    if (/\p{Script=Bengali}/u.test(question)) return 'bn'
    return /[a-z]{2}/i.test(question) ? 'en' : locale
}

export function urgentQuestion(question) {
    return /(?:struggl\w* to breathe|can(?:not|'t) breathe|difficulty breathing|trouble breathing|(?:lip|tongue|throat)s? (?:are |is )?(?:swelling|swollen)|(?:swollen|swelling of (?:the |my )?)(?:lips?|tongue|throat)|শ্বাস\s*(?:কষ্ট|নিতে\s*(?:কষ্ট|পারছি না))|(?:ঠোঁট|জিহ্বা|গলা)(?:\s*ফুলে|\s*ফোলা))/iu.test(question)
}

