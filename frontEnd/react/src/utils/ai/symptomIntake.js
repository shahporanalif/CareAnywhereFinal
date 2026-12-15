// English labels double as the canonical terms used for PDF retrieval.
export const intakeTopics = [
    ['Fever', 'জ্বর', /fever|febrile|জ্বর|\bjor\b/iu],
    ['Cough', 'কাশি', /cough|কাশি|\bkashi\b/iu],
    ['Cold', 'সর্দি', /common cold|runny nose|সর্দি|\bsordi\b/iu],
    ['Sore throat', 'গলাব্যথা', /sore throat|throat pain|গলা\s*ব্যথা|gola (?:betha|batha)/iu],
    ['Body aches', 'শরীর ব্যথা', /body aches?|muscle aches?|শরীরে?\s*ব্যথা/iu],
    ['Nausea', 'বমিভাব', /nausea|বমি\s*ভাব|বমি\s*বমি/iu],
    ['Vomiting', 'বমি', /vomit|emesis|বমি(?!\s*ভাব)|\bbomi\b/iu],
    ['Diarrhea', 'ডায়রিয়া', /diarrh|ডায়রিয়া|ডায়রিয়া|পাতলা পায়খানা|পাতলা পায়খানা/iu],
    ['Abdominal pain', 'পেটব্যথা', /abdominal pain|stomach\s*ache|stomach pain|(?:পেটে?|প্যাঁটে)\s*ব্যথা|pet(?:e)? (?:betha|batha)/iu],
    ['Heartburn', 'অম্বল', /heartburn|acid reflux|অম্বল|বুক জ্বালা/iu],
    ['Constipation', 'কোষ্ঠকাঠিন্য', /constipat|কোষ্ঠকাঠিন্য/iu],
    ['Headache', 'মাথাব্যথা', /headache|head pain|মাথা\s*ব্যথা|matha (?:betha|batha)/iu],
    ['Migraine', 'মাইগ্রেন', /migraine|মাইগ্রেন/iu],
    ['Dizziness', 'মাথা ঘোরা', /dizz|vertigo|মাথা ঘোর|মাথা ঘুর/iu],
    ['Insomnia', 'ঘুমের সমস্যা', /insomnia|sleep problems?|ঘুমের সমস্যা|ঘুম হয় না|ঘুম হয় না/iu],
    ['Dry skin', 'শুষ্ক ত্বক', /dry (?:or flaky )?skin|শুষ্ক ত্বক|ত্বক শুকনো/iu],
    ['Skin product exposure', 'নতুন সাবান বা প্রসাধনী', /new (?:soap|detergent|cosmetics?|skin product)|নতুন সাবান|নতুন ডিটারজেন্ট|নতুন প্রসাধনী/iu],
    ['Insect sting', 'পোকা কামড় বা হুল', /insect (?:bite|sting)|bee sting|wasp sting|পোকা(?:র)? কামড়|হুল/iu],
    ['Itching', 'চুলকানি', /itch|pruritus|চুলক|chulk/iu],
    ['Rash', 'র‍্যাশ', /rash|ফুসকুড়ি|র‍্যাশ|র‍্যাশ|ফুসকুড়ি/iu],
    ['Eczema', 'একজিমা', /eczema|dermatitis|একজিমা|ekzima/iu],
    ['Acne', 'ব্রণ', /acne|ব্রণ/iu],
    ['Ringworm', 'দাদ', /ringworm|tinea|দাদ/iu],
    ['Allergy', 'অ্যালার্জি', /allerg|অ্যালার্জি|এলার্জি/iu],
    ['Red eye', 'চোখ লাল', /red eyes?|eye redness|চোখ লাল/iu],
    ['Itchy eyes', 'চোখ চুলকানো', /itchy eyes?|eye itching|চোখ চুলক/iu],
    ['Earache', 'কানে ব্যথা', /earache|ear pain|কানে?\s*ব্যথা/iu],
    ['Toothache', 'দাঁতে ব্যথা', /toothache|dental pain|দাঁতে?\s*ব্যথা/iu],
    ['Back pain', 'কোমরব্যথা', /backache|back pain|কোমরে?\s*ব্যথা/iu],
    ['Neck pain', 'ঘাড়ব্যথা', /neck pain|ঘাড়ে?\s*ব্যথা|ঘাড়ে?\s*ব্যথা/iu],
    ['Knee pain', 'হাঁটুব্যথা', /knee pain|হাঁটুতে?\s*ব্যথা|হাঁটু\s*ব্যথা/iu],
    ['Sprain', 'মচকানো', /sprain|twist(?:ed)? (?:the |my )?ankle|মচক/iu],
    ['Foot pain', 'পায়ে ব্যথা', /foot pain|ankle pain|leg pain|(?:পায়ে|পায়ে)\s*ব্যথা|পা\s*ব্যথা/iu],
    ['Hand pain', 'হাতে ব্যথা', /hand pain|wrist pain|arm pain|হাতে?\s*ব্যথা/iu],
    ['Shoulder pain', 'কাঁধে ব্যথা', /shoulder pain|কাঁধে?\s*ব্যথা|শোল্ডারে?\s*ব্যথা/iu],
    ['Foot swelling', 'পা ফুলে যাওয়া', /(?:foot|ankle|leg) swelling|swollen (?:foot|ankle|leg)|পা(?:য়ে|য়ে)?\s*ফুল/iu],
    ['Hypertension', 'উচ্চ রক্তচাপ', /hypertension|high blood pressure|উচ্চ রক্তচাপ/iu],
    ['Diabetes', 'ডায়াবেটিস', /diabet|ডায়াবেটিস|ডায়াবেটিস/iu],
    ['Asthma', 'অ্যাজমা', /asthma|অ্যাজমা|হাঁপানি/iu],
    ['Painful urination', 'প্রস্রাবে জ্বালা', /dysuria|painful urination|প্রস্রাবে জ্বালা/iu],
    ['Frequent urination', 'ঘন ঘন প্রস্রাব', /frequent urination|urinary frequency|ঘন ঘন প্রস্রাব/iu],
    ['Period pain', 'মাসিকের ব্যথা', /period pain|menstrual cramps|dysmenorrh|মাসিকের ব্যথা|পিরিয়ডে ব্যথা/iu],
]

export function collectSymptoms(text) {
    if (/^(?:none|no|nothing|unsure|জানি না|কিছু নেই|না)[.!। ]*$/iu.test(text.trim())) return []
    return intakeTopics.filter(([, , pattern]) => pattern.test(text))
}

export const intakeInformation = /\b(?:what is|what are|how to treat|define|difference|explain|causes? of)\b|\b(?:ki|kee)\s*[?।]?$|কী\s*[?।]?$|কি\s*[?।]?$|পার্থক্য|সংজ্ঞা|কারণ কী|^medical_book\.pdf/iu

export const vagueAbdominal = /পেটের সমস্যা|পেটে সমস্যা|\bstomach (?:problem|issue)s?\b/iu

export function intakeSearchAnswers(answers) {
    const duration = answers[0].replace(/[০-৯]/gu,d=>String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
        .replace(/আজ(?:কে)?/gu,'today').replace(/গতকাল/gu,'yesterday')
        .replace(/(?:কয়েক|কয়েক)\s*দিন/gu,'a few days')
        .replace(/দিন|\bdin\b/giu,'days').replace(/ঘণ্টা|ঘন্টা/gu,'hours').replace(/জানি না/gu,'unsure')
    const severity = answers[1].replace(/হালকা/gu,'mild').replace(/মাঝারি/gu,'moderate')
        .replace(/তীব্র/gu,'severe').replace(/জানি না/gu,'unsure')
    return [duration,severity]
}

export function intakeEvidence(question, text) {
    const primary = question.match(/^Symptom intake: ([^.]+)\./u)?.[1]
    if (!primary) return null
    const entry = intakeTopics.find(([name]) => name === primary)
    if (!entry?.[2].test(text)) return -1
    const reported = question.match(/ Other symptoms:\s*(.*)$/su)?.[1] ?? ''
    if (primary==='Itching') {
        if (/\b(?:stridor|airway obstruction|anaphylax)\w*/iu.test(text)) return -1
        if (/\b(?:sting|stings|stung|bee|wasp|insect bite)\b/iu.test(text) && !reported.includes('Insect sting')) return -1
        if (/\b(?:eczema|dermatitis|dry skin|xerosis)\b/iu.test(text)) return 2
        if (!reported.includes('Insect sting')) return -1
    }
    const related = intakeTopics.filter(([name])=>reported.split(', ').includes(name) && name!==primary)
    const matches = related.filter(([, ,pattern])=>pattern.test(text)).length
    if (primary==='Sprain' && /^Sprain A stretched, pulled, or torn ligament\.$/iu.test(text)) return 1
    return related.length && !matches ? -1 : matches
}

export function intakeQuestions(topic, language) {
    const itching = topic[0]==='Itching'
    return language === 'bn' ? [
        topic[1] + ' কতদিন ধরে? আজ / গতকাল / কয়েক দিন / জানি না',
        'সমস্যাটি কতটা তীব্র? হালকা / মাঝারি / তীব্র / জানি না',
        itching ? 'ত্বক শুষ্ক, র‍্যাশ আছে, নতুন সাবান ব্যবহার করেছেন, নাকি পোকা কামড়েছে? না থাকলে লিখুন “কিছু নেই”।'
            : 'সঙ্গে আর কোনো উপসর্গ আছে? নাম লিখুন, অথবা লিখুন “কিছু নেই”।',
    ] : [
        'How long have you had ' + topic[0].toLowerCase() + '? Today / yesterday / a few days / unsure',
        'How severe is it? Mild / moderate / severe / unsure',
        itching ? 'Dry skin, a rash, a new skin product, or an insect sting? Type “none” if none apply.'
            : 'Any other symptoms? Enter their names, or type “none”.',
    ]
}
