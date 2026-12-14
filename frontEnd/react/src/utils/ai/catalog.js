import { skinArtifact } from './skinArtifact.js'

import triFiles from './triManifest.json' with { type: 'json' }

export const legacyEmbedding = {
        id: 'embedding', name: 'Xenova/multilingual-e5-small', revision: '761b726dd34fb83930e26aab4e9ac3899aa1fa78',
        bytes: 135392016, format: 'ONNX · INT8',
        url: 'https://huggingface.co/Xenova/multilingual-e5-small',
    }
export const triEmbedding = {
    id: 'embedding', name: 'istiaqfuad/triBne-e5-small', revision: '53f0cfdcb02e61fdd581a436450ad5a33564745b',
    bytes: triFiles.reduce((n, file) => n + file.bytes, 0), format: 'ONNX · INT8 · 128 tokens',
    url: 'https://huggingface.co/istiaqfuad/triBne-e5-small',
}
export const profileKey = 'careanywhere-embedding-profile'
function preference() {
    try { return globalThis.localStorage?.getItem(profileKey) } catch { return null }
}
export const useTri = preference() === 'tri'
export const selectedEmbedding = useTri ? triEmbedding : legacyEmbedding

export const resources = [
    {
        id: 'vision', name: 'LaurianeMD/vit-skin-disease', revision: skinArtifact.revision,
        bytes: skinArtifact.bytes, format: 'ViT · ONNX FP32',
        url: 'https://huggingface.co/LaurianeMD/vit-skin-disease',
    },
    selectedEmbedding,
    {
        id: 'language', name: 'mlc-ai/Qwen2.5-1.5B-Instruct-q4f16_1-MLC', revision: '9bd564b064631febf14deadcac492efb761d60c3',
        bytes: 881931140, format: 'MLC · WebGPU',
        url: 'https://huggingface.co/mlc-ai/Qwen2.5-1.5B-Instruct-q4f16_1-MLC',
    },
    { id: 'knowledge', name: null, blocked: 'knowledgeBlocked' },
]

const legacyFiles = [
    { path: 'config.json', bytes: 658 },
    { path: 'onnx/model_quantized.onnx', bytes: 118308185, hash: 'f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193' },
    { path: 'tokenizer.json', bytes: 17082730, hash: '0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39' },
    { path: 'tokenizer_config.json', bytes: 443 },
]

export function profile(tri = useTri) {
    const resource = tri ? triEmbedding : legacyEmbedding
    return { resource, files: tri ? triFiles : legacyFiles, cache: 'careanywhere-embedding-' + resource.revision }
}
export const embeddingFiles = profile().files

export const qwenId = 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC'
export const qwenIntegrity = {
    config: 'sha256-faSVQhLT8hqRzD5pPRefYyE/1XNWeWhH9l1/lUeKH54=',
    tokenizer: { 'tokenizer.json': 'sha256-wDghF+oynN8JcEETL21zWSS2l5JNb2/DlFcT6WzodTk=' },
    model_lib: 'sha256-FV73NZyFn31kb0xa3FSNd5R12j4xlnAcep1LgoJ1Wag=',
}
export const qwenTensorManifest = 'sha256-bRaok2scnzcjBQZMRojq4Xpgm2JpP2eCRU1PogVcbpQ='
export const qwenShards = [
    { path: 'params_shard_0.bin', bytes: 116686848, hash: '29e46841454786b2c36cbcfd1d9a0777f8cb2bb55fb7cdf9ebd3df6ea6aa61f6' },
    { path: 'params_shard_1.bin', bytes: 22330368, hash: 'a99a03870f60127bdc3891f0bdc13a0f6e25efa984e9a5d6b188b5aae6f4fbae' },
    { path: 'params_shard_2.bin', bytes: 26331136, hash: 'c67f6aff8524441396efaa09488ea4536437e35389e0843d87fda796be9d3412' },
    { path: 'params_shard_3.bin', bytes: 26331136, hash: 'b14d44d720b45dbedd9c7786f1f9db1ce79392fcda0ecc8cbd6deddef6ca3ebd' },
    { path: 'params_shard_4.bin', bytes: 26331136, hash: 'e96c7b30a24f581df1ee5758e1697a214187a89e9e9bc93529950e2f16beecbf' },
    { path: 'params_shard_5.bin', bytes: 26331136, hash: '8370ade73f96fe5cdb4a816da39703032ca5610699e9714790e6e9c49be5086e' },
    { path: 'params_shard_6.bin', bytes: 26331136, hash: '48e651ada394e162b0bb016d8b3e340a8d29b0b67e06121ecdc6c368eec1b96d' },
    { path: 'params_shard_7.bin', bytes: 26331136, hash: '9eb581bc89582d23c43f66197a63ca2e80291c32eefd66695f6b6eaedf3e24ab' },
    { path: 'params_shard_8.bin', bytes: 26331136, hash: 'f8d5dfd8eaf86d361d20310d1d9aa7ba661156112d8524874aae78410cb3b663' },
    { path: 'params_shard_9.bin', bytes: 26331136, hash: 'ace7a4a00e819481571e08ead14f031e3b014f6f8cef665142b6b6463045b493' },
    { path: 'params_shard_10.bin', bytes: 26331136, hash: 'cbe9fa5eaff5463502bf9cc766b39081482e7df30ffc250d8f3e83c45d1700d1' },
    { path: 'params_shard_11.bin', bytes: 26331136, hash: 'f99e7bfc14e17d88d905360dd1f0ecbaab98d5778acdd762e397254c293a2b42' },
    { path: 'params_shard_12.bin', bytes: 26331136, hash: '3ec7ea81f305fc10b5ed9958ae279486d113d2621029f5f4a4cb820bc803c2ca' },
    { path: 'params_shard_13.bin', bytes: 26331136, hash: '6eb032a6d30b5d2bbf4b0d16ecdfaf6fa295dffa676e828917d5f8fe4d4d7ef2' },
    { path: 'params_shard_14.bin', bytes: 26331136, hash: 'e1a10d9e18641e9eab280e7c9cb4c7ee05b6dc3ab35b244ffe559da00b1fc950' },
    { path: 'params_shard_15.bin', bytes: 26331136, hash: 'fe24b3ddc07e311556e6968bb62506ae8980ca1ec55393f12ae41de468d93067' },
    { path: 'params_shard_16.bin', bytes: 26331136, hash: 'f86a010144bfae8748ac0abdd705d3d9c54bcb864bc51a4b7d3da8dab7d6c379' },
    { path: 'params_shard_17.bin', bytes: 26331136, hash: 'b473e5c8b5c226c751a393d666066cb6e8b1bf7e61604691a31fea2f82abef66' },
    { path: 'params_shard_18.bin', bytes: 26331136, hash: 'e36912a08ea82dfdcad4ebc288a6541d2112038e987d98f7f2f5cd8f8957cf2d' },
    { path: 'params_shard_19.bin', bytes: 26331136, hash: '795125e8c8eb20e28733df956ab32bb57ea2376ec99cd84b4d36f8f6f32b1f42' },
    { path: 'params_shard_20.bin', bytes: 26331136, hash: 'ea919f0b2a79aa359eab6cc8003dfce9cf7c742fe254651211793eb56bfb3122' },
    { path: 'params_shard_21.bin', bytes: 26331136, hash: '221e4cef4c28ac298fd44678378e506188a537f2752e0aba2f45066fdee27a85' },
    { path: 'params_shard_22.bin', bytes: 26331136, hash: '13c31268f630b52a72c158f2b7d97a672d128e760540b318566cfd70fe5e62ee' },
    { path: 'params_shard_23.bin', bytes: 26331136, hash: '498c729548a5afbf07735b0183534867cad01dc57132ae1e8802041f193f6f23' },
    { path: 'params_shard_24.bin', bytes: 26331136, hash: '103fdc607fcb3dc31d0861999f1f692768a3e2edfa81ef2f53eefc6713caf8ae' },
    { path: 'params_shard_25.bin', bytes: 26331136, hash: 'd60dffdf3c88f4990e04a18c343a0ce479b8f98960afb75154a1a835f29f6ea4' },
    { path: 'params_shard_26.bin', bytes: 26331136, hash: '086adb852f72e13c69f0cd06628375f4d5810d8fb8e00450fb1e1c964b510f77' },
    { path: 'params_shard_27.bin', bytes: 26331136, hash: '473be20481f3a4dcdb7128827edfe16e92c6d1b3019c330ff4dd05156a1f9a43' },
    { path: 'params_shard_28.bin', bytes: 26331136, hash: 'a7f2c9235da81fce6230b160007449d8f000a1f8c57a68313dce91ca080f088f' },
    { path: 'params_shard_29.bin', bytes: 18589696, hash: '59a8497760bc9da56ce4619e082490c607b3f107bad7ec312fb33ce1a0d3dc71' },
]

export function modelFile(resource, path) {
    if (resource.name === triEmbedding.name) return '/aiModels/tribne/' + path
    return resource.url + '/resolve/' + resource.revision + '/' + path
}

