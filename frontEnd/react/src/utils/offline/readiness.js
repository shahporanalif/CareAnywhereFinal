export function offlineMode({ embedding, language, compatible, knowledge, database }) {
    if (!database || !embedding || !knowledge) return 'modeMissing'
    return language && compatible ? 'modeFull' : 'modeRetrieval'
}

export function fixtureBook(book) {
    return Boolean(book?.fixture || /synthetic[\w -]*\bqa\b|qa fixture/i.test(book?.title ?? '') ||
        /^\s*(?:synthetic\s+)?qa\s+fixture\b/i.test(book?.sample ?? ''))
}

export function activeBook(book, qa, revision) {
    return Boolean(book?.chunkCount > 0 && book.embeddingRevision === revision && (!fixtureBook(book) || qa))
}

export function imageEnabled(buildEnabled, optIn) {
    return buildEnabled === true && optIn === true
}

export function canSubmitOffline({ database, ready, text, urgent, imageReady }) {
    return Boolean(database && (urgent || (ready && (text || imageReady))))
}


