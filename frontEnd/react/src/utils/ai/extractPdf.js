import { normalizeText, pageHeading, sha256, validatePdf } from './knowledgeText.js'

export async function extractPdf(bytes, pdfjs, { signal, progress = () => {} } = {}) {
    validatePdf(bytes)
    const hash = await sha256(bytes)
    signal?.throwIfAborted()
    const task = pdfjs.getDocument({
        data: bytes, isEvalSupported: false, useSystemFonts: false, disableFontFace: true,
        enableXfa: false, useWorkerFetch: false,
    })
    const abort = () => { void task.destroy().catch(() => {}) }
    signal?.addEventListener('abort', abort, { once: true })
    try {
        const document = await task.promise
        const metadata = await document.getMetadata().catch(() => ({}))
        const pages = []
        if (document.numPages > 2500) throw new Error('pdfPageLimit')
        for (let number = 1; number <= document.numPages; number++) {
            signal?.throwIfAborted()
            const page = await document.getPage(number)
            const { items } = await page.getTextContent()
            const text = normalizeText(items.map((item) => item.str ?? '').join(' '))
            if (/\p{L}{8}|(?:\p{L}[\p{L}\p{M} ]+){3}/u.test(text)) pages.push({ page: number, heading: pageHeading(items), text })
            page.cleanup()
            progress(number, document.numPages)
        }
        if (!pages.length || pages.length / document.numPages < .2) throw new Error('unreadablePdf')
        const title = typeof metadata.info?.Title === 'string' ? normalizeText(metadata.info.Title).slice(0, 160) : ''
        return { hash, title, pageCount: document.numPages, pages }
    } finally {
        signal?.removeEventListener('abort', abort)
        await task.destroy().catch(() => {})
    }
}
