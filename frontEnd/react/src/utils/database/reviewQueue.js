import { database, localScope } from './localData.js'
import { forward, receipt } from '../review.js'
import { localOrigin } from '../ai/localBackend.js'

const queue=database.syncQueue
let active
export async function enqueue(conversationId,packet) {
    const id=await receipt(packet)
    await database.transaction('rw',database.conversations,queue,async()=>{
        if (!(await database.conversations.get(conversationId))) throw Error('Deleted')
        await queue.put({id,conversationId,packet,scopeId:localScope,status:'review-pending'})
    })
    await flush()
    return id
}
export function flush() {
    if (active || !localOrigin()) return active
    active=(async()=>{
        const entries=await queue.where('[scopeId+status]').equals([localScope,'review-pending']).toArray()
        for(const row of entries) {
            try {
                if (!(await queue.get(row.id))) continue
                await forward(row.packet,fetch)
                await queue.update(row.id,{status:'review-saved'})
            } catch { break }
        }
    })().finally(()=>{active=null})
    return active
}
export function syncReviews() {
    const retry=()=>{ void flush()?.catch(()=>{}) }
    retry()
    window.addEventListener('online',retry)
    const timer=setInterval(retry,30000)
    return ()=>{clearInterval(timer);window.removeEventListener('online',retry)}
}
