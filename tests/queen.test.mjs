import test from 'node:test'
import assert from 'node:assert/strict'
import {wave,path,dash,tick} from '../public/queen-vs-pawns/engine.mjs'

test('waves double, fit the board and keep excess pawns in reserve',()=>{
  for(let n=1;n<=12;n++){
    const g=wave(n)
    assert.equal(g.left,2**(n-1))
    assert.equal(new Set(g.pawns.map(p=>p.x+g.cols*p.y)).size,g.spawned)
    assert.ok(g.pawns.every(p=>p.x>=0 && p.x<g.cols && p.y<g.rows-1))
  }
  const g=wave(9)
  tick(g,1.5)
  assert.ok(g.spawned>126)
  assert.equal(g.left,256)
})

test('aiming off-axis produces a diagonal then a straight line',()=>{
  assert.deepEqual(path({x:2,y:8},{x:5,y:1}),[{x:5,y:5},{x:5,y:1}])
  const g=wave(1)
  dash(g,{x:-1,y:3})
  assert.equal(g.route.length,0)
  dash(g,{x:4,y:0})
  tick(g,1)
  assert.equal(g.result,'won')
  assert.equal(g.score,10)
})

test('sweeps score multiple captures and accept a second tap mid-move',()=>{
  const g=wave(4)
  g.focusActive=true
  dash(g,{x:0,y:0})
  dash(g,{x:g.cols-1,y:0})
  tick(g,1)
  assert.equal(g.result,'won')
  assert.ok(g.best>=7)
  assert.ok(g.score>80)
})

test('slow time runs out and a breach ends play',()=>{
  const g=wave(2,30)
  g.focusActive=true
  tick(g,4)
  assert.equal(g.focus,0)
  assert.ok(Math.abs(g.time-1.6)<.001)
  tick(g,30)
  assert.equal(g.result,'lost')
  assert.equal(g.score,30)
  const before=structuredClone(g)
  tick(g,2)
  assert.deepEqual(g,before)
})
