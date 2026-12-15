import { access, readFile, writeFile, mkdir, rename } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { Tokenizer } from '@huggingface/tokenizers'
import ort from 'onnxruntime-node'
import { openGuides, personal, titleFor } from "../../frontEnd/react/src/utils/library.js"
import { selectedPages } from "./selectedPages.mjs"
import authorized from '../../frontEnd/react/src/utils/authorizedGuides.json' with {type:'json'}
import who from '../../frontEnd/react/src/utils/whoGuides.json' with {type:'json'}
import files from '../../frontEnd/react/src/utils/ai/triManifest.json' with {type:'json'}
import { extractPdf } from '../../frontEnd/react/src/utils/ai/extractPdf.js'
import { pageChunks } from '../../frontEnd/react/src/utils/ai/knowledgeText.js'

export const root = fileURLToPath(new URL('../../',import.meta.url))
export const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const cache = root + 'data/local-search/'

export async function encoder() {
    const assets = {}
    for (const file of files) {
        const bytes = await readFile(root+'frontEnd/react/public/aiModels/tribne/'+file.path)
        if (sha(bytes)!==file.hash) throw Error('Invalid embedding asset')
        assets[file.path] = file.path.endsWith('json') ? JSON.parse(bytes) : bytes
    }
    const tokenizer = new Tokenizer(assets['tokenizer.json'],assets['tokenizer_config.json'])
    const session = await ort.InferenceSession.create(assets['onnx/model_quantized.onnx'],{
        executionProviders:['cpu'],intraOpNumThreads:2,graphOptimizationLevel:'basic',
    })
    const tokenize = text => tokenizer.encode(text).ids
    async function embed(text) {
        const ids = tokenize(text)
        if (ids.length>128) ids.splice(127,ids.length-128)
        const shape=[1,ids.length]
        const outputs = await session.run({
            input_ids:new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),shape),
            attention_mask:new ort.Tensor('int64',new BigInt64Array(ids.length).fill(1n),shape),
        })
        const states=outputs.last_hidden_state.data
        if (states.length!==384*ids.length) throw Error('Unexpected encoder output')
        const sum = new Float32Array(384)
        for (let i=0;i<states.length;i++) sum[i%384]+=states[i]
        const norm=Math.hypot(...sum)
        if (!(norm>0 && Number.isFinite(norm))) throw Error('Invalid vector')
        return sum.map(x=>x/norm)
    }
    return {embed,tokenize,close:()=>session.release()}
}

export async function buildIndex(engine) {
    await mkdir(cache,{recursive:true})
    const intervention = who.find(guide=>guide.isbn==='9789241549790')
    const records = await collection(engine,who.filter(guide=>guide!==intervention),'who_guidelines')
    if (intervention) records.push(...await collection(engine,[intervention],'who_guidelines'))
    for (const [group,folder] of [[openGuides,'open_guides'],[[personal],'private_guides']]) {
        try {
            for (const guide of group) await access(root+'data/sources/'+folder+'/'+guide.file)
            records.push(...await collection(engine,group,folder))
        } catch (error) {
            if (error.code !== 'ENOENT') throw error
            console.warn('Optional collection missing:',folder)
        }
    }
    for (const guide of authorized) {
        if (!/^[a-z_]+\/[^/\\]+\.pdf$/i.test(guide.file)) continue
        const file=root+'data/sources/merck/'+guide.file
        try {
            const rights=JSON.parse(await readFile(file+'.json','utf8'))
            if (rights.permission!=='authorized'||rights.sha256!==guide.hash||sha(await readFile(file))!==guide.hash) continue
            records.push(...await collection(engine,[guide],'merck'))
        } catch { console.warn('Authorized reference unavailable:',guide.id) }
    }
    return records
}

async function collection(engine,guides,folder) {
    const key = sha(JSON.stringify([guides,files,ort.env.versions.node,'v1-120-24']))
    const filename=cache+key+'.json'
    try {
        const saved=JSON.parse(await readFile(filename,'utf8'))
        if (saved.key===key && saved.records.length && sha(JSON.stringify(saved.records))===saved.checksum &&
            saved.records.every(r=>guides.some(g=>g.hash===r.documentHash)&&r.vector.length===384))
            return saved.records.map(r=>({...r,vector:Float32Array.from(r.vector)}))
    } catch { /* A missing or interrupted cache is rebuilt from the pinned PDFs. */ }
    const pdf=await import('../../frontEnd/react/node_modules/pdfjs-dist/legacy/build/pdf.mjs')
    const records=[]
    for (const guide of guides) {
        const bytes=await readFile(root+'data/sources/'+folder+'/'+(guide.ranges ? guide.file : guide.file+'.pdf'))
        if (sha(bytes)!==guide.hash) throw Error('Unexpected guide')
        const {pages}=guide.ranges ? await selectedPages(bytes,pdf,guide) : await extractPdf(new Uint8Array(bytes),pdf)
        if (!guide.ranges && pages.length!==guide.searchable) throw Error('Incomplete text extraction')
        for(const page of pages) {
            if (guide === personal && page.page % 100 === 0) console.log('Gale PDF page',page.page,records.length)
            const chunks=pageChunks(page,text=>engine.tokenize(text).length,{tokens:120,overlap:24})
            for(const chunk of chunks) {
                const vector=await engine.embed(chunk.text)
                records.push({...chunk,vector:Array.from(vector),documentHash:guide.hash,
                    title:titleFor(guide),id:[guide.isbn ?? guide.id,page.page,chunk.ordinal].join('-')})
            }
        }
        console.log('Indexed',guide.isbn ?? guide.id,pages.length,records.length)
    }
    const tmp=filename+'.'+process.pid+'.tmp'
    await writeFile(tmp,JSON.stringify({key,checksum:sha(JSON.stringify(records)),records}))
    await rename(tmp,filename)
    return records
}


