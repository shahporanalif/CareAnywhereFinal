import { fixtureBook } from '../offline/readiness.js'
import { database, localScope } from './localData.js'
import { resources, useTri } from '../ai/catalog.js'
import { indexVersion } from '../ai/knowledgeText.js'

export const embeddingRevision = resources.find(({ id }) => id === 'embedding').revision
const activeKey = useTri ? 'knowledgeActive:tri' : 'knowledgeActive'
const draftKey = useTri ? 'knowledgeDraft:tri' : 'knowledgeDraft'

export function getKnowledge() {
    return database.settings.get(activeKey).then((record) => record?.value ?? null)
}

export async function beginKnowledge(source) {
    const baseId = [source.hash, embeddingRevision, indexVersion, source.tokens, source.overlap].join(':')
    return database.transaction('rw', database.settings, database.medicalChunks, database.medicalEmbeddings, async () => {
        const active = await getKnowledge()
        if (!source.rebuild && (active?.baseId ?? active?.id) === baseId) return { id: active.id, complete: true }
        const draft = await database.settings.get(draftKey)
        const previous = draft?.value
        const resumable = previous?.baseId === baseId && Boolean(previous.rebuild) === Boolean(source.rebuild)
        const id = resumable ? previous.id : source.rebuild ? baseId + ':' + crypto.randomUUID() : baseId
        if (draft?.value.id !== id) {
            if (draft) await clearSource(draft.value.id)
            await database.settings.put({ key: draftKey, value: { ...source, id, baseId, embeddingRevision } })
        }
        return { id, complete: false }
    })
}

function clearSource(sourceId) {
    const key = [localScope, sourceId]
    return Promise.all([
        database.medicalChunks.where('[scopeId+sourceId]').equals(key).delete(),
        database.medicalEmbeddings.where('[scopeId+sourceId]').equals(key).delete(),
    ])
}

export async function savedPage(sourceId, page) {
    const draft = await database.settings.get(draftKey)
    return draft?.value.id === sourceId && page <= (draft.value.completedPage ?? 0)
}

export function savePage(sourceId, page, chunks, vectors) {
    if (chunks.length !== vectors.length || vectors.some((vector) => vector.length !== 384 || !vector.every(Number.isFinite))) {
        throw new Error('embedFailed')
    }
    return database.transaction('rw', database.medicalChunks, database.medicalEmbeddings, database.settings, async () => {
        const draft = await database.settings.get(draftKey)
        if (draft?.value.id !== sourceId) throw new DOMException('Indexing cancelled', 'AbortError')
        const records = chunks.map((chunk) => ({
            ...chunk, id: sourceId + ':' + page + ':' + chunk.ordinal, sourceId, scopeId: localScope,
        }))
        await database.medicalChunks.bulkPut(records)
        await database.medicalEmbeddings.bulkPut(records.map(({ id }, index) => ({
            id, chunkId: id, sourceId, scopeId: localScope, vector: vectors[index],
        })))
        await database.settings.put({ key: draftKey, value: { ...draft.value, completedPage: page } })
    })
}

export function publishKnowledge(sourceId) {
    return database.transaction('rw', database.settings, database.medicalChunks, database.medicalEmbeddings, async () => {
        const draft = await database.settings.get(draftKey)
        if (draft?.value.id !== sourceId) throw new DOMException('Indexing cancelled', 'AbortError')
        const previous = await getKnowledge()
        const chunkCount = await database.medicalChunks.where('[scopeId+sourceId]').equals([localScope, sourceId]).count()
        if (!chunkCount) throw new Error('unreadablePdf')
        await database.settings.put({ key: activeKey, value: { ...draft.value, chunkCount } })
        await database.settings.delete(draftKey)
        if (previous && previous.id !== sourceId) await clearSource(previous.id)
    })
}

export function removeKnowledge() {
    return database.transaction('rw', database.settings, database.medicalChunks, database.medicalEmbeddings, async () => {
        const active = await getKnowledge()
        const draft = await database.settings.get(draftKey)
        for (const id of [active?.id, draft?.value.id].filter(Boolean)) await clearSource(id)
        await database.settings.bulkDelete([activeKey, draftKey])
    })
}

export function loadKnowledgeVectors(qa = false) {
    return database.transaction('r', database.settings, database.medicalChunks, database.medicalEmbeddings, async () => {
        const active = await getKnowledge()
        if (!active || active.embeddingRevision !== embeddingRevision || (fixtureBook(active) && !qa)) return null
        const key = [localScope, active.id]
        const chunks = await database.medicalChunks.where('[scopeId+sourceId]').equals(key).toArray()
        const vectors = await database.medicalEmbeddings.bulkGet(chunks.map(({ id }) => id))
        return chunks.flatMap((chunk, index) => {
            const vector = vectors[index]?.vector
            return vector ? [{ ...chunk, vector, title: active.title, documentHash: active.hash, fixture: fixtureBook(active) }] : []
        })
    })
}

