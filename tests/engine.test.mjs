import test from 'node:test'
import assert from 'node:assert/strict'
import { makeCase } from '../public/find-the-killer/engine.mjs'

test('the guest register and the first case stay stable across reloads', () => {
  const { names, clues, answer } = makeCase(1)
  assert.equal(names.length, 1024)
  assert.equal(new Set(names).size, 1024)
  assert.ok(names.every(name => /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(name)))
  assert.equal(answer, 'James Turner')
  assert.equal(clues[0].test('Clara'), true)
  assert.equal(clues[0].test('Clarity'), false)
  const repeat = makeCase(1025)
  assert.equal(repeat.answer, answer)
  assert.deepEqual(repeat.clues.map(c => c.text), clues.map(c => c.text))
  assert.deepEqual(repeat.names, names)
})

test('each of the 1,024 cases narrows the pool ten times to one distinct culprit', () => {
  const answers = new Set()
  for (let i = 1; i <= 1024; i++) {
    const { names, clues, answer, ending } = makeCase(i)
    assert.equal(clues.length, 10)
    assert.ok(ending)
    let pool = names
    for (const { text, hint, test } of clues) {
      assert.ok(text && hint)
      const prev = pool.length
      pool = pool.filter(test)
      assert.ok(pool.length < prev, 'No elimination in case ' + i + ' for ' + text)
      assert.ok(test('  ' + answer.toLowerCase().replace(' ', '   ') + '  '))
      for (const input of [null, undefined, ' ', '#@!', 'A', 'A B', ' A   B ', 'Ann Lee Jones']) {
        assert.equal(typeof test(input), 'boolean')
      }
    }
    assert.deepEqual(pool, [answer], 'Ambiguous solution in case ' + i)
    answers.add(answer)
  }
  assert.equal(answers.size, 1024)
})

import {clockPuzzle,keyPuzzle} from '../public/find-the-killer/locks.mjs'

test('reflections and key tags are solvable across replays', () => {
  for (let i=1;i<=1024;i++) {
    const {reflected,answer}=clockPuzzle(i)
    const minutes=Number(answer.slice(0,-2))*60+Number(answer.slice(-2))
    assert.equal((minutes+reflected)%720,0)
    const puzzle=keyPuzzle(i)
    const possible=puzzle.tags.filter(([key])=>puzzle.tags.filter(([,tag])=>
      tag.includes(key.toLowerCase()) !== tag.includes('isn’t')
    ).length===1)
    assert.deepEqual(possible.map(([name])=>name),[puzzle.answer])
  }
})
