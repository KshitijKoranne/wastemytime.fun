import {Matrix3,Vector3} from '../three.module.js'
import {impact,reaction} from './impact.mjs'
import {globe} from './globe.js'

const $=s=>document.querySelector(s)
const canvas=$('#earth'),art=$('#art'),c=art.getContext('2d')
const size=$('#size'),slider=$('#slider'),report=$('#report'),go=$('#go')
const pi=Math.PI,rad=pi/180,clamp=x=>Math.min(1,Math.max(0,x))
const fmt=x=>x.toLocaleString('en-US',{maximumSignificantDigits:3})
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const basis=new Matrix3(),hit=new Vector3()
let w,h,r,x,y,lon=74,lat=21,land,drag,shot,frame,planet
let seed=459
const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
const stars=Array.from({length:260},()=>[rnd(),rnd(),rnd()])
function aim(a,b){
  lon=((a+180)%360+360)%360-180
  lat=Math.min(90,Math.max(-90,b))
  const u=Math.sin(lon*rad),v=Math.cos(lon*rad),s=Math.sin(lat*rad),t=Math.cos(lat*rad)
  basis.set(v,-u*s,u*t, 0,t,s, -u,-v*s,v*t)
  land=planet.locate(lon,lat)
  $('#target').textContent=(land||'Open water')+' · '+Math.abs(lat).toFixed(1)+'°'+(lat<0?'S':'N')+' '+Math.abs(lon).toFixed(1)+'°'+(lon<0?'W':'E')
  render()
}
function resize(){
  const dpr=Math.min(devicePixelRatio,2)
  w=art.width=Math.round(canvas.clientWidth*dpr)
  h=art.height=Math.round(canvas.clientHeight*dpr)
  x=w/2;y=h*.51
  r=Math.min(w*.424,h*.315)
  planet.resize(w,h,r,y,dpr)
  render()
}
function dot(a,b,radius,color){
  c.fillStyle=color;c.beginPath();c.arc(a,b,radius,0,2*pi);c.fill()
}
function drop(a,b,d){
  c.save()
  c.translate(a,b)
  c.scale(d,d)
  c.rotate(-.56)
  c.lineCap='round'
  for(const i of [-.68,0,.68]){
    c.strokeStyle='#7defffaa';c.lineWidth=.12
    c.beginPath();c.moveTo(i,-.5);c.lineTo(i,-2.8+Math.abs(i));c.stroke()
  }
  const blue=c.createLinearGradient(0,-1.4,0,1)
  blue.addColorStop(0,'#d3ffff');blue.addColorStop(.52,'#42d8ff');blue.addColorStop(1,'#0479ff')
  c.fillStyle=blue;c.strokeStyle='#102540';c.lineWidth=.09
  c.beginPath();c.moveTo(0,-1.7);c.bezierCurveTo(-.12,-1,-1,-.6,-1,.08)
  c.bezierCurveTo(-1,1.4,1,1.4,1,.08);c.bezierCurveTo(1,-.6,.12,-1,0,-1.7);c.fill();c.stroke()
  c.strokeStyle='white';c.lineWidth=.13;c.beginPath();c.arc(0,.04,.69,2.55,3.7);c.stroke()
  dot(-.28,.63,.09,'white')
  c.restore()
}
function render(now=performance.now()){
  cancelAnimationFrame(frame)
  if(!r)return
  const t=shot?(now-shot.start)/1000:-1
  const progress=reduced.matches?1:clamp((t-1.2)/2.4)
  const front=shot?shot.angle*(1-(1-progress)**3):0
  const zoom=shot&&!shot.moved&&shot.angle<.15&&(t>=1.2||reduced.matches)?Math.round(.26/shot.angle):1
  planet.draw(basis,hit,front,1-progress,zoom)
  c.clearRect(0,0,w,h)
  for(const [a,b,d] of stars){
    if(Math.hypot(a*w-x,b*h-y)<r*1.05)continue
    const radius=.55+d**4*2.1
    dot(a*w,b*h,radius,'#d3ecffbb')
    if(d>.965){
      c.fillStyle='#fff'
      c.fillRect(a*w-1,b*h-9,2,18);c.fillRect(a*w-7,b*h-1,14,2)
    }
  }
  if(zoom>1){
    c.lineWidth=r*.025;c.strokeStyle='#102540'
    c.beginPath();c.arc(x,y,.38*r,0,pi*2);c.stroke()
    c.lineWidth=r*.012;c.strokeStyle='white';c.stroke()
    c.fillStyle='#102540';c.fillRect(x-r*.21,y+r*.32,r*.42,r*.17)
    c.textAlign='center';c.fillStyle='white';c.font=r*.12+'px Comic'
    c.fillText(zoom+'×',x,y+r*.45)
  }
  const d=r*(.065+.047*Math.log10(size.validity.valid?+size.value:1))
  if(!shot||t<1.2&&!reduced.matches){
    const f=1-clamp(t/1.2)**2
    drop(x-Math.min(x-d*1.3,r*1.02)*f,y-r*.87*f,d)
  }
  if(shot&&progress<1){
    if(t>=1.2){
      const u=clamp((t-1.2)/1.15)
      for(let i=0;i<52;i++){
        const a=i*2.4,len=r*(.3+stars[i][0])*u
        dot(x+Math.cos(a)*len,y+Math.sin(a)*len+r*.43*u*u,r*.038*(1-u),i%2?'white':'#6bf4ff')
      }
      c.save();c.translate(x,y-r*.24);c.rotate(-.13);c.globalAlpha=1-u**3
      c.font=r*.32+'px Comic';c.textAlign='center';c.strokeStyle='#0e203d';c.lineWidth=r*.043
      c.strokeText('SPLOOSH!',0,0);c.fillStyle='#ffdc49';c.fillText('SPLOOSH!',0,0);c.restore()
    }
    frame=requestAnimationFrame(render)
  }else{
    const a=Math.min(r*.08,Math.max(12,r*.053))
    for(const [color,width] of [['#102540',.36],['#ffd53c',.17]]){
      c.beginPath();c.arc(x,y,a,0,pi*2)
      for(let i=0;i<4;i++){
        const dx=Math.cos(i*pi/2)*a,dy=Math.sin(i*pi/2)*a
        c.moveTo(x+dx*.72,y+dy*.72);c.lineTo(x+dx*1.55,y+dy*1.55)
      }
      c.strokeStyle=color;c.lineWidth=a*width;c.stroke()
    }
    dot(x,y,a*.26,'#102540');dot(x,y,a*.15,'#ffdc49')
    if(shot&&!shot.done){
      shot.done=true
      const title=document.createElement('b')
      title.textContent=shot.line
      const result=shot.global?'Whole Earth · '+fmt(shot.depth)+' m deep':fmt(shot.area)+' km² under 10 m of water'
      report.replaceChildren(title,result)
      go.textContent='Drop again!'
    }
  }
}
function reset(){
  shot=null
  report.textContent='Drag to rotate · Tap Earth to aim'
  go.textContent='Drop it!'
}
function refresh(){
  reset()
  const km=+size.value
  go.disabled=!size.validity.valid
  $('#volume').textContent=go.disabled?'1 to 1,000 km':fmt(impact(km).volume)+' km³'
  if(!go.disabled)slider.value=100*Math.log10(km)
  slider.style.setProperty('--fill',slider.value/3+'%')
  document.querySelectorAll('.presets button').forEach((b,i)=>b.setAttribute('aria-pressed',km===10**i))
  render()
}
function init(){
  size.oninput=refresh
  slider.oninput=()=>{size.value=+(10**(slider.value/100)).toPrecision(3);refresh()}
  document.querySelectorAll('.presets button').forEach((b,i)=>b.onclick=()=>{size.value=10**i;refresh()})
  $('#about').onclick=()=>$('dialog').showModal()
  $('#close').onclick=()=>$('dialog').close()
  $('form').onsubmit=e=>{
    e.preventDefault()
    const km=+size.value
    const data=impact(km)
    hit.set(0,0,1).applyMatrix3(basis)
    shot={...data,start:performance.now(),line:reaction(km,land,data.global)}
    report.textContent='Incoming over '+(land||'open water')+'…'
    go.textContent='Relaunch'
    render()
  }
  canvas.onpointerdown=e=>{
    if(drag)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,lat,lon}
  }
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<4)return
    drag.moved=true
    if(!shot?.done)reset()
    else shot.moved=true
    const scale=w/canvas.clientWidth/r/rad
    aim(drag.lon-dx*scale,drag.lat+dy*scale)
  }
  canvas.onpointerup=e=>{
    if(drag?.id!==e.pointerId||drag.moved)return
    const a=(e.offsetX*w/canvas.clientWidth-x)/r,b=(y-e.offsetY*h/canvas.clientHeight)/r
    if(a*a+b*b>1)return
    const v=new Vector3(a,b,Math.sqrt(1-a*a-b*b)).applyMatrix3(basis)
    reset()
    aim(Math.atan2(v.x,v.z)/rad,Math.asin(v.y)/rad)
  }
  canvas.onlostpointercapture=()=>drag=null
  canvas.onkeydown=e=>{
    const delta={ArrowRight:[5,0],ArrowLeft:[-5,0],ArrowUp:[0,5],ArrowDown:[0,-5]}[e.key]
    if(delta){e.preventDefault();reset();aim(lon+delta[0],lat+delta[1])}
  }
  refresh()
  aim(lon,lat)
  new ResizeObserver(resize).observe(canvas)
  document.fonts.ready.then(()=>render())
}
go.disabled=true
report.textContent='Finding Earth…'
try{
  const response=await fetch('/rain/land.json')
  planet=globe(canvas,await response.json())
  init()
}catch(error){
  report.textContent='Couldn’t open Earth. Check WebGL and reload the page.'
  console.error(error)
}
