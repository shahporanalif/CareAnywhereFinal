import test from 'node:test'
import assert from 'node:assert/strict'
import cases from './multilingual.json' with { type: 'json' }
import { answerMessages, responseLanguage } from '../src/utils/ai/multilingual.js'
import { retrieve, urgentQuestion } from '../src/utils/ai/retrieval.js'
import { createEmbedder } from '../src/utils/ai/embeddingRuntime.js'
import { profile } from '../src/utils/ai/catalog.js'
import { readReply } from '../src/utils/ai/brief.js'
import { strings } from '../src/utils/locale.js'

const docs = cases.map(([text], i) => ({ text, page:i+1, title:'Guide', documentHash:'hash', id:'c'+i, vector:[1,0] }))
for (const [index, name] of ['Bengali','Banglish','English','variants'].entries()) {
    test(name + ' topic alignment against English with tied vectors', () => {
        for (const [i,row] of cases.entries()) {
            for (const q of row.slice(index+1,index===3 ? undefined : index+2)) {
                const [hit] = retrieve(q,[1,0],docs,{tri:true})
                assert.equal(hit?.page,i+1,q)
                if(index<3) assert.equal(responseLanguage(q),index===2?'en':'bn',q)
            }
        }
    })
}
test('language overrides and emergency checks precede truncation', () => {
    assert.equal(responseLanguage('মাথা ব্যথা, reply in English'),'en')
    assert.equal(responseLanguage('headache banglay bolo'),'bn')
    for(const text of ['shash nite koshto','শ্বাস নিতে কষ্ট','difficulty breathing'])
        assert.ok(urgentQuestion('abc '.repeat(200)+text))
})
test('profile isolation, raw triBne vs prefixed E5, normalized mean pooling', async () => {
    assert.notEqual(profile(true).cache,profile(false).cache)
    for(const tri of [true,false]){
        const pipeline = async () => async (input,opts) => {
            assert.deepEqual(opts,{pooling:'mean',normalize:true})
            return {tolist:()=>input.map(()=>[1,...Array(383).fill(0)])}
        }
        for(const kind of ['query','passage']){
            const encoder = await createEmbedder(async () => async (input,opts) => {
                assert.deepEqual(input,[tri?'কথা':kind+': কথা'])
                return (await pipeline())(input,opts)
            },profile(tri).resource.name,{})
            assert.equal((await encoder.embed(['কথা'],kind))[0].length,384)
        }
    }
})
test('Qwen receives original question and source, cannot invent page or citation', () => {
    const original = cases[0][2]
    const [source] = retrieve(original,[1,0],docs,{tri:true})
    const options = [{source,text:source.text}]
    const data = JSON.parse(answerMessages({original,question:original,language:'bn',history:[],options})[1].content)
    assert.equal(data.originalQuestion,original)
    assert.equal(data.language,'Bengali')
    assert.deepEqual(data.facts,[{key:'A',excerpt:source.text,source:'Guide',page:1}])
    const reply = readReply('A onset', options, strings.bn)
    assert.equal(reply.sources[0].page,1)
    assert.deepEqual(reply.blocks[0].ids,['S1'])
    assert.match(reply.blocks[1].text,/\p{Script=Bengali}/u)
    for(const value of ['B end','A end [S2]','A end page 10','NONE'])
        assert.equal(readReply(value,options,strings.bn),null)
})
