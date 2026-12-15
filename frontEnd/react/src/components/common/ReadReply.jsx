import { useEffect, useRef, useState } from 'react'
import { FiSquare, FiVolume2 } from 'react-icons/fi'
import { localizeCareText } from '../../utils/ai/immediateCare.js'

const labels = {
    bn: ['উত্তর শুনুন','থামান','এই ডিভাইসে উত্তরটির ভাষার অফলাইন ভয়েস পাওয়া যায়নি।','উত্তর পড়ে শোনানো যায়নি।'],
    en: ['Listen to reply','Stop reading','No offline voice for the reply language is available on this device.','Could not read the reply aloud.'],
}

export default function ReadReply({ message, language }) {
    const utterance = useRef(null)
    const [playing,setPlaying] = useState(false)
    const [status,setStatus] = useState('')
    const [englishAvailable,setEnglishAvailable] = useState(false)
    const t = labels[language] ?? labels.en
    useEffect(() => () => {
        if (!utterance.current) return
        utterance.current.onend = null
        utterance.current.onerror = null
        window.speechSynthesis.cancel()
    },[])

    function toggle(english = false) {
        const synth = window.speechSynthesis
        if (utterance.current) {
            utterance.current = null
            synth.cancel()
            setPlaying(false)
            return
        }

        const blocks = (message.blocks ?? []).flatMap(block => {
            if (!['text','warning','citedText','card'].includes(block.type) || !block.text) return []
            const text = localizeCareText(block.text,language)
            if (language==='bn' && block.type==='citedText' && !/\p{Script=Bengali}/u.test(text)) return []
            return [block.section,text].filter(Boolean)
        })
        const excerpts = (message.blocks ?? []).filter(block=>block.type==='source').map(block=>block.source.text)
        const visible = [message.text,...blocks].filter(Boolean)
        const useExcerpts = english || !visible.length
        const text = (useExcerpts ? excerpts : visible).join('. ')
        const spokenLanguage = useExcerpts ? 'en' : language
        const voices = synth?.getVoices().filter(voice=>voice.localService && voice.lang.split(/[-_]/u)[0].toLowerCase()===spokenLanguage)
        const preferred = spokenLanguage==='bn' ? 'bn-BD' : 'en-US'
        const voice = voices?.find(item=>item.lang===preferred) ?? voices?.[0]
        if (!voice || !window.SpeechSynthesisUtterance) {
            setEnglishAvailable(!english && spokenLanguage==='bn' && excerpts.length>0 &&
                Boolean(synth?.getVoices().some(item=>item.localService && /^en(?:[-_]|$)/iu.test(item.lang))))
            setStatus(t[2])
            return
        }
        setEnglishAvailable(false)
        if (!text) return setStatus(t[3])

        synth.cancel()
        const speech = new SpeechSynthesisUtterance(text)
        speech.lang = voice.lang
        speech.voice = voice
        const finish = error => {
            if (utterance.current!==speech) return
            utterance.current=null
            setPlaying(false)
            if (error && !['interrupted','canceled'].includes(error)) setStatus(t[3])
        }
        speech.onend=()=>finish()
        speech.onerror=event=>finish(event.error)
        utterance.current=speech
        setStatus('')
        setPlaying(true)
        synth.speak(speech)
    }

    return <div>
        <button type="button" className="secondary" onClick={()=>toggle()} aria-pressed={playing}>
            {playing ? <FiSquare aria-hidden="true"/> : <FiVolume2 aria-hidden="true"/>} {t[playing?1:0]}
        </button>
        {englishAvailable && <button type="button" className="secondary" onClick={()=>toggle(true)}>
            {language==='bn'?'ইংরেজি PDF উদ্ধৃতি শুনুন':'Listen to English PDF excerpts'}
        </button>}
        {status && <small role="status">{status}</small>}
    </div>
}
