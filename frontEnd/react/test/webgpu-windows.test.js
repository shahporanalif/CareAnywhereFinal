import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { isWindows, webllmAdapterPlugin } from '../scripts/webgpu-windows.js'

test('WebLLM omits the preference only on Windows in the installed worker bundle', async () => {
    const id = import.meta.resolve('@mlc-ai/web-llm')
    const source = await readFile(new URL(id), 'utf8')
    const plugin = webllmAdapterPlugin()
    const { code } = plugin.transform(source, id)
    assert.ok(code.includes(')(navigator) ? {} : { powerPreference }'))
    assert.equal(plugin.transform(source, '/other/index.js'), undefined)
    assert.equal(isWindows({ userAgentData: { platform: 'Windows' } }), true)
    assert.equal(isWindows({ platform: 'Win32' }), true)
    assert.equal(isWindows({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)' }), true)
    assert.equal(isWindows({ platform: 'Linux' }), false)
})
