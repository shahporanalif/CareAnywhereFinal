const codes = {
    Headache:'D006261', Migraine:'D008881', Asthma:'D001249',
    Epilepsy:'D004827', Diabetes:'D003920', Hypertension:'D006973',
}

// Exact vocabulary links for recognized topics only. No patient text in the link.
export function terminology(topic) {
    return Object.hasOwn(codes,topic) ? [{type:'mesh',topic}] : []
}

export function meshUrl(topic) {
    return Object.hasOwn(codes,topic) ? 'https://meshb.nlm.nih.gov/record/ui?ui='+codes[topic] : null
}
