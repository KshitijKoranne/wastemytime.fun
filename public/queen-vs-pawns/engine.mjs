export function wave(number, score = 0) {
  const cols = number < 4 ? 8 : number < 6 ? 10 : 14
  const rows = cols + (cols === 14 ? 6 : 3)
  const total = 2 ** (number - 1)
  const game = {
    number, score, cols, rows, total, left:total, spawned:0,
    queen:{x:Math.floor(cols/2), y:rows-1}, route:[], pawns:[],
    focus:3, streak:0, best:0, time:0, result:null
  }
  const depth = Math.min(Math.ceil(total/cols), Math.floor(rows*.45))
  for (let y=depth-1; y>=0; y--) spawn(game,y)
  return game
}

function spawn(g,y) {
  const amount = Math.min(g.cols,g.total-g.spawned)
  for (let i=0;i<amount;i++) {
    const x = amount===1 ? g.queen.x : Math.floor((i+.5)*g.cols/amount)
    const id = g.spawned++
    const variation = ((x*17 + g.number*7)%13)/12
    const speed = (.55 + .09*g.number) * (.78 + variation*.44)
    g.pawns.push({x,y,speed,id})
  }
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
    for (let i=g.pawns.length-1;i>=0;i--) {
      const p = g.pawns[i]
      p.y += elapsed*p.speed
      if (Math.hypot(p.x-q.x,p.y-q.y)<.69) {
        g.pawns.splice(i,1)
        g.left--
        if (end) g.streak++
        else g.streak = 1
        g.best = Math.max(g.best,g.streak)
        g.score += 10*Math.min(10,g.streak)
        onHit(p,g.streak)
      } else if (p.y>=g.rows-1) {
        g.result='lost'
        g.breach=p
        return
      }
    }
    if (!g.left) g.result='won'
    if (g.spawned<g.total && g.pawns.every(p=>p.y>=1)) spawn(g,0)
  }
}
