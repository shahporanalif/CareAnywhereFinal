import test from 'node:test'
import assert from 'node:assert/strict'
import { answerWithImage } from '../src/utils/ai/answerWithImage.js'
import { matchesSymptoms, symptomQuery } from '../src/utils/ai/skinEvidence.js'

test('disabled and missing images never fall back to text-only book search', async () => {
    const options = { question: 'what are the symptoms?', locale: 'en', expectsPhoto: true }
    for (const image of [{}, null]) {
        const result = await answerWithImage(options, image, true, false)
        assert.equal(result.mode, 'notice')
        assert.equal(result.blocks.some(b => b.source), false)
    }
})
test('symptom retrieval requires a known label and matching text', () => {
    assert.match(symptomQuery('Eczema'), /symptoms of Eczema/)
    assert.equal(symptomQuery('Unknown Normal'), null)
    assert.equal(symptomQuery('Albinism'), null)
    assert.equal(matchesSymptoms('Albinism signs and symptoms', 'Eczema'), false)
    assert.equal(matchesSymptoms('History of eczema', 'Eczema'), false)
    assert.equal(matchesSymptoms('ECZEMA signs and symptoms', 'Eczema'), true)
    assert.equal(matchesSymptoms('Eczematous rash', 'Eczema'), false)
})

test('mixed messages explain unavailable photos and selected emergencies take priority', async () => {
    const options = { question: 'photo question', photoKind: '', locale: 'en' }
    const missing = await answerWithImage(options, {}, false, false)
    assert.match(missing.blocks[0].text, /not ready/)
    const urgent = await answerWithImage({ ...options, selected: ['loss'] }, {}, false, false)
    assert.match(urgent.blocks[0].text, /4\/4/)
})
