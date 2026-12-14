import { dir,source,read,write,list,inventory,publish,stamp } from './common.mjs'
import { extractPdf } from '../../frontEnd/react/src/utils/ai/extractPdf.js'
import fs from 'node:fs'
const categories='cardiology neurology dermatology ophthalmology infectious_diseases respiratory_diseases gastroenterology endocrinology'.split(' ')
export async function merck(base=source('merck')){
    for(const category of categories) dir(base+'/'+category)
    const id=stamp()
    const files=await inventory(base,list(base).filter(f=>categories.includes(f.split('/')[0])))
    const documents=[],seen=new Map()
    for(const file of files.filter(f=>/\.pdf$/i.test(f.file))){
        const name=base+'/'+file.file
        const details=fs.existsSync(name+'.json')?read(name+'.json'):{}
        const doc={...file,name:file.file.split('/').at(-1),category:file.file.split('/')[0],
            title:details.title||file.file,source:details.source||'https://www.merckmanuals.com/professional',
            permission:details.permission==='authorized'&&details.sha256===file.sha256?'authorized':'pending',
            sections:details.sections??[],pageCount:null,duplicateOf:seen.get(file.sha256)??null,importStatus:'hold'}
        documents.push(doc)
        if(!doc.duplicateOf) seen.set(file.sha256,file.file)
        if(doc.permission!=='authorized') continue
        doc.duplicateOf=seen.get('ok:'+file.sha256)??null
        try{
            if(file.bytes>80*1024*1024) throw Error('invalidPdf')
            const pdf=await import('../../frontEnd/react/node_modules/pdfjs-dist/legacy/build/pdf.mjs')
            const bytes=new Uint8Array(fs.readFileSync(name))
            const result=await extractPdf(bytes.slice(),pdf)
            doc.pdfTitle=result.title
            doc.title=details.title||result.title||doc.name
            doc.pageCount=result.pageCount
            doc.searchable=result.pages.map(({page,heading,text})=>({page,heading,characters:text.length}))
            const task=pdf.getDocument({data:bytes,isEvalSupported:false,useWorkerFetch:false})
            try{
                const book=await task.promise
                const outline=async items=>Promise.all((items||[]).map(async item=>{
                    const dest=typeof item.dest==='string'?await book.getDestination(item.dest):item.dest
                    const ref=dest?.[0]
                    const page=ref==null?null:1+(Number.isInteger(ref)?ref:await book.getPageIndex(ref))
                    return {title:item.title,page,sections:await outline(item.items)}
                }))
                doc.chapters=await outline(await book.getOutline())
            }finally{await task.destroy()}
            if(!doc.duplicateOf) seen.set('ok:'+file.sha256,file.file)
            doc.importStatus=doc.duplicateOf?'duplicate':doc.searchable.length===doc.pageCount?'ready':'review partial text'
        }catch(error){
            if(error.code==='ERR_MODULE_NOT_FOUND') throw error
            doc.issue=['unreadablePdf','pdfPageLimit','invalidPdf'].includes(error.message)?error.message:'PDF inspection failed'
        }
    }
    const quality={count:documents.length,ready:documents.filter(d=>d.importStatus==='ready').length,
        duplicates:documents.length-new Set(documents.map(d=>d.sha256)).size,unreadable:documents.filter(d=>d.issue).length}
    write(base+'/reports/'+id+'.json',{documents,quality})
    files.push(...await inventory(base,['reports/'+id+'.json']))
    publish(base,{dataset:'merck',id,documents,quality,files,status:quality.ready?'manual import':'pending'})
}
