export function countFor(number){
  return Math.min(16,3+Math.floor(number*.75))
}

export function wave(number, score = 0) {
  const total=countFor(number)
  // Shuffle a repeatable set of starting squares so retrying keeps the puzzle.
  let seed=Math.imul(number,2654435761)
  function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  const depth=number<4 ? 3 : number<9 ? 4 : 5
  const squares=Array.from({length:8*depth},(_,i)=>({x:i%8,y:1+Math.floor(i/8)}))
  const pawns=[]
  for(let i=0;i<total;i++){
    const [p]=squares.splice(Math.floor(random()*squares.length),1)
    pawns.push(p)
  }
  return {
    number,score,total,left:total,cols:8,rows:8,pawns,
    queen:{x:3,y:7},route:[],focus:3,streak:0,best:0,time:0,result:null,
    next:1.2,interval:Math.max(.34,1.1-number*.055),step:null
  }
}

function advance(g){
  // Rotate the queue. A blocked pawn waits for its file to clear.
  if(!g.step && g.time>=g.next){
    const p=g.pawns.find(p=>!g.pawns.some(other=>other.x===p.x && other.y===p.y+1)
      && !(g.queen.x===p.x && g.queen.y===p.y+1))
    g.next=g.time+g.interval
    if(p)g.step={pawn:p,start:g.time,progress:0}
  }
  if(!g.step)return
  const s=g.step
  const t=Math.min(1,(g.time-s.start)/.22)
  s.progress=t*t*(3-2*t)
  if(s.progress<1)return
  const p=s.pawn
  g.step=null
  if(g.queen.x===p.x && g.queen.y===p.y+1)return
  p.y++
  g.pawns.splice(g.pawns.indexOf(p),1)
  g.pawns.push(p)
}

// A tap off the queen's lines takes a diagonal followed by a straight move.
export function path(q, target) {
  const dx = target.x-q.x, dy = target.y-q.y
  const d = Math.min(Math.abs(dx),Math.abs(dy))
  if (!dx && !dy) return []
  if (!d || Math.abs(dx)===Math.abs(dy)) return [target]
  return [{x:q.x+Math.sign(dx)*d,y:q.y+Math.sign(dy)*d},target]
}

export function dash(g,target) {
  if (g.result || target.x<0 || target.x>=g.cols || target.y<0 || target.y>=g.rows) return
  if (g.route.length) { g.queued=target; return }
  g.route = path(g.queen,target)
  g.streak = 0
}

// Advance in small steps so even a long dash cannot skip a pawn.
export function tick(g,seconds,onHit=()=>{}) {
  while (seconds>0 && !g.result) {
    const dt = Math.min(seconds,1/120)
    seconds -= dt
    const slow = Math.min(g.focusActive ? g.focus : 0,dt)
    g.focus -= slow
    if (!g.focus) g.focusActive = false
    const elapsed = dt - slow*.8
    g.time += elapsed
    if (g.resetStreak) { g.streak=0; g.resetStreak=false }
    const q = g.queen, end = g.route[0]
    if (end) {
      const dist = Math.hypot(end.x-q.x,end.y-q.y)
      const fraction = Math.min(1,dt*g.cols*3.4/dist)
      q.x += (end.x-q.x)*fraction
      q.y += (end.y-q.y)*fraction
      if (fraction===1) {
        Object.assign(q,end)
        g.route.shift()
        if (!g.route.length && g.queued) {
          g.route=path(q,g.queued)
          g.queued=null
          g.resetStreak=true
        }
      }
    }
    advance(g)
    for (let i=g.pawns.length-1;i>=0;i--) {
      const p = g.pawns[i]
      const y=p.y+(g.step?.pawn===p ? g.step.progress : 0)
      if (Math.hypot(p.x-q.x,y-q.y)<.69) {
        if(g.step?.pawn===p)g.step=null
        g.pawns.splice(i,1)
        g.left--
        if (end) g.streak++
        else g.streak = 1
        g.best = Math.max(g.best,g.streak)
        g.score += 10*Math.min(10,g.streak)
        onHit({x:p.x,y},g.streak)
      } else if (p.y>=g.rows-1) {
        g.result='lost'
        g.breach=p
        return
      }
    }
    if (!g.left) g.result='won'
  }
}
