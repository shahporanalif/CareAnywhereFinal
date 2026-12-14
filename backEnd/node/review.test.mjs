import {test} from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp,readFile,readdir,unlink,rmdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {receive} from './review.mjs'
import {seal,receipt} from '../../frontEnd/react/src/utils/review.js'

test('encrypted retries store only one copy',async()=>{
    const dir=await mkdtemp(join(tmpdir(),'care-review-'))
    const packet=await seal('test','local test only')
    const id=await receipt(packet)
    assert.deepEqual(await receive(packet,dir),{id})
    assert.deepEqual(await receive(packet,dir),{id})
    assert.deepEqual(await readdir(dir),[id+'.care'])
    assert.equal(await readFile(join(dir,id+'.care'),'utf8'),packet)
    await assert.rejects(receive('bad',dir))
    await unlink(join(dir,id+'.care'))
    await rmdir(dir)
})
