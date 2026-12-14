// Build a small non-commercial offline reference from verified WHO editions.
// Physical page offsets are stable only for the pinned PDF hashes.
import { readFileSync, writeFileSync } from 'node:fs'
import { extractPdf } from '../../frontEnd/react/src/utils/ai/extractPdf.js'
import * as pdf from '../../frontEnd/react/node_modules/pdfjs-dist/legacy/build/pdf.mjs'
import guides from '../../frontEnd/react/src/utils/whoGuides.json' with { type:'json' }
import { validateLine } from '../../frontEnd/react/src/utils/ai/retrieval.js'

const selectors = [
    ['Eczema', 0, 100, 'Eczema/dermatitis Skin condition', ' Common in all age groups'],
    ['Scabies', 0, 76, 'Scabies is a skin disease', ' Only female mites'],
    ['Leprosy', 0, 38, 'Leprosy, also known', ' The disease mainly'],
    ['Acne', 0, 99, 'Inflammation due to blockage', ' Common in adolescents'],
    ['Diabetic retinopathy', 1, 33, 'Diabetic retinopathy is the', ' If trends continue'],
]
const entries = []
for (const [index, guide] of guides.entries()) {
    const file = 'data/sources/who_guidelines/' + guide.file + '.pdf'
    const { hash, pages } = await extractPdf(new Uint8Array(readFileSync(file)),pdf)
    if (hash !== guide.hash) throw Error('WHO edition changed')
    for (const [topic,book,page,start,end] of selectors) {
        if (book !== index) continue
        const body = pages.find(p => p.page === page).text
        const from = body.indexOf(start)
        const to = body.indexOf(end,from)
        const text = body.slice(from,to)
        if (from < 0 || to <= from || !validateLine(text+' [S1]',[{id:'S1'}])) throw Error(topic)
        entries.push({topic,book,page,text,hash})
    }
}
writeFileSync('frontEnd/react/src/utils/ai/quickIndex.json', JSON.stringify(entries,null,4)+'\n')
