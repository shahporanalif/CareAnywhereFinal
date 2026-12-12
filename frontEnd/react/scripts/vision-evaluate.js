import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
const ratio = (a, b) => b ? a / b : null
function mean(xs) {
    const values = xs.filter(Number.isFinite)
    return ratio(values.reduce((a, b) => a + b, 0), values.length)
}

function curves(rows, k, positives) {
    if (!positives || positives === rows.length) return { auroc: null, auprc: null }
    const sorted = [...rows].sort((a, b) => b.p[k] - a.p[k])
    let tp = 0, fp = 0, auroc = 0, auprc = 0
    for (let i = 0; i < sorted.length;) {
        const start = i, lastTp = tp, lastFp = fp
        while (i < sorted.length && sorted[i].p[k] === sorted[start].p[k]) {
            if (sorted[i++].truth === k) tp++
            else fp++
        }
        auroc += (tp + lastTp) * (fp - lastFp) / (2 * positives * (rows.length - positives))
        auprc += tp / (tp + fp) * (tp - lastTp) / positives
    }
    return { auroc, auprc }
}

export function evaluate(rows, groups = true) {
    const n = rows[0]?.p?.length
    if (!(n >= 2)) throw Error('No test scores')
    const matrix = Array.from({ length: n }, () => Array(n).fill(0))
    const bins = Array.from({ length: 10 }, () => 0)
    let hits = 0
    for (const { p, truth, split } of rows) {
        if (split !== 'test' || !Number.isInteger(truth) || !matrix[truth] || p.length !== n ||
            !p.every(x => Number.isFinite(x) && x >= 0 && x <= 1) ||
            Math.abs(p.reduce((a,b) => a+b) - 1) > 1e-5) throw Error('Invalid test prediction')
        const score = Math.max(...p)
        const predicted = p.indexOf(score)
        matrix[truth][predicted]++
        hits += Number(predicted === truth)
        bins[Math.min(9, Math.floor(score * 10))] += score - Number(predicted === truth)
    }
    const perClass = matrix.map((row, k) => {
        const tp = row[k], positive = row.reduce((a,b) => a+b)
        const predicted = matrix.reduce((sum, r) => sum + r[k], 0)
        const negative = rows.length - positive
        return { support: positive, precision: ratio(tp, predicted) ?? (positive ? 0 : null),
            sensitivity: ratio(tp, positive), specificity: ratio(negative - predicted + tp, negative),
            f1: ratio(2 * tp, positive + predicted), ...curves(rows, k, positive) }
    })
    const avg = key => mean(perClass.map(row => row[key]))
    const result = { count: rows.length, accuracy: hits / rows.length, matrix, perClass,
        macroPrecision: avg('precision'), macroRecall: avg('sensitivity'), macroF1: avg('f1'),
        auroc: avg('auroc'), auprc: avg('auprc'), ece: bins.reduce((sum, x) => sum + Math.abs(x), 0) / rows.length,
        meanMs: mean(rows.map(r => r.ms)), peakBytes: null, modelBytes: rows[0].modelBytes ?? null,
        urgentMissRate: mean(rows.filter(r => r.urgent === true && typeof r.flagged === 'boolean').map(r => Number(!r.flagged))),
        oodRejection: mean(rows.filter(r => r.ood === true && typeof r.rejected === 'boolean').map(r => Number(r.rejected))),
        coverage: mean(rows.filter(r => typeof r.rejected === 'boolean').map(r => Number(!r.rejected))) }
    for (const row of rows) if (Number.isFinite(row.memoryBytes)) result.peakBytes = Math.max(result.peakBytes, row.memoryBytes)
    if (groups) {
        result.groups = {}
        for (const key of ['skinTone', 'device', 'lighting', 'quality']) {
            const buckets = Map.groupBy(rows.filter(r => r[key] != null), r => r[key])
            result.groups[key] = Object.fromEntries(Array.from(buckets, ([label, subset]) => [label, evaluate(subset, false)]))
        }
    }
    return result
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
    console.log(JSON.stringify(evaluate(JSON.parse(await readFile(process.argv[2], 'utf8'))), null, 2))
