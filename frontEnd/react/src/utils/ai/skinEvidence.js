import { skinArtifact } from './skinArtifact.js'

// Only the top accepted label defines the topic. Do not mix alternative classes.
export function symptomQuery(label) {
    if (!skinArtifact.labels.includes(label) || label === 'Unknown Normal') return null
    return 'What are the signs and symptoms of ' + label + '?'
}

const symptoms = /\b(?:symptoms?|signs?|appear(?:s|ance)?|itch\w*|rashes|rash|patches|blisters?|scaly|scaling|redness|bumps?|lesions?|painful|swelling|discoloration|presents?|characterized)\b|লক্ষণ|উপসর্গ|চুলকানি|ফুসকুড়ি/iu

export function matchesSymptoms(text, label) {
    if (!symptomQuery(label)) return false
    const topic = new RegExp('\\b' + label.split(' ').join('\\s+') + '\\b', 'i')
    return topic.test(text) && symptoms.test(text)
}
