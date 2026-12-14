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
