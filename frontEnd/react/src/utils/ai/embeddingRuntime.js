export async function createEmbedder(pipeline, model, options) {
    const extractor = await pipeline('feature-extraction', model, { dtype: 'q8', ...options })
    return {
        count(text) { return extractor.tokenizer('passage: ' + text, { add_special_tokens: true }).input_ids.size },
        async embed(texts, kind) {
            const vectors = await extractor(texts.map((text) => kind + ': ' + text), { pooling: 'mean', normalize: true })
            return vectors.tolist().map((vector) => Float32Array.from(vector))
        },
        close() { return extractor.dispose() },
    }
}
