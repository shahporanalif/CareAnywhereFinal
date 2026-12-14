import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { DatabaseSync } from 'node:sqlite'
import { syntheticPdf } from '../../frontEnd/react/test/fixturePdf.js'
import { merck } from './merck.mjs'
import { mimic,schemas } from './mimic.mjs'
import { read,dir,write,source } from './common.mjs'
import { normalize } from './who.mjs'
import { verify } from './verify.mjs'
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'care-fixture-'))
test('PDF permissions, duplicates, pages, invalid input and checksum failure',async()=>{
    const base=temp()
    dir(base+'/neurology')
    const name=base+'/neurology/'
    for(const f of ['a','b']) fs.writeFileSync(name+f+'.pdf',syntheticPdf())
    fs.writeFileSync(name+'c.pdf','invalid')
    await merck(base)
    const docs=read(base+'/manifest.json').documents
    assert.equal(docs[0].permission,'pending')
    for(const d of docs) write(base+'/'+d.file+'.json',{permission:'authorized',sha256:d.sha256})
    await merck(base)
    const result=await verify(base,'merck')
    assert.deepEqual(result.quality,{count:3,ready:1,duplicates:1,unreadable:1})
    assert.equal(read(base+'/manifest.json').documents[0].pageCount,2)
    fs.appendFileSync(name+'a.pdf','!')
    await assert.rejects(verify(base,'merck'))
})
test('local gzip, missing fields, duplicates, invalid dates, subsets and feature files',async()=>{
    const base=temp()
    dir(base+'/original')
    const rows={
        patients:['1,X,30,2100,','1,X,30,2100,','2,X,abc,2100,'],
        admissions:['1,2,2100-01-01,2100-01-03,,Test,0','1,3,2100-01-07,2100-01-09,,Test,0','1,4,2100-02-30,,,Test,0'],
        diagnoses_icd:['1,2,1,A410,10'],labevents:['1,,3,2100-01-01,1.2,x,','1,,3,2100-01-01,abc,x,'],
        prescriptions:['1,2,2100-01-01,,"fixture, only",x,x,x'],
        chartevents:['1,2,3,220045,2100-01-01,1,x','1,2,3,999999,2100-01-01,1,x']
    }
    for(const [table,data] of Object.entries(rows)){
        const csv=[schemas[table].replaceAll(' ',','),...data].join('\n')
        fs.writeFileSync(base+'/original/'+table+'.csv.gz',gzipSync(csv))
    }
    await assert.rejects(mimic(base),/Authorization/)
    await mimic(base,true,true)
    const result=await verify(base,'mimic_iv')
    const q=Object.fromEntries(result.quality.map(r=>[r.table,r]))
    for(const r of result.quality) assert.equal(r.kept,r.table==='admissions'?2:1)
    assert.equal(q.patients.duplicates,1)
    assert.equal(q.patients.missing.dod,3)
    assert.equal(q.admissions.invalid,1)
    const db=new DatabaseSync(base+'/research_features/'+result.id+'.sqlite',{readOnly:true})
    assert.equal(db.prepare('SELECT days_to_next FROM readmission WHERE hadm_id=2').get().days_to_next,4)
    assert.equal(db.prepare('SELECT days FROM length_of_stay').get().days,2)
    assert.equal(db.prepare('SELECT count(*) n FROM sepsis_codes').get().n,1)
    assert.equal(db.prepare('SELECT count(*) n FROM mortality').get().n,2)
    db.close()
})
test('missing required columns are reported',async()=>{
    const base=temp()
    dir(base+'/original')
    fs.writeFileSync(base+'/original/patients.csv','subject_id\n1')
    await mimic(base,true)
    assert.ok((await verify(base,'mimic_iv')).quality[0].absent.includes('anchor_age'))
})
test('country mismatch rejected and missing values retained',()=>{
    const raw={IndicatorCode:'TEST',SpatialDim:'ZZZ',SpatialDimType:'COUNTRY',TimeDimType:'YEAR',TimeDim:2000}
    assert.throws(()=>normalize(raw,'XXX','TEST',{}))
    assert.throws(()=>normalize(raw,'ZZZ','WRONG',{}))
    assert.equal(normalize(raw,'ZZZ','TEST',{}).value,null)
})
test('real WHO files match raw pages offline',async()=>{
    await verify(source('who_gho'),'who_gho')
})
