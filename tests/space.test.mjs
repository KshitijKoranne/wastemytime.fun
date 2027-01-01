import test from 'node:test'
import assert from 'node:assert/strict'
import {impact,radius,surface,reaction} from '../public/rain/space/impact.mjs'

test('water volume and spherical footprint agree from local to global coverage',()=>{
  for(const d of [1,10,17.8,100,200,210,214,1000]){
    const {area,volume,depth,angle}=impact(d)
    assert.ok(Math.abs(volume-Math.PI*d**3/6)<1e-6)
    assert.ok(Math.abs(area*depth/1000-volume)<1e-6)
    assert.ok(Math.abs(2*Math.PI*radius**2*(1-Math.cos(angle))-area)<1e-6)
    assert.ok(area<=surface)
  }
})
test('coverage saturates but depth keeps increasing',()=>{
  assert.equal(impact(100).global,false)
  assert.equal(impact(1000).angle,Math.PI)
  assert.ok(impact(1000).depth>1000)
  assert.equal(impact(1000).depth,impact(500).depth*8)
  assert.notEqual(reaction(10,true,false),reaction(10,false,false))
})
