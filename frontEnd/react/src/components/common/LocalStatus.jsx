import { useEffect, useState } from 'react'
import { localOrigin, localText } from '../../utils/ai/localBackend.js'

export default function LocalStatus({ language }) {
    const [state,setState]=useState('starting')
    useEffect(()=>{
        if (!localOrigin()) return
        const controller=new AbortController()
        let timer
        async function refresh() {
            let next='offline'
            try {
                const response=await fetch('/api/local/status',{signal:controller.signal,cache:'no-store',redirect:'error'})
                if(response.ok) {
                    const result=await response.json()
                    next=result.chunks ? result.qwen==='loaded' ? 'ready' : 'search' : 'starting'
                }
            } catch { /* The app shell still works when the local server stops. */ }
            if(!controller.signal.aborted) {
                setState(next)
                timer=setTimeout(refresh,next==='ready'?60000:8000)
            }
        }
        refresh()
        return ()=>{clearTimeout(timer);controller.abort()}
    },[])
    return <span role="status">{localText[language][localOrigin()?state:'offline']}</span>
}
