import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { encoder, buildIndex, root, sha } from './indexer.mjs'
import { search } from './search.mjs'
import { selectedPages } from './selectedPages.mjs'
import * as pdf from '../../frontEnd/react/node_modules/pdfjs-dist/legacy/build/pdf.mjs'
import { openGuides, personal, selectedPage } from '../../frontEnd/react/src/utils/library.js'
import { validSources } from '../../frontEnd/react/src/utils/ai/localBackend.js'
import { referenceTopic } from '../../frontEnd/react/src/utils/ai/referenceTopics.js'

const engine = await encoder()
try {
    const records = await buildIndex(engine)
    for (const [guide, questions] of [
        [openGuides[0], ['Headache']],
        [openGuides[1], ['Constipation','কোষ্ঠকাঠিন্য','Gastritis','Migraine']],
        [openGuides[2], ['Primary care','প্রাথমিক স্বাস্থ্যসেবা']],
        [personal, ['Medical_book.pdf: What is bursitis?', 'Medical_book.pdf: বার্সাইটিস কী?', 'Medical_book.pdf: Albinism']],
    ]) {
        const group = records.filter(r=>r.documentHash===guide.hash)
        assert.ok(group.length && group.every(r=>selectedPage(guide,r.page) && r.vector.length===384))
        const folder = guide === personal ? 'private_guides' : 'open_guides'
        const bytes = await readFile(root+'data/sources/'+folder+'/'+guide.file)
        assert.equal(sha(bytes),guide.hash)
        const {pages} = await selectedPages(bytes,pdf,guide)
        console.log(guide.id,group.length,'chunks',new Set(group.map(r=>r.page)).size,'pages')
        for (const question of questions) {
            const result = await search(engine,records,question,'en',new AbortController().signal,async()=>null)
            const source = result.sources[0]
            console.log(question,source?.chunkId)
            assert.ok(validSources(result,question,referenceTopic(question)))
            assert.equal(source.documentHash,guide.hash)
            assert.ok(pages.find(p=>p.page===source.page)?.text.includes(source.text))
            assert.ok(group.some(r=>r.id===source.chunkId && r.text.includes(source.text)))
            assert.equal(validSources({...result,sources:[{...source,page:guide.pageCount+1}]},question),false)
        }
    }
} finally {
    await engine.close()
}
