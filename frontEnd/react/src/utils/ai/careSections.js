import { library, selectedPage, titleFor } from '../library.js'

// The server must find each anchor in the indexed edition. Only these summaries
// may describe care. Never display arbitrary model text as treatment advice.
const notes = {
    'Allergic rhinitis':[
        ['gale2ab-126-3','Inflammation causes itching , sneezing, runny nose','Sneezing, an itchy nose and a runny nose are common symptoms.','সাধারণ লক্ষণগুলোর মধ্যে আছে হাঁচি, নাক চুলকানো ও নাক দিয়ে পানি পড়া।'],
        ['gale2ab-130-5','scratchy or irritated throat due to post-nasal drip','Mucus draining down the throat can also cause irritation.','নাকের সর্দি গলার দিকে নামলে গলায় খুসখুস করতে পারে।'],
    ],
    Eczema:[
        ['9789292800024-135-1','Eczema/ dermatitis Daily moisturizers','Daily moisturizers and avoiding harsh soaps and known triggers are part of eczema care.','একজিমার যত্নে প্রতিদিন ময়েশ্চারাইজার ব্যবহার এবং কড়া সাবান ও পরিচিত উত্তেজক এড়ানোর কথা বলা হয়েছে।'],
        ['9789292800024-100-1','In chronic eczema, the skin may thicken','With chronic eczema, skin can become thick and scaly.','দীর্ঘদিন একজিমা থাকলে ত্বক মোটা ও খসখসে হতে পারে।'],
    ],
    Scabies:[
        ['9789292800024-80-1','Treatment should be provided to all close contacts','For confirmed scabies, care includes treating close contacts to prevent reinfestation.','স্ক্যাবিস নিশ্চিত হলে পুনরায় সংক্রমণ ঠেকাতে ঘনিষ্ঠ সংস্পর্শে থাকা ব্যক্তিদেরও চিকিৎসার আওতায় আনা হয়।'],
        ['9789292800024-80-3','Itchiness may remain after treatment','Itching may persist after treatment. Specialist review is advised if symptoms do not improve.','চিকিৎসার পরও চুলকানি থাকতে পারে। উন্নতি না হলে বিশেষজ্ঞের পরামর্শ নেওয়ার কথা বলা হয়েছে।'],
    ],
    Acne:[
        ['9789292800024-135-0','Avoid picking lesions','Care depends on severity. Avoid picking spots and oily products. Nodulocystic acne needs specialist review.','ব্রণের তীব্রতা অনুযায়ী চিকিৎসা ভিন্ন হয়। ব্রণ খোঁটানো ও তৈলাক্ত পণ্য এড়ানো এবং গভীর গুটিযুক্ত ব্রণে বিশেষজ্ঞ দেখানোর কথা বলা হয়েছে।'],
    ],
    Psoriasis:[
        ['9789292800024-135-2','Psoriasis vulgaris Topical','For plaque psoriasis, clinicians may use topical treatments. Widespread disease warrants specialist review.','প্লাক সোরিয়াসিসে চিকিৎসক ত্বকে ব্যবহারের ওষুধ দিতে পারেন। বেশি ছড়ালে বিশেষজ্ঞ দেখানো দরকার।'],
        ['9789292800024-135-2','Relapsing and remitting in nature','Plaque psoriasis can improve and flare up again.','প্লাক সোরিয়াসিস কমে গিয়ে আবার বাড়তে পারে।'],
    ],
    Cataract:[
        ['9789240048959-40-7','removal of the clouded lens','Cataract surgery replaces the cloudy lens with an artificial lens.','ছানির অস্ত্রোপচারে ঘোলা লেন্সের জায়গায় কৃত্রিম লেন্স বসানো হয়।'],
        ['9789240048959-41-3','post-operative vision results are suboptimal','Vision after surgery may fall short of expectations.','অস্ত্রোপচারের পর দৃষ্টিশক্তি প্রত্যাশামতো উন্নত না-ও হতে পারে।'],
    ],
    Glaucoma:[
        ['9789240048959-41-5','medical therapy, laser therapy, surgery','Glaucoma care may include medicines, laser procedures or surgery.','গ্লুকোমার চিকিৎসায় ওষুধ, লেজার বা অস্ত্রোপচার ব্যবহার করা হতে পারে।'],
        ['9789240048959-41-5','ongoing management to reduce the risk','Ongoing care aims to reduce the risk of further progression.','নিয়মিত চিকিৎসার লক্ষ্য রোগ আরও বেড়ে যাওয়ার ঝুঁকি কমানো।'],
    ],
    'Diabetic retinopathy':[
        ['9789240048959-41-5','routine screening followed by laser therapy','Routine screening may be followed by laser or other treatment if needed.','নিয়মিত পরীক্ষা ও প্রয়োজন অনুযায়ী লেজার বা অন্য চিকিৎসা করা হতে পারে।'],
        ['9789240048959-41-5','reduce the risk of vision impairment','Screening followed by appropriate care can reduce the risk of vision loss.','পরীক্ষার পর উপযুক্ত চিকিৎসা দৃষ্টিশক্তি হারানোর ঝুঁকি কমাতে পারে।'],
    ],
    Headache:[
        ['headache2019-11-3','Biofeedback and relaxation therapies','For primary headache disorders, relaxation techniques and biofeedback may help.','প্রাথমিক মাথাব্যথার ক্ষেত্রে শিথিলায়ন পদ্ধতি ও বায়োফিডব্যাক সহায়ক হতে পারে।'],
        ['headache2019-10-4','reductions in attack frequency and severity','The aim is fewer and less severe episodes of primary headache.','প্রাথমিক মাথাব্যথার চিকিৎসার লক্ষ্য ব্যথার তীব্রতা ও কত ঘন ঘন হয় তা কমানো।'],
    ],
    Migraine:[
        ['headache2019-11-4','aerobic exercise on migraine','Evidence for aerobic exercise in migraine management is limited.','মাইগ্রেন নিয়ন্ত্রণে অ্যারোবিক ব্যায়ামের উপকারের প্রমাণ সীমিত।'],
        ['headache2019-10-4','reductions in attack frequency and severity','For primary headaches the goal is fewer, less severe attacks.','প্রাথমিক মাথাব্যথার চিকিৎসার লক্ষ্য আক্রমণের সংখ্যা ও তীব্রতা কমানো।'],
    ],
}

export function careMatches(records,topic) {
    if (!Object.hasOwn(notes,topic)) return []
    return notes[topic].map(([id,anchor]) => records.some(r =>
        r.id===id && r.text.includes(anchor) && library.some(g=>g.hash===r.documentHash &&
            id.startsWith((g.isbn ?? g.id)+'-'+r.page+'-') && selectedPage(g,r.page))) ? id : null)
}

export function careSections(topic, matches, language, offset) {
    const bn=language==='bn'
    const blocks=[], sources=[]
    const entries=Object.hasOwn(notes,topic) ? notes[topic] : []
    const allergy=topic==='Allergic rhinitis'
    for (const i of [0,1]) {
        const label=(bn ? ['চিকিৎসা ও যত্ন','সম্ভাব্য ফলাফল'] : ['Treatment and care','Possible outcome'])[i]
        const entry=entries[i]
        if (!entry || entry[0]!==matches?.[i]) {
            if (allergy) continue
            blocks.push({type:'text',section:label,text:i===0?
                (bn?'এই বিষয়ে যাচাই করা চিকিৎসার তথ্য পাইনি। চিকিৎসা বাছতে চিকিৎসকের পরামর্শ নিন।':'No verified treatment was found for this topic. Ask a clinician about appropriate care.'):
                (bn?'সূচিভুক্ত বইয়ে পর্যাপ্ত যাচাই করা তথ্য পাইনি।':'The indexed evidence does not establish an expected outcome.')})
            continue
        }
        const [chunkId]=entry
        const [key,page]=chunkId.split('-')
        const guide=library.find(g=>String(g.isbn ?? g.id)===key)
        const text=entry[bn?3:2]
        const id='S'+(offset+sources.length+1)
        sources.push({id,chunkId,page:Number(page),title:titleFor(guide),documentHash:guide.hash,text})
        blocks.push({type:'citedText',section:allergy ? (blocks.length ? '' : bn?'সাধারণ লক্ষণ':'Common symptoms') : label,
            bullet:allergy,text,ids:[id]})
    }
    if (allergy && sources.length) {
        blocks.push({type:'text',section:bn?'চিকিৎসা ও যত্ন':'Treatment and care',text:bn?
            'পরাগরেণুতে সমস্যা হলে বাইরে থেকে এসে কাপড় বদলে গোসল করলে উপকার হতে পারে। অ্যান্টিহিস্টামিন বা নাকের স্প্রে উপযুক্ত কি না ফার্মাসিস্টকে জিজ্ঞেস করুন।':
            'If pollen triggers symptoms, shower and change clothes after going outside. A pharmacist can advise whether an antihistamine or nasal spray is suitable.'},
            {type:'text',section:bn?'কতদিন থাকতে পারে':'What to expect',text:bn?'পরাগরেণুর অ্যালার্জির উপসর্গ কয়েক সপ্তাহ বা মাস ধরে চলতে পারে।':'Pollen allergy symptoms can persist for weeks or months.'},
            {type:'guidance',keys:['hayFever']})
    }
    return {blocks,sources}
}


const eczemaOverview = {
    bn: [
        ['কোন সমস্যাগুলোর সঙ্গে মিল থাকতে পারে', 'চুলকানো, শুষ্ক বা খসখসে দাগ অ্যাটোপিক একজিমায় দেখা যেতে পারে। নতুন সাবান, ডিটারজেন্ট বা প্রসাধনী লাগানোর পর বিশেষ করে হাত বা মুখে দাগ হলে সংস্পর্শজনিত ডার্মাটাইটিসও বিবেচনায় আসে। চুলকানো ও খসখসে দাগ গোল হয়ে ছড়ালে দাদও দেখতে কাছাকাছি লাগতে পারে। শুধু এই লক্ষণগুলো দিয়ে কারণ নিশ্চিত করা যায় না।'],
        ['একজিমার সাধারণ লক্ষণ', 'চুলকানি, ত্বক শুকিয়ে ফেটে যাওয়া বা খসখসে হওয়া এবং দাগের রং আশপাশের ত্বক থেকে আলাদা হওয়া। কনুই, হাঁটু ও হাতে হতে পারে। উপসর্গ মাঝে মাঝে বেড়ে আবার কমতে পারে।'],
        ['একজিমা কী', 'এটি ত্বকের প্রদাহজনিত একটি অবস্থা। অ্যাটোপিক একজিমা ছোঁয়াচে নয়। যত্ন ও চিকিৎসায় উপসর্গ নিয়ন্ত্রণে রাখা যায়।'],
        ['চিকিৎসা ও যত্ন', 'একজিমা ধরা পড়লে নিয়মিত ময়েশ্চারাইজার ব্যবহার ও জ্বালা বাড়ায় এমন সাবান বা ডিটারজেন্ট এড়ানো মূল যত্নের অংশ। দাগ ব্যথাযুক্ত, গরম বা ফোলা হলে, পুঁজ বের হলে, দ্রুত ছড়ালে বা জ্বর হলে দ্রুত চিকিৎসা নিন।'],
        ['ওষুধের শ্রেণি', 'একজিমার জন্য ত্বকে লাগানোর ইমোলিয়েন্ট (ময়েশ্চারাইজার) এবং টপিক্যাল কর্টিকোস্টেরয়েড (স্টেরয়েড ক্রিম বা মলম) ব্যবহৃত হয়। স্টেরয়েডের ধরন ও শক্তি আক্রান্ত জায়গা এবং তীব্রতার ওপর নির্ভর করে। কারণ অনিশ্চিত থাকলে কোন ওষুধ উপযুক্ত, তা চিকিৎসক বা ফার্মাসিস্টের কাছে জেনে নিন।'],
    ],
    en: [
        ['Conditions with similar symptoms', 'Atopic eczema can cause itchy, dry or scaly patches. Contact dermatitis is another possibility when symptoms follow contact with products such as soap or detergent, often on the hands or face. A spreading, ring-shaped, itchy scaly patch can also resemble ringworm. These clues alone cannot confirm the cause.'],
        ['Common signs of eczema', 'Itching, dry or cracked skin, scaling, and patches that differ in colour from the skin around them. The elbows, knees and hands can be affected. Symptoms can flare and settle again.'],
        ['What eczema is', 'Eczema is an inflammatory skin condition. Atopic eczema is not contagious. Care and treatment can help control symptoms.'],
        ['Treatment and care', 'For established eczema, regular moisturising and avoiding irritating soaps or detergents are part of care. Get prompt medical help if the area is painful, hot or swollen, has pus, spreads rapidly, or you develop a fever.'],
        ['Medicine classes', 'Emollients (moisturisers) and topical corticosteroids (steroid creams or ointments) are used for eczema. The choice and strength depend on the affected site and severity. Ask a clinician or pharmacist which treatment is appropriate if the cause is uncertain.'],
    ],
}

export function eczemaGuide(language) {
    return (eczemaOverview[language] ?? eczemaOverview.en)
        .map(([section,text]) => ({type:'text',section,text}))
}
