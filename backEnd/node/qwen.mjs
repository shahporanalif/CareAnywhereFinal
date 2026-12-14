import { createReadStream, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { getLlama, LlamaChatSession } from 'node-llama-cpp'
import { root } from './indexer.mjs'
import { answerMessages } from '../../frontEnd/react/src/utils/ai/multilingual.js'
import { replyGrammar } from '../../frontEnd/react/src/utils/ai/brief.js'

const modelPath = root+'tools/modelConversion/work/qwen/qwen.gguf'
const digest = '6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e'
let pending
let state = 'waiting'
export function qwenStatus() { return state }

async function load() {
    const hash = createHash('sha256')
    for await (const chunk of createReadStream(modelPath)) hash.update(chunk)
    if(hash.digest('hex') !== digest) throw Error('Qwen file mismatch')
    const llama = await getLlama({gpu:false,build:'never'})
    const model = await llama.loadModel({modelPath,gpuLayers:0})
    return { llama, model }
}

export function warmQwen() {
    if (!pending && existsSync(modelPath)) {
        state='loading'
        pending=load().then(result => {
            state='loaded'
            return result
        }).catch(() => {
            state='failed'
            console.warn('Local Qwen unavailable. Using verified excerpts.')
            return null
        })
    }
    return pending
}

export async function selectEvidence(question, topic, language, options, signal) {
    const runtime=await warmQwen()
    if (!runtime) return null
    const {llama,model}=runtime
    signal.throwIfAborted()
    const grammar=await llama.createGrammar({grammar:replyGrammar(options,true)})
    const messages=answerMessages({reference:true,original:question,question:topic || question,history:[],language,options})
    const context=await model.createContext({contextSize:2048,threads:3,batchSize:256})
    try {
        const session=new LlamaChatSession({contextSequence:context.getSequence(),systemPrompt:messages[0].content})
        try {
            return (await session.prompt(messages[1].content,{grammar,temperature:0,maxTokens:12,signal})).trim()
        } finally { session.dispose() }
    } finally { await context.dispose() }
}
