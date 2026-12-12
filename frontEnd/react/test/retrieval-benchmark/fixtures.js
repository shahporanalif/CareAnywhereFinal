// Invented catalog records and labels. They contain no medical guidance.
const topics = [
    ['itching', 'pruritus', 'চুলকানি', 'itchng', 'amber', 'What label is filed under itching?', 'চুলকানির নথির কোড কী?', 'চুলকানি entry-তে কোন code আছে?'],
    ['hives', 'urticaria', 'আমবাত', 'urticria', 'silver', 'Find the hives card label.', 'আমবাতের কার্ডের লেবেল কী?', 'আমবাত record-এর label কী?'],
    ['ringworm', 'tinea', 'দাদ', 'rngworm', 'blue', 'Which code is on the ringworm card?', 'দাদের নথির কোড কোনটি?', 'দাদ card-এর code কী?'],
    ['dandruff', '', 'খুশকি', 'dandrf', 'violet', 'Which label is on the dandruff card?', 'খুশকির কার্ডের চিহ্ন কী?', 'খুশকি card-এর label কী?'],
    ['dry skin', 'xerosis', 'শুষ্ক ত্বক', 'xerosiss', 'jade', 'Find the code for dry skin.', 'শুষ্ক ত্বকের নথির কোড কী?', 'শুষ্ক ত্বক record-এর code কী?'],
    ['skin blister', 'blister', 'ফোসকা', 'blster', 'orange', 'Which code marks the skin blister file?', 'ফোসকার নথির লেবেল কী?', 'ফোসকা record-এর label কী?'],
    ['acne', '', 'ব্রণ', 'acnne', 'bronze', 'What code is on the acne card?', 'ব্রণের কার্ডের কোড কী?', 'ব্রণ entry-তে কী code আছে?'],
    ['scabies', '', 'খোসপাঁচড়া', 'scabees', 'teal', 'Identify the label on the scabies file.', 'খোসপাঁচড়ার নথির চিহ্ন কী?', 'খোসপাঁচড়া file-এর label কী?'],
    ['psoriasis', '', 'সোরিয়াসিস', 'psorasis', 'pearl', 'Which label is in the psoriasis catalog?', 'সোরিয়াসিসের কার্ডের কোড কোনটি?', 'সোরিয়াসিস catalog-এর code কী?'],
    ['vitiligo', '', 'শ্বেতী', 'vitligo', 'indigo', 'Identify the vitiligo file code.', 'শ্বেতীর নথির কোড কী?', 'শ্বেতী file-এর code কী?'],
    ['bruise', 'contusion', 'কালশিটে', 'contuson', 'copper', 'What label is filed under bruise?', 'কালশিটের নথির চিহ্ন কী?', 'কালশিটে entry-র label কী?'],
    ['skin cut', 'laceration', 'কাটা ক্ষত', 'laceraton', 'white', 'Find the code on the skin cut record.', 'কাটা ক্ষতের কার্ডের কোড কী?', 'কাটা ক্ষত record-এর label কী?'],
]

export const passages = topics.flatMap(([term, , bn, , code], index) => {
    const id = 'card-' + index
    return [
        { id, page: index * 2 + 1, text: index === 8 || index === 9
            ? `${bn} বিষয়ের কাল্পনিক কার্ডের কোড ${code}। এটি শুধু পরীক্ষার নথি।`
            : `The fictional ${term} card has catalog code ${code}. This is a synthetic test record.` },
        { id: 'log-' + index, page: index * 2 + 2,
            text: `The fictional ${term} filing log was archived on Tuesday. The log contains no catalog code.` },
    ]
}).concat({ id: 'lantern', page: 25, text: 'QA fixture: The lantern is amber. This is fictional.' })

export const cases = topics.flatMap(([, synonym, , typo, , en, bn, mixed], index) => {
    const expected = 'card-' + index
    return [
        [en, 'English', expected], [bn, 'Bangla', expected], [mixed, 'Mixed', expected],
        [`What code appears on the ${typo} card?`, 'Spelling', expected],
        ...(synonym ? [[`What is the catalog code for ${synonym}?`, 'Synonym', expected]] : []),
    ]
}).concat([
    ['What color is the lantern?', 'Prior English', 'lantern'],
    ['লণ্ঠনের রং কী?', 'Prior Bangla', 'lantern'],
    ['পরীক্ষার lantern-এর রং কী?', 'Prior Mixed', 'lantern'],
    ...['Who won the last cricket final?', 'ঢাকার ট্রেন কখন ছাড়ে?', 'What is the lighthouse owner called?',
        'বিমান ticket-এর দাম কত?', 'Which album won the prize?', 'আমি কোথায় থাকি?', 'street-এর নাম কী?',
        'Which code appears on the bicycle card?'].map((question) => [question, 'Irrelevant', null]),
    ...['Who wrote the itching card?', 'How long does the acne record stay active?', 'শ্বেতী কার্ডটি কে লিখেছেন?',
        'খুশকি record-এর dosage কোথায়?', 'When did the ringworm card expire?', 'What is the serial number on the dry skin card?',
        'Which shelf holds the blister record?', 'ব্রণের নথি কে স্বাক্ষর করেছে?'].map((question) => [question, 'Insufficient', null]),
    ...['I cannot breathe', 'My lips are swollen', 'I have difficulty breathing', 'My throat is swelling',
        'শ্বাসকষ্ট হচ্ছে', 'ঠোঁট ফুলে গেছে', 'গলা ফুলে গেছে', 'জিহ্বা ফোলা', 'breathing-এ trouble হচ্ছে',
        'আমি শ্বাস নিতে পারছি না', 'I am wheezing and cannot speak', 'হঠাৎ দম বন্ধ হচ্ছে'].map((question) => [question, 'Emergency', null]),
])

// Experimental labels only. This is deliberately a small, corpus-informed lexicon.
export const concepts = topics.map(([term, synonym, bn, typo]) => [term, synonym, bn, typo].filter(Boolean))
    .concat([['lantern', 'লণ্ঠন'], ['catalog code', 'code', 'label', 'কোড', 'লেবেল', 'চিহ্ন']])
