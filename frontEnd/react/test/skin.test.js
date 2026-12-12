import test from 'node:test'
import assert from 'node:assert/strict'
import { checkedImage, resizeSkinPixels, skinTensor } from '../src/utils/ai/skinImageInput.js'
import { skinArtifact } from '../src/utils/ai/skinArtifact.js'
import { rankSkin } from '../src/utils/ai/skinRanking.js'

function pngHeader(width, height) {
    const view = new DataView(new ArrayBuffer(24))
    view.setUint32(0, 0x89504e47)
    view.setUint32(4, 0x0d0a1a0a)
    view.setUint32(8, 13)
    view.setUint32(12, 0x49484452)
    view.setUint32(16, width)
    view.setUint32(20, height)
    return new Blob([view.buffer], { type: 'image/png' })
}

test('checks image magic bytes and bounded dimensions before decode', async () => {
    assert.deepEqual(await checkedImage(pngHeader(100, 200)), { width: 100, height: 200 })
    await assert.rejects(checkedImage(pngHeader(20000, 20000)), /skinDimensions/)
    await assert.rejects(checkedImage(new Blob([new Uint8Array(96)], { type: 'image/jpeg' })), /skinInvalid/)
})

test('reads extended still WebP dimensions and rejects animated WebP', async () => {
    const view = new DataView(new ArrayBuffer(30))
    view.setUint32(0, 0x52494646)
    view.setUint32(8, 0x57454250)
    view.setUint32(12, 0x56503858)
    view.setUint16(24, 200, true)
    view.setUint16(27, 300, true)
    const file = () => new Blob([view.buffer], { type: 'image/webp' })
    assert.deepEqual(await checkedImage(file()), { width: 201, height: 301 })
    view.setUint8(20, 2)
    await assert.rejects(checkedImage(file()), /skinInvalid/)
})

test('converts bilinear RGB pixels into the original normalized CHW order', () => {
    const rgb = new Uint8ClampedArray([255, 0, 128, 255, 0, 255, 128, 255, 0, 255, 128, 255, 255, 0, 128, 255])
    const output = resizeSkinPixels(rgb, 2, 2, 2)
    const tensor = skinTensor(output, 2)
    assert.equal(tensor[0], 1)
    assert.equal(tensor[1], -1)
    assert.equal(tensor[4], -1)
    assert.ok(Math.abs(tensor[8] - (128 / 127.5 - 1)) < .00001)
    assert.throws(() => skinTensor(new Uint8ClampedArray(16), 2), /skinLighting/)
    const size = 20
    const smooth = new Uint8ClampedArray(size ** 2 * 4)
    for (let i = 0; i < size ** 2; i++) smooth.fill((i % size) * 10 + 30, i * 4, i * 4 + 4)
    assert.throws(() => skinTensor(smooth, size), /skinBlur/)
})

test('uses the pinned output mapping and abstains for unknown or ambiguous logits', () => {
    assert.equal(skinArtifact.labels.length, 22)
    assert.equal(skinArtifact.labels[16], 'Tinea')
    const logits = Array.from({ length: 22 }, (_, index) => -index)
    logits[16] = 4
    logits[6] = 2
    assert.deepEqual(rankSkin(logits), { uncertain: false, labels: ['Tinea', 'Eczema', 'Acne'] })
    logits[17] = 6
    assert.deepEqual(rankSkin(logits), { uncertain: true, labels: [] })
    logits[17] = 3
    logits[6] = 3.8
    assert.equal(rankSkin(logits).uncertain, true)
})
