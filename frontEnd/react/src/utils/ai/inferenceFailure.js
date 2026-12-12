export function languageFailure(error) {
    const description = String(error?.message ?? '')
    if (/no available adapters|failed to request.*adapter/i.test(description)) return 'compatNoAdapter'
    return /out of memory|allocation failed|gpuoutofmemory|maxbuffersize|buffer size limit/i.test(description)
        ? 'languageMemory' : 'languageUnavailable'
}
