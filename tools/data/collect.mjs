import { source,read } from './common.mjs'
import { fetchPages } from './download.mjs'
const [, ,id,country='BGD']=process.argv
if(!/^[0-9TZ.-]+$/.test(id)||id.includes('..')||!/^[A-Z]{3}$/.test(country)) throw Error('Invalid arguments')
const base=source('who_gho')+'/raw/'+id+'/'
const catalog=name=>read(base+name+'.pages.json').flatMap(page=>read(base+page.file).value)
const codes=new Set(catalog('Indicator').map(row=>row.IndicatorCode))
if(!catalog('countries').some(row=>row.Code===country)) throw Error('Unknown country')
import fs from 'node:fs'
export const targets=['MALARIA_EST_INCIDENCE','MALARIA_EST_DEATHS','SA_0000001444','SA_0000001425','SDGMALARIA','MDG_0000000020','NCD_DIABETES_PREVALENCE_AGESTD','WHS2_161','NCDMORT3070','WHOSIS_000001','MDG_0000000026','MDG_0000000007']
const pending=targets.filter(code=>codes.has(code)&&!fs.existsSync(base+country+"_"+code+".pages.json"))
async function download(){
    while(pending.length){
        const code=pending.shift()
        try {
            await fetchPages(code+'?$filter=SpatialDim%20eq%20%27'+country+'%27',base+country+'_'+code)
            console.log(code,'downloaded')
        } catch {
            console.error(code,'failed')
            process.exitCode=1
        }
    }
}
await Promise.all([download(),download(),download()])
