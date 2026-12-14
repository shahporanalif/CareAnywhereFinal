import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'
import { createGunzip } from 'node:zlib'
import { createInterface } from 'node:readline'
import fs from 'node:fs'
import path from 'node:path'
import { dir,source,list,inventory,publish,stamp,write } from './common.mjs'

export const schemas={
    patients:'subject_id gender anchor_age anchor_year dod',
    admissions:'subject_id hadm_id admittime dischtime deathtime admission_type hospital_expire_flag',
    diagnoses_icd:'subject_id hadm_id seq_num icd_code icd_version',
    labevents:'subject_id hadm_id itemid charttime valuenum valueuom flag',
    prescriptions:'subject_id hadm_id starttime stoptime drug dose_val_rx dose_unit_rx route',
    chartevents:'subject_id hadm_id stay_id itemid charttime valuenum valueuom'
}
const vitals=new Set('220045 220179 220180 220181 220050 220051 220052 220210 220277 223761 223762'.split(' '))
const dates=new Set('admittime dischtime deathtime dod charttime starttime stoptime storetime intime outtime'.split(' '))
function valid(key,value){
    if(!value) return !['subject_id','itemid','admittime','icd_code','charttime'].includes(key)
    if(dates.has(key)){
        if(!/^\d{4}-\d\d-\d\d(?:[ T](?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?)?$/.test(value)) return false
        const day=value.slice(0,10)
        return Number.isFinite(Date.parse(day))&&new Date(day).toISOString().startsWith(day)
    }
    if(/^(subject_id|hadm_id|itemid|stay_id|seq_num|icd_version|anchor_age|anchor_year|labevent_id)$/.test(key)) return /^\d+$/.test(value)&&Number.isSafeInteger(+value)
    if(key==='hospital_expire_flag') return /^[01]$/.test(value)
    if(['valuenum','ref_range_lower','ref_range_upper','los'].includes(key)) return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value)&&Number.isFinite(+value)
    return true
}
async function* records(file){
    let input=fs.createReadStream(file)
    if(/\.gz$/i.test(file)){
        const gzip=createGunzip()
        input.on('error',e=>gzip.destroy(e))
        input=input.pipe(gzip)
    }
    const lines=createInterface({input,crlfDelay:Infinity})
    let row=[],field='',quoted=false,closed=false
    for await(const line of lines){
        for(let i=0;i<line.length;i++){
            const c=line[i]
            if(quoted){
                if(c!=='"') field+=c
                else if(line[i+1]==='"'){field+='"';i++}
                else {quoted=false;closed=true}
            }else if(c===','){row.push(field);field='';closed=false}
            else if(closed) throw Error('Invalid CSV quoting')
            else if(c==='"'&&!field) quoted=true
            else if(c==='"') throw Error('Unexpected CSV quote')
            else field+=c
        }
        if(quoted){field+='\n';continue}
        yield [...row,field]
        row=[];field='';closed=false
    }
    if(quoted) throw Error('Unclosed CSV field')
}
function features(db){
    db.exec('PRAGMA temp_store=FILE')
    const has=table=>db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table)
    if(has('admissions')) db.exec(`
        CREATE TABLE mortality AS SELECT subject_id,hadm_id,admission_type,hospital_expire_flag FROM admissions;
        CREATE TABLE length_of_stay AS SELECT subject_id,hadm_id,admission_type,julianday(dischtime)-julianday(admittime) AS days FROM admissions;
        CREATE TABLE readmission AS SELECT subject_id,hadm_id,admission_type,
        julianday(lead(admittime) OVER(PARTITION BY subject_id ORDER BY admittime,hadm_id))-julianday(dischtime) AS days_to_next FROM admissions;
    `)
    if(has('diagnoses_icd')) db.exec(`
        CREATE TABLE sepsis_codes AS SELECT subject_id,hadm_id,icd_version,icd_code FROM diagnoses_icd
        WHERE (icd_version='10' AND substr(icd_code,1,3) IN ('A40','A41')) OR (icd_version='9' AND icd_code LIKE '038%')
    `)
}
export async function mimic(base=source('mimic_iv'),authorized=false,withFeatures=false){
    const id=stamp()
    for(const folder of ['original','processed','reports','research_features']) dir(base+'/'+folder)
    const originals=list(base+'/original').map(f=>'original/'+f)
    const csv=originals.filter(f=>/\.csv(\.gz)?$/i.test(f))
    if(csv.length&&!authorized) throw Error('Authorization required')
    const files=await inventory(base,originals)
    const quality=[]
    const target='processed/'+id+'.sqlite'
    const db=csv.length?new DatabaseSync(base+'/'+target):null
    try{
        for(const file of csv){
            const table=path.basename(file).toLowerCase().split('.')[0]
            const cols=Object.hasOwn(schemas,table)?schemas[table].split(' '):[]
            const report={file,table,rows:0,duplicates:0,invalid:0,kept:0,missing:{},errors:{},columns:[],absent:[]}
            quality.push(report)
            let insert,header,indices
            db.exec('CREATE TABLE seen(digest BLOB PRIMARY KEY) WITHOUT ROWID; BEGIN')
            const unique=db.prepare('INSERT OR IGNORE INTO seen VALUES(?)')
            for await(const fields of records(base+'/'+file)){
                if(!header){
                    header=fields.map(x=>x.trim().toLowerCase())
                    if(new Set(header).size!==header.length||header.some(k=>!/^[a-z][a-z0-9_]*$/.test(k))) throw Error('Invalid header')
                    report.columns=header
                    report.missing=Object.fromEntries(header.map(k=>[k,0]))
                    report.absent=cols.filter(k=>!header.includes(k))
                    if(cols.length&&!report.absent.length){
                        indices=cols.map(k=>header.indexOf(k))
                        db.exec('CREATE TABLE '+table+' ('+cols.map(k=>k+' TEXT').join(',')+')')
                        insert=db.prepare('INSERT INTO '+table+' VALUES('+cols.map(()=>'?').join(',')+')')
                    }
                    continue
                }
                report.rows++
                if(fields.length!==header.length){report.invalid++;continue}
                let bad=false
                for(const [i,k] of header.entries()){
                    if(!fields[i]) report.missing[k]++
                    if(!valid(k,fields[i])||(!fields[i]&&cols.length&&['anchor_age','anchor_year','gender','icd_version','seq_num','stay_id','drug','starttime','hospital_expire_flag'].includes(k))||(k==='hadm_id'&&cols.length&&table!=='labevents'&&!fields[i])){
                        bad=true
                        report.errors[k]=(report.errors[k]??0)+1
                    }
                }
                for(const [start,end] of [['admittime','dischtime'],['starttime','stoptime'],['intime','outtime']]){
                    const a=fields[header.indexOf(start)],b=fields[header.indexOf(end)]
                    if(a&&b&&b<a){
                        report.errors[end+'_before_'+start]=(report.errors[end+'_before_'+start]??0)+1
                        bad=true
                    }
                }
                const digest=createHash('sha256').update(JSON.stringify(fields)).digest()
                const duplicate=!unique.run(digest).changes
                if(duplicate) report.duplicates++
                if(bad) report.invalid++
                if(!insert||duplicate||bad) continue
                if(table==='chartevents'&&!vitals.has(fields[header.indexOf('itemid')])) continue
                insert.run(...indices.map(i=>fields[i]||null))
                report.kept++
            }
            if(!header) throw Error('Empty CSV')
            db.exec('COMMIT; DROP TABLE seen')
        }
        if(db&&withFeatures){
            features(db)
            const output='research_features/'+id+'.sqlite'
            db.prepare('ATTACH DATABASE ? AS research').run(base+'/'+output)
            for(const table of ['mortality','length_of_stay','readmission','sepsis_codes']){
                if(db.prepare("SELECT 1 FROM sqlite_master WHERE name=?").get(table))
                    db.exec('CREATE TABLE research.'+table+' AS SELECT * FROM '+table+'; DROP TABLE '+table)
            }
            db.exec('DETACH DATABASE research')
            files.push(...await inventory(base,[output]))
        }
    }finally{db?.close()}
    if(db) files.push(...await inventory(base,[target]))
    write(base+'/reports/'+id+'.json',quality)
    files.push(...await inventory(base,['reports/'+id+'.json']))
    publish(base,{id,dataset:'mimic_iv',files,quality,status:quality.some(q=>q.kept)?'research only':'pending'})
}
