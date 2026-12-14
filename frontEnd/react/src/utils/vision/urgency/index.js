import { urgentQuestion } from '../../ai/retrieval.js'

// Experimental symptom prompts, never a disease classifier. See clinical-urgency-engine.md.
export const flags = {
    breathing: [4, 'Trouble breathing or swollen lips, tongue or throat', 'শ্বাসকষ্ট বা ঠোঁট, জিহ্বা বা গলা ফুলে গেছে'],
    loss: [4, 'Sudden loss of sight', 'হঠাৎ দৃষ্টি হারিয়েছি'],
    severe: [4, 'Sudden severe eye pain or severe pain with vision change', 'হঠাৎ চোখে তীব্র ব্যথা বা তীব্র ব্যথার সঙ্গে দৃষ্টি বদল'],
    injury: [4, 'Piercing eye injury or vision change after injury', 'চোখে কিছু বিঁধেছে বা আঘাতের পর দৃষ্টি বদলেছে'],
    chemical: [4, 'Strong chemical in eye', 'চোখে ক্ষতিকর রাসায়নিক লেগেছে'],
    rash: [4, 'Spreading rash with fever, blistering or peeling', 'ছড়ানো র‍্যাশের সাথে জ্বর, ফোসকা বা চামড়া ওঠা'],
    infection: [4, 'Hot, swollen skin with chills or confusion', 'গরম ফোলা ত্বকের সাথে কাঁপুনি বা বিভ্রান্তি'],
    vision: [3, 'Eye pain or changes in sight', 'চোখে ব্যথা বা দৃষ্টি বদল'],
    skin: [3, 'Painful, hot, swollen skin', 'ত্বকে ব্যথা, গরম ও ফোলা'],
}
const messages = {
    en: ['', 'General information only. Arrange a routine consultation for questions.',
        'Please seek professional assessment. A photo cannot rule out serious illness.',
        'Seek urgent medical assessment now. Do not wait for a chat reply.',
        'Seek emergency care immediately. Call local emergency services or go to an emergency department.'],
    bn: ['', 'সাধারণ তথ্য। প্রশ্ন থাকলে চিকিৎসকের সঙ্গে পরামর্শ করুন।',
        'চিকিৎসকের মূল্যায়ন নিন। ছবি দেখে গুরুতর অসুখ বাদ দেওয়া যায় না।',
        'এখনই জরুরি চিকিৎসা নিন। চ্যাটের উত্তরের জন্য অপেক্ষা করবেন না।',
        'এখনই স্থানীয় জরুরি সেবায় ফোন করুন বা হাসপাতালের জরুরি বিভাগে যান।'],
}

export function assess({ text = '', selected = [], duration, history, pain, image, uncertain, general }, lang = 'en') {
    const reasons = new Set(selected.filter(key => Object.hasOwn(flags, key)))
    if (urgentQuestion(text) || /shash koshto/i.test(text)) reasons.add('breathing')
    if (/sudden(?:ly)? (?:vision loss|lost (?:my )?(?:sight|vision)|cannot see|can't see)|হঠাৎ.*(?:দেখতে পাচ্ছি না|দৃষ্টি হার)|(?:hothat|hotat) dekhte (?:pacchi|pachchi) na/i.test(text)) reasons.add('loss')
    if (/severe eye pain|চোখে তীব্র ব্যথা/i.test(text) && /vision|sight|দৃষ্টি|ঝাপসা/i.test(text)) reasons.add('severe')
    if (/hot|গরম/i.test(text) && /swollen|ফোলা/i.test(text) && /skin|ত্বক/i.test(text)) {
        if (/chills|confusion|কাঁপুনি|বিভ্রান্তি/i.test(text)) reasons.add('infection')
        if (/pain|ব্যথা/i.test(text)) reasons.add('skin')
    }
    if (/sudden(?:ly)? severe eye pain|হঠাৎ.*চোখে তীব্র ব্যথা/i.test(text)) reasons.add('severe')
    if (/(bleach|chemical).*eye|eye.*(bleach|chemical)|চোখে.*(?:রাসায়নিক|এসিড)/i.test(text)) reasons.add('chemical')
    if (/eye injury.*(?:vision|sight)|চোখে আঘাত.*দৃষ্টি/i.test(text)) reasons.add('injury')
    if (/(rash|redness|র‍্যাশ|লালচে)/i.test(text) && /(spread|ছড়)/i.test(text) && /(fever|blister|peeling|জ্বর|ফোসকা)/i.test(text)) reasons.add('rash')
    if (/eye pain|blurred vision|double vision|চোখে ব্যথা|ঝাপসা|chokhe (?:betha|byatha|batha)/i.test(text)) reasons.add('vision')
    const base = general && !(text.trim() || duration || history || pain || image || uncertain) ? 1 : 2
    const level = Math.max(base, ...Array.from(reasons, key => flags[key][0]))
    const why = Array.from(reasons, key => flags[key][lang === 'bn' ? 2 : 1])
    return { level, message: [(messages[lang] ?? messages.en)[level], ...why].join(' · ') }
}
