import test from 'node:test'
import assert from 'node:assert/strict'
import {current,flood,localFlood} from '../public/rain/model.mjs'
import {move,spawn} from '../public/rain/walk.mjs'
import {street} from '../public/rain/street.js'
import {Scene} from '../public/rain/three.module.js'
import {say} from '../public/rain/lines.mjs'

const {obstacles}=street(new Scene())
test('pedestrians and player lose footing before cars float',()=>{
  assert.equal(current(0).footing,1)
  for(let i=0;i<=100;i++){
    const {drift,float}=current(i/100)
    assert.ok(drift>=float)
  }
  const {drift,float,footing}=current(flood(1,10).water)
  assert.deepEqual([drift,float,footing],[1,1,0])
})
test('default path clears street furniture across several blocks in both directions',()=>{
  for(const angle of [0,Math.PI]){
    const view=spawn()
    for(let i=0;i<1500;i++)move(view,0,1,angle,1/30,obstacles,true)
    assert.ok(Math.abs(view.z-9)>379)
  }
  const p=obstacles[0]
  const view={...spawn(),x:p.x,z:p.z+p.d+.01}
  assert.equal(move(view,0,1,0,1/30,obstacles),0)
})
test('sprinting buys time but the wave always wins',()=>{
  for(const origin of [-620,9,812]){
    function chase(speed){
      const v={...spawn(),z:origin}
      for(let i=0;i<14*60;i++){
        const age=i/60
        const {water,surge}=localFlood(flood(1000,age,origin),v.z)
        const {drift,footing}=current(water,surge)
        if(drift>.92)return {age,distance:v.z-origin}
        if(age>=3.8)move(v,0,speed?1:0,Math.PI,footing/60,obstacles,speed===2)
      }
      assert.fail('wave never caught player')
    }
    const still=chase(0),walk=chase(1),run=chase(2)
    assert.ok(still.age>5&&still.age<7&&still.age<walk.age&&walk.age<run.age)
    assert.ok(run.distance>30)
  }
})
test('preset sizes have distinct reactions and the punchline waits for the wave',()=>{
  assert.equal(new Set([.001,.1,1,1000].map(d=>say(d,1,null,0))).size,4)
  assert.equal(say(1000,9,9,15),'')
  assert.match(say(1000,11,9,15),/metric/)
})
