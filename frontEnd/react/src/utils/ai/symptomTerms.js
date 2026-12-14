// Exact topic matches rerank retrieval only. They cannot create clinical claims.
const topics = [
    /\b(?:headaches?|head pain|pain in (?:the |my )?head|ma?tha|mata)\b|মাথা/iu,
    /\b(?:rash(?:es)?|fuskuri|phuskuri)\b|ফুসকুড়ি|ফুসকুড়ি|র‍্যাশ/iu,
    /\b(?:ears?|earache|kan|kane)\b|কান(?:ে|ের)?(?:\s|$)/iu,
    /\b(?:cough\w*|ka?shi|kaasi)\b|কাশি/iu,
    /\b(?:fever|jor|jwor)\b|জ্বর/iu,
    /\b(?:itch\w*|chulk\w*)\b|চুলকা/iu,
    /\b(?:knees?|haatu|hatu|hatute)\b|হাঁটু/iu,
    /\b(?:tooth\w*|teeth|daat|dat)\b|দাঁত/iu,
    /\b(?:eyes?|chokh|chokhe)\b|চোখ/iu,
    /\b(?:abdominal|abdomen|stomach\w*|belly|pet|pete)\b|পেট/iu,
    /\b(?:back|backache|pith|pithe)\b|পিঠ/iu,
    /\b(?:throat|gola)\b|গলা/iu,
]

export function topicScore(question, text) {
    const query = topics.filter(re => re.test(question))
    if (!query.length) return null
    return query.filter(re => re.test(text)).length / query.length
}

const names = ['মাথা', 'ত্বকের ফুসকুড়ি', 'কান', 'কাশি', 'জ্বর', 'চুলকানি', 'হাঁটু', 'দাঁত', 'চোখ', 'পেট', 'পিঠ', 'গলা']

export function bengaliIntroduction(question, excerpts) {
    const labels = names.filter((_, i) => topics[i].test(question) && excerpts.some(text => topics[i].test(text)))
    const subject = labels.length ? labels.join(' ও ') + ' সম্পর্কে ' : ''
    return { type: 'text', text: subject + 'বইয়ে এই তথ্য পাওয়া গেছে। অর্থ ঠিক রাখতে নিচে বইয়ের মূল কথাগুলো হুবহু দেওয়া হলো।' }
}
