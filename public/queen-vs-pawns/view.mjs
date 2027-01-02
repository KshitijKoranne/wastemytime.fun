import {path} from './engine.mjs'

// Draw polished pieces once, then scale them with the board perspective.
function piece(queen) {
  const sprite=document.createElement('canvas')
  sprite.width=120
  sprite.height=160
  const c=sprite.getContext('2d')
  c.translate(60,143)
  const tones=queen ? ['#795531','#eed7ab','#fffef5','#fff7de','#bb9763','#fff5ce'] :
    ['#100f0f','#312b26','#70665c','#302d29','#0f100e','#50483d']
  const metal=c.createLinearGradient(-40,0,40,0)
  tones.forEach((color,i)=>metal.addColorStop(i/5,color))
  function shape(d,fill=metal){
    const outline=new Path2D(d)
    c.fillStyle=fill
    c.fill(outline)
    c.strokeStyle=queen?'#46301e':'#100e0c'
    c.lineWidth=2
    c.stroke(outline)
  }
  function ball(x,y,r){
    const gloss=c.createRadialGradient(x-r*.36,y-r*.48,1,x,y,r)
    gloss.addColorStop(0,queen?'#fff':'#afa79d')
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
  const X=x=>width/2+(x-3.5)*dx
  const Y=y=>X(y)
  function resize(){
    if(!g)return
    const ratio=Math.min(devicePixelRatio,2)
    floor.width=canvas.width=width=Math.round(canvas.clientWidth*ratio)
    floor.height=canvas.height=height=width
    dx=dy=width/8.8
    const wood=ctx.createLinearGradient(0,0,width,height)
    for(const [i,color] of ['#a36a42','#603923','#895633','#54311e','#976441'].entries())
      wood.addColorStop(i/4,color)
    ctx.fillStyle=wood
    ctx.fillRect(0,0,width,height)
    ctx.strokeStyle='#efcb9255'
    ctx.lineWidth=width*.003
    ctx.strokeRect(width*.01,width*.01,width*.98,width*.98)
    ctx.strokeStyle='#351e13'
    ctx.lineWidth=width*.007
    ctx.strokeRect(X(-.5),Y(-.5),8*dx,8*dy)
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font='bold '+dx*.235+'px Georgia,serif'
    for(let x=0;x<8;x++){
      for(let y=0;y<8;y++){
        ctx.fillStyle=(x+y)%2?'#74916a':'#f5e7c6'
        ctx.fillRect(X(x-.5),Y(y-.5),dx+.5,dy+.5)
      }
      ctx.fillStyle='#ffedc7'
      for(const edge of [-.7,7.7]){
        ctx.fillText('abcdefgh'[x],X(x),Y(edge))
        ctx.fillText(8-x,X(edge),Y(x))
      }
    }
  }
  new ResizeObserver(()=>{resize();draw(null,performance.now())}).observe(canvas)
  function target(event){
    const rect=canvas.getBoundingClientRect()
    const x=Math.floor((event.clientX-rect.left)/rect.width*8.8-.4)
    const y=Math.floor((event.clientY-rect.top)/rect.height*8.8-.4)
    return x>=0 && x<8 && y>=0 && y<8 ? {x,y} : null
  }
  function ring(p,color,r){
    c.beginPath()
    c.ellipse(X(p.x,p.y),Y(p.y),r*dx,r*dy,0,0,Math.PI*2)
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
    ring(q,'#ffe684',.46)
    c.restore()
    for(const p of [...g.pawns,q]){
      const t=g.step?.pawn===p ? g.step.progress : 0
      const lift=Math.sin(Math.PI*t)
      const y=p.y+t
      const size=dx*(p===q ? .75 : .74)*(1+lift*.1)
      if(p.y===6 && p!==q)ring(p,'#bc4128',.44)
      if(t){
        c.fillStyle='#20180d44'
        c.beginPath()
        c.ellipse(X(p.x),Y(y)+dy*.29,dx*.29,dy*.09,0,0,Math.PI*2)
        c.fill()
      }
      c.drawImage(p===q?queen:pawn,X(p.x)-size/2,Y(y)+dy*(.34-.14*lift)-size*1.19,size,size*4/3)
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
