import test from 'node:test'
import assert from 'node:assert/strict'
import { answerWithImage } from '../src/utils/ai/answerWithImage.js'

const ask = question => answerWithImage({ question, locale:'en', embeddingReady:true, knowledgeReady:false,
    pending:{question:'What changes should I track in a mole?',asked:['describe']} })
test('empty browser index returns an exact WHO citation across languages, even after an old clarification',async()=>{
    for(const q of ['Ekzima ki?', 'একজিমা কী?', 'What is eczema?']){
        const reply=await ask(q)
        const source=reply.blocks.find(b=>b.type==='source')?.source
        assert.equal(source?.page,100)
        assert.equal(reply.blocks.find(b=>b.type==='citedText').text,source.text)
        assert.equal(reply.pending,undefined)
        assert.equal(reply.mode,'retrieval')
    }
})
test('missing index never prompts for symptoms on a mole question or substitutes advice',async()=>{
    for(const q of ['What changes should I track in a mole?', 'How do I treat eczema?', 'eczema dose']){
        const reply=await ask(q)
        assert.equal(reply.pending,undefined)
        assert.equal(reply.mode,'notice')
    }
    const emergency=await ask('eczema and difficulty breathing')
    assert.equal(emergency.blocks[0].type,'warning')
})
