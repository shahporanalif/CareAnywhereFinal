import { collectSymptoms, intakeEvidence, intakeInformation, intakeQuestions, intakeSearchAnswers, intakeTopics, vagueAbdominal } from './symptomIntake.js'
import { feverEvidenceScore, feverSummary } from './feverEvidence.js'
import { symptomReply } from './symptomReply.js'
import { careSections, eczemaGuide } from './careSections.js'
import { terminology } from '../mesh.js'
import pocket from './pocket.json' with { type:'json' }
import { immediateCare, headacheCare } from './immediateCare.js'
import { personal } from '../library.js'
import { askLocal, validSources, localText } from './localBackend.js'
import { quickCopy, quickReference } from './quickReference.js'
import { statistics } from '../healthStats.js'
import { useTri } from './catalog.js'
import { topicScore, bengaliIntroduction } from './symptomTerms.js'
import { normalizeQuery, answerMessages, answerLanguage, responseLanguage } from './multilingual.js'
import { clarify, continueQuestion, vague } from './clarification.js'
import { referenceTopic, mentions, referenceWindow } from './referenceTopics.js'
import { openEmbeddingWorker } from './embeddingWorkerClient.js'
import { streamLanguage } from './languageWorkerClient.js'
import { loadKnowledgeVectors } from '../database/knowledgeData.js'
import { retrieve, urgentQuestion } from './retrieval.js'
import { candidates, readReply, replyGrammar } from './brief.js'
import { completeExcerpt } from './grounding.js'
import { strings } from '../locale.js'

function sourceBlocks(sources, t) {
    return sources.map((source) => ({
        type: 'source', source, pageLabel: t.ragPage, linkLabel: t.ragEvidence, excerpts: false,
    }))
}

function message(mode, blocks, timing) {
    return { id: crypto.randomUUID(), role: 'assistant', text: '', mode, blocks, timing }
}

const feverQuestions = {
    bn: [
        'জ্বর কতদিন ধরে? আজ / গতকাল / ৩ দিন বা বেশি / জানি না',
        'তাপমাত্রা কত মেপেছেন? সংখ্যার সঙ্গে °C বা °F লিখুন, অথবা লিখুন “মাপিনি”।',
        'জ্বরের সঙ্গে আর কী আছে? কাশি / কাঁপুনি / বমি / অন্য কিছু / কিছু নেই',
    ],
    en: [
        'How long have you had a fever? Today / since yesterday / 3 or more days / unsure',
        'What temperature did you measure? Include °C or °F, or type “not measured”.',
        'What else have you noticed? Cough / chills / vomiting / something else / none',
    ],
}
const feverIntake = /^(?:(?:i have|i've got|amar|আমার)\s+)?(?:(?:a|very|high|খুব|অনেক|beshi|onek)\s+)*(?:fever|জ্বর|jor)(?:\s+(?:হয়েছে|হয়েছে|আছে|এসেছে|উঠেছে|hocche|hoise|ache))?[.!?। ]*$/iu

export async function answerQuestion({ useBackend = false, allowQuickReference = false, question, history = [], locale, signal, status, languageReady, languageReason, getLanguage, reportGpuFailure, skinTopic, symptomContext, pending, embeddingReady, knowledgeReady }) {
    const started = performance.now()
    const original = symptomContext || question
    const initialIntake = !skinTopic && !intakeInformation.test(original) && collectSymptoms(original).length > 0
    const intakeLanguage = pending?.kind === 'symptoms' || pending?.kind === 'fever'
        ? pending.language : initialIntake ? responseLanguage(original,locale) : locale
    const languageCode = skinTopic && !symptomContext ? locale : answerLanguage(original, intakeLanguage, pending)
    const t = strings[languageCode]
    if (!question) throw new Error('textOnly')
    const immediate = immediateCare(original, pending, languageCode, true, history)
    if (immediate) return immediate
    if ([original, question, pending?.question].some(value => value && urgentQuestion(value))) return message('notice', [{ type: 'warning', urgent:true, emergency:true, text: t.ragUrgent }])
    let care = []
    let feverComplete = false
    let symptomIntake
    if (useBackend && !skinTopic) {
        const response = immediateCare(question,pending,languageCode)
        if (response) return response
        if (/^(new question|নতুন প্রশ্ন)\s*[:।]/iu.test(question)) pending = undefined
        if (vagueAbdominal.test(question) && !collectSymptoms(question).length) {
            return message('notice',[{type:'text',text:languageCode==='bn'
                ? 'পেটের কী সমস্যা হচ্ছে? পেটে ব্যথা, বমি, পাতলা পায়খানা, নাকি অন্য কিছু?'
                : 'What stomach symptom are you having? Pain, vomiting, diarrhea, or something else?'}])
        }
        if (pending?.kind==='symptoms' && pending.answers.length<2 &&
            collectSymptoms(question).some(([name])=>name!==pending.topic)) pending=undefined
        if (pending?.kind === 'fever' || feverIntake.test(question.trim())) {
            const answers = pending?.kind === 'fever'
                ? [...pending.answers, question.trim().slice(0, 180)]
                : []
            const steps = feverQuestions[languageCode] ?? feverQuestions.en
            if (answers.length < steps.length) {
                const reply = message('notice', [{ type:'text', text:steps[answers.length] }])
                reply.pending = {kind:'fever', question:pending?.kind === 'fever' ? pending.question : question,
                    language:languageCode, asked:[], answers}
                return reply
            }
            feverComplete = true
            question = `Fever. Duration: ${answers[0]}. Measured temperature: ${answers[1]}. Other symptoms: ${answers[2]}`
            pending = undefined
        }
        const context = [pending?.question, question].filter(Boolean).join(' ')
        const head = mentions(context, 'Headache') ||
            (pending?.asked?.includes('location') && /^(?:in (?:my )?)?(?:head|matha|মাথা)[?.।! ]*$/iu.test(question))
        const sudden = /sudden|hotat|hothat|হঠাৎ/iu.test(context)
        const severe = /severe|extreme|worst|very bad|onek|khub|তীব্র|অনেক|খুব/iu.test(context)
        if (head && sudden && severe) return message('notice', [{ type:'warning', urgent:true, emergency:true, text:t.headUrgent }])
        if (/^(?:hi|hello|hey|হাই|হ্যালো|হ্যালোও|সালাম)[\s!?.।]*$/iu.test(question.trim()))
            return message('notice', [{ type:'text', text:t.greeting }])
        if (head && /pain|hurts|my |i have|betha|batha|byatha|ব্যথা/iu.test(context))
            care = headacheCare(languageCode,context)
        if (head && !initialIntake && pending?.kind!=='symptoms' && !pending?.asked?.includes('onset') &&
            !/gradually|dhire dhire|ধীরে ধীরে|what causes|what is|কীভাবে/iu.test(question) &&
            !/\b(?:causes?|why|what is|hours?|days?|yesterday|since|karon|din)\b|কারণ|কেন|দিন|ঘণ্টা|গতকাল/iu.test(question) &&
            !sudden && /pain|hurts|my |i have|betha|batha|byatha|ব্যথা/iu.test(context)) {
            const reply = message('notice', [{ type:'text', text:t.headOnset }])
            reply.blocks.unshift(...care)
            reply.pending = { question:context.slice(0,390), language:languageCode, asked:['onset'] }
            return reply
        }
        const symptoms=symptomReply(question,pending,languageCode)
        if (symptoms?.blocks.some(block=>block.urgent)) return symptoms
        const intake = pending?.kind === 'symptoms' ? intakeTopics.find(([name])=>name===pending.topic)
            : !feverComplete && !pending && !intakeInformation.test(question) && collectSymptoms(question)[0]
        if (intake) {
            const ongoing = pending?.kind === 'symptoms'
            const first = ongoing ? pending.question : question.slice(0,250)
            const answers = ongoing ? [...pending.answers,question.trim().slice(0,160)] : []
            const steps = intakeQuestions(intake,languageCode)
            if (answers.length < steps.length) {
                const reply = message('notice',[...care,{type:'text',text:steps[answers.length]}])
                reply.pending = {kind:'symptoms',topic:intake[0],question:first,language:languageCode,asked:[],answers}
                return reply
            }
            const other = [...new Set([...collectSymptoms(first),...collectSymptoms(answers[2])]
                .map(([name])=>name).filter(name=>name!==intake[0]))].join(', ')
            symptomIntake = {intake,answers}
            const [duration,severity] = intakeSearchAnswers(answers)
            question = `Symptom intake: ${intake[0]}. Duration: ${duration}. Severity: ${severity}. Other symptoms: ${other}`
            pending = undefined
        }
        if (!symptomIntake && symptoms) {
            if (referenceTopic(question)!=='Eczema' || symptoms.blocks.some(b=>b.urgent)) return symptoms
            care.push(...symptoms.blocks)
        }
        if (!pending && vague(question))
            return clarify({language:languageCode,question,t,signal,ready:false})
        if (pending && !referenceTopic(question)) question = continueQuestion(question,pending)
    }
    const stats = !skinTopic && statistics(original, languageCode)
    if (stats) return message('notice', stats.map(text => ({ type: 'text', text })))
    const topic = feverComplete || symptomIntake ? null : referenceTopic(skinTopic || question) || skinTopic
    if (useBackend && topic === 'Eczema' && !skinTopic && !/medical_book\.pdf\s*:/iu.test(question)) {
        const result = await askLocal(question, languageCode, signal)
        const quick = allowQuickReference && quickReference(question)
        const sources = validSources(result, question, topic) ? result.sources : quick ? [quick] : []
        return message(sources.length ? 'retrieval' : 'notice', [
            ...eczemaGuide(languageCode),
            {type:'guidance', keys:['eczema','contactDermatitis','ringworm'], referenceLabel:languageCode==='bn'?'সংক্ষিপ্ত সূত্র':'References'},
            ...sourceBlocks(sources,t),
        ])
    }
    if (useBackend) {
        const copy = localText[languageCode]
        const result = await askLocal(question, languageCode, signal)
        signal?.throwIfAborted()
        if (symptomIntake?.intake[0]==='Fever') {
            const bn = languageCode==='bn'
            const sources = validSources(result,question,null)
                ? result.sources.filter(source=>feverEvidenceScore(question,source.text)>=0) : []
            return {...message(sources.length?'retrieval':'notice',[
                {type:'text',section:bn?'আপনার দেওয়া তথ্য':'What you reported',
                    text:[bn?'জ্বর':'Fever',...symptomIntake.answers].join(' · ')},
                ...feverSummary(languageCode,sources),
                ...sourceBlocks(sources,t),
            ]),language:languageCode,clinicianFollowup:true}
        }
        if (symptomIntake) {
            const bn = languageCode==='bn'
            const sources = validSources(result,question,null)
                ? result.sources.filter(source=>intakeEvidence(question,source.text)>=0) : []
            const {intake,answers} = symptomIntake
            const itch = intake[0]==='Itching'
            const itchCare = itch ? [
                {type:'text',section:bn?'কী কী কারণে হতে পারে':'Possible causes',text:bn?
                    'শুষ্ক বা জ্বালাপোড়া করা ত্বকে চুলকানি হতে পারে। শুষ্ক, খসখসে র‍্যাশ থাকলে একজিমার সঙ্গে মিল থাকতে পারে। নতুন সাবান বা প্রসাধনী ব্যবহারের জায়গায় র‍্যাশ হলে সংস্পর্শজনিত ডার্মাটাইটিস বিবেচনা করা যায়। শুধু চুলকানি থেকে কোন কারণটি বেশি সম্ভাব্য তা বলা যায় না।':
                    'Dry or irritated skin can itch. A dry, scaly rash can fit eczema. A rash where a new soap or skin product touched the skin can fit contact dermatitis. Itching alone gives too little information to rank these causes.'},
                {type:'text',section:bn?'ঘরে কীভাবে যত্ন নেবেন':'Self-care',text:bn?
                    'ঠান্ডা ভেজা কাপড় চেপে ধরতে পারেন। ত্বক শুষ্ক হলে সুগন্ধিহীন ময়েশ্চারাইজার ব্যবহার করুন এবং সুগন্ধিযুক্ত সাবান এড়িয়ে চলুন। চুলকানি তীব্র হলে, সারা শরীরে হলে বা বারবার ফিরলে চিকিৎসকের সঙ্গে যোগাযোগ করুন।':
                    'Try a cool damp cloth. If the skin is dry, use an unperfumed moisturizer and avoid perfumed soaps. Contact a clinician if the itching is severe, affects your whole body, or keeps returning.'},
                {type:'guidance',keys:['itch','contactDermatitis']},
            ] : []
            const {blocks:careBlocks,sources:careSources} = Array.isArray(result?.care)
                ? careSections(intake[0],result.care,languageCode,sources.length) : {blocks:[],sources:[]}
            return {...message(sources.length?'retrieval':'notice',[
                {type:'text',section:bn?'আপনার দেওয়া তথ্য':'What you reported',
                    text:[intake[bn?1:0],...answers].join(' · ')},
                {type:'text',section:bn?'PDF-এ কী মিলেছে':'What the PDFs matched',text:sources.length
                    ? (bn?'নিচে আপনার উপসর্গের সঙ্গে মেলা PDF অংশ আছে। শুধু এই মিল দিয়ে রোগ নিশ্চিত করা যায় না।':
                        'The references below mention your main symptom. A match alone cannot identify the cause.')
                    : (result ? copy.noMatch : copy.unavailable)},
                ...sources.map(s=>({type:'citedText',text:s.text,ids:[s.id]})),
                ...care,
                ...careBlocks,
                ...itchCare,
                ...(!itch && !careBlocks.length ? [{type:'text',section:bn?'যত্ন ও ওষুধ':'Care and medicines',text:bn?
                    'আপনার দেওয়া তথ্যের জন্য যাচাই করা যত্ন বা ওষুধের পরামর্শ পাওয়া যায়নি।':
                    'No verified care or medicine advice was found for these details.'}] : []),
                ...sourceBlocks([...sources,...careSources],t),
            ]),language:languageCode,clinicianFollowup:true}
        }
        if (feverComplete) {
            const sources = validSources(result, question, null)
                ? result.sources.filter(source => feverEvidenceScore(question,source.text) >= 0) : []
            const labels = languageCode === 'bn' ? ['সময়কাল','তাপমাত্রা','অন্য উপসর্গ'] : ['Duration','Temperature','Other symptoms']
            const details = [question.split('Duration: ')[1]?.split('. Measured temperature: ')[0],
                question.split('Measured temperature: ')[1]?.split('. Other symptoms: ')[0],
                question.split('Other symptoms: ')[1]]
            return {...message(sources.length ? 'retrieval' : 'notice', [
                {type:'text', section:languageCode==='bn'?'আপনার দেওয়া তথ্য':'What you reported',
                    text:labels.map((label,i)=>label+' — '+details[i]).join(' · ')},
                ...feverSummary(languageCode,sources),
                ...(!sources.length ? [{type:'text',subtle:true,text:result ? copy.noMatch : copy.unavailable}] : []),
                ...sourceBlocks(sources,t),
            ]),language:languageCode,clinicianFollowup:true}
        }
        const showCare=topic && Array.isArray(result?.care)
        const heading={type:'text',section:topic,text:languageCode==='bn'?'সাধারণ তথ্য। এটি নিশ্চিত রোগনির্ণয় নয়।':'General information, not a diagnosis.',subtle:true}
        if (result && validSources(result,question,topic)) {
            const { mode } = result
            const sources = result.sources
            const extra=showCare ? careSections(topic,result.care,languageCode,sources.length) : {blocks:[],sources:[]}
            return message(mode === 'ai' ? 'ai' : 'retrieval', [
                ...(showCare?[heading]:[]),
                ...(mode==='retrieval'?[{type:'text',text:copy.retriever,subtle:true}]:[]),
                ...care,
                
                ...sources.map(s => ({ type:'citedText', text:s.text, ids:[s.id] })),
                ...extra.blocks,...terminology(topic),
                ...([...sources,...extra.sources].some(s=>s.documentHash===personal.hash) ? [{type:'text',subtle:true,text:copy.historical}] : []),
                ...sourceBlocks([...sources,...extra.sources],t),
            ])
        }
        if (showCare && result.mode==='empty') {
            const extra=careSections(topic,result.care,languageCode,0)
            if (extra.sources.length) return message('retrieval',[heading,...care,...extra.blocks,
                ...(extra.sources.some(s=>s.documentHash===personal.hash)?[{type:'text',subtle:true,text:copy.historical}]:[]),
                ...sourceBlocks(extra.sources,t)])
        }
        if (result?.mode === 'empty' && !feverComplete && !skinTopic && (!topic || topic === 'Headache') &&
            !pending?.asked?.includes('other')) {
            if (topic === 'Headache') {
                const reply = message('notice', [...care,{type:'text',text:copy.noMatch},{type:'text',text:t.prompts.other}])
                reply.pending = {language:languageCode,question:question.slice(0,390),asked:['onset','other']}
                return reply
            }
            return clarify({language:languageCode,question,pending,t,signal,ready:false})
        }
        if (skinTopic && result?.mode==='empty') return message('notice',[{type:'text',text:languageCode==='bn'?
            'এই প্যাটার্নের চিকিৎসা বাছতে বইয়ে যথেষ্ট তথ্য নেই। চিকিৎসা শুরুর আগে চিকিৎসকের কাছে দেখান। শরীরের কোথায় হয়েছে, কতদিন ধরে আছে এবং কোনো পরিবর্তন হচ্ছে কি?':
            'The books lack enough detail to suggest treatment. Ask a clinician to assess the area first. Where is it, how long has it been there, and is it changing?'}])
        if (result) return message('notice',[...care,{type:'text',text:result.mode==='busy' ? copy.busy : copy.noMatch}])
        if (!knowledgeReady || !embeddingReady) {
            const simple = question.trim().replace(/[?.।!]+$/u,'').replace(/^(what is|define|explain) +/iu,'').replace(/ +(ki|কী|কি)$/iu,'')
            const fallback = !/medical_book|my |আমার|amar |pain|hurt/iu.test(simple) &&
                (simple.toLowerCase()===topic?.toLowerCase() || /^[\p{L}\p{M}]+$/u.test(simple))
                && Object.hasOwn(pocket,topic) && referenceTopic(simple)===topic ? pocket[topic] : null
            const ref=quickReference(question) ?? fallback
            if (ref) return message('retrieval',[{type:'text',text:copy.limited},
                {type:'citedText',text:ref.text,ids:[ref.id]}, ...sourceBlocks([ref],t), ...terminology(topic)])
            return message('notice',[...care,{type:'warning',text:copy.unavailable}])
        }
    }
    const missingBook = () => {
        const ref = allowQuickReference && !skinTopic && quickReference(original)
        const copy = quickCopy[languageCode]
        if (ref) return message('retrieval', [
            { type:'text', text:copy.heading + ' · ' + topic },
            { type:'citedText', text:ref.text, ids:[ref.id] },
            ...sourceBlocks([ref], t),
        ])
        return message('notice', [{ type:'warning', text:allowQuickReference ? copy.missing : t.knowledgeMissing }])
    }
    if (!skinTopic && knowledgeReady === false && !vague(question)) return missingBook()
    if (!useBackend && !topic) question = continueQuestion(question, pending)
    const ask = reason => topic ? message('notice',[{ type:'warning', text:t[reason] ?? t.ragInsufficient }]) : clarify({ language: languageCode, question, pending, t, signal, status, reason,
        ready: getLanguage?.().ready ?? languageReady })
    if (!skinTopic && vague(question)) return ask()
    if (!skinTopic && (embeddingReady === false || knowledgeReady === false)) {
        if (knowledgeReady === false) return missingBook()
        return ask('embedMissing')
    }
    const timing = {}
    const finish = (mode, blocks) => message(mode, blocks, { ...timing, totalMs: performance.now() - started })
    const vectors = await loadKnowledgeVectors(import.meta.env?.VITE_CAREANYWHERE_QA === 'true')
    if (!vectors?.length) return missingBook()
    const worker = openEmbeddingWorker(signal)
    let sources
    try {
        const texts = [normalizeQuery(question), ...(topic && topic !== question ? [topic] : [])]
        const { vectors: queries, ms, initMs, inferenceMs } = await worker.call('embed', { texts, kind: 'query' })
        timing.embedding = { ms, initMs, inferenceMs }
        const searchStart = performance.now()
        const pool = topic ? vectors.filter(item => mentions(item.text, topic))
            .map(item => ({ ...item, text: referenceWindow(item.text, topic) })).filter(item => item.text) : vectors
        const hits = queries.map((query,i) => retrieve(texts[i], query, pool, {
            topK: 4, tri: useTri, ...(topic ? { threshold: useTri ? .08 : .70 } : {}),
        }))
        // Interleave the original query and its exact topic alias before assigning citation IDs.
        const unique = new Map()
        for (let i = 0; i < 4; i++) for (const ranked of hits) {
            const source = ranked[i]
            if (source && !unique.has(source.text)) unique.set(source.text, source)
        }
        sources = [...unique.values()].slice(0,3).map((source,i) => ({
            ...source, id: 'S' + (i+1), text: completeExcerpt(source.text),
        }))
        timing.retrievalMs = performance.now() - searchStart
    } finally {
        worker.close()
    }
    signal.throwIfAborted()
    const label = vectors[0].fixture ? [{ type: 'warning', text: t.phaseQaFixture }] : []
    if (skinTopic) {
        sources = sources.filter(source => mentions(source.text, skinTopic))
        if (!sources.length) return finish('notice', [...label, { type: 'warning', text: t.skinNoMatch }])
    }
    if (!sources.length) return ask('ragInsufficient')
    const options = candidates(sources, question)
        .filter(item => topic ? mentions(item.text, topic) : !useTri || topicScore(question, item.text) !== 0)
    if (skinTopic && !options.length) {
        return finish('notice', [...label, { type: 'warning', text: t.skinNoMatch }])
    }
    if (!options.length) return ask('ragInsufficient')
    const intro = texts => languageCode === 'bn' ? [bengaliIntroduction(question, texts)] : []
    const fallback = (reason) => {
        const first = options.find(option => topic ? mentions(option.text,topic) : useTri ? topicScore(question, option.text) > 0 || (topicScore(question, option.text) === null && option.hits > 0) : option.hits > 0)
        return finish('retrieval', [
            ...label, { type: 'warning', text: t[reason] ?? t.ragFallback },
            ...(first ? [...intro([first.text]), { type: 'citedText', text: first.text, ids: [first.source.id] },
                { type: 'text', text: t.briefNote }] : []),
            ...sourceBlocks(sources, t),
        ])
    }
    // Verification may finish while the embedding worker is running.
    const language = getLanguage?.() ?? { ready: languageReady, reason: languageReason }
    if (!language.ready) return fallback(language.reason)
    signal.throwIfAborted()
    status('ragGenerating')
    const messages = answerMessages({ reference: Boolean(topic), original, question: topic ? [question, topic].filter((s,i,a) => a.indexOf(s) === i).join(' · ') : question, history, options, language: languageCode, symptomContext })
    let output = ''
    try {
        const inferenceSignal = AbortSignal.any([signal, AbortSignal.timeout(90000)])
        timing.qwen = await streamLanguage(messages, inferenceSignal, token => {
            if (output.length < 48) output += token
        }, { grammar: replyGrammar(options, Boolean(topic)), maxTokens: 16 })
        signal.throwIfAborted()
        const reply = readReply(output, options, t)
        if (!reply || (topic && !output.trim().endsWith(' end'))) return skinTopic ? fallback('ragRejected') : ask('ragInsufficient')
        const answer = finish('ai', [
            ...label, ...intro(reply.blocks.filter(b => b.ids).map(b => b.text)), ...reply.blocks, { type: 'text', text: t.briefNote }, ...sourceBlocks(reply.sources, t),
        ])
        const prompt = Object.keys(t.prompts).find(key => reply.blocks.some(b => b.text === t.prompts[key]))
        if (prompt && !skinTopic) answer.pending = { language: languageCode, question: question.slice(0, 390), asked: [prompt] }
        return answer
    } catch (error) {
        signal.throwIfAborted()
        const reason = error.name === 'TimeoutError' ? 'languageTimeout' : error.message
        reportGpuFailure?.(reason)
        return fallback(reason)
    }
}
