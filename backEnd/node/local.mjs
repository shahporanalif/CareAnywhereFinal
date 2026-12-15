import { acceptReview } from './review.mjs'
import { buildIndex, encoder } from './indexer.mjs'
import { warmQwen, qwenStatus } from './qwen.mjs'
import { search } from './search.mjs'
import { careMatches } from '../../frontEnd/react/src/utils/ai/careSections.js'
import { referenceTopic } from '../../frontEnd/react/src/utils/ai/referenceTopics.js'

let current, ready, busy=false, failed=false
export function start() {
    warmQwen()
    if (!current) current=encoder().then(async engine=>{
        const records=await buildIndex(engine)
        const documents = [...new Set(records.map(r=>r.documentHash))]
        ready={engine,records,documents}
        return ready
    }).catch(()=>{failed=true;console.error('Unable to prepare local WHO search');return null})
    return current
}
const local = new Set(['::1','127.0.0.1','::ffff:127.0.0.1'])
export async function handle(req,res) {
    res.setHeader('Content-Type','application/json')
    res.setHeader('Cache-Control','no-store')
    const reply=(status,data={})=>{
        if(!res.destroyed) res.writeHead(status).end(JSON.stringify(data))
    }
    const host=req.headers.host
    if (!local.has(req.socket.remoteAddress) || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
        (req.headers.origin && !['http://'+host,'https://'+host].includes(req.headers.origin)) ||
        (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin')) return reply(403)
    if (req.url==='/api/local/review') return acceptReview(req,reply)
    start()
    if (req.method==='GET' && req.url==='/api/local/status')
        return reply(failed ? 503 : 200,{chunks:ready?.records.length??0,qwen:qwenStatus(),documents:ready?.documents ?? []})
    if (req.method!=='POST' || req.url!=='/api/local/answer' || req.headers['content-type']!=='application/json' ||
        !req.headers.origin || req.headers['x-care-local']!=='1') return reply(400)
    if (busy) return reply(429)
    busy=true
    const controller=new AbortController()
    res.once('close',()=>controller.abort())
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(90000)])
    try {
        let body=''
        req.setEncoding('utf8')
        for await (const part of req) {
            body+=part
            if(body.length>6000) return reply(413)
        }
        const {question,language}=JSON.parse(body)
        if(typeof question!=='string'||!question.trim()||question.length>1200||!['bn','en'].includes(language)) return reply(400)
        const db=await current
        if(!db) return reply(503)
        const result=await search(db.engine,db.records,question,language,signal)
        const intakeTopic=question.match(/^Symptom intake: ([^.]+)\./u)?.[1]
        const topic=referenceTopic(intakeTopic ?? question)
        if (topic && !/^\s*Medical_book\.pdf\s*[:：]/iu.test(question))
            result.care=careMatches(db.records,topic)
        reply(200,result)
    } catch { reply(503) }
    finally { busy=false }
}
