export const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
const maxBytes = 5 * 1024 * 1024
const maxPixels = 16_000_000

function jpegSize(view) {
    for (let offset = 2; offset + 3 < view.byteLength;) {
        if (view.getUint8(offset++) !== 255) return null
        while (offset < view.byteLength && view.getUint8(offset) === 255) offset++
        const marker = view.getUint8(offset++)
        if (marker === 0xda || marker === 0xd9 || offset + 2 > view.byteLength) break
        const length = view.getUint16(offset)
        if (length < 2 || offset + length > view.byteLength) break
        if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
            return length >= 8 ? [view.getUint16(offset + 5), view.getUint16(offset + 3)] : null
        }
        offset += length
    }
    return null
}

function webpSize(view) {
    if (view.byteLength < 30 || view.getUint32(8) !== 0x57454250) return null
    const type = view.getUint32(12)
    if (type === 0x56503858 && !(view.getUint8(20) & 2)) {
        const dimension = (offset) => 1 + view.getUint16(offset, true) + 65536 * view.getUint8(offset + 2)
        return [dimension(24), dimension(27)]
    }
    if (type === 0x5650384c && view.getUint8(20) === 0x2f) {
        const bits = view.getUint32(21, true)
        return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1]
    }
    if (type === 0x56503820 && (view.getUint32(22) & 0xffffff) === 0x9d012a) {
        return [view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff]
    }
    return null
}

export async function checkedImage(file) {
    if (!imageTypes.includes(file.type) || file.size > maxBytes || file.size < 24) throw new Error('skinInvalid')
    const view = new DataView(await file.arrayBuffer())
    let dimensions
    if (file.type === 'image/png' && view.getUint32(0) === 0x89504e47 &&
        view.getUint32(4) === 0x0d0a1a0a && view.getUint32(12) === 0x49484452) {
        dimensions = [view.getUint32(16), view.getUint32(20)]
    }
    if (file.type === 'image/jpeg' && view.getUint16(0) === 0xffd8) dimensions = jpegSize(view)
    if (file.type === 'image/webp' && view.getUint32(0) === 0x52494646) dimensions = webpSize(view)
    if (!dimensions) throw new Error('skinInvalid')
    const [width, height] = dimensions
    if (Math.min(width, height) < 96 || width * height > maxPixels) throw new Error('skinDimensions')
    return { width, height }
}

export async function prepareAttachment(file) {
    await checkedImage(file)
    let image
    try {
        image = await createImageBitmap(file)
        const longest = Math.max(image.width, image.height)
        const scale = Math.min(1, Math.max(1600 / longest, 96 / Math.min(image.width, image.height)))
        const canvas = new OffscreenCanvas(Math.round(image.width * scale), Math.round(image.height * scale))
        const context = canvas.getContext('2d', { alpha: false })
        context.fillStyle = '#fff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        let bytes = await canvas.convertToBlob({ type: 'image/png' })
        if (bytes.size > maxBytes) bytes = await canvas.convertToBlob({ type: 'image/webp', quality: 0.96 })
        if (bytes.size > maxBytes || !['image/webp', 'image/png'].includes(bytes.type)) throw new Error('skinInvalid')
        return new File([bytes], file.name.replace(/\.[^.]+$/, '') + (bytes.type === 'image/webp' ? '.webp' : '.png'), { type: bytes.type })
    } catch {
        throw new Error('skinInvalid')
    } finally {
        image?.close()
    }
}

export function skinTensor(rgba, size = 224) {
    const count = size * size
    const grey = new Float32Array(count)
    const tensor = new Float32Array(count * 3)
    const histogram = new Uint32Array(256)
    for (let i = 0; i < count; i++) {
        const offset = i * 4
        const r = rgba[offset], g = rgba[offset + 1], b = rgba[offset + 2]
        tensor[i] = r / 127.5 - 1
        tensor[i + count] = g / 127.5 - 1
        tensor[i + count * 2] = b / 127.5 - 1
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
    if (detail / ((size - 2) ** 2) < .9) throw new Error('skinBlur')
    return tensor
}

export function resizeSkinPixels(data, width, height, size = 224) {
    function kernel(inputSize, outputIndex) {
        const scale = inputSize / size
        const radius = Math.max(1, scale)
        const center = (outputIndex + .5) * scale
        const first = Math.max(0, Math.floor(center - radius + .5))
        const last = Math.min(inputSize, Math.floor(center + radius + .5))
        const weights = Array.from({ length: last - first }, (_, i) =>
            Math.max(0, 1 - Math.abs(first + i + .5 - center) / radius))
        const total = weights.reduce((sum, weight) => sum + weight, 0)
        return { first, weights: weights.map((weight) => weight / total) }
    }

    const half = new Uint8ClampedArray(height * size * 3)
    const result = new Uint8ClampedArray(size * size * 4)
    for (let x = 0; x < size; x++) {
        const { first, weights } = kernel(width, x)
        for (let y = 0; y < height; y++) {
            for (let channel = 0; channel < 3; channel++) {
                let value = 0
                for (let i = 0; i < weights.length; i++) value += weights[i] * data[(y * width + first + i) * 4 + channel]
                half[(y * size + x) * 3 + channel] = Math.round(value)
            }
        }
    }
    for (let y = 0; y < size; y++) {
        const { first, weights } = kernel(height, y)
        for (let x = 0; x < size; x++) {
            for (let channel = 0; channel < 3; channel++) {
                let value = 0
                for (let i = 0; i < weights.length; i++) value += weights[i] * half[((first + i) * size + x) * 3 + channel]
                result[(y * size + x) * 4 + channel] = Math.round(value)
            }
            result[(y * size + x) * 4 + 3] = 255
        }
    }
    return result
}

