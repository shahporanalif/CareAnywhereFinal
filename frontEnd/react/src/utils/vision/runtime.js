export async function runProvider(run, gpu, preferWasm, memory) {
    if (memory > 0 && memory <= 2) throw new Error('visionMemory')
    if (!preferWasm && gpu) {
        try {
            if (await gpu.requestAdapter()) return await run('webgpu')
        } catch {
            return { ...await run('wasm'), gpuFallback: true }
        }
    }
    return run('wasm')
}

export function routePhoto(kind, models = {}) {
    if (kind === 'skin') return 'skin'
    if (kind !== 'external' && kind !== 'fundus') return 'unsupported'
    return models[kind]?.verified === true && models[kind].kind === kind ? kind : 'unavailable'
}

// Separate ports for externally verified, locally installed eye artifacts.
export async function screenEye(kind, file, models, signal) {
    if (!['external', 'fundus'].includes(kind)) throw new Error('unsupported')
    const model = models?.[kind]
    if (routePhoto(kind, models) !== kind) return { status: 'unavailable' }
    signal.throwIfAborted()
    try {
        const check = await model.inspect(file, signal)
        if (check.kind !== kind || check.visible !== true || check.quality !== true) return { status: 'unsuitable' }
        signal.throwIfAborted()
        const result = await model.infer(file, signal)
        if (result.outside !== false || result.uncertain !== false) return { status: 'abstain' }
        return { status: 'research', result }
    } finally {
        await model.release()
    }
}
