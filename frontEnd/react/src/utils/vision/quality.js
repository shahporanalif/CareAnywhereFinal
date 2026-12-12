export function assessPixels(rgba, size) {
    const count = size * size
    if (!Number.isInteger(size) || size < 2 || rgba.length !== 4 * count) throw new Error('skinInvalid')
    const grey = new Float32Array(count)
    const histogram = new Uint32Array(256)
    for (let i = 0; i < count; i++) {
        const offset = i * 4
        const r = rgba[offset], g = rgba[offset + 1], b = rgba[offset + 2]
        const value = .299 * r + .587 * g + .114 * b
        grey[i] = value
        histogram[Math.round(value)]++
    }
    const percentile = (fraction) => {
        let read = 0
        return histogram.findIndex((value) => (read += value) >= count * fraction)
    }
    const low = percentile(.02)
    const high = percentile(.98)
    if (high < 35 || low > 225 || high - low < 16) throw new Error('skinLighting')
    let detail = 0
    for (let y = 1; y < size - 1; y++) {
        for (let x = 1; x < size - 1; x++) {
            const i = y * size + x
            detail += Math.abs(4 * grey[i] - grey[i - 1] - grey[i + 1] - grey[i - size] - grey[i + size])
        }
    }
    if (size > 2 && detail / ((size - 2) ** 2) < .9) throw new Error('skinBlur')
    return { low, high, detail: detail / Math.max(1, (size - 2) ** 2) }
}
