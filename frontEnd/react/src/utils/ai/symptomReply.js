import { referenceTopic } from './referenceTopics.js'

const text={
    en:{
        eye:'Avoid rubbing your eyes or wearing contact lenses while your eye is red. A photo cannot tell us the cause. Is there pain, sensitivity to light or a change in sight? Do you wear contacts?',
        sight:'A red eye with vision changes or pain when looking at light needs emergency assessment now.',
        lenses:'A red eye with contact lens use or severe pain needs urgent medical assessment today.',
        itch:'For itchy skin, avoid scratching and scented soaps. A fragrance-free moisturiser may help. Where is the itching, how long has it lasted, and is there a rash?',
        rash:'A rash alone does not identify the cause. Where is it, when did it start, and is it spreading? Is there fever, blistering or peeling?',
        eczema:'For diagnosed atopic eczema, moisturise regularly and avoid triggers such as irritating soaps. Seek urgent assessment if the area is painful, swollen, hot or getting worse quickly.',
    },
    bn:{
        eye:'চোখ লাল থাকলে ঘষবেন না এবং কন্টাক্ট লেন্স পরবেন না। শুধু ছবি দেখে কারণ বলা যায় না। চোখে ব্যথা, আলোতে কষ্ট বা দৃষ্টিতে পরিবর্তন আছে কি? কন্টাক্ট লেন্স পরেন কি?',
        sight:'চোখ লাল হওয়ার সঙ্গে দৃষ্টিতে পরিবর্তন বা আলোতে ব্যথা হলে এখনই জরুরি চিকিৎসা নিন।',
        lenses:'চোখ লাল এবং কন্টাক্ট লেন্স ব্যবহার করলে বা চোখে তীব্র ব্যথা হলে আজই জরুরি চিকিৎসা নিন।',
        itch:'ত্বক চুলকালে আঁচড়ানো ও সুগন্ধি সাবান এড়িয়ে চলুন। সুগন্ধিহীন ময়েশ্চারাইজার উপকারী হতে পারে। কোথায় ও কতদিন ধরে চুলকাচ্ছে? র‍্যাশ আছে কি?',
        rash:'শুধু র‍্যাশ দেখে কারণ নিশ্চিত করা যায় না। কোথায় ও কবে থেকে হয়েছে? ছড়াচ্ছে কি? জ্বর, ফোসকা বা চামড়া উঠে যাওয়া আছে কি?',
        eczema:'আগে থেকেই অ্যাটোপিক একজিমা নির্ণীত হলে নিয়মিত ময়েশ্চারাইজার ব্যবহার করুন ও জ্বালা ধরায় এমন সাবান এড়ান। ত্বকে ব্যথা, ফোলা, গরম ভাব বা দ্রুত অবনতি হলে জরুরি চিকিৎসা নিন।',
    },
}

export function symptomReply(question,pending,lang) {
    const context=[pending?.question,question].filter(Boolean).join(' ')
    const eye=/\b(?:eyes?|chokh(?:e|er)?)\b|চোখ/iu.test(context)
    const red=/\b(?:red|redness|lal)\b|লাল/iu.test(context)
    const itch=/itch|chulk|চুলক/iu.test(question)
    const t=text[lang]??text.en
    const reply=(key,link,urgent=false)=>{
        const blocks=[{type:urgent?'warning':'text',urgent,emergency:key==='sight',text:t[key]}]
        if (link) blocks.push({type:'guidance',keys:[link]})
        return {id:crypto.randomUUID(),role:'assistant',mode:'notice',text:'',blocks,
            pending:!urgent && !pending && key!=='eczema'?{language:lang,question,asked:['other']}:undefined}
    }
    if(eye && red && /sight|vision|light hurts|sensitive to light|photophobia|দৃষ্টি|আলোতে|alo(te|y) (?:betha|koshto)/iu.test(context))
        return reply('sight','redEye',true)
    if(eye && red && /contacts?|lenses|lens|লেন্স|severe pain|তীব্র ব্যথা/iu.test(context))
        return reply('lenses','redEye',true)
    const topic=referenceTopic(question)
    if(topic==='Eczema' && /treat|remed|what to do|ki kor|চিকিৎসা|করব/iu.test(question)) return reply('eczema','eczema')
    if(topic || pending || /^medical_book\.pdf/i.test(question)) return null
    if(eye && (red||itch)) return reply('eye','redEye')
    if(itch && !eye) return reply('itch','itch')
    if(/\brash(?:es)?\b|ফুসকুড়ি|র‍্যাশ|fuskuri/iu.test(question)) return reply('rash')
    return null
}
