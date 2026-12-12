import SkinSwitch from '../components/common/SkinSwitch'
import OfflineReadiness from '../components/common/OfflineReadiness'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import KnowledgeSetup from '../components/common/KnowledgeSetup'
import ModelDiagnostic from '../components/common/ModelDiagnostic'
import { FiBookOpen, FiCpu, FiDatabase, FiDownload } from 'react-icons/fi'
import { useWorkspace } from '../contexts/Workspace'
import { useOffline } from '../contexts/offlineContext'
import { useModels } from '../contexts/modelContext'

function formatSize(bytes, language, unknown) {
    if (!Number.isFinite(bytes)) return unknown
    const gb = bytes >= 1e9
    return new Intl.NumberFormat(language, {
        style: 'unit', unit: gb ? 'gigabyte' : 'megabyte', maximumFractionDigits: gb ? 2 : 1,
    }).format(bytes / (gb ? 1e9 : 1e6))
}

export default function Resources() {
    const { t, language } = useWorkspace()
    const { online, shell, installable, install, updateAvailable, applyUpdate, recheckShell } = useOffline()
    const { resources, cached, device, storage, jobs, busy, download, installVision, remove, cancel, refresh,
        languageNeedsVerification, verifyLanguage, gpuReady, gpuStatus, embeddingBytes, embeddingReady, embeddingStatus } = useModels()
    const { hash, key } = useLocation()
    const modelFile = useRef(null)
    const stopInstall = useRef(false)
    const [installing, setInstalling] = useState(false)
    const [confirming, setConfirming] = useState(false)
    const size = (bytes) => formatSize(bytes, language, t.unknownStorage)
    const recommended = resources.filter(({ id }) => cached[id] === false && device[id] &&
        (id === 'embedding' || (id === 'language' && device.embedding && !languageNeedsVerification)))
    const total = recommended.reduce((sum, { id, bytes }) => sum + (id === 'embedding' ? embeddingBytes ?? bytes : bytes), 0)
    const enoughStorage = storage.available === null || storage.available >= total
    const installDisabled = !online || busy || installing || !enoughStorage
    const downloadSize = size(total >= 1e9 ? Math.ceil(total / 1e7) * 1e7 : Math.ceil(total / 1e5) * 1e5)

    async function installRecommended() {
        if (!confirming || installDisabled || !recommended.length) return
        setConfirming(false)
        stopInstall.current = false
        setInstalling(true)
        try {
            for (const { id } of recommended) {
                if (stopInstall.current || !await download(id)) break
            }
        } finally {
            setInstalling(false)
        }
    }

    function cancelInstall() {
        stopInstall.current = true
        cancel()
    }

    useEffect(() => {
        if (!['#models', '#medical-book', '#language-model', '#skin-model'].includes(hash)) return
        const target = document.getElementById(hash.slice(1))
        target?.scrollIntoView({ block: 'start' })
        target?.focus({ preventScroll: true })
    }, [hash, key])

    return <section className="page resources">
        <div className="hero-mark"><FiBookOpen /></div>
        <h1>{t.resources}</h1>
        <p>{t.offlineIntro}</p>
        <section className="settings-card" id="models" tabIndex={-1}>
            <h2><FiCpu />{t.compatInstall}</h2>
            <p role="status">{device.embedding === undefined ? t.phaseChecking : !device.embedding ? t.setupUnsupported
                : device.language ? t.compatGpuCandidate : t.compatRetrievalCandidate}</p>
            {recommended.length > 0 && <p>{t.compatConfirm
                .replace('{models}', recommended.map(({ id }) => t['resource_' + id]).join(', '))
                .replace('{size}', downloadSize)}</p>}
            <div className="resource-actions">
                {recommended.length > 0 && (confirming ? <>
                    <button className="new-chat" disabled={installDisabled} onClick={installRecommended}>{t.compatConfirmAction}</button>
                    <button className="secondary" onClick={() => setConfirming(false)}>{t.cancel}</button>
                </> : <button className="new-chat" disabled={installDisabled} onClick={() => setConfirming(true)}><FiDownload />{t.compatInstall}</button>)}
                {installing && <button className="secondary" onClick={cancelInstall}>{t.cancel}</button>}
                {languageNeedsVerification && device.language &&
                    <button className="secondary" disabled={busy || installing} onClick={verifyLanguage}>{t.setupVerifyCache}</button>}
            </div>
            {recommended.length > 0 && !enoughStorage && <p role="alert">{t.lowStorage}</p>}
            {!online && recommended.length > 0 && <p>{t.offlineDownload}</p>}
            {updateAvailable && <button className="secondary" onClick={applyUpdate} disabled={busy || installing}>{t.updateApp}</button>}
        </section>
        <article className="resource-card" id="medical-book" tabIndex={-1}>
            <h2><FiBookOpen />{t.resource_knowledge}</h2>
            <KnowledgeSetup />
        </article>
        <OfflineReadiness />
        <details className="resource-storage settings-card">
            <summary>{t.compatAdvanced}</summary>
            <h2><FiDatabase />{t.browserStorage}</h2>
            <dl>
                <div><dt>{t.usedStorage}</dt><dd>{size(storage.usage)}</dd></div>
                <div><dt>{t.availableStorage}</dt><dd>{size(storage.available)}</dd></div>
            </dl>
            <p role="status">{t['shell_' + shell]}</p>
            <p>{t.setupOrigin} <code>{window.location.origin}</code></p>
            <p>{t.setupCacheHelp}</p>
            <p>{t.compatCpuReview}</p>
            <p>{t.compatDeviceHints.replace('{cores}', navigator.hardwareConcurrency ?? '—').replace('{memory}', navigator.deviceMemory ?? '—')}</p>
            <div className="resource-actions">
                {installable && <button className="secondary" onClick={install}>{t.installApp}</button>}
                <button className="secondary" onClick={() => { refresh(); recheckShell(online) }}>{t.refreshStatus}</button>
            </div>
        </details>
        <div className="resource-grid">
            {resources.map((model) => {
                const { id } = model
                if (id === 'knowledge') return null
                const job = jobs[id]
                const active = job && job.status !== 'failed'
                const anchor = id === 'language' ? 'language-model' : id === 'vision' ? 'skin-model' : undefined
                return <article className="resource-card" id={anchor} tabIndex={anchor ? -1 : undefined} key={id}>
                    <h2><FiCpu />{t['resource_' + id]}</h2>
                    <details>
                        <summary>{t.compatAdvanced}</summary>
                        {model.url && <a href={model.url} target="_blank" rel="noreferrer">{model.name}</a>}
                        {model.bytes && <p>{model.format} · {size(model.bytes)} · {model.revision.slice(0, 8)}</p>}
                    </details>
                    <p className="resource-status" role="status">
                        {model.blocked ? t[model.blocked] : cached[id] === undefined ? t.phaseChecking
                            : cached[id] ? t.cachedModel : id === 'language' && languageNeedsVerification ? t.setupCacheUnverified : t.model}
                    </p>
                    {id === 'language' && cached.language && <p role="status">{gpuReady ? t.compatGpuVerified :
                        gpuStatus === 'checking' ? t.ragTesting : gpuStatus === 'failed' ? t.languageUnavailable : t.compatGpuUnverified}</p>}
                    {id === 'embedding' && cached.embedding && <p role="status">{embeddingReady ? t.phaseReady :
                        embeddingStatus === 'failed' ? t.embedFailed : t.ragTesting}</p>}
                    {!model.blocked && <p>{device[id] === undefined ? t.checkingDevice : device[id] ? t.compatible : t.unsupported}</p>}
                    {active && <div className="resource-progress" role="status">
                        <p>{t[job.status]} {job.progress != null && job.status === 'downloading' &&
                            new Intl.NumberFormat(language, { style: 'percent' }).format(job.progress)}</p>
                        {job.status !== 'removing' && <progress max={1} value={job.status === 'downloading' ? job.progress ?? undefined : undefined} aria-label={t[job.status]} />}
                    </div>}
                    {job?.status === 'failed' && <p className="warning" role="alert">{t[job.reason]}</p>}
                    {id === 'vision' && <>
                        <SkinSwitch />
                        <p>{t.skinImportHelp}</p>
                        <input type="file" accept=".onnx" ref={modelFile} hidden onChange={(event) => {
                            const file = event.target.files[0]
                            event.target.value = ''
                            if (file) void installVision(file)
                        }} />
                    </>}
                    {!model.blocked && <div className="resource-actions">
                        {active && job.status !== 'removing' && !installing && <button className="secondary" onClick={cancelInstall}>{t.cancel}</button>}
                        {id === 'vision' && !cached[id] && !active && <button className="secondary" disabled={busy || !device[id]} onClick={() => modelFile.current?.click()}>{t.skinImport}</button>}
                        {id !== 'vision' && cached[id] === false && !active && job?.status === 'failed' &&
                            <button className="secondary" disabled={busy || !online || !device[id]} onClick={() => {
                            if (window.confirm(t.confirmDownload.replace('{size}', size(model.bytes)))) download(id)
                        }}><FiDownload />{t.retry}</button>}
                        {(cached[id] || job?.status === 'failed' || (id === 'language' && languageNeedsVerification)) && !active &&
                            <button className="secondary" disabled={busy} onClick={() => remove(id)}>{t.removeResource}</button>}
                    </div>}
                    {id !== 'vision' && cached[id] && <ModelDiagnostic id={id} disabled={busy || !device[id]} />}
                </article>
            })}
        </div>
    </section>
}




