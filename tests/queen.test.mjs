import test from 'node:test'
import assert from 'node:assert/strict'
import {wave,path,dash,tick} from '../public/queen-vs-pawns/engine.mjs'

test('formations vary without filling the board, including late waves',()=>{
  let previous=[]
  for(let n=1;n<=1000;n++){
    const g=wave(n)
    assert.equal(g.cols,8)
    assert.equal(g.rows,8)
    assert.ok(g.total<=16 && g.total>=previous.length)
    assert.equal(g.left,g.pawns.length)
    const squares=g.pawns.map(p=>p.x+8*p.y).sort()
    assert.equal(new Set(squares).size,g.total)
    assert.notDeepEqual(squares,previous)
    assert.deepEqual(g.pawns,wave(n).pawns)
    previous=squares
  }
})

test('one pawn lifts, moves a single square, lands and waits',()=>{
  const g=wave(1)
  g.pawns=[{x:2,y:1},{x:2,y:2},{x:4,y:1}]
  tick(g,1.3)
  assert.equal(g.step.pawn,g.pawns[1])
  assert.ok(g.step.progress>0 && g.step.progress<1)
  tick(g,.7)
  assert.equal(g.step,null)
  assert.deepEqual(g.pawns,[{x:2,y:1},{x:4,y:1},{x:2,y:3}])
})

test('aiming off-axis produces a diagonal then a straight line',()=>{
  assert.deepEqual(path({x:2,y:8},{x:5,y:1}),[{x:5,y:5},{x:5,y:1}])
  const g=wave(1)
  g.pawns=[{x:4,y:2}]
  g.left=1
  dash(g,{x:-1,y:3})
  assert.equal(g.route.length,0)
  dash(g,{x:4,y:0})
  tick(g,1)
  assert.equal(g.result,'won')
  assert.equal(g.score,10)
})

test('sweeps score multiple captures and accept a second tap mid-move',()=>{
  const g=wave(4)
  g.pawns=Array.from({length:8},(_,x)=>({x,y:0}))
  g.left=8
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
  tick(g,45)
  assert.equal(g.result,'lost')
  assert.equal(g.score,30)
  const before=structuredClone(g)
  tick(g,2)
  assert.deepEqual(g,before)
})
