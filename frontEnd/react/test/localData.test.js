import 'fake-indexeddb/auto'
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import {
    database, createConversation, deleteConversation, deleteMedicalData, exportConversations,
    loadAttachment, loadHistory, migrateLegacyConversations, renameConversation, saveMessage,
} from '../src/utils/database/localData.js'

after(async () => { await database.delete() })

test('repeated migration imports the legacy history once and removes its cleartext copy', async () => {
    let previous = JSON.stringify({ theme: 'dark', chats: [{ id: 'old', title: 'Older chat', messages: [{ id: 'first', text: 'Stored text' }] }] })
    globalThis.localStorage = { getItem: () => previous, removeItem: () => { previous = null }, setItem: (_key, value) => { previous = value } }
    await Promise.all([migrateLegacyConversations(), migrateLegacyConversations()])
    assert.deepEqual(JSON.parse(previous), { theme: 'dark' })
    assert.equal((await loadHistory()).conversations[0].messages.length, 1)
})

test('chat and attachment persist after reopening the database and export together', async () => {
    const id = await createConversation('Before rename')
    const message = { id: 'photo', role: 'user', text: 'A saved message', imageName: 'image.png' }
    const attachment = new File(['image fixture'], 'image.png', { type: 'image/png' })
    await saveMessage(id, message, { attachment })
    await renameConversation(id, 'Updated title')
    database.close({ disableAutoOpen: false })
    assert.equal((await loadHistory()).conversations.find((chat) => chat.id === id).title, 'Updated title')
    assert.equal(await (await loadAttachment(message.id)).text(), 'image fixture')

    globalThis.FileReader = class {
        async readAsDataURL(blob) {
            this.result = 'data:' + blob.type + ';base64,' + Buffer.from(await blob.arrayBuffer()).toString('base64')
            this.onload()
        }
    }
    const data = await exportConversations()
    assert.match(data.attachments[0].dataURL, /^data:image\/png;base64,/)

    await deleteConversation(id)
    assert.equal(await loadAttachment(message.id), undefined)
    assert.equal((await loadHistory()).conversations.some((chat) => chat.id === id), false)
})

test('a failed first message cannot leave an empty conversation', async () => {
    await assert.rejects(saveMessage('empty', { id: 'first' }, { newTitle: 'New' }))
    assert.equal(await database.conversations.get('empty'), undefined)
})

test('medical data deletion cascades and leaves unrelated stored state untouched', async () => {
    await database.conversations.put({ id: 'isolated', scopeId: 'another-scope', updatedAt: 10 })
    await database.attachments.put({ id: 'isolated-image', scopeId: 'another-scope' })
    await database.medicalChunks.put({ id: 'local-chunk', scopeId: 'browser-workspace' })
    await database.medicalEmbeddings.put({ id: 'local-embedding', scopeId: 'browser-workspace' })
    await database.syncQueue.put({ id: 'local-sync', scopeId: 'browser-workspace', status: 'local' })
    await database.modelMetadata.put({ id: 'embedding', revision: 'example' })

    assert.equal(await loadAttachment('isolated-image'), undefined)
    await assert.rejects(renameConversation('isolated', 'Changed'))
    await deleteMedicalData()
    assert.deepEqual((await loadHistory()).conversations, [])
    assert.equal(await database.medicalChunks.count(), 0)
    assert.equal(await database.medicalEmbeddings.count(), 0)
    assert.equal(await database.syncQueue.count(), 0)
    assert.ok(await database.conversations.get('isolated'))
    assert.ok(await database.modelMetadata.get('embedding'))
})

