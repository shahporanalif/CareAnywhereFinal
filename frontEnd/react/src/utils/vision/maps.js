// Channel-first activation and gradient tensors for the selected target.
export function gradCam(values, gradients, width, height) {
    const n = width * height
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
        !values.length || values.length % n || gradients.length !== values.length ||
        !values.every(Number.isFinite) || !gradients.every(Number.isFinite)) throw new Error('Invalid feature map')
    const map = new Float32Array(n)
    for (let c = 0; c < values.length; c += n) {
        let weight = 0
        for (let i = 0; i < n; i++) weight += gradients[c + i] / n
        for (let i = 0; i < n; i++) map[i] += weight * values[c + i]
    }
    const peak = map.reduce((a, b) => Math.max(a, b), 0)
    if (!Number.isFinite(peak) || !peak) return null
    return map.map(x => Math.max(0, x) / peak)
}

export async function segment(file, model, signal) {
    if (!model?.validated || model.task !== 'skin-segmentation') return null
    const mask = await model.predictMask(file, signal)
    if (!mask.aligned || mask.data.length !== mask.width * mask.height ||
        !mask.data.every(x => x === 0 || x === 1)) return null
    return mask
}
