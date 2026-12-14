// Run against a local preview. Do not send any actual patient data.
import assert from 'node:assert/strict'
import { validSources } from '../../frontEnd/react/src/utils/ai/localBackend.js'
import { referenceTopic } from '../../frontEnd/react/src/utils/ai/referenceTopics.js'
const origin='http://localhost:5173'
const url=origin+'/api/local/answer'
const headers={'Content-Type':'application/json','X-Care-Local':'1',Origin:origin}
const status=await (await fetch(origin+'/api/local/status')).json()
console.log(status)
assert.ok(status.chunks>0)
const send=(question,language='en',extra={})=>fetch(url,{method:'POST',headers:{...headers,...extra},body:JSON.stringify({question,language})})
assert.equal((await send('question','en',{Origin:'https://example.org'})).status,403)
assert.equal((await send('x'.repeat(1201))).status,400)
let ai=0
for (const [question,language='en'] of [
    ['Ekzima ki?','bn'], ['একজিমা কী?','bn'], ['What is diabetic retinopathy?'],
    ['How is scabies transmitted?'], ['What is the cause of leprosy?'], ['What causes vision impairment?'],
    ['zzzzzzzzzzz'],
]) {
    const response=await send(question,language)
    assert.equal(response.status,200)
    const result=await response.json()
    console.log(question,result.mode,result.sources.map(s=>[s.page,s.text.slice(0,75)]))
    if (result.mode==='ai') ai++
    if (question.startsWith('How is scabies')) {
        assert.equal(result.sources[0]?.page,76)
        assert.match(result.sources[0].text,/transmitted|spread/i)
    }
    if (question.includes('cause of leprosy')) assert.match(result.sources[0]?.text,/leprae/)
    if (question.startsWith('zzz')) assert.equal(result.mode,'empty')
    if (question.includes('কি') || question.includes('কী') || question.startsWith('Ekzima')) assert.equal(result.sources[0].page,100)
    if (question.includes('retinopathy')) assert.equal(result.sources[0].page,33)
    if (result.mode!=='empty') assert.ok(validSources(result,question,referenceTopic(question)))
}
if (process.argv.includes('--require-qwen')) assert.ok(ai>0,'No grounded Qwen response')
