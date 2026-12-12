// Chromium ignores adapter power preference on Windows (crbug.com/369219127).
export function isWindows(nav) {
    return /^Win/i.test(nav.userAgentData?.platform || nav.platform || nav.userAgent)
        || /Windows/i.test(nav.userAgent)
}

// WebLLM's bundled TVM code has no configuration to omit this option.
export function webllmAdapterPlugin() {
    return {
        name: 'careanywhere-webllm-adapter',
        enforce: 'pre',
        transform(code, id) {
            if (!id.replaceAll('\\', '/').split('?')[0].endsWith('/@mlc-ai/web-llm/lib/index.js')) return
            const call = 'navigator.gpu.requestAdapter({ powerPreference })'
            if (!code.includes(call)) {
                this.warn('Review WebLLM adapter compatibility after dependency update')
                return
            }
            return {
                code: code.replace(call, 'navigator.gpu.requestAdapter((' + isWindows.toString() +
                    ')(navigator) ? {} : { powerPreference })'),
                map: null,
            }
        },
    }
}
