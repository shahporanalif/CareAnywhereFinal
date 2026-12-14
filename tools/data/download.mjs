import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs'
export const api='https://ghoapi.azureedge.net/api/'
export async function fetchPages(endpoint,base){
    let url=api+endpoint
    const files=[]
    while(url){
        if(!url.startsWith(api)||files.length>=100) throw Error('Unexpected page')
        const {stdout}=await promisify(execFile)('curl',['-q','-fsS','--retry','2','--max-time','65',url],{encoding:'buffer',maxBuffer:64000000})
        const body=JSON.parse(stdout)
        if(!Array.isArray(body.value)) throw Error('Invalid response')
        const file=base+'-'+files.length+'.json'
        fs.writeFileSync(file,stdout,{flag:'wx'})
        files.push({file:file.split('/').at(-1),url,at:new Date().toISOString()})
        url=body['@odata.nextLink']
    }
    fs.writeFileSync(base+'.pages.json',JSON.stringify(files),{flag:'wx'})
}

