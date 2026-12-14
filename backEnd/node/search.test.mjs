import test from 'node:test'
import assert from 'node:assert/strict'
import { evidenceSentences,search } from './search.mjs'
import { validSources } from '../../frontEnd/react/src/utils/ai/localBackend.js'
import { answerWithImage } from '../../frontEnd/react/src/utils/ai/answerWithImage.js'
import { careMatches,careSections } from '../../frontEnd/react/src/utils/ai/careSections.js'
import { library } from '../../frontEnd/react/src/utils/library.js'

test('care summaries require a matching indexed edition, topic, page and passage',()=>{
    const id='9789292800024-135-1'
    const record={id,page:135,documentHash:library.find(g=>g.isbn==='9789292800024').hash,text:'Eczema/ dermatitis Daily moisturizers'}
    const matches=careMatches([record],'Eczema')
    assert.deepEqual(matches,[id,null])
    for (const change of [{text:'Unrelated'},{page:30},{documentHash:'bad'}])
        assert.deepEqual(careMatches([{...record,...change}],'Eczema'),[null,null])
    const result=careSections('Eczema',matches,'bn',2)
    assert.equal(result.sources[0].page,135)
    assert.deepEqual(result.blocks[0].ids,['S3'])
    assert.match(result.blocks[1].text,/পাইনি/)
    assert.equal(careSections('Acne',matches,'en',1).sources.length,0)
})

test('numeric and abbreviated text stays intact and headings cannot be evidence',()=>{
    const sentence='The synthetic example contains a 0.4 mm mark and an abbreviation (M.) inside.'
    assert.deepEqual(evidenceSentences('What does this diagram show? '+sentence),[sentence])
})
test('invalid selections and incorrect provenance are rejected',async()=>{
    const records=[{text:'The textbook describes how scabies is transmitted.',id:'a-1',page:1,title:'Test',documentHash:'abc',vector:[1]}]
    const engine={embed:async()=>[1]}
    const run=choose=>search(engine,records,'How is scabies transmitted?','en',new AbortController().signal,choose)
    assert.equal((await run(async()=>'Z end')).mode,'empty')
    const result=await run(async()=>'A end')
    assert.equal(result.mode,'ai')
    assert.equal(validSources(result,'How is scabies transmitted?','Scabies'),false)
})
test('emergency input bypasses local search',async()=>{
    const result=await answerWithImage({useBackend:true,question:'I cannot breathe',locale:'en'})
    assert.equal(result.blocks[0].type,'warning')
})
test('only loopback may receive questions and no history is sent',async()=>{
    const original=globalThis.fetch
    let calls=0
    try {
        globalThis.fetch=async(url,request)=>{
            calls++
            assert.equal(url,'/api/local/answer')
            assert.deepEqual(Object.keys(JSON.parse(request.body)),['question','language'])
            return Response.json({mode:'empty',sources:[]})
        }
        for(const hostname of ['example.org','localhost']){
            globalThis.location={hostname}
            await answerWithImage({useBackend:true,question:'glaucoma',locale:'en',history:['sensitive']})
            assert.equal(calls,hostname==='localhost'?1:0)
        }
    } finally { globalThis.fetch=original; delete globalThis.location }
})

test('local selector can use the fifth distinct passage and cite two facts',async()=>{
    const engine={embed:async()=>[1]}
    const rows=Array.from({length:7},(_,i)=>({id:'doc-'+(i+1),page:i+1,vector:[1],documentHash:'demo',title:'Test',text:'Albinism appears in synthetic passage number '+i+'.'}))
    let count
    const result=await search(engine,rows,'Albinism','en',new AbortController().signal,async(q,t,l,options)=>{
        count=options.length
        return 'E+A end'
    })
    assert.equal(count,5)
    assert.deepEqual(result.sources.map(s=>s.page),[5,1])
})

test('seasonal allergy summaries cite the correct pages and distinguish NHS care',()=>{
    for (const lang of ['en','bn']) {
        const {blocks,sources}=careSections('Allergic rhinitis',['gale2ab-126-3','gale2ab-130-5'],lang,1)
        assert.deepEqual(sources.map(s=>s.page),[126,130])
        assert.deepEqual(blocks.filter(b=>b.bullet).flatMap(b=>b.ids),['S2','S3'])
        assert.equal(blocks[2].section,lang==='bn'?'চিকিৎসা ও যত্ন':'Treatment and care')
        assert.deepEqual(blocks.at(-1).keys,['hayFever'])
    }
})
