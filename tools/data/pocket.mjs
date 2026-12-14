import { writeFile } from 'node:fs/promises'
import { encoder,buildIndex } from '../../backEnd/node/indexer.mjs'
import { search } from '../../backEnd/node/search.mjs'
import { personal } from '../../frontEnd/react/src/utils/library.js'
import { referenceTopic } from '../../frontEnd/react/src/utils/ai/referenceTopics.js'
const engine=await encoder()
try {
    const records=(await buildIndex(engine)).filter(row=>row.documentHash!==personal.hash)
    const topics={}
    for(const topic of ['Primary care','Gastritis','Constipation','Diarrhea','Migraine','Hypertension','Asthma','Burns','Scabies','Stroke','Appendicitis']) {
        if (referenceTopic(topic)!==topic) continue
        const result=await search(engine,records,topic,'en',new AbortController().signal,async()=>null)
        if (result.sources.length) topics[topic]=result.sources[0]
    }
    console.log(Object.entries(topics).map(([key,s])=>[key,s.text.slice(0,72)]))
    await writeFile('frontEnd/react/src/utils/ai/pocket.json',JSON.stringify(topics,null,4))
} finally {await engine.close()}
