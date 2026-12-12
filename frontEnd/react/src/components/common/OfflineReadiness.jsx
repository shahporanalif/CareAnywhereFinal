import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useWorkspace } from '../../contexts/Workspace'
import { useModels } from '../../contexts/modelContext'
import { useOffline } from '../../contexts/offlineContext'
import { fixtureBook, offlineMode } from '../../utils/offline/readiness.js'

export default function OfflineReadiness() {
    const { t, historyReady, databaseReady, experimentalSkin } = useWorkspace()
    const { device, cached, book, knowledge, gpuReady, embeddingReady } = useModels()
    const { shell } = useOffline()
    const [persistent, setPersistent] = useState(null)
    const [waiting, setWaiting] = useState(false)
    const qa = import.meta.env.VITE_CAREANYWHERE_QA === 'true'

    useEffect(() => {
        let active = true
        navigator.storage?.persisted?.().then((value) => { if (active && value) setPersistent(true) }).catch(() => {})
        return () => { active = false }
    }, [])

    async function requestStorage() {
        setWaiting(true)
        try {
            setPersistent(await navigator.storage.persist())
        } catch {
            setPersistent(false)
        } finally {
            setWaiting(false)
        }
    }

    const mode = offlineMode({ embedding: embeddingReady, language: gpuReady, compatible: device.language, knowledge, database: databaseReady })
    const status = (value) => value === undefined ? t.phaseChecking : value ? t.phaseReady : t.phaseUnavailable
    return <section className="settings-card" aria-label={t.phaseSetup}>
        <h2>{t.phaseSetup}</h2>
        <p role="status">{historyReady && cached.embedding !== undefined && knowledge !== undefined ? t[mode] : t.phaseChecking}</p>
        {mode !== 'modeMissing' && experimentalSkin && cached.vision && device.vision && <p>{t.modeExperimental}</p>}
        {qa && fixtureBook(book) && <p className="warning">{t.phaseMedicalBlocked}</p>}
        <p>{t.setupRetrievalHelp}</p>
        <p>{t.setupFullHelp}</p>
        <details>
            <summary>{t.compatAdvanced}</summary>
            <dl>
                <div><dt>{t.phaseDatabase}</dt><dd>{status(historyReady ? databaseReady : undefined)}</dd></div>
                <div><dt>{t.phaseWasm}</dt><dd>{status(typeof WebAssembly === 'object')}</dd></div>
                <div><dt>{t.phaseGpu}</dt><dd>{status(device.language)}</dd></div>
                <div><dt>{t.resource_knowledge}</dt><dd>{status(knowledge)}</dd></div>
            </dl>
            <p>{t['shell_' + shell]}</p>
            <div className="resource-actions">
                {typeof navigator.storage?.persist === 'function' && !persistent
                    ? <button className="secondary" disabled={waiting} onClick={requestStorage}>{t.phasePersist}</button>
                    : <span>{persistent ? t.phasePersisted : t.phasePersistUnsupported}</span>}
                {persistent === false && <span role="status">{t.phasePersistDenied}</span>}
                <Link className="secondary" to="/settings">{t.settings}</Link>
            </div>
            <p>{t.phasePersistNote}</p>
        </details>
    </section>
}
