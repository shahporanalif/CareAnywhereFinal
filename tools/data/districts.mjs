import fs from 'node:fs'
const map=JSON.parse(fs.readFileSync('data/sources/osm/district.geojson'))
if(map.features.length!==64) throw Error('Expected 64 districts')
for(const f of map.features) f.properties={name:f.properties.shapeName}
fs.writeFileSync('frontEnd/react/src/utils/bdDistricts.json',JSON.stringify(map,(_,v)=>typeof v==='number'?Number(v.toFixed(5)):v))
