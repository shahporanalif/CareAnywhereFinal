import test from 'node:test'
import assert from 'node:assert/strict'
import { answerWithImage } from '../src/utils/ai/answerWithImage.js'

const ask = (question, pending) => answerWithImage({
    question, pending, locale:'en', useBackend:true, signal:new AbortController().signal,
})
test('local chat handles greetings and missing location before retrieval', async () => {
    assert.match((await ask('hi')).blocks[0].text, /Hi!/)
    const pain = await ask('i had a pain')
    assert.deepEqual(pain.pending.asked, ['location'])
    assert.match((await ask('in my head',pain.pending)).blocks.at(-1).text,/headache start/)
})
test('head pain asks onset in the input language and retains the original text', async () => {
    for (const question of ['matha onek betha','pain in my head?','মাথা ব্যথা']) {
        const result = await ask(question)
        assert.equal(result.pending.question, question)
        assert.match(result.blocks.at(-1).text, question.includes('head') ? /headache start/ : /কখন শুরু/)
    }
    const first = await ask('matha onek betha')
    const next = await ask('hothat',first.pending)
    assert.equal(next.blocks[0].type,'warning')
    assert.match(next.blocks[0].text,/জরুরি/)
})
test('local follow-up sends context and stops after two questions', async t => {
    const previous = globalThis.location
    globalThis.location = {hostname:'localhost'}
    t.after(()=>{ globalThis.location = previous })
    const queries = []
    t.mock.method(globalThis,'fetch',async (_,options)=>{
        queries.push(JSON.parse(options.body).question)
        return Response.json({mode:'empty',sources:[]})
    })
    const first = await ask('pain in my head?')
    const next = await ask('since yesterday', first.pending)
    assert.match(queries[0],/pain in my head.*since yesterday/)
    assert.deepEqual(next.pending.asked,['onset','other'])
    assert.equal((await ask('nothing else',next.pending)).pending, undefined)
})

test('urgent phrases take priority over chat, photos and follow-ups',async()=>{
    const cut = await ask('ami betha paisi kete gese')
    assert.equal(cut.pending.care,'cut')
    assert.match(cut.blocks[0].text,/কাপড়/)
    assert.ok((await ask('থামছে না',cut.pending)).blocks[0].urgent)
    for (const question of ['heartattak','heart attack','amar buke chap','বুকে ব্যথা','bleeding heavily','deep cut','হঠাৎ প্রচণ্ড মাথাব্যথা']) {
        const r = await answerWithImage({question,locale:'en',useBackend:true},{kind:'other'})
        assert.equal(r.blocks[0].urgent,true,question)
        assert.ok(!r.pending)
    }
})
test('Banglish headache and minor cut include sourced general care',async()=>{
    const r = await ask('amr mata betha')
    assert.ok(r.blocks.some(b=>b.keys?.includes('medicine')))
    assert.match(r.blocks.at(-1).text,/মাথাব্যথা/)
    assert.ok((await ask('amar hat kete geche')).blocks.some(b=>b.keys?.includes('cut')))
    assert.match((await ask('ami betha paisi')).blocks[0].text,/কোথায়/)
})

test('chest location and delayed onset replies bypass retrieval', async t => {
    const previous=globalThis.location
    globalThis.location={hostname:'localhost'}
    t.after(()=>{globalThis.location=previous})
    const fetchSpy=t.mock.method(globalThis,'fetch',async()=>Response.json({mode:'empty',sources:[]}))
    const first=await ask('i had a pain')
    for (const q of ['in the center of my chest','centre of my chest','বুকের মাঝখানে','buker majhkhane']) {
        const result=await ask(q,first.pending)
        assert.equal(result.blocks[0].urgent,true,q)
        assert.equal(result.pending,undefined)
    }
    const pending={question:'i had a pain — in the center of my chest',asked:['location','onset'],language:'en'}
    assert.ok((await ask('suddenly',pending)).blocks[0].urgent)
    const late=await answerWithImage({question:'suddenly',history:['in the center of my chest'],useBackend:true,locale:'en'})
    assert.ok(late.blocks[0].urgent)
    assert.equal(fetchSpy.mock.callCount(),0)
    assert.ok(!(await ask('suddenly')).blocks[0].urgent)
    assert.ok(!(await ask('What is a chest X-ray?')).blocks[0].urgent)
})

test('written questions survive photo abstention and external-eye routing',async()=>{
    for(const photoKind of ['external','unknown','other','']) {
        const r=await askPhoto('Ekzima ki?',photoKind)
        assert.ok(r.blocks.some(b=>b.source?.page===100))
    }
    const eye=await askPhoto('amar chokh lal','external')
    assert.ok(eye.blocks.some(b=>b.keys?.includes('redEye')))
    assert.ok((await ask('I wear contacts',eye.pending)).blocks[0].urgent)
    assert.ok((await ask('amar chulkani hocche')).blocks.some(b=>b.keys?.includes('itch')))
    assert.ok((await ask('how to treat eczema')).blocks.some(b=>b.keys?.includes('eczema')))
    const retina=await askPhoto('','fundus')
    assert.match(retina.blocks[0].text,/fundus/i)
})
function askPhoto(question,photoKind) {
    return answerWithImage({useBackend:true,locale:'en',question,photoKind,signal:new AbortController().signal},{},false,true)
}
