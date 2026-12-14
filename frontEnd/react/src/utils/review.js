const utf8=new TextEncoder()
async function derive(password,salt) {
    if(password.length<12) throw Error('short')
    const material=await crypto.subtle.importKey('raw',utf8.encode(password),'PBKDF2',false,['deriveKey'])
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,
        {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}

export async function seal(text,password) {
    const salt=crypto.getRandomValues(new Uint8Array(16))
    const iv=crypto.getRandomValues(new Uint8Array(12))
    const bytes=utf8.encode(text)
    if(!text.trim() || bytes.length>45000) throw Error('size')
    const key=await derive(password,salt)
    const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes)
    return btoa(String.fromCharCode(...salt,...iv,...new Uint8Array(ciphertext)))
}

export async function unseal(packet,password) {
    if(packet.length>64004) throw Error('size')
    const b=Uint8Array.from(atob(packet),c=>c.charCodeAt(0))
    const key=await derive(password,b.slice(0,16))
    return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(16,28)},key,b.slice(28)))
}

export async function receipt(packet) {
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',utf8.encode(packet))),b=>b.toString(16).padStart(2,'0')).join('')
}

export async function forward(packet,send) {
    const response=await send('/api/local/review',{method:'POST',credentials:'omit',redirect:'error',
        headers:{'Content-Type':'application/json','X-Care-Local':'1'},signal:AbortSignal.timeout(15000),
        body:JSON.stringify({packet})})
    if(!response.ok || (await response.json()).id!==await receipt(packet)) throw Error('ack')
}

export function caseText(chat) {
    return chat.messages.slice(-8).map(m=>{
        if(m.role==='user') return 'Patient — '+m.text+(m.photoKind?' [photo omitted]':'')
        return 'App — '+(m.blocks??[]).map(b=>b.source?
            '['+b.source.id+'] '+b.source.title+' · PDF '+b.source.page:b.text).filter(Boolean).join('\n')
    }).join('\n\n')
}
