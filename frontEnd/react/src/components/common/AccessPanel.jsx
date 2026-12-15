import FacilityMap from './FacilityMap'
import { useState } from 'react'
import { useWorkspace } from '../../contexts/Workspace'
import dataset from '../../utils/bdFacilities.json'
import { measure, nearby, weeklyTrend, mortalityTrend } from '../../utils/access'

const labels={
    en:['Nearby care · Bangladesh','Use my location','Clear GPS','Search facility or district','All facilities','Hospital','Clinic','Pharmacy','Location unavailable. Search by district instead.','Approximate straight-line distances. Listings can be incomplete or outdated. Check before travelling. Your location stays here.','Local access measures','Replies tracked','Offline replies','Urgent alerts','Replies with book citations','This browser only. These counts do not measure health outcomes or additional patients reached.','Weekly trends · research','Choose a local aggregate JSON file after enabling location. No live outbreak feed. Experimental estimates, not official warnings.','Invalid data or no nearby series.','Outdated data. Forecast hidden.','Estimated next week','Previous four-week mean','Mean absolute error','Recent four-week average is rising. Check official updates.','No file selected','Map','Recent four-week mean','Check DGHS dengue updates','Public directory snapshot'],
    bn:['কাছাকাছি সেবা · বাংলাদেশ','অবস্থান ব্যবহার করুন','অবস্থান মুছুন','প্রতিষ্ঠান বা জেলা খুঁজুন','সব প্রতিষ্ঠান','হাসপাতাল','ক্লিনিক','ফার্মেসি','অবস্থান পাওয়া যায়নি। জেলার নাম দিয়ে খুঁজুন।','দূরত্ব সরলরেখায় আনুমানিক। তালিকা অসম্পূর্ণ বা পুরোনো হতে পারে। যাওয়ার আগে যাচাই করুন। অবস্থান ডিভাইসেই থাকে।','এই ডিভাইসে ব্যবহার','গণনা করা উত্তর','অফলাইন উত্তর','জরুরি সতর্কতা','বইয়ের উদ্ধৃতিসহ উত্তর','শুধু এই ব্রাউজারের হিসাব। চিকিৎসার ফল বা নতুন কতজন সেবা পেয়েছেন তা এতে জানা যায় না।','সাপ্তাহিক প্রবণতা · গবেষণা','অবস্থান চালু করে এলাকার মোট সংখ্যার JSON ফাইল দিন। সরাসরি প্রাদুর্ভাবের তথ্য আসে না। এটি পরীক্ষামূলক হিসাব, সরকারি সতর্কতা নয়।','ডেটা ভুল বা কাছাকাছি তথ্য নেই।','ডেটা পুরোনো। পূর্বাভাস দেখানো হচ্ছে না।','আগামী সপ্তাহের অনুমান','আগের চার সপ্তাহের গড়','গড় পরম ত্রুটি','সাম্প্রতিক চার সপ্তাহের গড় বেড়েছে। সরকারি তথ্য যাচাই করুন।','ফাইল বেছে নিন','মানচিত্র','সাম্প্রতিক চার সপ্তাহের গড়','স্বাস্থ্য অধিদপ্তরের ডেঙ্গু তথ্য','তালিকা সংগ্রহের তারিখ'],
}
const types=['','hospital','clinic','pharmacy']

export default function AccessPanel({ initialKind = '' }) {
    const {language,chats}=useWorkspace()
    const t=labels[language]
    const [mortality,setMortality]=useState(null)
    const [focus,setFocus]=useState(null)
    const [point,setPoint]=useState(null)
    const [query,setQuery]=useState('')
    const [kind,setKind]=useState(initialKind)
    const [failure,setFailure]=useState(false)
    const [series,setSeries]=useState(null)
    const [locating,setLocating]=useState(false)
    function locate() {
        setFocus(null)
        setFailure(false)
        if(!navigator.geolocation) return setFailure(true)
        setLocating(true)
        navigator.geolocation.getCurrentPosition(({coords})=>{
            setPoint([coords.latitude,coords.longitude])
            setLocating(false)
        },()=>{setFailure(true);setLocating(false)},{timeout:12000,maximumAge:60000})
    }
    async function read(file) {
        if(!file) return
        try {
            if(file.size>2000000) throw Error()
            setSeries(weeklyTrend(JSON.parse(await file.text()),point))
        } catch {setSeries([])}
    }
    const matches=point||query.trim()?nearby(dataset.facilities,point,kind,query):[]
    const noMatches=language==='bn'?'এই অনুসন্ধানে কোনো তালিকা মেলেনি।':'No matching listings.'
    return <div className="care-tools">
        <h2>{t[0]}</h2>
        <p>{t[9]}</p>
        <div className="care-actions">
            <button className="secondary" disabled={locating} onClick={point?()=>{setSeries(null);setPoint(null);setFocus(null)}:locate}>{locating?'…':point?t[2]:t[1]}</button>
            <input type="search" aria-label={t[3]} placeholder={t[3]} value={query} onChange={e=>{setFocus(null);setQuery(e.target.value)}}/>
            <select aria-label={t[4]} value={kind} onChange={e=>{setFocus(null);setKind(e.target.value)}}>{types.map((v,i)=><option key={v} value={v}>{t[i+4]}</option>)}</select>
        </div>
        <FacilityMap language={language} labels={t} point={point} kind={kind} query={query} focus={focus}/>
        {failure && <p role="alert">{t[8]}</p>}
        {(point||query.trim()) && !matches.length && <p role="status">{noMatches}</p>}
        <ol>{matches.map(({row:[name,type,,,district,id],km})=><li key={id}>
            <strong>{name}</strong> · {t[types.indexOf(type)+4]} · {district} {point && ' · '+km.toFixed(1)+' km'} {' '}
            <button type="button" className="secondary show-place" onClick={()=>setFocus([...matches.find(item=>item.row[5]===id).row])}>{t[25]}</button>
        </li>)}</ol>
        <small>{t[28]} {dataset.date} · <a className="page-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors · ODbL</a> · <a className="page-link" href="https://data.humdata.org/dataset/hotosm_bgd_health_facilities" target="_blank" rel="noreferrer">HOT / HDX</a></small>
        <details><summary>{t[16]}</summary>
            <p>{t[17]}</p>
            <small>{language==='bn'?'প্রথমে পুরোনো সপ্তাহ, শেষে নতুন সপ্তাহ। অন্তত ৮টি ধারাবাহিক সপ্তাহ।':'Use at least eight consecutive weekly totals, oldest first.'}</small>
            <code style={{display:'block',overflowWrap:'anywhere'}}>name, condition, source, lat, lon, radiusKm, weekEnding, weeks[]</code>
            <input type="file" accept=".json" aria-label={t[16]} disabled={!point} onChange={e=>{void read(e.target.files[0]);e.target.value=''}}/>
            {point && series?.length===0 && <p role="status">{t[18]}</p>}
            {point && series?.map((a,i)=><article key={i}>
                <h3>{a.name} · {a.condition}</h3>
                <small>{a.source} · {a.weekEnding}</small>
                {a.stale?<p>{t[19]}</p>:<>
                    <p>{t[21]} {a.previous.toFixed(1)} · {t[26]} {a.expected.toFixed(1)}</p>
                    <p>{t[20]} {a.expected.toFixed(1)} · {t[22]} {a.mae.toFixed(1)}</p>
                    {a.expected>a.previous && <strong>{t[23]}</strong>}
                </>}
            </article>)}
            <p><a className="page-link" href="https://dashboard.dghs.gov.bd/pages/heoc_dengue_v1.php" target="_blank" rel="noreferrer">{t[27]}</a></p>
        </details>
        <details><summary>Human Mortality Database · Deaths_1x1</summary>
            <p>{language==='bn'?'অনুমোদিত ফাইল দিন। শেষ দশটি সম্পূর্ণ বছরের মোট মৃত্যু। এটি মৃত্যুহার বা ব্যক্তিগত ঝুঁকি নয়।':'Use an authorized file. Total deaths for the last ten complete years, without population adjustment. No personal risk estimate.'}</p>
            <input type="file" aria-label="HMD Deaths_1x1" accept=".txt" onChange={async e=>{
                const file=e.target.files[0]
                if(!file) return
                try {
                    if(file.size>5000000) throw Error()
                    setMortality(mortalityTrend(await file.text()))
                } catch {setMortality([])}
            }}/>
            {mortality?.length===0 && <p role="alert">{language==='bn'?'সম্পূর্ণ বছর পাওয়া যায়নি।':'No complete years found.'}</p>}
            {mortality?.map(([year,total])=><p key={year}>{year} · {total.toLocaleString()}</p>)}
        </details>
        <details><summary>{t[10]}</summary>
            {measure(chats).map((n,i)=><p key={i}>{t[11+i]} · <strong>{n}</strong></p>)}
            <small>{t[15]}</small>
        </details>
    </div>
}
