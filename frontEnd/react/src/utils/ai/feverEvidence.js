const symptoms = [
    [/vomit|throw(?:ing)? up|বমি/iu, /vomit|emesis/iu],
    [/cough|কাশি|kashi/iu, /cough/iu],
    [/chill|shiver|কাঁপুনি|kapuni/iu, /chill|shiver|rigor/iu],
    [/diarrh|ডায়রিয়া|ডায়রিয়া|পাতলা পায়খানা/iu, /diarrh|watery stools/iu],
    [/rash|র‍্যাশ|ফুসকুড়ি/iu, /rash/iu],
    [/headache|মাথাব্যথা|মাথা ব্যথা/iu, /headache/iu],
]

export const isFeverIntake = text => /^(?:Fever\. Duration:|Symptom intake: Fever\. Duration:)/u.test(text)

const feverOverview = /^(?:Special considerations for fever )?Fever is a very common complaint and may be a sign of a life-threatening condition, or simply a sign of a mild condition that will resolve itself\.$/iu

export function feverEvidenceScore(question, text) {
    if (!/\b(?:fever|febrile)\b/iu.test(text)) return -1
    const reported = question.match(/ Other symptoms:\s*(.*)$/su)?.[1] ?? ''
    const requested = symptoms.filter(([input]) => input.test(reported))
    const matches = requested.filter(([, evidence]) => evidence.test(text)).length
    if (feverOverview.test(text)) return 0
    if (/\b(?:bite|wound|burn|after surgery|amniotic|shock)\b/iu.test(text)) return -1
    return matches || -1
}

export function feverSummary(language, sources) {
    const infection = sources.find(s => /^Vomiting associated with fever may suggest infection\.$/iu.test(s.text))
    const overview = sources.find(s => feverOverview.test(s.text))
    const bn = language === 'bn'
    return [
        {type:'text', section:bn?'কী হতে পারে':'What it may mean', text:bn?
            'জ্বর একটি উপসর্গ। শুধু এই তথ্য থেকে এর কারণ নিশ্চিত করা যায় না।':
            'Fever is a symptom. These details alone do not identify the cause.'},
        ...(overview ? [{type:'citedText', text:bn?
            'WHO-এর গাইডে জ্বরকে একটি সাধারণ উপসর্গ বলা হয়েছে। এর পেছনে হালকা অসুস্থতা থেকে গুরুতর সমস্যা পর্যন্ত বিভিন্ন কারণ থাকতে পারে।':
            'The WHO guide notes that fever is common and can accompany either a mild or a serious illness.', ids:[overview.id]}] : []),
        ...(infection ? [{type:'citedText', text:bn?
            'জ্বরের সঙ্গে বমি থাকলে সংক্রমণের সম্ভাবনা থাকতে পারে।':
            'Vomiting with fever may suggest an infection.', ids:[infection.id]}] : []),
        {type:'text', section:bn?'যত্ন ও পরবর্তী পদক্ষেপ':'Care and next steps', text:bn?
            'প্রাপ্তবয়স্ক হলে বিশ্রাম নিন এবং অল্প অল্প করে তরল পান করুন। জ্বর বাড়লে বা না কমলে, অথবা বমির কারণে তরল ধরে রাখতে না পারলে, দ্রুত চিকিৎসা নিন।':
            'For adults, rest and take small sips of fluid. Seek medical advice promptly if the fever worsens or does not improve, or if vomiting prevents you from keeping fluids down.'},
        {type:'text', section:bn?'ওষুধ':'Medicines', text:bn?
            'প্রাপ্তবয়স্কদের জ্বরে অস্বস্তি হলে প্যারাসিটামল উপযুক্ত কি না ফার্মাসিস্টকে জিজ্ঞেস করুন। বয়স, ওজন ও অন্য ওষুধের তথ্য ছাড়া এখানে ডোজ দেওয়া হচ্ছে না।':
            'For fever discomfort in adults, ask a pharmacist whether paracetamol is suitable. Dosing depends on details such as age, weight and other medicines.'},
        {type:'guidance', keys:['adultFever','dehydration']},
    ]
}
