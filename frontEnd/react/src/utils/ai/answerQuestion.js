import { symptomReply } from './symptomReply.js'
import { careSections } from './careSections.js'
import { terminology } from '../mesh.js'
import pocket from './pocket.json' with { type:'json' }
import { immediateCare, headacheCare } from './immediateCare.js'
import { personal } from '../library.js'
import { askLocal, validSources, localText } from './localBackend.js'
import { quickCopy, quickReference } from './quickReference.js'
import { statistics } from '../healthStats.js'
import { useTri } from './catalog.js'
import { topicScore, bengaliIntroduction } from './symptomTerms.js'
import { normalizeQuery, answerMessages } from './multilingual.js'
import { clarify, continueQuestion, vague } from './clarification.js'
import { referenceTopic, mentions, referenceWindow } from './referenceTopics.js'
import { openEmbeddingWorker } from './embeddingWorkerClient.js'
import { streamLanguage } from './languageWorkerClient.js'
import { loadKnowledgeVectors } from '../database/knowledgeData.js'
import { languageFor, retrieve, urgentQuestion } from './retrieval.js'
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

export async function answerQuestion({ useBackend = false, allowQuickReference = false, question, history = [], locale, signal, status, languageReady, languageReason, getLanguage, reportGpuFailure, skinTopic, symptomContext, pending, embeddingReady, knowledgeReady }) {
    const started = performance.now()
    const original = symptomContext || question
    const languageCode = skinTopic && !symptomContext ? locale : languageFor(original, pending?.language ?? locale)
    const t = strings[languageCode]
    if (!question) throw new Error('textOnly')
    if ([original, question, pending?.question].some(value => value && urgentQuestion(value))) return message('notice', [{ type: 'warning', text: t.ragUrgent }])
    let care = []
    if (useBackend && !skinTopic) {
        const response = immediateCare(question,pending,languageCode)
        if (response) return response
        if (/^(new question|নতুন প্রশ্ন)\s*[:।]/iu.test(question)) pending = undefined
        const context = [pending?.question, question].filter(Boolean).join(' ')
        const head = mentions(context, 'Headache') ||
            (pending?.asked?.includes('location') && /^(?:in (?:my )?)?(?:head|matha|মাথা)[?.।! ]*$/iu.test(question))
        const sudden = /sudden|hotat|hothat|হঠাৎ/iu.test(context)
        const severe = /severe|extreme|worst|very bad|onek|khub|তীব্র|অনেক|খুব/iu.test(context)
        if (head && sudden && severe) return message('notice', [{ type:'warning', text:t.headUrgent }])
        if (/^(?:hi|hello|hey|হাই|হ্যালো|হ্যালোও|সালাম)[\s!?.।]*$/iu.test(question.trim()))
            return message('notice', [{ type:'text', text:t.greeting }])
        if (head && /pain|hurts|my |i have|betha|batha|byatha|ব্যথা/iu.test(context))
            care = headacheCare(languageCode,context)
        if (head && !pending?.asked?.includes('onset') &&
            !/gradually|dhire dhire|ধীরে ধীরে|what causes|what is|কীভাবে/iu.test(question) &&
            !/\b(?:causes?|why|what is|hours?|days?|yesterday|since|karon|din)\b|কারণ|কেন|দিন|ঘণ্টা|গতকাল/iu.test(question) &&
            !sudden && /pain|hurts|my |i have|betha|batha|byatha|ব্যথা/iu.test(context)) {
            const reply = message('notice', [{ type:'text', text:t.headOnset }])
            reply.blocks.unshift(...care)
            reply.pending = { question:context.slice(0,390), language:languageCode, asked:['onset'] }
            return reply
        }
        const symptoms=symptomReply(question,pending,languageCode)
        if (symptoms) {
            if (referenceTopic(question)!=='Eczema' || symptoms.blocks.some(b=>b.urgent)) return symptoms
            care.push(...symptoms.blocks)
        }
        if (!pending && vague(question))
            return clarify({language:languageCode,question,t,signal,ready:false})
        if (pending && !referenceTopic(question)) question = continueQuestion(question,pending)
    }
    const stats = !skinTopic && statistics(original, languageCode)
    if (stats) return message('notice', stats.map(text => ({ type: 'text', text })))
    const topic = referenceTopic(skinTopic || question) || skinTopic
    if (useBackend) {
        const copy = localText[languageCode]
        const result = await askLocal(question, languageCode, signal)
        signal?.throwIfAborted()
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
        if (result?.mode === 'empty' && !skinTopic && (!topic || topic === 'Headache') &&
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
