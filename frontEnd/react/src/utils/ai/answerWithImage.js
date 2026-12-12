import { symptomQuery } from './skinEvidence.js'
import { routePhoto } from '../vision/runtime.js'
import { assess } from '../vision/urgency/index.js'
import { copy } from '../vision/copy.js'
import { getKnowledge, embeddingRevision } from '../database/knowledgeData.js'
import { activeBook } from '../offline/readiness.js'
import { strings } from '../locale.js'
import { answerQuestion } from './answerQuestion.js'
import { classifySkin } from './skinClient.js'
import { languageFor } from './retrieval.js'

function notice(blocks) {
    return { id: crypto.randomUUID(), role: 'assistant', text: '', mode: 'notice', blocks }
}

export async function answerWithImage(options, image, confirmed, enabled = false) {
    const v = copy[options.locale ?? 'en']
    const check = assess({ text: options.question, image }, options.locale)
    if (check.level >= 3) return notice([{ type: 'warning', text: v.title + ' · ' + check.level + '/4 — ' + check.message }])
    if (!image && options.expectsPhoto) return notice([{ type: 'warning', text: v.removed }])
    if (!image) return answerQuestion(options)
    if (routePhoto(options.photoKind ?? 'skin') !== 'skin') return notice([{ type: 'warning', text: v.eye }])
    const t = strings[languageFor(options.question, options.locale)]
    const blocks = []
    let candidates = []
    let vision
    function warn(text) { blocks.push({ type: 'warning', text }) }

    if (!enabled) {
        warn(t.phaseImageDisabled)
    } else if (!options.embeddingReady || !activeBook(await getKnowledge(), import.meta.env?.VITE_CAREANYWHERE_QA === 'true', embeddingRevision)) {
        warn(options.embeddingReady ? t.knowledgeMissing : t.embedMissing)
    } else if (!confirmed) {
        warn(t.skinNotConfirmed)
    } else {
        options.status('skinAnalyzing')
        try {
            const result = await classifySkin(image, options.signal)
            const { uncertain, labels } = result
            vision = { initMs: result.initMs, inferenceMs: result.inferenceMs, provider: result.provider }
            const timing = t.skinTiming.replace('{provider}', result.provider === 'webgpu' ? 'WebGPU' : result.gpuFallback ? t.skinWasmFallback : 'WASM')
                .replace('{init}', Math.round(result.initMs)).replace('{run}', Math.round(result.inferenceMs))
            blocks.push({ type: 'text', text: timing })
            blocks.push({ type: 'text', text: v.score + ' ' + result.score.toFixed(3) + ' · ' + v.entropy + ' ' + result.entropy.toFixed(3) })
            if (uncertain) {
                warn(t.skinUncertain)
            } else {
                candidates = labels
                warn(t.skinLimits)
                blocks.push({
                    type: 'classification', title: t.skinTitle,
                    results: candidates.map((label, index) => ({ label, value: index + 1 })),
                })
            }
        } catch (error) {
            options.signal.throwIfAborted()
            warn(error.message === 'visionMemory' ? v.memory : t[error.message] ?? t.skinInference)
        }
    }

    warn(v.title + ' · ' + check.level + '/4 — ' + check.message)
    const topic = candidates[0]
    const query = symptomQuery(topic)
    if (!query) {
        blocks.push({ type: 'text', text: t.skinAsk })
        return notice(blocks)
    }

    blocks.push({ type: 'text', text: t.skinEvidence + ' ' + topic })
    options.status('ragSearching')
    try {
        const answer = await answerQuestion({
            ...options, question: query, skinTopic: topic, history: [],
            publish: (value) => options.publish({ ...value, blocks: [...blocks, ...value.blocks] }),
        })
        return { ...answer, timing: { ...answer.timing, vision }, blocks: [...blocks, ...answer.blocks] }
    } catch (error) {
        options.signal.throwIfAborted()
        warn(t[error.message] ?? t.ragFailed)
        return notice(blocks)
    }
}




