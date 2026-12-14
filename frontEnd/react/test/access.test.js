import test from 'node:test'
import assert from 'node:assert/strict'
import {distance,nearby,weeklyTrend,mortalityTrend,measure} from '../src/utils/access.js'
import {caseText,seal,unseal,receipt,forward} from '../src/utils/review.js'
import {answerWithImage} from '../src/utils/ai/answerWithImage.js'
import {meshUrl} from '../src/utils/mesh.js'
import dataset from '../src/utils/bdFacilities.json' with {type:'json'}

test('GPS search uses local data only and respects categories',()=>{
    assert.equal(distance([21,90],[21,90]),0)
    const list=nearby(dataset.facilities,[23.81,90.41],'hospital','')
    assert.equal(list.length,6)
    assert.ok(list.every(({row,km},i)=>row[1]==='hospital' && (!i||km>=list[i-1].km)))
    assert.ok(nearby(dataset.facilities,null,'','Dhaka').length)
})
test('trend checks date, proximity, recent four weeks and rolling error',()=>{
    const area={name:'Example',condition:'Example',source:'Test',lat:23,lon:90,radiusKm:10,weekEnding:'2026-01-01',weeks:[1,1,1,1,2,2,2,2]}
    const now=Date.parse('2026-01-03')
    const [trend]=weeklyTrend([area],[23,90],now)
    assert.equal(trend.expected,2)
    assert.equal(trend.mae,0.625)
    assert.equal(trend.stale,false)
    assert.ok(weeklyTrend([area],[23,90],now+20*86400000)[0].stale)
    assert.deepEqual(weeklyTrend([area],[24,90],now),[])
    assert.throws(()=>weeklyTrend([{...area,weeks:[1]}],[23,90],now))
})
test('HMD ignores incomplete years',()=>{
    const text=Array.from({length:111},(_,i)=>'2010 '+(i===110?'110+':i)+' 1 2 3').join('\n')
    assert.deepEqual(mortalityTrend(text+'\n2011 0 1 2 3'),[['2010',333]])
    assert.throws(()=>mortalityTrend(''))
})
test('review encryption and acknowledgement checks',async()=>{
    const input=caseText({messages:[{role:'user',text:'পরীক্ষা',photoKind:'skin',imageName:'hidden',location:'secret'}]})
    assert.doesNotMatch(input,/hidden|secret/)
    const packet=await seal(input,'test passphrase')
    assert.equal(await unseal(packet,'test passphrase'),input)
    await assert.rejects(unseal(packet,'wrong passphrase'))
    await assert.rejects(forward(packet,async()=>Response.json({id:'wrong'})))
    await forward(packet,async(url,opts)=>{
        assert.equal(url,'/api/local/review')
        assert.equal(opts.body.includes('পরীক্ষা'),false)
        return Response.json({id:await receipt(packet)})
    })
})
test('offline clinical reference carries source and a known MeSH mapping',async()=>{
    const r=await answerWithImage({useBackend:true,question:'মাইগ্রেন কী?',locale:'bn'})
    assert.equal(r.mode,'retrieval')
    assert.ok(r.blocks.some(b=>b.source?.page===709))
    assert.ok(r.blocks.some(b=>b.type==='mesh'&&meshUrl(b.topic).includes('D008881')))
    assert.equal(meshUrl('unknown'),null)
    assert.deepEqual(measure([{messages:[{...r,access:{cited:true,offline:true}}]}]),[1,1,0,1])
})
