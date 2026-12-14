import { library as guides, selectedPage, titleFor } from '../library.js'
import { eligibleEvidence } from './grounding.js'
import { quickReference } from './quickReference.js'
import { mentions } from './referenceTopics.js'

export const localText = {
    en: {
        historical:'Older encyclopedia edition. Use for background only. Check current guidance with a clinician.',
        ready:'Local AI', search:'Library search', starting:'Preparing local search…', offline:'Local service offline',
        title:'Local knowledge', info:'The medical guides are searched on this computer. Questions stay on localhost. Photos are checked in this browser.',
        busy:'Another question is being processed. Try again shortly.',
        unavailable:'Local search is unavailable. Keep the CareAnywhere server running on this computer.',
        limited:'Offline reference · limited to selected excerpts.',
        retriever:'Book excerpts · Local text generation unavailable',
        noMatch:'I could not find enough relevant evidence in the medical guides. Try a more specific topic.',
        detail:'See Health library for sources',
        ai:'Qwen 2.5 · Book excerpt',
    },
    bn: {
        historical:'এটি পুরোনো বিশ্বকোষের তথ্য। বর্তমান চিকিৎসার জন্য চিকিৎসকের পরামর্শ নিন।',
        ready:'লোকাল এআই', search:'বই অনুসন্ধান', starting:'লোকাল অনুসন্ধান প্রস্তুত হচ্ছে…', offline:'লোকাল সেবা বন্ধ',
        title:'লোকাল তথ্যভান্ডার', info:'এই কম্পিউটারেই স্বাস্থ্য লাইব্রেরিতে খোঁজা হয়। প্রশ্ন লোকালহোস্টেই থাকে। ছবি এই ব্রাউজারে যাচাই করা হয়।',
        busy:'আরেকটি প্রশ্নের উত্তর তৈরি হচ্ছে। একটু পরে আবার চেষ্টা করুন।',
        unavailable:'লোকাল অনুসন্ধান এখন পাওয়া যাচ্ছে না। এই কম্পিউটারে CareAnywhere সার্ভার চালু রাখুন।',
        limited:'অফলাইন তথ্য · নির্বাচিত উদ্ধৃতিতে সীমিত।',
        retriever:'বইয়ের উদ্ধৃতি · লোকাল ভাষা মডেল এখন পাওয়া যাচ্ছে না',
        noMatch:'স্বাস্থ্য লাইব্রেরিতে যথেষ্ট প্রাসঙ্গিক তথ্য পেলাম না। বিষয়টি একটু নির্দিষ্ট করে লিখুন।',
        detail:'উৎস দেখুন স্বাস্থ্য লাইব্রেরিতে',
        ai:'Qwen 2.5 · বই থেকে নির্বাচিত উদ্ধৃতি',
    },
}
export function localOrigin() {
    return ['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname)
}

export function validSources(result,question,topic) {
    if (!['reference','retrieval','ai'].includes(result?.mode) ||
        !Array.isArray(result.sources) || !result.sources.length || result.sources.length>2) return false
    if (result.mode==='reference') {
        const expected=quickReference(question)
        return Boolean(expected && result.sources.length===1 && JSON.stringify(expected)===JSON.stringify(result.sources[0]))
    }
    return result.sources.every(s => {
        const guide=guides.find(g=>g.hash===s?.documentHash)
        return guide && selectedPage(guide,s.page) && s.title===titleFor(guide) &&
            s.chunkId?.startsWith((guide.isbn ?? guide.id)+'-'+s.page+'-') && (!topic || mentions(s.text,topic)) &&
            eligibleEvidence([s]).length===1
    })
}
export async function askLocal(question,language,signal) {
    if (!localOrigin()) return null
    const timeout=AbortSignal.timeout(95000)
    try {
        const response=await fetch('/api/local/answer',{
            method:'POST',mode:'same-origin',redirect:'error',cache:'no-store',credentials:'omit',
            headers:{'Content-Type':'application/json','X-Care-Local':'1'},
            body:JSON.stringify({question,language}),signal:signal ? AbortSignal.any([signal,timeout]) : timeout,
        })
        if (response.status===429) return {mode:'busy'}
        if (!response.ok) return null
        return await response.json()
    } catch {
        signal?.throwIfAborted()
        return null
    }
}
