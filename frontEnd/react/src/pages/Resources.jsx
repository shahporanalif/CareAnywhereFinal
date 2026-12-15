import AccessPanel from '../components/common/AccessPanel'
import { FiMapPin } from 'react-icons/fi'
import { Link, useLocation } from 'react-router'
import { FiArrowLeft, FiBarChart2, FiBookOpen, FiExternalLink, FiEye, FiLayers, FiLock } from 'react-icons/fi'
import EyeResearch from '../components/common/EyeResearch'
import HealthStats, { DemoResearch } from '../components/common/HealthStats'
import { useWorkspace } from '../contexts/Workspace'
import { useOffline } from '../contexts/offlineContext'
import { libraryCopy } from '../utils/libraryCopy'
import { useEffect, useState } from 'react'
import { library as guides } from '../utils/library'
import { localOrigin } from '../utils/ai/localBackend'

const sections = ['guides', 'statistics', 'research', 'nearby']
const icons = [FiBookOpen, FiBarChart2, FiLayers, FiMapPin]

export default function Resources() {
    const { language, t } = useWorkspace()
    const { updateAvailable, applyUpdate } = useOffline()
    const [indexed,setIndexed] = useState([])
    useEffect(() => {
        if (!localOrigin()) return
        const controller = new AbortController()
        let timer
        async function check() {
            try {
                const response = await fetch('/api/local/status',{signal:controller.signal,cache:'no-store'})
                if (!response.ok) return
                const status = await response.json()
                if (controller.signal.aborted) return
                if (status.chunks) setIndexed(status.documents ?? [])
                else timer = setTimeout(check,5000)
            } catch { /* Publisher links remain available without local search. */ }
        }
        check()
        return () => { controller.abort(); clearTimeout(timer) }
    },[])
    const { hash, search } = useLocation()
    const hospitalFilter = new URLSearchParams(search).get('facility') === 'hospital'
    const copy = libraryCopy[language]
    const selected = hash === '#retina' ? 'research' : sections.find(name => hash === '#' + name) ?? 'guides'
    return <section className="page resources library">
        <Link className="library-back" to="/"><FiArrowLeft />{copy.home}</Link>
        <h1>{copy.title}</h1>
        <p>{copy.intro}</p>
        <nav aria-label={copy.title} className="library-tabs">
            {sections.map((name,i) => {
                const Icon = icons[i]
                return <Link key={name} to={'#'+name} aria-current={name === selected ? 'page' : undefined}>
                    <Icon />{copy.tabs[i]}
                </Link>
            })}
        </nav>
        {selected === 'nearby' && <AccessPanel key={String(hospitalFilter)} initialKind={hospitalFilter ? 'hospital' : ''} />}
        {selected === 'guides' && <>
            <div className="guide-list">
                {guides.map((guide,i) => {
                    const available = indexed.includes(guide.hash)
                    if (guide.ranges && !available) return null
                    const link = guide.url ?? (guide.isbn && 'https://www.who.int/publications/i/item/'+guide.isbn)
                    const Card = link ? 'a' : 'div'
                    return <Card key={guide.isbn ?? guide.id} className="guide"
                     {...(link ? {href:link,target:'_blank',rel:'noreferrer'} : {})}>
                    <span className="suggestion-icon">{i === 1 ? <FiEye /> : <FiBookOpen />}</span>
                    <span><strong>{guide.label?.[language] ?? copy.books[i]}</strong><span lang="en">{guide.title}</span>
                        <small>{guide.publisher ?? 'WHO'} · PDF {copy.pages} {guide.ranges ? guide.ranges.map(pair => pair.join('–')).join(', ') : '1–'+guide.pageCount} · {guide.license ?? 'CC BY-NC-SA 3.0 IGO'}</small></span>
                    {link && <FiExternalLink />}
                </Card>})}
            </div>
            <p>{copy.sourceNote}</p>
            <p className="library-privacy"><FiLock />{copy.privacy}</p>
        </>}
        {selected === 'statistics' && <HealthStats language={language} />}
        {selected === 'research' && <>
            <p>{copy.warning}</p>
            <DemoResearch language={language} />
            {import.meta.env.VITE_ENABLE_EXPERIMENTAL_SKIN === 'true' &&
                <details className="settings-card" key={hash} open={hash === '#retina'}>
                    <summary>{copy.eye}</summary>
                    <EyeResearch language={language} />
                </details>}
        </>}
        {updateAvailable && <button className="secondary" onClick={applyUpdate}>{t.updateApp}</button>}
    </section>
}
