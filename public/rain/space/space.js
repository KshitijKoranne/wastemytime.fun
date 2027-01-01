import {Matrix3,Vector3} from '../three.module.js'
import {impact,distance,rainAt} from './impact.mjs'
import {globe} from './globe.js'

import {localMap} from './local.js'
const $=s=>document.querySelector(s)
const canvas=$('#earth'),art=$('#art'),c=art.getContext('2d')
const size=$('#size'),slider=$('#slider'),report=$('#report'),go=$('#go')
const pi=Math.PI,rad=pi/180,clamp=x=>Math.min(1,Math.max(0,x))
const fmt=x=>x.toLocaleString('en-US',{maximumSignificantDigits:3})
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const basis=new Matrix3(),hit=new Vector3()
const start=[74,21]
let w,h,r,x,y,lon,lat,land,drag,shot,frame,planet
let cities,levels,local,city='',ocean=false,offline=false
const search=$('#search'),matches=$('#matches')
function showMap(open,focus=true){
  if(open&&(offline||Math.abs(lat)>84||shot?.reach>2500))return
  $('#map').hidden=!open
  $('#hint').hidden=!open
  $('#joke').hidden=!open||!shot?.done
  $('#joke').textContent=shot?.line||''
  $('#hint').textContent=shot?.done?'Tap for rain totals · Darker means wetter':'Tap the map to aim'
  $('#orbit').classList.toggle('local',open)
  $('#view').textContent=open?'Globe':'Local map'
  if(!open)return
  if(ocean)layer(false)
  local??=localMap((a,b)=>pick(a,b,'',false),()=>{
    offline=true
    showMap(false)
    report.textContent='Map tiles unavailable · Globe still works'
  })
  local(lat,lon,shot?.done?shot:null,focus)
}
function pick(a,b,name='',focus=true){
  city=name
  search.value=''
  matches.hidden=true
  reset()
  aim(a,b)
  if(!$('#map').hidden)showMap(Math.abs(lat)<=84,focus)
}
function normal(str){return str.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function lookup(){
  const query=normal(search.value.trim())
  matches.replaceChildren()
  matches.hidden=!query
  if(!query)return
  const hits=cities.filter(([name])=>normal(name).startsWith(query)).slice(0,5)
  for(const [name,country,b,a] of hits){
    const btn=document.createElement('button')
    btn.type='button'
    btn.textContent=name+' · '+country
    btn.onclick=()=>pick(a,b,name)
    matches.append(btn)
  }
  if(!hits.length)matches.textContent='No match. Try a nearby city.'
}
function length(m){
  if(m>=1000)return fmt(m/1000)+' km'
  if(m>=1)return fmt(m)+' m'
  if(m>=.001)return fmt(m*1000)+' mm'
  return fmt(m*1e6)+' µm'
}
function layer(sea){
  ocean=sea
  if(sea)showMap(false)
  $('#sea').setAttribute('aria-pressed',sea)
  $('#rain').setAttribute('aria-pressed',!sea)
  $('#view').disabled=offline||Math.abs(shot.lat)>84||shot.reach>2500
  const stats=$('#stats')
  stats.replaceChildren()
  function row(label,value){
    const box=document.createElement('div'),num=document.createElement('b')
    num.textContent=value
    box.append(label,num)
    stats.append(box)
  }
  function note(text){
    const p=document.createElement('p')
    p.textContent=text
    stats.append(p)
  }
  if(sea){
    row('Sea level rise','+'+length(shot.rise))
    row('New ocean area',shot.wet?fmt(shot.wet)+' km²':'Below grid scale')
    note('If the entire drop reached the ocean, this is how much higher the sea would settle worldwide.')
    note(shot.wet?'Spin Earth to see new coastlines in cyan.':'The rise is smaller than the first 1 m map band.')
  }else{
    row('Shower radius',fmt(shot.reach)+' km')
    row('Rain at centre',length(shot.peak))
    row('Average rain',length(shot.peak/2))
    const [number,power]=shot.energy.toExponential(2).split('e+')
    row('Entry energy',number+' × 10'+[...power].map(n=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[+n]).join('')+' J')
    const nearest=shot.nearby.filter(p=>p.km>1).slice(0,2)
    for(const {name,km} of nearest)row(name+' · '+fmt(km)+' km',length(rainAt(km,shot)))
    note(shot.nearby.length?shot.nearby.length.toLocaleString('en-US')+(shot.nearby.length===1?' mapped place':' mapped places')+' inside the shower. Rain totals exclude runoff.':'No mapped city centres inside the shower.')
  }
  report.replaceChildren()
  const punch=document.createElement('b')
  punch.textContent=sea?(shot.rise>10?'Time to buy a houseboat.':'Someone top up the ocean?'):shot.line
  report.append(punch,sea?'Ocean rise · '+length(shot.rise):'Rainfall · '+fmt(shot.area)+' km²')
}
let seed=459
const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
const stars=Array.from({length:260},()=>[rnd(),rnd(),rnd()])
function aim(a,b){
  lon=((a+180)%360+360)%360-180
  lat=Math.min(90,Math.max(-90,b))
  const u=Math.sin(lon*rad),v=Math.cos(lon*rad),s=Math.sin(lat*rad),t=Math.cos(lat*rad)
  basis.set(v,-u*s,u*t, 0,t,s, -u,-v*s,v*t)
  land=planet.locate(lon,lat)
  $('#view').disabled=offline||Math.abs(lat)>84||shot?.reach>2500
  $('#target').textContent=(city||land||'Open water')+' · '+Math.abs(lat).toFixed(1)+'°'+(lat<0?'S':'N')+' '+Math.abs(lon).toFixed(1)+'°'+(lon<0?'W':'E')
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
  const t=shot?(now-shot.start)/1000*shot.rate:-1
  const progress=reduced.matches?1:clamp((t-1.2)/2.4)
  const front=shot?shot.angle*(1-(1-progress)**3):0
  const zoom=shot&&!ocean&&!shot.moved&&shot.angle<.15&&(t>=1.2||reduced.matches)?Math.round(.26/shot.angle):1
  planet.draw(basis,hit,ocean?0:front,1-progress,zoom,ocean?shot.index:-1)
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
      $('#setup').hidden=true
      $('#results').hidden=false
      $('#where').textContent=shot.place+' · '+size.value+' km'
      layer(false)
      go.textContent='Replay'
      if(shot.reach<1000&&Math.abs(lat)<80&&!offline)showMap(true)
    }
  }
}
function reset(){
  shot=null
  ocean=false
  $('#setup').hidden=false
  $('#results').hidden=true
  report.textContent='Drag to rotate · Tap Earth to aim'
  $('#view').disabled=offline||Math.abs(lat)>84
  go.textContent='Drop it!'
}
function refresh(){
  reset()
  const km=+size.value
  $('#width').textContent=$('#spread').value+'×'
  $('#velocity').textContent=$('#speed').value+' km/s'
  go.disabled=!size.validity.valid
  $('#volume').textContent=go.disabled?'1 to 1,000 km':fmt(Math.PI*km**3/6)+' km³'
  if(!go.disabled)slider.value=100*Math.log10(km)
  slider.style.setProperty('--fill',slider.value/3+'%')
  document.querySelectorAll('.presets button').forEach((b,i)=>b.setAttribute('aria-pressed',km===10**i))
  render()
}
function init(){
  $('#view').onclick=()=>{showMap($('#map').hidden);render()}
  $('#sea').onclick=()=>{layer(true);render()}
  $('#rain').onclick=()=>{layer(false);render()}
  $('#edit').onclick=()=>pick(shot.lon,shot.lat,shot.city)
  search.oninput=lookup
  search.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();matches.firstElementChild?.click()}
    if(e.key==='Escape')matches.hidden=true
  }
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#searchBox'))matches.hidden=true})
  $('#spread').oninput=$('#speed').oninput=size.oninput=refresh
  slider.oninput=()=>{size.value=+(10**(slider.value/100)).toPrecision(3);refresh()}
  document.querySelectorAll('.presets button').forEach((b,i)=>b.onclick=()=>{size.value=10**i;refresh()})
  $('#about').onclick=()=>$('dialog').showModal()
  $('#close').onclick=()=>$('dialog').close()
  $('form').onsubmit=e=>{
    e.preventDefault()
    const km=+size.value
    if(shot?.done){
      city=shot.city
      aim(shot.lon,shot.lat)
    }
    showMap(false)
    reset()
    $('#view').disabled=true
    search.value=''
    matches.hidden=true
    const speed=+$('#speed').value
    const data=impact(km,+$('#spread').value,speed,levels)
    const nearby=cities.map(([name,,a,b])=>({name,km:distance(lat,lon,a,b)})).filter(p=>p.km<data.reach).sort((a,b)=>a.km-b.km)
    const place=city||land||'Open water'
    const line=!land&&!city?'The ocean ordered a refill.':
      km>=500?'Earth is now a water park.':
      data.peak>1000?'I regret the metric system.':
      data.peak>100?'Goodbye roads. Hello gondolas.':
      data.peak>10?'The drains have resigned.':'I said a light shower.'
    hit.set(0,0,1).applyMatrix3(basis)
    shot={...data,nearby,lon,lat,city,place,start:performance.now(),line,rate:.8+speed/40}
    report.textContent='Incoming over '+place+'…'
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
    city=''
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
    pick(Math.atan2(v.x,v.z)/rad,Math.asin(v.y)/rad)
  }
  canvas.onlostpointercapture=()=>drag=null
  canvas.onkeydown=e=>{
    const delta={ArrowRight:[5,0],ArrowLeft:[-5,0],ArrowUp:[0,5],ArrowDown:[0,-5]}[e.key]
    if(delta){e.preventDefault();pick(lon+delta[0],lat+delta[1])}
  }
  const restart=$('#restart')
  restart.onclick=()=>{
    drag=null
    restart.form.reset()
    matches.replaceChildren()
    showMap(false)
    pick(...start)
    refresh()
    restart.form.scrollTop=0
  }
  restart.disabled=false
  aim(...start)
  refresh()
  new ResizeObserver(resize).observe(canvas)
  document.fonts.ready.then(()=>render())
}
go.disabled=true
report.textContent='Finding Earth…'
try{
  const file=name=>fetch('/rain/space/'+name).then(r=>r.json())
  const [landData,places,bands,response]=await Promise.all([file('../land.json'),file('cities.json'),file('levels.json'),fetch('/rain/space/relief.bin.gz')])
  cities=places
  levels=bands
  const bytes=await response.arrayBuffer()
  const decoded=new Uint8Array(bytes).length===3240000?bytes:await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  planet=globe(canvas,landData,new Uint8Array(decoded))
  init()
}catch(error){
  report.textContent='Couldn’t open Earth. Check WebGL and reload the page.'
  console.error(error)
}
