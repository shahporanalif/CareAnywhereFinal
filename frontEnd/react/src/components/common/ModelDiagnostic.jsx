import { useEffect, useRef, useState } from 'react'
import { useWorkspace } from '../../contexts/Workspace'
import { useModels } from '../../contexts/modelContext'

export default function ModelDiagnostic({ id, disabled }) {
    const { t } = useWorkspace()
    const { verifyModel, gpuStatus, embeddingStatus } = useModels()
    const [result, setResult] = useState('')
    const [running, setRunning] = useState(false)
    const active = useRef(null)
    useEffect(() => () => active.current?.abort(), [])

    async function test() {
        const controller = new AbortController()
        active.current = controller
        setRunning(true)
        setResult(t.ragTesting)
        try {
            const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(90000)])
            const metrics = await verifyModel(id, signal)
            setResult(id === 'embedding'
                ? t.ragE5Passed.replace('{ms}', Math.round(metrics.ms)).replace('{size}', metrics.dimensions)
                : t.ragQwenPassed.replace('{init}', Math.round(metrics.initMs)).replace('{ms}', Math.round(metrics.ms)).replace('{tokens}', metrics.tokens))
        } catch (error) {
            setResult(controller.signal.aborted ? t.cancelled : ((t[error.message] ?? t.languageUnavailable) + (error.detail ? ' ' + error.detail : '')))
        } finally {
            active.current = null
            setRunning(false)
        }
    }

    return <>
        <div className="resource-actions">
            <button className="secondary" disabled={disabled || running ||
                (id === 'embedding' ? embeddingStatus : gpuStatus) === 'checking'} onClick={test}>{t.ragTestModel}</button>
            {running && <button className="secondary" onClick={() => active.current?.abort()}>{t.cancel}</button>}
        </div>
        {result && <p role="status">{result}</p>}
    </>
}

