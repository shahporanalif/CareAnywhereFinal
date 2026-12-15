import { mentions } from './referenceTopics.js'
import { urgentQuestion } from './retrieval.js'

export const guidanceLinks = {
    adultFever:'https://www.nhs.uk/symptoms/fever-in-adults/',
    dehydration:'https://www.nhs.uk/conditions/dehydration/',
    hayFever:'https://www.nhs.uk/conditions/hay-fever/',
    redEye:'https://www.nhs.uk/symptoms/red-eye/',
    itch:'https://www.nhs.uk/symptoms/itchy-skin/',
    eczema:'https://www.nhs.uk/conditions/atopic-eczema/',
    contactDermatitis:'https://www.nhs.uk/conditions/contact-dermatitis/',
    ringworm:'https://www.nhs.uk/conditions/ringworm/',
    heart:'https://www.nhs.uk/conditions/heart-attack/',
    cut:'https://www.nhs.uk/conditions/cuts-and-grazes/',
    head:'https://www.nhs.uk/symptoms/headaches/',
    breath:'https://www.nhs.uk/symptoms/shortness-of-breath/',
    abdomen:'https://www.nhs.uk/symptoms/stomach-ache/',
    medicine:'https://www.nhs.uk/medicines/paracetamol-for-adults/',
}

const copy = {
    en: {
        heart:'Possible heart emergency. Call your local emergency number for an ambulance now. Sit and rest while waiting. Do not drive yourself.',
        bleed:'Seek emergency care now. Call your local emergency number. Press firmly with a clean cloth. If something is embedded, press on either side and do not remove it.',
        breath:'Severe trouble breathing can be an emergency. Call your local emergency number for an ambulance now.',
        abdomen:'Severe abdominal pain can need emergency assessment. Call your local emergency number for help now.',
        headAlert:'This headache could be an emergency. Call your local emergency number now. Do not drive yourself.',
        head:'For a mild headache without warning signs, drink water, rest and avoid skipping meals. Seek medical advice if it gets worse or keeps returning.',
        cut:'If bleeding, press firmly with a clean cloth unless something is stuck in the cut. In that case press on either side and leave it in place. If bleeding will not stop or the cut is deep, get emergency help now.',
        clean:'Once a small cut stops bleeding, rinse with clean water and cover with a sterile dressing. Seek care for bites, dirt left in the wound, spreading redness or pus. Ask about tetanus protection.',
        ask:'Where is the cut? How deep is it, and is it still bleeding?',
        pain:'Where were you hurt? What happened, and how severe is the pain?',
        medicine:'For mild pain in adults, ask a pharmacist whether paracetamol is suitable, especially with liver or kidney problems, heavy alcohol use or other medicines. Follow the label. Avoid it if allergic and never combine products containing paracetamol.',
        danger:'A sudden extremely painful headache, new weakness, loss of vision or confusion needs emergency help now.',
    },
    bn: {
        heart:'হৃদ্‌যন্ত্রের জরুরি সমস্যা হতে পারে। এখনই স্থানীয় জরুরি নম্বরে ফোন করে অ্যাম্বুলেন্স ডাকুন। বসে বিশ্রাম নিন। নিজে গাড়ি চালাবেন না।',
        bleed:'এখনই জরুরি চিকিৎসা নিন। স্থানীয় জরুরি নম্বরে ফোন করুন। পরিষ্কার কাপড় দিয়ে ক্ষতে চাপ দিন। কিছু আটকে থাকলে তা না টেনে দুই পাশে চাপ দিন।',
        breath:'দম নিতে না পারা বা শ্বাস নিতে খুব কষ্ট হওয়া জরুরি অবস্থা হতে পারে। এখনই স্থানীয় জরুরি নম্বরে ফোন করে অ্যাম্বুলেন্স চান।',
        abdomen:'পেটে তীব্র ব্যথা হলে জরুরি পরীক্ষা লাগতে পারে। এখনই সাহায্যের জন্য স্থানীয় জরুরি নম্বরে ফোন করুন।',
        headAlert:'এই মাথাব্যথা জরুরি সমস্যার লক্ষণ হতে পারে। এখনই স্থানীয় জরুরি নম্বরে ফোন করুন। নিজে গাড়ি চালাবেন না।',
        head:'সতর্কতার লক্ষণ না থাকলে হালকা মাথাব্যথায় পানি পান করুন, বিশ্রাম নিন ও নিয়মিত খাবার খান। ব্যথা বাড়লে বা বারবার হলে চিকিৎসকের পরামর্শ নিন।',
        cut:'রক্ত পড়লে পরিষ্কার কাপড় দিয়ে ক্ষতে চাপ দিন। কিছু আটকে থাকলে সেটি বের করবেন না, দুই পাশে চাপ দিন। রক্ত বন্ধ না হলে বা ক্ষত গভীর হলে এখনই জরুরি চিকিৎসা নিন।',
        clean:'ছোট ক্ষতের রক্ত বন্ধ হলে পরিষ্কার পানি দিয়ে ধুয়ে জীবাণুমুক্ত ড্রেসিং দিন। কামড়ের ক্ষত হলে, ময়লা রয়ে গেলে, লালভাব ছড়ালে বা পুঁজ হলে চিকিৎসা নিন। টিটেনাস টিকা লাগবে কি না জেনে নিন।',
        ask:'কোথায় কেটেছে? ক্ষত কতটা গভীর? এখনও কি রক্ত পড়ছে?',
        pain:'কোথায় আঘাত পেয়েছেন? কীভাবে লেগেছে আর ব্যথা কতটা?',
        medicine:'প্রাপ্তবয়স্কদের হালকা ব্যথায় প্যারাসিটামল উপযুক্ত কি না ফার্মাসিস্টকে জিজ্ঞেস করুন, বিশেষ করে লিভার বা কিডনির সমস্যা, অতিরিক্ত মদ্যপান বা অন্য ওষুধ চললে। প্যাকেটের নির্দেশনা মানুন। অ্যালার্জি থাকলে খাবেন না। একসঙ্গে একাধিক প্যারাসিটামলযুক্ত ওষুধ নেবেন না।',
        danger:'হঠাৎ প্রচণ্ড মাথাব্যথা, নতুন করে শরীর দুর্বল হয়ে যাওয়া, দৃষ্টি হারানো বা বিভ্রান্তি হলে এখনই জরুরি সাহায্য নিন।',
    },
}
export function isEmergencyCareText(text) {
    return Object.values(copy).some(locale =>
        [locale.heart, locale.bleed, locale.headAlert].includes(text))
}

export function localizeCareText(text, language) {
    if (language !== 'bn') return text
    const key = Object.keys(copy.en).find(name => copy.en[name] === text)
    return key ? copy.bn[key] : text
}

const wound = /\b(?:cut myself|cut my|i got cut|a cut|kete (?:ge[cs]e|gechhe|geche|gese|gache)|kaitta gese)\b|কেটে (?:গেছে|গিয়েছে|গিয়েছে)|কাটছে/iu
const cardiac = /\b(?:h(?:ea|a)rt[ -]*at+t?a(?:ck|k)|chest (?:pain|pressure|tightness)|(?:pressure|pain|tightness) in (?:the |my )?chest|buk(?:e|er)? (?:onek |khub )?(?:betha|byatha|batha|chap))\b|হার্ট\s*অ্যাটাক|হার্ট\s*এটাক|বুক(?:ে|ের)?\s*(?:খুব |অনেক )?(?:ব্যথা|চাপ|ব্যাথা)/iu
const bleeding = /(?:bleeding (?:won.t stop|will not stop|heavily)|(?:cannot|can.t) stop (?:the )?bleeding|deep cut|blood spurting|(?:rokto|rokta) (?:bondho hocche na|bondho hoy na|thamche na|thamtese na|tham[ct]e[cs]e na)|onek rokto|রক্ত(?:পাত)?\s*(?:থামছে না|বন্ধ হচ্ছে না)|অনেক রক্ত|গভীর ক্ষত)/iu
const abdomen = /\b(?:abdomen|abdominal|stomach|tummy|belly|pet(?:e|er)?)\b|পেট(?:ে|ের)?/iu
const intenseAbdominalPain = /\b(?:(?:severe|extreme|excruciating|unbearable|terrible) (?:[a-z]+ ){0,3}(?:pain|ache)|(?:pain|aches?) (?:[a-z]+ ){0,4}(?:severe|extreme|excruciating|unbearable)|(?:pet(?:e|er)?|abdominal pain) (?:onek|khub|beshi|prochondo) (?:betha|byatha|batha)|pet(?:e|er)? (?:betha|byatha|batha) (?:onek|khub|beshi|prochondo))\b|(?:খুব|অনেক|অসহ্য|তীব্র|প্রচণ্ড)\s*(?:পেটে\s*)?(?:ব্যথা|ব্যাথা)|(?:ব্যথা|ব্যাথা)\s*(?:খুব|অনেক|অসহ্য|তীব্র|প্রচণ্ড)/iu
const refs = (...keys) => ({type:'guidance',keys})
function reply(blocks,pending) {
    return {id:crypto.randomUUID(),role:'assistant',mode:'notice',text:'',blocks,pending}
}
const chest = /\bchest\b|\bbuk(?:e|er)?\b|বুক(?:ের|ে)?/iu
const discomfort = /\b(?:pain|hurt[s]?|pressure|tightness|squeezing|discomfort|ache|betha|batha|byatha|chap)\b|ব্যথা|ব্যাথা|চাপ|অস্বস্তি/iu
const locationOnly = /^(?:(?:in|on) )?(?:(?:the )?(?:cent(?:er|re)|middle|left side|right side) of )?(?:my |the )?chest[.!? ]*$|^(?:amar |amr )?buk(?:e|er)?(?: majhkhane| majhe)?[.!? ]*$|^(?:আমার )?বুক(?:ে|ের)?(?: মাঝখানে| মাঝে)?[।!? ]*$/iu
const onsetOnly = /^(?:it started |started |very )?(?:sudden(?:ly)?|hotat|hothat|হঠাৎ|হঠাত)[.!?। ]*$/iu

export function immediateCare(question, pending, language, emergencyOnly=false, history=[]) {
    const q = question.trim().replace(/\s+/g,' ')
    const t=copy[language] ?? copy.en
    if (/^(?:new question|নতুন প্রশ্ন)\s*[:।]/iu.test(q)) pending = undefined
    const context=[pending?.question,q].filter(Boolean).join(' ')
    const alert=(text,key)=>reply([{type:'warning',urgent:true,emergency:true,text},refs(key)])
    if (urgentQuestion(q)) return alert(t.breath,'breath')
    const educational=/^(?:what is (?:a )?heart attack|heart attack ki|হার্ট অ্যাটাক কী)[?.।! ]*$/iu.test(q)
    // A short reply can supply only the location or onset. Never scan unrelated old chats.
    const prior = pending?.question || history.at(-1) || ''
    const chestNow = chest.test(q) && (discomfort.test(q) || locationOnly.test(q) ||
        (q.split(' ').length <= 10 && discomfort.test(prior) && !/^(?:new question|নতুন প্রশ্ন)/iu.test(q)))
    const chestFollowUp = onsetOnly.test(q) && chest.test(prior)
    if (!educational && (cardiac.test(q) || chestNow || chestFollowUp))
        return alert(t.heart,'heart')
    if (abdomen.test(q) && intenseAbdominalPain.test(q)) return alert(t.abdomen,'abdomen')
    if (bleeding.test(q) || (wound.test(context) && /not stopping|thamche na|থামছে না|বন্ধ হচ্ছে না|stuck|very deep|গভীর|আটকে|spurting|won.t stop/i.test(q))) return alert(t.bleed,'cut')
    if ((mentions(context,'Headache') || pending?.asked?.includes('onset') && /head|মাথা|mata|matha/iu.test(context)) && (/confus|loss of vision|weakness|দুর্বল|দেখতে পাচ্ছি না|বিভ্রান্ত|worst headache/iu.test(context) ||
        (/sudden|hotat|hothat|হঠাৎ/iu.test(context) && /severe|extreme|worst|very bad|onek|khub|তীব্র|অনেক|খুব|প্রচণ্ড/iu.test(context)))) return alert(t.headAlert,'head')
    if (emergencyOnly) return null
    if (wound.test(q) || pending?.care==='cut' && /bleed|rokto|রক্ত|wound|ক্ষত|finger|hand|stopped|হাত|আঙুল/iu.test(q)) {
        const blocks=[{type:'warning',text:t.cut},{type:'text',text:t.clean},refs('cut')]
        if (/small|minor|choto|ছোট/iu.test(context) && !/child|baby|pregnan|শিশু|বাচ্চা|গর্ভ|allerg|deep|গভীর/iu.test(context))
            blocks.push({type:'text',text:t.medicine},refs('medicine'))
        if (!pending?.care) {
            blocks.push({type:'text',text:t.ask})
            return reply(blocks,{language,question:q,asked:['location'],care:'cut'})
        }
        return reply(blocks)
    }
    if (!pending && /^(?:(?:ami|amar|amr) )*(?:betha|batha|byatha) (?:paisi|paichi|peyechi)|ব্যথা পেয়েছি|ব্যথা পেয়েছি|^i got hurt/iu.test(q))
        return reply([{type:'text',text:t.pain}],{language,question:q,asked:['location']})
    return null
}

export function headacheCare(language,context) {
    const t=copy[language]
    const blocks=[{type:'warning',text:t.danger},{type:'text',text:t.head},refs('head')]
    if (!/child|baby|pregnan|শিশু|বাচ্চা|গর্ভ|overdose|allerg|তীব্র|onek|খুব|severe|আঘাত|injur|head hit/iu.test(context))
        blocks.push({type:'text',text:t.medicine},refs('medicine'))
    return blocks
}
