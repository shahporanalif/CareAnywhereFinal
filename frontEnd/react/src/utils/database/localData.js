import Dexie from 'dexie'

export const database = new Dexie('CareAnywhere')
database.version(1).stores({
    localProfiles: 'id',
    conversations: 'id, [scopeId+updatedAt], scopeId, syncStatus',
    messages: 'id, [scopeId+conversationId], scopeId, syncStatus',
    attachments: 'id, [scopeId+conversationId], scopeId, messageId',
    medicalChunks: 'id, scopeId, [scopeId+sourceId]',
    medicalEmbeddings: 'id, scopeId, [scopeId+chunkId]',
    modelMetadata: 'id',
    syncQueue: 'id, scopeId, [scopeId+status]',
    settings: 'key',
})

database.version(2).stores({
    medicalEmbeddings: 'id, scopeId, [scopeId+chunkId], [scopeId+sourceId]',
})

const legacyKey = 'careanywhere-workspace-v1'
export const localScope = 'browser-workspace'
const payload = { scopeId: localScope, syncStatus: 'local' }
const chatTables = [database.conversations, database.messages, database.attachments]

export async function migrateLegacyConversations() {
    const storage = globalThis.localStorage
    const raw = storage?.getItem(legacyKey)
    if (!raw) return
    let legacy
    try {
        legacy = JSON.parse(raw)
    } catch {
        return
    }
    if (!Array.isArray(legacy?.chats)) return
    await database.transaction('rw', ...chatTables, database.settings, async () => {
        if (await database.settings.get('legacyChatsImported')) return
        let updatedAt = Date.now()
        for (const chat of legacy.chats) {
            if (!chat.id || !Array.isArray(chat.messages)) continue
            await database.conversations.put({ ...payload, id: chat.id, title: chat.title, updatedAt: updatedAt-- })
            await database.messages.bulkPut(chat.messages.map((message, order) => ({
                ...message, ...payload, id: message.id ?? crypto.randomUUID(), conversationId: chat.id, order,
            })))
        }
        await database.settings.put({ key: 'legacyChatsImported', value: true })
    })
    delete legacy.chats
    storage.setItem(legacyKey, JSON.stringify(legacy))
}

export function createConversation(title, { id = crypto.randomUUID() } = {}) {
    return database.conversations.add({ ...payload, id, title, updatedAt: Date.now() })
}

async function requireConversation(id) {
    const conversation = await database.conversations.get(id)
    if (conversation?.scopeId !== localScope) throw new Error('Conversation unavailable')
    return conversation
}

export function saveMessage(conversationId, message, { attachment, newTitle } = {}) {
    return database.transaction('rw', ...chatTables, async () => {
        if (newTitle) await createConversation(newTitle, { id: conversationId })
        await requireConversation(conversationId)
        const query = [localScope, conversationId]
        const order = await database.messages.where('[scopeId+conversationId]').equals(query).count()
        await database.messages.add({ ...message, ...payload, conversationId, order })
        if (attachment) {
            await database.attachments.add({
                ...payload, id: message.id, messageId: message.id, conversationId,
                name: attachment.name, mimeType: attachment.type, blob: attachment,
            })
        }
        await database.conversations.update(conversationId, { updatedAt: Date.now() })
    })
}

export function loadHistory({ includeAttachments = false } = {}) {
    return database.transaction('r', ...chatTables, async () => {
        const chats = await database.conversations.where('[scopeId+updatedAt]')
            .between([localScope, Dexie.minKey], [localScope, Dexie.maxKey], true, true).reverse().toArray()
        const messages = await database.messages.where('scopeId').equals(localScope).sortBy('order')
        const byChat = new Map()
        for (const message of messages) {
            if (!byChat.has(message.conversationId)) byChat.set(message.conversationId, [])
            byChat.get(message.conversationId).push(message)
        }
        const attachments = includeAttachments
            ? await database.attachments.where('scopeId').equals(localScope).toArray() : []
        return {
            conversations: chats.map((chat) => ({ ...chat, messages: byChat.get(chat.id) ?? [] })),
            attachments,
        }
    })
}

export function loadAttachment(id) {
    return database.attachments.get(id).then((record) => record?.scopeId === localScope ? record.blob : undefined)
}

export function renameConversation(id, title) {
    const trimmed = title.trim()
    if (!trimmed) return Promise.reject(new Error('Conversation title required'))
    return database.transaction('rw', database.conversations, async () => {
        await requireConversation(id)
        await database.conversations.update(id, { title: trimmed, syncStatus: 'local' })
    })
}

export function deleteConversation(id) {
    return database.transaction('rw', ...chatTables, database.syncQueue, async () => {
        await requireConversation(id)
        for (const table of [database.messages, database.attachments]) {
            await table.where('[scopeId+conversationId]').equals([localScope, id]).delete()
        }
        await database.syncQueue.where('scopeId').equals(localScope).and((item) => item.conversationId === id).delete()
        await database.conversations.delete(id)
    })
}

export async function deleteMedicalData() {
    const tables = [...chatTables, database.medicalChunks, database.medicalEmbeddings, database.syncQueue]
    await database.transaction('rw', ...tables, database.settings, async () => {
        for (const table of tables) await table.where('scopeId').equals(localScope).delete()
        await database.settings.bulkDelete(['knowledgeActive', 'knowledgeDraft', 'knowledgeActive:tri', 'knowledgeDraft:tri'])
        await database.settings.put({ key: 'legacyChatsImported', value: true })
    })
    globalThis.localStorage?.removeItem(legacyKey)
}

export async function exportConversations() {
    const { conversations, attachments } = await loadHistory({ includeAttachments: true })
    const toDataURL = (blob) => new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
    })
    return {
        version: 1,
        exportedAt: new Date().toISOString(),
        conversations,
        attachments: await Promise.all(attachments.map(async ({ blob, ...data }) => ({
            ...data, dataURL: await toDataURL(blob),
        }))),
    }
}



