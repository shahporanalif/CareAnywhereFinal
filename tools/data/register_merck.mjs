import { readFile,writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { merck } from './merck.mjs'

await merck()
const root=new URL('../../data/sources/merck/',import.meta.url)
const {documents}=JSON.parse(await readFile(new URL('manifest.json',root),'utf8'))
const guides=[]
for(const doc of documents) {
    if(doc.permission!=='authorized'||doc.importStatus!=='ready'||doc.duplicateOf) continue
    if(!/^[a-z_]+\/[^/\\]+\.pdf$/i.test(doc.file) || doc.file.includes('%') || /[?#]/.test(doc.file)) throw Error('Invalid file path')
    const pdf=await readFile(new URL(doc.file,root))
    if(createHash('sha256').update(pdf).digest('hex')!==doc.sha256) throw Error('Changed PDF')
    guides.push({
        id:'merck'+doc.sha256.slice(0,16),hash:doc.sha256,file:doc.file,
        pageCount:doc.pageCount,bytes:pdf.length,ranges:[[1,doc.pageCount]],
        title:doc.title.slice(0,160),publisher:'Merck Manuals',license:'Authorized local copy',
        label:{en:'Authorized manual',bn:'অনুমোদিত ম্যানুয়াল'},
    })
}
await writeFile(new URL('../../frontEnd/react/src/utils/authorizedGuides.json',import.meta.url),JSON.stringify(guides,null,4))
console.log('Authorized Merck editions',guides.length)
