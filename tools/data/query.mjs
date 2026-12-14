import { source,read } from './common.mjs'
const base=source('who_gho')
const [, ,code,year,id=read(base+'/manifest.json').id]=process.argv
if(!/^[0-9TZ.-]+$/.test(id)||id.includes('..')) throw Error('Invalid snapshot')
for(const row of read(base+'/processed/'+id+'.json')){
    if(row.code===code&&(!year||row.year===Number(year))) console.log(JSON.stringify(row))
}
