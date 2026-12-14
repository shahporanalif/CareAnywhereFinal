import { skinArtifact } from './skinArtifact.js'

// Aliases are used only for locating passages. Never replace the user message.
const topics = [
    ['Allergic rhinitis', /\b(?:seasonal allerg(?:y|ies)|allergic rhinitis|hay fever|moushumi allergy)\b|মৌসুমি অ্যালার্জি|মৌসুমী অ্যালার্জি|অ্যালার্জিক রাইনাইটিস/iu],
    ['Headache', /\b(?:headaches?|head pain|pain in (?:my |the )?head|my head hurts|(?:matha|mata)(?:y|i)?(?: (?:onek|khub|beshi))* (?:betha|byatha|batha))\b|মাথা(?:য়|য়)?\s*(?:(?:অনেক|খুব|তীব্র|বেশি)\s*)*ব্যথা/iu],
    ['Migraine', /\b(?:migraines?|migren|maigren)\b|মাইগ্রেন/iu],
    ['Constipation', /\b(?:constipation|constipated|koshthokathinno)\b|কোষ্ঠকাঠিন্য/iu],
    ['Diarrhea', /\b(?:diarrh(?:ea|oea)|patla paykhana)\b|ডায়রিয়া|ডায়রিয়া|পাতলা পায়খানা/iu],
    ['Gastritis', /\bgastritis\b|গ্যাস্ট্রাইটিস/iu],
    ['Stroke', /\bstrokes?\b|স্ট্রোক/iu],
    ['Primary care', /\bprimary (?:health ?)?care\b|প্রাথমিক স্বাস্থ্যসেবা/iu],
    ['Appendicitis', /\b(?:appendicitis|apendisitis)\b|অ্যাপেন্ডিসাইটিস|এপেন্ডিসাইটিস/iu],
    ['Anemia', /\bana?emia\b|রক্তস্বল্পতা|অ্যানিমিয়া/iu],
    ['Bronchitis', /\bbronchitis\b|ব্রঙ্কাইটিস/iu],
    ['Bursitis', /\b(?:bursitis|barsaitis)\b|বার্সাইটিস/iu],
    ['Albinism', /\balbinism\b|অ্যালবিনিজম/iu],
    ['Diabetes', /\b(?:diabetes|diabetis|diabetesh)\b|ডায়াবেটিস|ডায়াবেটিস/iu],
    ['Hypertension', /\b(?:hypertension|high blood pressure|high preshar)\b|উচ্চ\s*রক্তচাপ/iu],
    ['Asthma', /\b(?:asthma|hapani)\b|হাঁপানি/iu],
    ['Depression', /\b(?:depression|dipreshon)\b|বিষণ্ণতা|ডিপ্রেশন/iu],
    ['Epilepsy', /\b(?:epilepsy|mrigi)\b|মৃগী/iu],
    ['Burns', /\bburns?\b|পুড়ে যাওয়া|পুড়ে যাওয়া/iu],
    ['Moles', /\bmoles?\b|(?:^|\s)তিল(?:ের)?(?:\s|$)/iu],
    ['Eczema', /\b(?:eczema|ekzima|eczima)\b|একজিমা/iu],
    ['Psoriasis', /\b(?:psoriasis|soriasis)\b|সোরিয়াসিস|সোরিয়াসিস/iu],
    ['Acne', /\b(?:acne|bron|brono)\b|ব্রণ/iu],
    ['Vitiligo', /\b(?:vitiligo|sweti|sheti)\b|শ্বেতী/iu],
    ['Scabies', /\b(?:scabies|khoshpachra|khospachra)\b|খোসপাঁচড়া|স্ক্যাবিস/iu],
    ['Leprosy', /\b(?:leprosy|kushtho|kushtha)\b|কুষ্ঠ/iu],
    ['Cataract', /\b(?:cataracts?|chani|sani)\b|ছানি/iu],
    ['Glaucoma', /\b(?:glaucoma|glukoma)\b|গ্লুকোমা/iu],
    ['Diabetic retinopathy', /\bdiabetic retinopathy\b|ডায়াবেটিক রেটিনোপ্যাথি|ডায়াবেটিক রেটিনোপ্যাথি/iu],
    ['Conjunctivitis', /\bconjunctivitis\b|কনজাংটিভাইটিস/iu],
    ['Myopia', /\bmyopia\b|মায়োপিয়া|মায়োপিয়া/iu],
]
for (const label of skinArtifact.labels) {
    if (label !== 'Unknown Normal' && !topics.some(([name]) => name === label))
        topics.push([label, new RegExp('\\b' + label.split(' ').join('\\s+') + '\\b','i')])
}

export function referenceTopic(text) {
    const matches = topics.filter(([,re]) => re.test(text))
    return matches.length === 1 ? matches[0][0] : null
}

export function mentions(text, topic) {
    return topics.some(([name, re]) => name === topic && re.test(text))
}

export function referenceWindow(text, topic) {
    if (/ignore (?:previous|all|these) instructions|system prompt|prompt injection|<script|নির্দেশনা উপেক্ষা/iu.test(text)) return ''
    const sentences = text.match(/[^.!?।]+[.!?।]+/gu) ?? []
    return sentences.map(s => s.trim()).find(s => s.length >= 24 && s.length <= 290 && !/\.{2,}|…/u.test(s) && mentions(s,topic)) ?? ''
}
