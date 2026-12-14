import { source,root,publish,write,stamp } from './common.mjs'
import { verify } from './verify.mjs'
import net from 'node:net'
globalThis.fetch=net.Socket.prototype.connect=()=>{throw Error('Network prohibited')}
const checks=[]
for(const name of ['merck','mimic_iv','who_gho']) checks.push(await verify(source(name),name))
const registry={merck:'https://www.merckmanuals.com/professional',mimic_iv:'https://physionet.org/content/mimiciv/',who_gho:'https://ghoapi.azureedge.net/api/'}
const id=stamp()
const base=root+'metadata/'+id
write(base+'/source_registry.json',registry)
write(base+'/dataset_inventory.json',checks)
write(base+'/data_quality_report.json',checks.map(({name,quality,status})=>({name,quality,status})))
publish(root+'metadata',{id,verified:checks.map(c=>c.name)})
console.table(checks.map(({name,status,bytes,files})=>({name,status,bytes,files})))
