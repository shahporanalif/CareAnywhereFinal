let tail = Promise.resolve()
const lock = 'careanywhere-local-inference'

// Never keep a model session resident while another task is waiting for memory.
export function runLocalInference(signal, work) {
    const start = () => {
        signal?.throwIfAborted()
        return work()
    }
    if (globalThis.navigator?.locks) {
        return navigator.locks.request(lock, signal ? { signal } : {}, start)
    }
    const result = tail.then(start)
    tail = result.catch(() => {})
    return result
}
