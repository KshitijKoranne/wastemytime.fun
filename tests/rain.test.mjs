import test from 'node:test'
import assert from 'node:assert/strict'
import {describe,flood,localFlood} from '../public/rain/model.mjs'

test('diameters use spherical volumes and convert from millimetres',()=>{
  for(const [mm,expected] of [[1,'0.524 µL'],[100,'524 mL'],[1000,'524 L'],[1e6,'524 billion L']]){
    assert.equal(describe(mm).volume,expected)
  }
  assert.equal(describe(200).litres,8*describe(100).litres)
})
test('giant drops strike before the wave arrives and leave a lasting flood',()=>{
  for(const d of [5,10,100,1000]){
    assert.equal(flood(d,2.99).water,0)
    assert.equal(localFlood(flood(d,6.493),9).surge>.99,true)
    assert.equal(localFlood(flood(d,12),9).surge,0)
    assert.ok(flood(d,12).water>1)
  }
  assert.ok(flood(1,10).water>.5)
  assert.ok(flood(.001,10).water<.001)
})

import {impactTime,crossedImpact} from '../public/rain/model.mjs'
test('larger drops never reduce settled water including the wave threshold',()=>{
  let last=0
  for(const diameter of [.0001,.001,.01,.1,.2,.99,1,2,4.99,5,5.01,10,20,100,500,1000]){
    const level=flood(diameter,20).water
    assert.ok(level>=last)
    last=level
  }
})
test('each drop splashes once at contact, independent of frame rate',()=>{
  assert.ok(Math.abs(15-5*impactTime-6*impactTime**2)<1e-9)
  for(const hz of [15,30,60,120]){
    let hits=0
    for(let i=1;i<=hz*17;i++)if(crossedImpact((i-1)/hz,i/hz,.12))hits++
    assert.equal(hits,10)
  }
})
