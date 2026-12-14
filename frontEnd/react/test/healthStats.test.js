import test from 'node:test'
import assert from 'node:assert/strict'
import { series, totals, statistics, labels } from '../src/utils/healthStats.js'
import { answerQuestion } from '../src/utils/ai/answerQuestion.js'

test('BGD snapshot is aggregate and preserves all strata', () => {
    assert.ok(series.length && series.every(s => s.rows.every(r => r.length === 3 && Number.isInteger(r[0]))))
    assert.ok(Object.values(totals).every(Number.isInteger))
    assert.equal(totals.patients,100)
    for(const q of ['WHO Bangladesh life expectancy 2023','WHO বাংলাদেশ গড় আয়ু ২০২৩','WHO Bangladesh gor ayu koto 2023']){
        assert.match(statistics(q,'bn')[0], /2023.*WHOSIS_000001/)
    }
    assert.deepEqual(statistics('WHO Bangladesh malaria 1901','en'),[labels.en.missing])
    assert.deepEqual(statistics('WHO Bangladesh dengue','en'),[labels.en.missing])
    assert.equal(statistics('I have a headache','en'),null)
    assert.equal(statistics('Who has malaria?','en'),null)
})
test('statistics available without models and emergency takes precedence',async()=>{
    const ask=question=>answerQuestion({question,locale:'en',embeddingReady:false,knowledgeReady:false})
    const reply=await ask('MIMIC demo patient count')
    assert.match(reply.blocks[1].text,/100/)
    assert.equal((await ask('WHO Bangladesh malaria 2022')).blocks[0].type,'text')
    assert.equal((await ask('MIMIC demo I cannot breathe')).blocks[0].type,'warning')
    assert.deepEqual(statistics('MIMIC patient ID 123','en'),[labels.en.demoHelp])
})
