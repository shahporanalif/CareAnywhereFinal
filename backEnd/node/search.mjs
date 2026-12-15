import { intakeEvidence } from '../../frontEnd/react/src/utils/ai/symptomIntake.js'
import { feverEvidenceScore, isFeverIntake } from '../../frontEnd/react/src/utils/ai/feverEvidence.js'
import { normalizeQuery } from '../../frontEnd/react/src/utils/ai/multilingual.js'
import { cosine } from '../../frontEnd/react/src/utils/ai/retrieval.js'
import { readReply } from '../../frontEnd/react/src/utils/ai/brief.js'
import { referenceTopic, mentions } from '../../frontEnd/react/src/utils/ai/referenceTopics.js'
import { topicScore } from '../../frontEnd/react/src/utils/ai/symptomTerms.js'
import { quickReference } from '../../frontEnd/react/src/utils/ai/quickReference.js'
import { eligibleEvidence } from '../../frontEnd/react/src/utils/ai/grounding.js'
import { selectEvidence } from './qwen.mjs'
import { personal } from '../../frontEnd/react/src/utils/library.js'

import who from '../../frontEnd/react/src/utils/whoGuides.json' with { type:'json' }

const guidelineHashes = new Set(who.map(guide=>guide.hash))
const intentRules = [
    [/transmi|spread|contagious|ছড়া|ছড়া|chora|choray/iu,/transmi|spread|contagious/iu],
    [/caus|কারণ|karon/iu,/\b(?:caused by|causes? of|leading causes?|results? from|due to)\b/iu],
    [/symptom|signs|লক্ষণ|উপসর্গ/iu,/symptom|signs|characteri[sz]|present(?:s|ing)|itch/iu],
]

export function evidenceSentences(chunk) {
    const clean=chunk.replace(/^\d+\s+Integrated approach to management of skin-related neglected tropical diseases and common skin conditions\s+/i,'')
    return clean.split(/(?<=[.!?।])\s+/u)
        .map(s=>s.trim().replace(/^([A-Za-z]+) \1(?=[, ])/i,'$1'))
        .filter(s=>s.length>=24 && s.length<=290 && !/[\p{Cc}\uFFFD]/u.test(s) && /^[A-Z]/.test(s) && /[.।]$/.test(s) &&
            !/\.{2}|…|https?:|\b(?:figure|table|chapter|section)\s+\d|et al\b|^\w+ [A-Z]\.|Lancet|doi:|\b(?:systematic review|meta-analysis|global burden of disease study)\b|^(?:They|It|This|These|Those|However|He|She|Such)\b/i.test(s))
}

const noise = new Set('about what where which when that does how are can for this with the who and have tell book explain define from'.split(' '))
const words = text => new Set((text.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter(s=>!noise.has(s)))
export async function search(engine, records, question, language, signal, choose=selectEvidence) {
    const explicitBook = /^\s*Medical_book\.pdf\s*[:：]\s*/iu
    const personalOnly = explicitBook.test(question)
    const query = normalizeQuery(question.replace(explicitBook,''))
    if (!query) return {mode:'empty',sources:[]}
    const fever = isFeverIntake(query)
    const intake = !fever && query.startsWith('Symptom intake: ')
    const structured = fever || intake
    const topic = structured ? null : referenceTopic(query)
    const terms = words(query)
    const intent=!structured && intentRules.find(([rule])=>rule.test(query))?.[1]
    const quick = !structured && !personalOnly && quickReference(query)
    const vector = await engine.embed(query)
    const alias = topic && topic !== query ? await engine.embed(topic) : vector
    const ranked = []
    for (const record of records) {
        const historical = record.documentHash === personal.hash
        if (personalOnly && !historical) continue
        // References, guideline lists, equipment and medicine tables are not prose.
        if (record.id.startsWith('9789240048959-') && record.page >= 59) continue
        // Treatment tables require row-specific context in careSections.
        if (record.id.startsWith('9789292800024-') && record.page >= 135) continue
        // The mhGAP edition ends with publication notes, references and contributor lists.
        if (record.id.startsWith('9789240084278-') && record.page >= 144) continue
        if (topic && !mentions(record.text,topic)) continue
        const sim = Math.max(cosine(vector,record.vector), cosine(alias,record.vector))
        if (!structured && sim < (topic ? .08 : .32)) continue
        for (const sentence of evidenceSentences(record.text)) {
            // Some Gale entries run the previous author and heading into the definition.
            const text = historical ? sentence.replace(/^.*?\bDefinition (?=[A-Z])/, '') : sentence
            if (text.length < 24 || (topic==='Depression' && /respiratory depression/i.test(text))) continue
            if (topic === 'Hypertension') {
                const subtype = /\b(portal|pulmonary|intracranial|ocular)\s+hypertension\b/i
                const requested = query.match(subtype)?.[1]?.toLowerCase()
                if (text.match(subtype)?.[1]?.toLowerCase() !== requested) continue
            }
            // The older encyclopedia is for background, not current care recommendations.
            if (historical && /\b(?:should|must|recommended|mg|mcg|drug[s]?|daily|surgery|dosage|fax|organizations|periodicals|books|resources)\b|@|www\.|\d{3}[- ]\d{4}/iu.test(text)) continue
            if (/^(?:The condition |Mental Health Gap Ac tion |CONDITION-SPECIFIC |Indicators for |[A-Z]{2,5}\d+\b)|\b(?:annex \d|monotherapy|mg\/kg)\b/i.test(text)) continue
            if (intent && !intent.test(text)) continue
            const overlap = [...words(text)].filter(s=>terms.has(s)).length
            const feverScore = fever ? feverEvidenceScore(query,text) : intake ? intakeEvidence(query,text) : 0
            if (feverScore < 0) continue
            if (!structured && (topic ? !mentions(text,topic) : !(overlap >= Math.min(2,Math.max(1,terms.size)) || topicScore(query,text)>0))) continue
            const source={id:'S1',text,title:record.title,page:record.page,documentHash:record.documentHash,chunkId:record.id}
            if (!eligibleEvidence([source]).length) continue
            const lead = topic && mentions(text.split(/\s+/).slice(0,3).join(' '),topic)
            const priority = historical ? -.18 : guidelineHashes.has(record.documentHash) ? .08 : 0
            ranked.push({source,score:feverScore + sim + Math.min(.16,overlap*.04) + (lead ? .18 : 0) + priority})
        }
    }
    if (structured) {
        signal.throwIfAborted()
        const ordered = ranked.sort((a,b)=>b.score-a.score)
        const historical = ordered.find(({source})=>source.documentHash===personal.hash)
        const current = ordered.find(({source})=>source.documentHash!==personal.hash)
        const matches = [historical,current].filter(Boolean).map(({source},i)=>({...source,id:'S'+(i+1)}))
        return {mode:matches.length?'retrieval':'empty',sources:matches}
    }
    const sources = quick ? [quick] : []
    for (const {source} of ranked.sort((a,b)=>b.score-a.score)) {
        if (!sources.some(s=>s.text===source.text || s.chunkId===source.chunkId)) sources.push({...source,id:'S'+(sources.length+1)})
        if (sources.length===5) break
    }
    signal.throwIfAborted()
    if (!sources.length) return {mode:'empty', sources:[]}
    const options = sources.map(source=>({source,text:source.text}))
    let selection
    try { selection = await choose(question,topic,language,options,signal) }
    catch { signal.throwIfAborted(); selection=null }
    if (quick && (selection===null || selection==='NONE')) return {mode:'reference',sources:[quick]}
    if (selection===null) return {mode:'retrieval',sources:sources.slice(0,1)}
    const validated=selection.endsWith(' end') && readReply(selection,options,{})
    if (quick && (!validated || validated.sources[0] !== quick))
        return {mode:'reference',sources:[quick]}
    if (!validated) return {mode:'empty', sources:[]}
    return {mode:'ai',sources:validated.sources.map((s,i)=>({...s,id:'S'+(i+1)}))}
}
