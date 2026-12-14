import { mkdir, readFile, writeFile, rename } from 'node:fs/promises'
import { createHash, randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const folder=fileURLToPath(new URL('../../data/private-review/',import.meta.url))

// The receiver sees only ciphertext. A digest is also the idempotency key.
export async function receive(packet, directory=folder) {
    if (!/^[A-Za-z0-9+/]{40,64000}={0,2}$/.test(packet) || typeof packet!=='string') throw Error('Invalid packet')
    const id=createHash('sha256').update(packet).digest('hex')
    await mkdir(directory,{recursive:true})
    const path=join(directory,id+'.care')
    const existing=await readFile(path,'utf8').catch(err=>{
        if (err.code!=='ENOENT') throw err
    })
    if (existing!==packet) {
        const temp=join(directory,randomUUID()+'.tmp')
        await writeFile(temp,packet,{flag:'wx',mode:0o600})
        await rename(temp,path)
    }
    return {id}
}

export async function acceptReview(req,reply) {
    if (req.method!=='POST' || !req.headers.origin || req.headers['x-care-local']!=='1' ||
        req.headers['content-type']!=='application/json') return reply(403)
    let body=''
    try {
        for await (const chunk of req) {
            body+=chunk
            if(body.length>65000) return reply(413)
        }
        return reply(200,await receive(JSON.parse(body).packet))
    } catch { return reply(400) }
}
