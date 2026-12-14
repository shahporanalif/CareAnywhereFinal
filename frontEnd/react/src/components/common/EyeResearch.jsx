import { useEffect, useRef, useState } from 'react'
import { researchCopy } from '../../utils/researchCopy.js'
import { runLocalInference } from '../../utils/ai/localLifecycle.js'
import { compareRetina } from '../../utils/ai/skinClient.js'

export default function EyeResearch({ language }) {
    const t = researchCopy[language]
    const [confirmed, setConfirmed] = useState(false)
    const [file, setFile] = useState(null)
    const [result, setResult] = useState('')
    const [busy, setBusy] = useState(false)
    const controller = useRef(null)
    useEffect(() => () => controller.current?.abort(), [])
    async function compare() {
        const { signal } = controller.current = new AbortController()
        setBusy(true)
        setResult('')
        try {
            const { mean, spread } = await runLocalInference(signal, () => compareRetina(file, signal))
            setResult(t.result + ' · ' + mean.toFixed(4) + ' / ' + spread.toFixed(4))
        } catch { setResult(t.failed) }
        finally { setBusy(false) }
    }
    return <section className="settings-card" id="retina" tabIndex={-1}>
        <h2>{t.eye}</h2>
        <p>{t.detail}</p>
        <input type="file" disabled={busy} aria-label={t.eye} accept="image/png,image/jpeg,image/webp"
            onChange={event => { setFile(event.target.files[0]); setResult(''); setConfirmed(false) }} />
        <label><input type="checkbox" disabled={busy || !file} checked={confirmed}
            onChange={e => setConfirmed(e.target.checked)} /> {t.confirm}</label>
        <button className="secondary" disabled={busy || !file || !confirmed} onClick={compare}>{t.run}</button>
        <p role="status">{busy ? t.wait : result}</p>
        <a href="https://huggingface.co/senanurcetin/aptos-retinopathy-grader" target="_blank" rel="noreferrer">APTOS · EfficientNet-B0 · MIT</a>
    </section>
}
