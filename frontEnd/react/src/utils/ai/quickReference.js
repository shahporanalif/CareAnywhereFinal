import entries from './quickIndex.json' with { type: 'json' }
import guides from '../whoGuides.json' with { type: 'json' }
import { referenceTopic } from './referenceTopics.js'
import { validateLine } from './retrieval.js'

export const quickCopy = {
    en: {
        heading: 'WHO reference excerpt',
        setup: 'Index a full medical book for more questions',
        missing: 'No matching quick reference. Select a PDF under Offline resources → Medical book and wait for indexing to finish.',
    },
    bn: {
        heading: 'WHO বইয়ের মূল বর্ণনা',
        setup: 'আরও প্রশ্নের জন্য পুরো বই ইনডেক্স করুন',
        missing: 'সংক্ষিপ্ত সূচিতে এই তথ্য নেই। অফলাইন রিসোর্সে মেডিকেল বই থেকে একটি PDF বেছে নিয়ে ইনডেক্স শেষ হওয়া পর্যন্ত অপেক্ষা করুন।',
    },
}

// Only simple definition lookups qualify. Never substitute a generic quote for personal advice.
export function quickReference(question) {
    const topic = referenceTopic(question)
    const entry = entries.find(e => e.topic === topic)
    if (!entry) return null
    const name = question.trim().replace(/[?!।.？]+$/u,'').trim()
        .replace(/^(?:what is|what's|define|tell me about|explain)\s+/iu,'')
        .replace(/\s+(?:কি|কী|ki|kee)$/iu,'').trim()
    if (!/^[\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+)?$/u.test(name) ||
        (name.includes(' ') && topic !== 'Diabetic retinopathy') || referenceTopic(name) !== topic) return null
    const guide = guides[entry.book]
    if (entry.hash !== guide.hash || !validateLine(entry.text+' [S1]',[{id:'S1'}])) return null
    return { id:'S1', title:'WHO · ' + guide.title + ' · CC BY-NC-SA 3.0 IGO', page:entry.page,
        documentHash:entry.hash, chunkId:guide.isbn + '-' + entry.page + '-' + topic, text:entry.text }
}
