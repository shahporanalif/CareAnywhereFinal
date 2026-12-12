import sharp from 'sharp'
import { createHash } from 'node:crypto'
import { readFile, realpath, writeFile, stat } from 'node:fs/promises'
import { resolve, relative, isAbsolute } from 'node:path'
import { pathToFileURL } from 'node:url'

export const datasets = {
    HAM10000: ['dermoscopy', 'image_id', 'dx'],
    ISIC: ['dermoscopy', 'isic_id', 'diagnosis'],
    DermNet: ['skin', 'id', 'label'],
    Fitzpatrick17k: ['skin', 'md5hash', 'label'],
    ODIR: ['fundus', 'filename', 'labels'],
    RFMiD: ['fundus', 'ID', 'labels'],
    REFUGE: ['fundus', 'filename', 'glaucoma'],
    EyePACS: ['fundus', 'image', 'level'],
}
const hash = x => createHash('sha256').update(x).digest('hex')
const clean = x => String(x ?? '').normalize('NFC').trim().toLowerCase()
const valid = x => ['string', 'number'].includes(typeof x) && !['', 'na', 'n/a', 'unknown', 'null'].includes(clean(x))

export async function prepare(manifest, root) {
    const { dataset, taxonomy, modality, rows, allowed } = manifest
    if (!Object.hasOwn(datasets, dataset) || !valid(taxonomy) || !rows?.length ||
        !Array.isArray(allowed) || !allowed.length || !allowed.every(valid)) throw Error('Invalid metadata')
    const [kind, id, field] = datasets[dataset]
    if (kind !== modality) throw Error('Incompatible modality')
    root = await realpath(root)
    const report = { missing: [], invalid: [], duplicate: [], distribution: Object.create(null), ungrouped: 0 }
    const seen = new Set()
    const ids = new Set()
    const records = []
    const labels = new Set(allowed.map(clean))
    const patientMode = rows.some(r => valid(r.patient_id ?? r.patient ?? r.ID_patient))
    const lesionMode = rows.some(r => valid(r.lesion_id))
    const lesions = new Map()
    for (const [index, row] of rows.entries()) {
        const key = row[id] ?? row.id
        const target = [row[field] ?? row.label].flat()
        const patient = row.patient_id ?? row.patient ?? row.ID_patient
        if (row.modality && row.modality !== modality) throw Error('Mixed modalities')
        if (!valid(key) || !target.length || !target.every(x => valid(x) && labels.has(clean(x))) ||
            (patientMode && !valid(patient)) || (lesionMode && !valid(row.lesion_id))) {
            report.missing.push(index)
            continue
        }
        if (ids.has(clean(key))) throw Error('Repeated record ID')
        ids.add(clean(key))
        let digest, width, height
        try {
            const path = await realpath(resolve(root, row.path))
            const local = relative(root, path)
            if (local.startsWith('..') || isAbsolute(local) || (await stat(path)).size > 64 * 1024 ** 2) throw Error()
            const image = sharp(path, { limitInputPixels: 40000000, failOn: 'warning' })
            const meta = await image.metadata()
            if (!['png', 'jpeg', 'webp'].includes(meta.format) || meta.pages > 1) throw Error()
            const { data, info } = await image.rotate().flatten({ background: '#fff' }).toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
            width = info.width
            height = info.height
            digest = createHash('sha256').update(width + 'x' + height + '|').update(data).digest('hex')
        } catch {
            report.invalid.push(index)
            continue
        }
        if (seen.has(digest)) { report.duplicate.push(index); continue }
        seen.add(digest)
        if (!patientMode) report.ungrouped++
        const group = patientMode ? clean(patient) : lesionMode ? clean(row.lesion_id) : digest
        const bucket = parseInt(hash('vision-v1|' + group).slice(0, 8), 16) % 100
        const split = bucket < 70 ? 'train' : bucket < 85 ? 'validation' : 'test'
        if (lesionMode) {
            const lesion = clean(row.lesion_id)
            if (lesions.has(lesion) && lesions.get(lesion) !== group) throw Error('Conflicting lesion groups')
            lesions.set(lesion, group)
        }
        const normalized = [...new Set(target.map(clean))].sort()
        for (const label of normalized) report.distribution[label] = (report.distribution[label] ?? 0) + 1
        records.push({ index, digest, width, height, split, labels: normalized })
    }
    return { dataset, taxonomy, modality, report, records }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const [, , manifest, root, out] = process.argv
    const result = await prepare(JSON.parse(await readFile(manifest, 'utf8')), root)
    await writeFile(out, JSON.stringify(result, null, 2), { flag: 'wx', mode: 0o600 })
    console.log(result.report)
}
