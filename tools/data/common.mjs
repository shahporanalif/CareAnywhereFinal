import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
export const root=fileURLToPath(new URL('../../data/',import.meta.url))
export const dir=name=>fs.mkdirSync(name,{recursive:true})
export function write(file,data) {
    dir(path.dirname(file))
    fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
}
export const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
export function list(base) {
    return fs.readdirSync(base,{recursive:true,withFileTypes:true}).map(entry=>{
        if(entry.isSymbolicLink()) throw Error('Links prohibited')
        return entry.isFile()?path.relative(base,path.join(entry.parentPath,entry.name)).replaceAll('\\','/'):null
    }).filter(Boolean).sort()
}
export async function inventory(base,files) {
    const result=[]
    for(const file of files){
        const hash=createHash('sha256')
        for await(const chunk of fs.createReadStream(path.join(base,file))) hash.update(chunk)
        result.push({file,bytes:fs.statSync(path.join(base,file)).size,sha256:hash.digest('hex')})
    }
    return result
}
export const stamp=()=>new Date().toISOString().replaceAll(':','-')
export function publish(base,manifest) {
    const name=base+'/manifest.json'
    write(name+'.new',manifest)
    fs.renameSync(name+'.new',name)
}
export const source=name=>path.join(root,'sources',name)
