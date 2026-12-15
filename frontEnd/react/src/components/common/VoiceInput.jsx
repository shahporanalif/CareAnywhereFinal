import { useEffect, useRef, useState } from 'react'
import { FiMic } from 'react-icons/fi'
import manifest from '../../utils/whisper.json'

const labels = {
    en:['Speak · first use 80 MB','Speak','Stop','Working…','Voice unavailable. Check microphone access, storage and local server.','Check the text before sending. Speech recognition can miss words.','Speech language','Microphone blocked. Allow microphone access for this site.','No microphone found.','No speech detected. Try speaking closer to the mic.','Transcribing locally…','Allow microphone access…','Microphone busy. Close other recording apps.','Bangla speech was not recognized. Try speaking again or change the speech language.'],
    bn:['বলুন · প্রথমবার ৮০ MB','বলুন','থামুন','কাজ চলছে…','ভয়েস চালু হয়নি। মাইক, স্টোরেজ ও লোকাল সার্ভার দেখুন।','পাঠানোর আগে লেখাটি দেখে নিন। কথার কিছু অংশ ভুল আসতে পারে।','কথার ভাষা','মাইক্রোফোনের অনুমতি দিন।','মাইক্রোফোন পাওয়া যায়নি।','কথা শোনা যায়নি। মাইকের কাছে আবার বলুন।','ডিভাইসে লেখা তৈরি হচ্ছে…','মাইক্রোফোনের অনুমতি দিন…','মাইক ব্যবহৃত হচ্ছে। অন্য রেকর্ডিং অ্যাপ বন্ধ করুন।','বাংলা কথা শনাক্ত করা যায়নি। আবার বলুন অথবা কথার ভাষা বদলান।'],
}

export default function VoiceInput({language,setDraft,disabled}) {
    const t=labels[language]
    const [lang,setLang]=useState('bn')
    const [phase,setPhase]=useState('init')
    const [note,setNote]=useState(null)
    const session=useRef(null)
    useEffect(()=>{
        let active=true
        const profile = lang === 'bn' ? manifest.bengali : manifest
        const name = 'care-voice-' + profile.revision
        async function check() {
            try {
                const cache=await caches.open(name)
                const entries=await cache.keys()
                if (active && !session.current) setPhase(entries.length===profile.files.length?'ready':'init')
            } catch { if(active) setNote(4) }
        }
        check()
        return ()=>{active=false; release()}
    },[lang])
    function release() {
        const current=session.current
        session.current=null
        clearTimeout(current?.timer)
        current?.worker?.terminate()
        current?.stream?.getTracks().forEach(track=>track.stop())
    }
    function fail(code=4) {
        release()
        setPhase('init')
        setNote(typeof code==='number'?code:4)
    }
    function run(current,audio) {
        const worker=new Worker(new URL('../../utils/workers/voice.worker.js',import.meta.url),{type:'module'})
        current.worker=worker
        current.timer=setTimeout(fail,180000)
        worker.onerror=fail
        worker.onmessage=({data})=>{
            if (session.current!==current) return
            if (data.failed) return fail()
            if (!data.text) return fail(9)
            if (data.language==='bn' && !/\p{Script=Bengali}/u.test(data.text)) {
                release()
                setPhase('ready')
                setNote(13)
                return
            }
            if (data.text) {
                setDraft(value=>[value,data.text].filter(Boolean).join(' '))
                setNote(5)
            }
            release()
            setPhase('ready')
        }
        worker.postMessage({audio,language:lang},audio?[audio.buffer]:[])
    }
    async function start() {
        if (phase==='record') {
            if(session.current?.recorder?.state==='recording') session.current.recorder.stop()
            return
        }
        if (session.current) return
        const current={}
        session.current=current
        setPhase('busy')
        setNote(11)
        try {
            if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return fail(8)
            const stream=await navigator.mediaDevices.getUserMedia({audio:true})
            if (session.current!==current) return stream.getTracks().forEach(track=>track.stop())
            current.stream=stream
            const recorder=new MediaRecorder(stream)
            current.recorder=recorder
            const chunks=[]
            recorder.ondataavailable=e=>chunks.push(e.data)
            recorder.onerror=fail
            recorder.onstop=async()=>{
                if (session.current!==current) return
                clearTimeout(current.timer)
                stream.getTracks().forEach(track=>track.stop())
                setPhase('busy')
                setNote(10)
                try {
                    const decoder=new OfflineAudioContext(1,16000,16000)
                    const pcm=await decoder.decodeAudioData(await new Blob(chunks).arrayBuffer())
                    const audio=pcm.getChannelData(0).slice(0,320000)
                    if (session.current!==current) return
                    if (!audio.some(v=>Math.abs(v)>.012)) {release();setPhase('ready');setNote(9);return}
                    run(current,audio)
                } catch { if(session.current===current) fail() }
            }
            setNote(null)
            recorder.start()
            setPhase('record')
            current.timer=setTimeout(()=>{if(recorder.state==='recording') recorder.stop()},20000)
        } catch (err) {
            if(session.current===current) fail(({NotAllowedError:7,NotFoundError:8,NotReadableError:12})[err.name]??4)
        }
    }
    return <>
        <select aria-label={t[6]} value={lang} disabled={phase==='record'||phase==='busy'} onChange={e=>setLang(e.target.value)}>
            <option value="auto">{language==='bn'?'স্বয়ংক্রিয় (বাংলা / English)':'Auto (Bangla / English)'}</option>
            <option value="bn">বাংলা</option><option value="en">English</option>
        </select>
        <button type="button" className="secondary" disabled={phase==='busy'||(disabled&&phase!=='record')} aria-pressed={phase==='record'} onClick={start}>
            <FiMic/> {phase==='init' && lang==='bn'
                ? (language==='bn'?'বলুন · প্রথমবার ২৯২ MB':'Speak · first use 292 MB')
                : t[{init:0,ready:1,record:2,busy:3}[phase]]}
        </button>
        {note && <small role="status">{t[note]}</small>}
    </>
}
