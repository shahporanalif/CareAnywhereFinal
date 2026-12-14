import { useEffect, useState } from 'react'
import { liveQuery } from 'dexie'
import { database, localScope } from '../../utils/database/localData.js'
import { enqueue } from '../../utils/database/reviewQueue.js'
import { caseText, seal, unseal } from '../../utils/review.js'
import { localOrigin } from '../../utils/ai/localBackend.js'

const copy={
    en:['Review with a clinician','Review and edit the last eight messages. Photos and GPS are omitted. Show this screen to a clinician or share an encrypted file yourself.','Passphrase · at least 12 characters','Save encrypted file','Queue encrypted copy on this PC','Saved on local server','Waiting for local server','Unable to complete. Check the file and passphrase.','Open encrypted case','Delete pending copy','No clinician is contacted. Server copies remain in data/private-review even after chat deletion. Share the passphrase separately.','Close','Case and review notes','Prepare case'],
    bn:['চিকিৎসকের সঙ্গে পর্যালোচনা','শেষ আটটি বার্তা দেখে সম্পাদনা করুন। ছবি ও অবস্থান বাদ থাকে। চিকিৎসককে স্ক্রিন দেখান বা নিজে এনক্রিপ্ট করা ফাইল দিন।','গোপন বাক্য · অন্তত ১২ অক্ষর','এনক্রিপ্ট করা ফাইল নিন','এই পিসিতে এনক্রিপ্ট করে রাখুন','লোকাল সার্ভারে রাখা হয়েছে','লোকাল সার্ভারের অপেক্ষায়','ফাইল ও গোপন বাক্য পরীক্ষা করুন।','এনক্রিপ্ট করা কেস খুলুন','অপেক্ষমাণ কপি মুছুন','চিকিৎসককে স্বয়ংক্রিয়ভাবে পাঠানো হয় না। চ্যাট মুছলেও সার্ভারের কপি data/private-review ফোল্ডারে থাকবে। গোপন বাক্য আলাদাভাবে জানান।','বন্ধ করুন','কেস ও পর্যালোচনার নোট','কেস তৈরি করুন'],
}

export default function Review({chat,language}) {
    const t=copy[language]
    const [rows,setRows]=useState([])
    const [text,setText]=useState('')
    const [password,setPassword]=useState('')
    const [error,setError]=useState(false)
    const [busy,setBusy]=useState(false)
    const id=chat?.id
    useEffect(()=>{
        if(!id) return
        const sub=liveQuery(()=>database.syncQueue.where('scopeId').equals(localScope)
            .filter(row=>row.conversationId===id && row.status?.startsWith('review-')).toArray())
            .subscribe({next:setRows,error:()=>setError(true)})
        return ()=>sub.unsubscribe()
    },[id])
    async function act(task) {
        setBusy(true)
        setError(false)
        try {await task()} catch {setError(true)} finally {setBusy(false)}
    }
    function download(packet) {
        const link=document.createElement('a')
        link.href=URL.createObjectURL(new Blob([packet],{type:'application/octet-stream'}))
        link.download='review.care'
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),10000)
    }
    const disabled=busy || password.length<12
    return <details onToggle={e=>{if (!e.currentTarget.open){setPassword('');setText('')}}}>
        <summary>{t[0]}</summary>
        <p>{t[1]}</p>
        {chat && <button className="secondary" disabled={busy} onClick={()=>setText(caseText(chat))}>{t[13]}</button>}
        <label>{t[12]}<textarea rows="8" value={text} onChange={e=>setText(e.target.value)} maxLength={12000}/></label>
        <label>{t[2]}<input type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
        <p>{t[10]}</p>
        <div className="care-actions">
            <button className="secondary" disabled={disabled||!text.trim()} onClick={()=>act(async()=>download(await seal(text,password)))}>{t[3]}</button>
            {chat && localOrigin() && <button className="secondary" disabled={disabled||!text.trim()} onClick={()=>act(async()=>{await enqueue(id,await seal(text,password));setPassword('')})}>{t[4]}</button>}
            <label>{t[8]}<input type="file" accept=".care" disabled={disabled} onChange={e=>{
                const file=e.target.files[0]
                e.target.value=''
                if(file) void act(async()=>{
                    if(file.size>64004) throw Error('size')
                    setText(await unseal(await file.text(),password))
                })
            }}/></label>
        </div>
        {rows.map(row=><p key={row.id}>{row.status==='review-saved'?t[5]:t[6]} · {row.id.slice(0,8)}
            <button className="secondary" onClick={()=>download(row.packet)}>{t[3]}</button>
            {row.status==='review-pending' && <button className="secondary" onClick={()=>act(()=>database.syncQueue.delete(row.id))}>{t[9]}</button>}
        </p>)}
        {error && <p role="alert">{t[7]}</p>}
    </details>
}
