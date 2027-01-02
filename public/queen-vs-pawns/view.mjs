import {path} from './engine.mjs'

// Draw polished pieces once, then scale them with the board perspective.
function piece(queen) {
  const sprite=document.createElement('canvas')
  sprite.width=120
  sprite.height=160
  const c=sprite.getContext('2d')
  c.translate(60,143)
  const tones=queen ? ['#984507','#ffd059','#ffffdd','#ffd362','#b3620b','#ffdc78'] :
    ['#060e26','#294578','#719ee6','#293e79','#070f2c','#4466ac']
  const metal=c.createLinearGradient(-40,0,40,0)
  tones.forEach((color,i)=>metal.addColorStop(i/5,color))
  function shape(d,fill=metal){
    const outline=new Path2D(d)
    c.fillStyle=fill
    c.fill(outline)
    c.strokeStyle=queen?'#844315':'#070e24'
    c.lineWidth=2
    c.stroke(outline)
  }
  function ball(x,y,r){
    const gloss=c.createRadialGradient(x-r*.36,y-r*.48,1,x,y,r)
    gloss.addColorStop(0,queen?'#fff':'#bcdcff')
    gloss.addColorStop(.32,tones[3])
    gloss.addColorStop(.85,tones[4])
    gloss.addColorStop(1,tones[5])
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fillStyle=gloss
    c.fill()
    c.stroke()
  }
  c.fillStyle='#09132866'
  c.beginPath()
  c.ellipse(4,2,48,12,0,0,Math.PI*2)
  c.fill()
  shape('M-43 -6Q-44 -23 -30 -24H30Q44 -23 43 -6C42 8 -42 8 -43 -6')
  shape('M-33 -22Q-9 -38 -16 -62H16Q9 -38 33 -22Q33 -11 0 -12Q-33 -11 -33 -22')
  shape('M-24 -55Q-33 -68 -18 -69H18Q33 -68 24 -55Q0 -48 -24 -55')
  if(queen){
    shape('M-20 -65L-40 -115L-18 -94L-18 -125L0 -98L18 -125L18 -94L40 -115L20 -65Q0 -59 -20 -65')
    for(const x of [-40,-18,18,40]) ball(x,Math.abs(x)===40?-115:-125,7)
    shape('M0 -109L9 -87L0 -73L-9 -87Z','#f05d3f')
  } else ball(0,-85,26)
  return sprite
}

export function display(canvas){
  const c=canvas.getContext('2d')
  const queen=piece(true), pawn=piece(false)
  const floor=document.createElement('canvas')
  const ctx=floor.getContext('2d')
  let width,height,dx,dy,g,trail=[],hits=[]
  const scale=y=>.79+.21*(y+.5)/g.rows
  const X=(x,y)=>width/2+(x+.5-g.cols/2)*dx*scale(y)
  const Y=y=>height*.07+(y+.5)*dy
  function square(x,y,color){
    ctx.fillStyle=color
    ctx.beginPath()
    for(const [u,v] of [[x-.5,y-.5],[x+.5,y-.5],[x+.5,y+.5],[x-.5,y+.5]]) ctx.lineTo(X(u,v),Y(v))
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle=color
    ctx.lineWidth=.6
    ctx.stroke()
  }
  function resize(){
    if(!g)return
    const ratio=Math.min(devicePixelRatio,2)
    floor.width=canvas.width=width=Math.round(canvas.clientWidth*ratio)
    floor.height=canvas.height=height=Math.round(canvas.clientHeight*ratio)
    dx=width*.96/g.cols
    dy=height*.88/g.rows
    ctx.shadowColor='#ff313e'
    ctx.shadowBlur=dy*.55
    ctx.fillStyle='#ff525c'
    ctx.fillRect(width*.02,Y(g.rows-.5),width*.96,dy*.13)
    ctx.shadowBlur=0
    for(let y=0;y<g.rows;y++)for(let x=0;x<g.cols;x++){
      const dark=(x+y)%2
      square(x,y,y===g.rows-1 ? dark?'#ad233e':'#ff5860' : dark?'#52688d':'#d2e1f3')
    }
    const wash=ctx.createLinearGradient(0,0,0,height)
    wash.addColorStop(0,'#4472d04a')
    wash.addColorStop(1,'#fff0')
    ctx.globalCompositeOperation="source-atop"
    ctx.fillStyle=wash
    ctx.fillRect(0,0,width,height)
  }
  new ResizeObserver(()=>{resize();draw(null,performance.now())}).observe(canvas)
  function target(event){
    const rect=canvas.getBoundingClientRect()
    const y=((event.clientY-rect.top)/rect.height*height-height*.07)/dy-.5
    const x=((event.clientX-rect.left)/rect.width-.5)*width/(scale(y)*dx)+(g.cols-1)/2
    if(x<-.6||x>g.cols-.4||y< -1||y>g.rows-.45)return null
    const col=Math.max(0,Math.min(g.cols-1,Math.round(x)))
    const p=g.pawns.find(p=>p.x===col && Math.abs(p.y-y-.32)<.55)
    return {x:col,y:Math.max(0,Math.min(g.rows-1,Math.round(p?.y ?? y)))}
  }
  function ring(p,color,r){
    c.beginPath()
    c.ellipse(X(p.x,p.y),Y(p.y),r*dx*scale(p.y),r*dy*.78,0,0,Math.PI*2)
    c.strokeStyle=color
    c.lineWidth=dx*.065
    c.stroke()
  }
  function draw(aim,now) {
    c.drawImage(floor,0,0)
    const q=g.queen
    if(g.route.length||trail.length)trail.push({...q,now})
    trail=trail.filter(p=>now-p.now<240)
    if(trail.every(p=>p.x===q.x && p.y===q.y))trail=[]
    c.save()
    c.lineCap='round'
    c.shadowColor='#ffba29'
    c.shadowBlur=dx*.3
    for(let i=1;i<trail.length;i++){
      const a=trail[i-1],b=trail[i]
      c.beginPath()
      c.moveTo(X(a.x,a.y),Y(a.y))
      c.lineTo(X(b.x,b.y),Y(b.y))
      c.strokeStyle='#fff4ac'
      c.lineWidth=dx*.18*i/trail.length
      c.stroke()
    }
    if(aim && !g.route.length){
      c.beginPath()
      c.moveTo(X(q.x,q.y),Y(q.y))
      for(const p of path(q,aim)) c.lineTo(X(p.x,p.y),Y(p.y))
      c.setLineDash([dx*.12,dx*.17])
      c.lineWidth=dx*.07
      c.strokeStyle='#fff'
      c.stroke()
      c.setLineDash([])
      ring(aim,'#fff',.42)
    }
    ring(q,'#fff4a6',.56)
    c.restore()
    for(const p of [...g.pawns,q].sort((a,b)=>a.y-b.y)){
      const size=dx*scale(p.y)*(p===q?1.06:.9)
      if(p.y>g.rows-4 && p!==q)ring(p,'#ff384a',.46)
      c.drawImage(p===q?queen:pawn,X(p.x,p.y)-size/2,Y(p.y)-size*1.19,size,size*4/3)
    }
    hits=hits.filter(h=>now-h.now<440)
    for(const h of hits){
      const t=(now-h.now)/440
      c.globalAlpha=1-t
      ring(h,'#ffe78a',.35+t)
      c.fillStyle='#fff8ba'
      for(let i=0;i<8;i++){
        c.fillRect(X(h.x,h.y)+Math.cos(i*.785)*dx*t,Y(h.y)+Math.sin(i*.785)*dy*t,dx*.1,dx*.1)
      }
      c.globalAlpha=1
    }
    if(g.breach)ring(g.breach,'white',.6)
  }
  return {target,draw,load(game){g=game;trail=[];hits=[];resize()},hit(p,now){hits.push({...p,now})}}
}
