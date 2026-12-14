import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { openGuides, personal } from '../../frontEnd/react/src/utils/library.js'
import { selectedPages } from '../../backEnd/node/selectedPages.mjs'
import guides from '../../frontEnd/react/src/utils/whoGuides.json' with { type: 'json' }
import { extractPdf } from '../../frontEnd/react/src/utils/ai/extractPdf.js'
import * as pdf from '../../frontEnd/react/node_modules/pdfjs-dist/legacy/build/pdf.mjs'

const directory = new URL('../../data/sources/who_guidelines/', import.meta.url)
await mkdir(directory, { recursive: true })
const sources = [...guides]
if (process.argv.includes('--open')) sources.push(...openGuides)
if (process.argv.includes('--personal')) sources.push(personal)
for (const guide of sources) {
    const folder = guide === personal ? 'private_guides' : 'open_guides'
    const path = guide.ranges ? new URL('../'+folder+'/'+guide.file,directory) : new URL(guide.file + '.pdf', directory)
    const id = guide.id ?? guide.isbn
    let download = false
    let bytes
    try {
        bytes = await readFile(path)
    } catch (error) {
        if (guide === personal || error.code !== 'ENOENT' || !process.argv.includes('--fetch-missing')) throw error
        await mkdir(new URL('.',path), { recursive:true })
        const url = guide.url ?? 'https://iris.who.int/server/api/core/bitstreams/' + guide.file + '/content'
        const response = await fetch(url, { signal: AbortSignal.timeout(120000) })
        if (!response.ok) throw Error(id + ' HTTP ' + response.status)
        bytes = new Uint8Array(await response.arrayBuffer())
        download = true
    }
    if (bytes.length !== guide.bytes || createHash('sha256').update(bytes).digest('hex') !== guide.hash)
        throw Error('Unexpected PDF for ' + id)
    const { pages, pageCount = guide.pageCount } = guide.ranges
        ? await selectedPages(bytes, pdf, guide)
        : await extractPdf(new Uint8Array(bytes), pdf)
    if (pageCount !== guide.pageCount || (!guide.ranges && pages.length !== guide.searchable))
        throw Error('Unexpected page count for ' + id)
    if (download) await writeFile(path, bytes, { flag: 'wx' })
    console.log(id, pageCount, pages.length)
}
await writeFile(new URL('manifest.json', directory), JSON.stringify(guides, null, 4))
