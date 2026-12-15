import { immediateCare } from './immediateCare.js'
import { referenceTopic } from './referenceTopics.js'
import { routePhoto } from '../vision/runtime.js'
import { assess } from '../vision/urgency/index.js'
import { copy } from '../vision/copy.js'
import { getKnowledge, embeddingRevision } from '../database/knowledgeData.js'
import { activeBook } from '../offline/readiness.js'
import { strings } from '../locale.js'
import { answerQuestion } from './answerQuestion.js'
import { researchCopy } from '../researchCopy.js'
import { classifySkin, compareRetina } from './skinClient.js'
import { answerLanguage } from './multilingual.js'
import { urgentQuestion } from './retrieval.js'

function notice(blocks) {
    return { id: crypto.randomUUID(), role: 'assistant', text: '', mode: 'notice', blocks }
}

export async function answerWithImage(options, image, confirmed, enabled = false) {
    const language = answerLanguage(options.question || '', options.locale, options.pending)
    const v = copy[language]
    const emergency = immediateCare(options.question || '', options.pending, language, true, options.history)
    if (emergency && !(image && urgentQuestion(options.question || ''))) return emergency
    const check = assess({ text: options.question, image, selected: options.selected }, language)
    if (check.level >= 3) return notice([{ type: 'warning', urgent:true, emergency:check.level===4, text: copy[language].title + ' · ' + check.level + '/4 — ' + check.message }])
    const independent = options.useBackend && options.question?.trim() &&
        !/^(?:photo|image|what is this|what is it|what disease is this|(?:eta|eita|aita) (?:ki|ki rog|ki hoise)|ki (?:eta|eita|aita|rog|hoise)|(?:এটা|এইটা) (?:কি|কী|কী রোগ|কি রোগ)|(?:কি|কী) (?:এটা|এইটা|রোগ))[?.!। ]*$/iu.test(options.question.trim().replace(/\s+/g,' '))
    async function withText(blocks) {
        if (!independent) return notice(blocks)
        const answer=await answerQuestion({...options,allowQuickReference:true})
        return {...answer,blocks:[...blocks,{type:'text',text:v.separate},...answer.blocks]}
    }
    if (!image && options.expectsPhoto) return withText([{ type:'warning',text:v.removed }])
    if (!image) return answerQuestion({ ...options, allowQuickReference:true })
    if (options.photoKind === '') return withText([{ type: 'warning', text: v.needsSetup }])
    if (options.photoKind === 'other') return withText([{ type: 'warning', text: v.notSkinOrEye }])
    if (options.photoKind === 'unknown') return withText([{ type: 'warning', text: v.rejected }])
    if (options.photoKind==='fundus') {
        const research=researchCopy[language]
        if (!confirmed || !enabled) return withText([{type:'warning',text:v.retinaConsent}])
        try {
            options.status?.('skinAnalyzing')
            const {mean,spread}=await compareRetina(image,options.signal)
            return withText([{type:'warning',text:research.detail},
                {type:'text',text:research.result+' · '+mean.toFixed(4)+' / '+spread.toFixed(4)}])
        } catch {
            options.signal?.throwIfAborted()
            return withText([{type:'warning',text:research.failed}])
        }
    }
    if (routePhoto(options.photoKind ?? 'skin') !== 'skin') return withText([{ type: 'warning', text: v.eye }])
    const t = strings[language]
    const blocks = []
    let candidates = []
    let vision
    function warn(text) { blocks.push({ type: 'warning', text }) }

    if (!enabled) {
        warn(t.phaseImageDisabled)
    } else if (!confirmed) {
        warn(t.skinNotConfirmed)
    } else {
        options.status('skinAnalyzing')
        try {
            const result = await classifySkin(image, options.signal)
            const { uncertain, labels } = result
            vision = { initMs: result.initMs, inferenceMs: result.inferenceMs, provider: result.provider }
            if (uncertain) {
                warn('Skin ViT · ' + (result.closeScores ? v.closeScores : t.skinUncertain))
                blocks.push({type:'text',text:v.askSkin})
            } else {
                candidates = labels.slice(0, 1)
                blocks.push({
                    type: 'text', text: 'Skin ViT · ' + v.suggestion + ' — ' + candidates[0],
                })
            }
        } catch (error) {
            options.signal.throwIfAborted()
            warn(error.message === 'visionMemory' ? v.memory : t[error.message] ?? t.skinInference)
        }
    }

    if (candidates.length) warn(t.skinLimits)
    const topic = candidates[0]
    const query = topic && referenceTopic(topic) ? topic : null
    const photoCare=/^(?:treatment|outcome|treatment and outcome|how to treat this|what is the treatment|ki korbo|chikitsa ki|চিকিৎসা কী|কি করবো|কী করব)[?.!। ]*$/iu.test(options.question?.trim() || '')
    if (independent && !photoCare) return withText(blocks)
    if (!query) {
        if (!blocks.length) warn(t.skinUncertain)
        return withText(blocks)
    }

    if (!options.useBackend && (!options.embeddingReady || !activeBook(await getKnowledge(), import.meta.env?.VITE_CAREANYWHERE_QA === 'true', embeddingRevision))) {
        warn(options.embeddingReady ? t.knowledgeMissing : t.embedMissing)
        return notice(blocks)
    }
    blocks.push({ type: 'text', text: v.book })
    options.status('ragSearching')
    try {
        const answer = await answerQuestion({
            ...options, locale: language, question: query, symptomContext: options.question, skinTopic: topic, history: [],
            publish: (value) => options.publish({ ...value, blocks: [...blocks, ...value.blocks] }),
        })
        return { ...answer, timing: { ...answer.timing, vision }, blocks: [...blocks, ...answer.blocks] }
    } catch (error) {
        options.signal.throwIfAborted()
        warn(t[error.message] ?? t.ragFailed)
        return notice(blocks)
    }
}




