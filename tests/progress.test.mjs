import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCase} from '../public/find-the-killer/engine.mjs'
import {clockPuzzle,clockEntry} from '../public/find-the-killer/locks.mjs'
import {registerView} from '../public/find-the-killer/register.mjs'
import {guestIndex,unlockedCount,loadProgress} from '../public/find-the-killer/progress.mjs'

const {names,clues,answer}=makeCase(1)
const identify=guestIndex(names)
test('invented names never advance, but listed first names still work',()=>{
  const count=name=>unlockedCount({count:1},clues.map(c=>c.test(name)),identify(name))
  assert.equal(count('aaaaa zzzzz'),1)
  assert.equal(count('aaaaa'),1)
  assert.equal(count(' Clara '),2)
  assert.equal(count(' Agnes   DAVIES '),3)
})
test('case progress resumes with all four locks enforced',()=>{
  const checks=clues.map(c=>c.test(answer))
  const state=loadProgress(null,answer)
  for(const [count,unlock] of [[3,{mirror:true}],[5,{safe:true}],[7,{dial:3}],[9,{keys:true}],[10,{}]]){
    state.count=unlockedCount(state,checks,'full')
    assert.equal(state.count,count)
    assert.deepEqual(loadProgress(JSON.parse(JSON.stringify(state)),answer),state)
    Object.assign(state,unlock)
  }
  assert.equal(loadProgress({...state,guess:answer,solved:true},answer).solved,true)
  assert.equal(loadProgress({count:10,guess:null,solved:true,hints:'bad'},answer).count,3)
})
test('safe accepts valid compact or colon times, including every case answer',()=>{
  for(let n=1;n<=1024;n++){
    const {answer}=clockPuzzle(n)
    assert.equal(clockEntry(answer),answer)
    assert.equal(clockEntry(answer.slice(0,-2)+':'+answer.slice(-2)),answer)
  }
  assert.equal(clockEntry('03:20'),'320')
  for(const bad of ['32:0','3-20','13:23','2:61','3:2','3a20'])assert.equal(clockEntry(bad),null)
})
test('every suspect appears exactly once across pages under each earlier-clue filter',()=>{
  let pool=names
  for(const [index,expected] of [1024,288,155,97,58,35,19,11,6,4].entries()){
    assert.equal(pool.length,expected)
    for(let size=4;size<=20;size++){
      const all=[]
      for(let page=0;page*size<pool.length;page++){
        const view=registerView(pool,new Set(),'',false,page,size)
        assert.equal(view.remaining,expected)
        all.push(...view.visible)
      }
      assert.equal(new Set(all).size,expected)
      assert.deepEqual(all,pool)
    }
    pool=pool.filter(clues[index].test)
  }
})
test('counts respect search, active clues, crossed-out names and empty pages',()=>{
  const pool=names.filter(clues[0].test)
  const crossed=new Set([...pool.slice(0,44),names.find(n=>!pool.includes(n))])
  const view=registerView(pool,crossed,'',false,0,8)
  assert.equal(view.remaining,244)
  assert.equal(view.removedCount,44)
  const query=pool[0].split(' ')[0]
  const matches=pool.filter(n=>n.startsWith(query+' '))
  for(const removed of [true,false]){
    const result=registerView(pool,crossed,query+' *',removed,99,20)
    assert.equal(result.remaining+result.removedCount,matches.length)
    assert.deepEqual(result.visible,matches.filter(n=>crossed.has(n)===removed))
  }
  assert.equal(registerView(pool,crossed,'xyz',false,8,10).start,0)
})
