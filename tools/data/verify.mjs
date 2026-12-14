import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { read,inventory,list } from './common.mjs'
import { schemas } from './mimic.mjs'
export async function verify(base,name){
    const m=read(base+'/manifest.json')
    assert.equal(m.dataset,name)
    assert.match(m.id,/^\d{4}-\d\d-\d\dT[\d.-]+Z$/)
    assert.ok(m.files.length&&m.status&&m.quality)
    const names=m.files.map(f=>f.file)
    const disk=list(base)
    assert.equal(new Set(names).size,names.length)
    assert.ok(names.includes('reports/'+m.id+'.json')&&names.every(f=>disk.includes(f)))
    assert.deepEqual(await inventory(base,names),m.files)
    const report=read(base+'/reports/'+m.id+'.json')
    assert.deepEqual(name==='mimic_iv'?report:report.quality,m.quality)
    if(name==='who_gho'){
        const file='processed/'+m.id+'.json'
        const catalog='indicators/'+m.id+'.json'
        assert.ok(names.includes(file)&&names.includes(catalog))
        const {indicators,countries}=read(base+'/'+catalog)
        assert.ok(countries.some(c=>c.Code===m.country))
        const rows=read(base+'/'+file)
        assert.equal(rows.length,m.count)
        assert.deepEqual(m.selected,report.selected)
        const raw='raw/'+m.id+'/'
        for(const key of ['countries','Indicator',...m.selected.map(s=>m.country+'_'+s.code)]){
            const pages=raw+key+'.pages.json'
            assert.ok(names.includes(pages))
            const data=read(base+'/'+pages).flatMap(page=>{
                assert.ok(names.includes(raw+page.file)&&Number.isFinite(Date.parse(page.at)))
                return read(base+'/'+raw+page.file).value
            })
            if(key==='countries'||key==='Indicator') assert.deepEqual(data,key==='countries'?countries:indicators)
            else {
                const code=key.slice(4)
                assert.ok(indicators.some(i=>i.IndicatorCode===code))
                const subset=rows.filter(r=>r.code===code)
                assert.equal(data.length,subset.length)
                assert.equal(subset.length,m.selected.find(s=>s.code===code).count)
                subset.forEach((r,i)=>{
                    assert.equal(r.id,data[i].Id)
                    assert.equal(r.year,data[i].TimeDim)
                    assert.equal(r.value,data[i].NumericValue??null)
                })
            }
        }
        for(const r of rows) assert.ok(r.country===m.country&&m.selected.some(s=>s.code===r.code)&&Number.isInteger(r.year)&&
            (r.value===null||Number.isFinite(r.value))&&Object.hasOwn(r,'unit')&&r.source.startsWith('https://ghoapi.azureedge.net/api/'))
    }else if(name==='merck'){
        assert.deepEqual(m.documents,report.documents)
        assert.equal(m.documents.length,m.quality.count)
        for(const doc of m.documents){
            assert.equal(doc.sha256,m.files.find(f=>f.file===doc.file)?.sha256)
            if(doc.importStatus==='ready') assert.ok(doc.permission==='authorized'&&doc.pageCount>0&&doc.searchable.length===doc.pageCount&&!doc.duplicateOf)
        }
        assert.ok(disk.filter(f=>/\.pdf$/i.test(f)).every(f=>m.documents.some(d=>d.file===f)))
    }else{
        assert.ok(disk.filter(f=>f.startsWith('original/')).every(f=>names.includes(f)))
        assert.equal(report.length,names.filter(f=>/\.csv(\.gz)?$/i.test(f)).length)
        if(report.length) assert.ok(names.includes('processed/'+m.id+'.sqlite'))
        for(const f of names.filter(f=>f.endsWith('.sqlite')&&!f.startsWith('original/'))){
            const db=new DatabaseSync(base+'/'+f,{readOnly:true})
            try{
                assert.equal(db.prepare('PRAGMA quick_check').get().quick_check,'ok')
                if(f.startsWith('processed/')) for(const q of report){
                    assert.ok(names.includes(q.file)&&q.columns.length&&q.kept<=q.rows)
                    if(Object.hasOwn(schemas,q.table)) assert.deepEqual(q.absent,schemas[q.table].split(' ').filter(k=>!q.columns.includes(k)))
                    if(Object.hasOwn(schemas,q.table)&&!q.absent.length){
                        assert.deepEqual(db.prepare('PRAGMA table_info('+q.table+')').all().map(c=>c.name),schemas[q.table].split(' '))
                        assert.equal(db.prepare('SELECT COUNT(*) AS n FROM '+q.table).get().n,q.kept)
                    }
                }
            }finally{db.close()}
        }
    }
    return {name,status:m.status,bytes:m.files.reduce((s,f)=>s+f.bytes,0),files:m.files.length,quality:m.quality,id:m.id}
}
