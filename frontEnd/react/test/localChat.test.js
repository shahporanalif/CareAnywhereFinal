import test from 'node:test'
import assert from 'node:assert/strict'
import { isEmergencyCareText } from '../src/utils/ai/immediateCare.js'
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
        assert.match(result.blocks.at(-1).text, question.includes('head') ? /headache start/ : /কতদিন ধরে|কখন শুরু/)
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
    assert.ok(eye.pending?.kind==='symptoms' || eye.blocks.some(b=>b.keys?.includes('redEye')))
    assert.ok((await ask('I wear contacts',eye.pending)).blocks[0].urgent)
    assert.equal((await ask('amar chulkani hocche')).pending?.kind,'symptoms')
    assert.ok((await ask('how to treat eczema')).blocks.some(b=>b.keys?.includes('eczema')))
    const retina=await askPhoto('','fundus')
    assert.match(retina.blocks[0].text,/fundus/i)
})
function askPhoto(question,photoKind) {
    return answerWithImage({useBackend:true,locale:'en',question,photoKind,signal:new AbortController().signal},{},false,true)
}


test('Bangla UI and Banglish render localized headache care and preserve sources', async () => {
    const inBangla = question => answerWithImage({
        question, locale:'bn', useBackend:true, signal:new AbortController().signal,
    })
    assert.equal((await inBangla('I have a headache')).pending.language, 'en')
    for (const result of [
        await ask('ami bollam matha betha korche'),
        await inBangla('আমি বললাম মাথা ব্যথা করছে'),
    ]) {
        assert.match(result.blocks[0].text, /মাথাব্যথা/)
        assert.ok(result.blocks.some(block=>block.keys?.includes('head')))
        assert.equal(result.pending.language, 'bn')
    }
    assert.match((await inBangla('I have a headache, reply in English')).blocks[0].text, /headache/)
})


test('eczema education starts with overlapping conditions and ends with sourced medicine class information', async () => {
    for (const [question, expected] of [
        ['ekzima ki', ['কোন সমস্যাগুলোর সঙ্গে মিল থাকতে পারে','একজিমার সাধারণ লক্ষণ','একজিমা কী','চিকিৎসা ও যত্ন','ওষুধের শ্রেণি']],
        ['what is eczema', ['Conditions with similar symptoms','Common signs of eczema','What eczema is','Treatment and care','Medicine classes']],
    ]) {
        const answer=await ask(question)
        assert.deepEqual(answer.blocks.slice(0,5).map(block=>block.section),expected)
        assert.deepEqual(answer.blocks[5].keys,['eczema','contactDermatitis','ringworm'])
        assert.doesNotMatch(answer.blocks[4].text,/\b\d+\s*mg\b/iu)
    }
    assert.equal((await ask('eczema and bleeding heavily')).blocks[0].urgent,true)
})


test('Banglish chest pain enables emergency calling while same-day care does not', async () => {
    const severe=await ask('amr buke betha kore onek')
    assert.equal(severe.blocks[0].emergency,true)
    assert.equal(isEmergencyCareText(severe.blocks[0].text),true)
    const eye=await ask('my eye is red and I wear contact lenses')
    assert.equal(eye.blocks[0].urgent,true)
    assert.notEqual(eye.blocks[0].emergency,true)
    assert.equal(isEmergencyCareText(eye.blocks[0].text),false)
})


test('severe multilingual symptoms and the Bengali voice typo bypass clarification', async () => {
    for (const input of [
        'আমার নিঃশ্বা শাটকা এগেছে।', 'আমার শ্বাস আটকে গেছে', 'আমি দম নিতে পারছি না',
        'amar dom nite parchi na', 'amar shash atke gese', 'I can’t breathe', 'I am unable to breathe',
        'আমার পেটে অনেক ব্যথা করছে', 'amar pete onek betha', 'I have severe abdominal pain',
        'I have extreme pain in my chest', "I can't feel my extreme pain in my chest",
    ]) {
        const response=await ask(input)
        assert.equal(response.blocks[0].emergency,true,input)
        assert.equal(response.pending,undefined,input)
    }
    for (const input of ['I can breathe normally', 'my stomach aches a little', 'পেটে হালকা ব্যথা']) {
        assert.equal((await ask(input)).blocks.some(block=>block.emergency),false,input)
    }
})
