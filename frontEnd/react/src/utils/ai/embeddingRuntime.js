export async function createEmbedder(pipeline, model, options) {
    const direct = model === 'istiaqfuad/triBne-e5-small'
    const encode = (text, kind) => direct ? text : kind + ': ' + text
    const extractor = await pipeline('feature-extraction', model, { dtype: 'q8', ...options })
    return {
        count(text) { return extractor.tokenizer(encode(text, 'passage'), { add_special_tokens: true, truncation: false }).input_ids.size },
        async embed(texts, kind) {
            const vectors = await extractor(texts.map(text => encode(text, kind)), { pooling: 'mean', normalize: true })
            return vectors.tolist().map(vector => {
                if (vector.length !== 384 || !vector.every(Number.isFinite) || Math.abs(Math.hypot(...vector) - 1) > .002)
                    throw Error('embedFailed')
                return Float32Array.from(vector)
            })
        },
        close() { return extractor.dispose() },
    }
}
