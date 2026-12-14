import { mimic } from './mimic.mjs'
await mimic(undefined,process.argv.includes('--authorized'),process.argv.includes('--features'))
