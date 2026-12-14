import { normalizeText } from '../../frontEnd/react/src/utils/ai/knowledgeText.js'
import { selectedPage } from '../../frontEnd/react/src/utils/library.js'

// Only called for hash-verified publisher assets. User uploads keep their existing limits.
export async function selectedPages(bytes, pdf, guide) {
    const task = pdf.getDocument({ data:new Uint8Array(bytes), isEvalSupported:false,
        disableFontFace:true, useSystemFonts:false, useWorkerFetch:false, enableXfa:false })
    try {
        const doc = await task.promise
        if (doc.numPages !== guide.pageCount) throw Error('Unexpected edition')
        const pages = []
        for (let page = 1; page <= doc.numPages; page++) {
            if (!selectedPage(guide,page)) continue
            const source = await doc.getPage(page)
            const { items } = await source.getTextContent()
            const text = normalizeText(items.map(item=>item.str ?? '').join(' '))
            source.cleanup()
            if (text.length > 30) pages.push({page,text,heading:null})
        }
        if (!pages.length) throw Error('No readable pages for '+guide.id)
        return {pages}
    } finally {
        await task.destroy()
    }
}
