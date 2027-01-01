import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {impact,radius,distance,rainAt,surface} from '../public/rain/space/impact.mjs'
const read=name=>readFileSync(new URL('../public/rain/space/'+name,import.meta.url))
const levels=JSON.parse(read('levels.json'))
test('rain profile conserves the sphere volume, including wraparound distances',()=>{
  for(const km of [1,10,100,1000]){
    for(const spread of [1,12,30]){
      const shot=impact(km,spread,8,levels)
      let volume=0
      for(let i=0;i<100;i++){
        const arc=2*radius*Math.asin(Math.sqrt((i+.5)/100*shot.area/surface))
        volume+=rainAt(arc,shot)*shot.area/100000
      }
      assert.ok(Math.abs(volume/(Math.PI*km**3/6)-1)<1e-9)
      assert.equal(rainAt(shot.reach,shot),0)
    }
  }
  assert.ok(Math.abs(distance(0,179,0,-179)-222.39)<.01)
})
test('entry energy varies with speed squared, spread affects rainfall, sea rise depends on volume',()=>{
  const a=impact(10,12,8,levels),b=impact(10,24,16,levels)
  assert.equal(a.energy*4,b.energy)
  assert.equal(a.rise,b.rise)
  assert.ok(b.peak<a.peak)
  assert.ok(a.rise>.0014&&a.rise<.0015)
  let last=0
  for(let km=1;km<=1000;km++){
    const s=impact(km,12,8,levels)
    assert.ok(s.rise>last&&s.rise<=s.volume*1000/levels[0][1]+1e-9)
    last=s.rise
  }
})
test('ocean bands match the globe grid, with dry high ground and connected Pacific',()=>{
  const grid=gunzipSync(read('relief.bin.gz'))
  assert.equal(grid.length,3240000)
  assert.equal(grid[450*1800+100],0)
  assert.equal(grid[600*1800+1350],255)
  assert.ok(levels[0][1]/surface>.7&&levels[0][1]/surface<.72)
  assert.ok(JSON.parse(read('cities.json')).length>7000)
})
