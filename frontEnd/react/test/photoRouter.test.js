import assert from 'node:assert/strict'
import test from 'node:test'
import { imageKind, clipPixels } from '../src/utils/vision/photoRouter.js'
import prototypes from '../src/utils/vision/prototypes.json' with { type: 'json' }

test('routing accepts distinct embeddings, rejects ties, invalid and unsupported inputs', () => {
    for (const [kind, vector] of prototypes) assert.equal(imageKind(vector, prototypes), kind)
    assert.equal(imageKind(new Float32Array(512), prototypes), 'unknown')
    assert.equal(imageKind([1], prototypes), 'unknown')
    const shared = prototypes[0][1]
    assert.equal(imageKind(shared, [...prototypes, ['external', shared]]), 'unknown')
    const embedding = shared.slice()
    embedding[0] = Infinity
    assert.equal(imageKind(embedding, prototypes), 'unknown')
})

test('CLIP input uses RGB channels and the pinned normalization', () => {
    assert.throws(() => clipPixels([]))
    const pixels = new Uint8Array(224 * 224 * 4)
    pixels[0] = 255
    const output = clipPixels(pixels)
    assert.equal(output.length, 224 * 224 * 3)
    assert.ok(Math.abs(output[0] - (1 - .48145466) / .26862954) < 1e-5)
    assert.ok(Math.abs(output[224 * 224] + .4578275 / .26130258) < 1e-5)
})
