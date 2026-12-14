import { fetchPages } from './download.mjs'
import fs from 'node:fs'
const id=new Date().toISOString().replaceAll(':','-')
console.log(id)
const raw='data/sources/who_gho/raw/'+id
fs.mkdirSync(raw,{recursive:true})
await Promise.all([fetchPages('Indicator',raw+'/Indicator'),fetchPages('DIMENSION/COUNTRY/DimensionValues',raw+'/countries')])
