import test from 'node:test'
import assert from 'node:assert/strict'
import {describe,flood} from '../public/rain/model.mjs'

test('diameters use spherical volumes and convert from millimetres',()=>{
  for(const [mm,expected] of [[1,'0.524 µL'],[100,'524 mL'],[1000,'524 L'],[1e6,'524 billion L']]){
    assert.equal(describe(mm).volume,expected)
  }
  assert.equal(describe(200).litres,8*describe(100).litres)
})
test('giant drops strike before the wave arrives and leave a lasting flood',()=>{
  for(const d of [5,10,100,1000]){
    assert.equal(flood(d,2.99).water,0)
    assert.equal(flood(d,4.66666667).surge>.99,true)
    assert.equal(flood(d,12).surge,0)
    assert.ok(flood(d,12).water>1)
  }
  assert.ok(flood(1,10).water>.5)
  assert.ok(flood(.001,10).water<.001)
})
