// Run from the repository root after updating the verified BGD snapshot.
import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { source, read } from './common.mjs'
import { verify } from './verify.mjs'

const demo = source('mimic_iv_demo_2_2')
const who = source('who_gho')
const { id } = await verify(demo, 'mimic_iv')
await verify(who, 'who_gho')
const manifest = read(who + '/manifest.json')
assert.equal(manifest.country, 'BGD')
const db = new DatabaseSync(demo + '/processed/' + id + '.sqlite', { readOnly: true })
const totals = {}
try {
    // Only fixed, whole-table counts leave the demo database.
    for (const table of ['patients', 'admissions', 'diagnoses_icd', 'labevents', 'prescriptions', 'chartevents']) {
        totals[table] = db.prepare('SELECT count(*) AS n FROM ' + table).get().n
    }
} finally { db.close() }
assert.equal(totals.patients, 100)
const rows = read(who + '/processed/' + manifest.id + '.json')
const series = manifest.selected.filter(item => item.count).map(({ code, name }) => {
    const observations = rows.filter(row => row.code === code).sort((a,b) => b.year - a.year)
    const { unit, source: url } = observations[0]
    assert.ok(url.startsWith('https://ghoapi.azureedge.net/api/' + code + '?'))
    assert.ok(observations.every(row => row.unit === unit && row.country === 'BGD'))
    return { code, name, unit, url, rows: observations.map(row => [
        row.year, row.display ?? row.value, row.dimensions.map(pair => pair[1]).filter(Boolean),
    ]) }
})
const snapshot = { date: manifest.id.slice(0,10), totals, series }
fs.writeFileSync('frontEnd/react/src/utils/healthData.json', JSON.stringify(snapshot)+'\n')
console.log(rows.length, totals)
