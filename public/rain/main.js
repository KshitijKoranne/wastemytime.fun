import * as T from './three.module.js'
import {buildCity} from './city.js'
import {buildActors} from './actors.js'
import {street,wetRoad} from './street.js'
import {comic} from './comic.js'
import {weather} from './weather.js'
import {describe,flood} from './model.mjs'

const $=s=>document.querySelector(s)
const canvas=$('#world'),input=$('#size'),unit=$('#unit'),slider=$('#slider')
const pause=$('#pause'),sound=$('#sound')
const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x))
let dirty=true
let size=.001,age=4,t=0,paused=false,drag=null,yaw=0,pitch=0
let audio,gain,muted=true
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
const lens=document.createElement('div')
lens.id='lens'
$('#wash').after(lens)
for(let i=0;i<28;i++){
  const bead=document.createElement('i')
  const w=6+Math.random()**2*35
  bead.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*91+'%;width:'+w+'px;height:'+w*1.2+'px;--drip:'+Math.random()*18+'vh'
  lens.append(bead)
}
function splash(){
  if(reduceMotion.matches)return
  for(const bead of lens.children){
    if(size<.5&&Math.random()>.37)continue
    bead.animate([
      {opacity:0,transform:'scale(.2)'},{offset:.08,opacity:.85,transform:'scale(1)'},
      {opacity:0,transform:'translateY(var(--drip)) scale(.68,1.22)'}
    ],{duration:850+Math.random()*1600,delay:Math.random()*190})
  }
}
function volume(){
  if(gain)gain.gain.setTargetAtTime(muted||paused||document.hidden?0:.13+Math.min(.25,size),audio.currentTime,.1)
}
sound.onclick=()=>{
  if(!audio){
    audio=new AudioContext()
    const buffer=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate)
    const data=buffer.getChannelData(0)
    let last=0
    for(let i=0;i<data.length;i++)data[i]=last=last*.74+(Math.random()-.5)*.57
    const noise=audio.createBufferSource()
    noise.buffer=buffer
    noise.loop=true
    gain=audio.createGain()
    gain.gain.value=0
    noise.connect(gain).connect(audio.destination)
    noise.start()
  }
  audio.resume()
  muted=!muted
  sound.title=muted?'Turn on rain sounds':'Mute rain'
  sound.setAttribute('aria-label',sound.title)
  sound.querySelector('path').setAttribute('d','M3 9h4l6-5v16l-6-5H3z'+(muted?'M17 10l5 5m0-5-5 5':'M16 8q4 4 0 8m3-11q7 7 0 14'))
  volume()
}
function setPause(value){
  paused=value
  for(const a of [...lens.getAnimations({subtree:true}),...$('#effect').getAnimations()])value?a.pause():a.play()
  pause.title=paused?'Resume':'Pause'
  pause.setAttribute('aria-label',pause.title)
  pause.querySelector('path').setAttribute('d',paused?'M6 4l13 8L6 20z':'M8 5v14M16 5v14')
  volume()
}
pause.onclick=()=>setPause(!paused)
document.addEventListener('visibilitychange',volume)
$('#about').onclick=()=>$('dialog').showModal()
$('#close').onclick=()=>$('dialog').close()
const mm=()=>Number(input.value)*Number(unit.value)
function refresh(){
  input.min=.1/unit.value
  input.max=1e6/unit.value
  const d=clamp(mm(),.1,1e6)
  slider.value=Math.log10(d)*100
  slider.style.setProperty('--fill',(Number(slider.value)+100)/7+'%')
  slider.setAttribute('aria-valuetext',d+' millimetres')
  const {label,volume}=describe(d)
  $('#scale').textContent=input.validity.valid?label:'Outside range'
  $('#volume').textContent=input.validity.valid?volume+' per drop':'Use 0.1 mm to 1 km'
  document.querySelectorAll('[data-mm]').forEach(btn=>btn.setAttribute('aria-pressed',Number(btn.dataset.mm)===mm()))
}
function setSize(d){
  unit.value=d>=1e6?1e6:d>=1000?1000:d>=10?10:1
  input.value=Number((d/unit.value).toPrecision(3))
  refresh()
}
slider.oninput=()=>setSize(10**(slider.value/100))
input.oninput=unit.onchange=refresh
document.querySelectorAll('[data-mm]').forEach(btn=>btn.onclick=()=>setSize(Number(btn.dataset.mm)))
function start(d){
  for(const a of lens.getAnimations({subtree:true}))a.cancel()
  dirty=true
  size=d
  age=0
  yaw=pitch=0
  setPause(false)
  volume()
}
$('form').onsubmit=e=>{e.preventDefault();start(mm()/1000)}
$('#reset').onclick=()=>{setSize(1);start(.001)}
refresh()
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];$('#guide').hidden=true}
canvas.onpointermove=e=>{
  if(!drag)return
  yaw=clamp(yaw+(e.clientX-drag[0])*.004,-1.55,1.55)
  pitch=clamp(pitch+(e.clientY-drag[1])*.004,-.6,1.21)
  dirty=true
  drag=[e.clientX,e.clientY]
}
canvas.onlostpointercapture=()=>drag=null
canvas.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return
  e.preventDefault()
  dirty=true
  yaw=clamp(yaw+({ArrowLeft:.08,ArrowRight:-.08}[e.key]||0),-1.55,1.55)
  pitch=clamp(pitch+({ArrowUp:.08,ArrowDown:-.08}[e.key]||0),-.6,1.21)
}

function run(){
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance'})
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(61,1,.08,180)
  camera.rotation.order='YXZ'
  scene.background=new T.Color(0x93d6ea)
  scene.fog=new T.Fog(0x9ed7ed,10,72)
  scene.add(new T.HemisphereLight(0xf1fbff,0xffdfce,1.95))
  const sun=new T.DirectionalLight(0xffefc9,1.85)
  sun.position.set(5,10,4)
  scene.add(sun)
  buildCity(scene)
  street(scene)
  const actors=buildActors(scene),rain=weather(scene),reflect=wetRoad(scene,camera,renderer),draw=comic(renderer)
  let previous=performance.now()
  const resize=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight
    renderer.setPixelRatio(Math.min(1.6,devicePixelRatio,Math.sqrt(1850000/(w*h))))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.fov=w<h?72:61
    camera.setViewOffset(w,h,w>760||w>h&&h<=530?Math.min(w*.18,h<530?115:185):0,0,w,h)
    camera.updateProjectionMatrix()
    dirty=true
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  function frame(now){
    const dt=paused?0:clamp((now-previous)/1000,0,.08)
    previous=now
    if(!paused||dirty||drag){
      t+=dt;age+=dt
      const {water,crest,surge,height}=flood(size,age)
      const huge=size>=5
      const ride=huge?clamp((age-4.45)/2.3):0
      const tilt=huge?(size>50?1.02:.77)*clamp(age*1.6)*clamp((3.4-age)/1.22):0
      const motion=reduceMotion.matches?0:1
      const bob=motion*ride*Math.sin(t*2.55)
      const contact=huge?4.73:1.37
      if(size>=.06&&age>=contact&&age-dt<contact)splash()
      if(gain&&!muted&&!paused&&!document.hidden&&huge&&age<7)gain.gain.setTargetAtTime(.38+.27*surge,audio.currentTime,.065)
      camera.position.set(-4.4+ride*3.8,1.76+Math.max(0,water-1.05)+bob*.23+surge*.38,9+ride*4.8)
      camera.rotation.set(clamp(.015+pitch+tilt-.1*ride+motion*surge*.23,-.8,1.47),-.215+yaw+ride*.28,motion*(ride*.07*Math.cos(t*1.8)+surge*.33))
      actors(t,dt,size,water,surge)
      rain(t,age,size,water)
      reflect(t,water,crest,height)
      draw(scene,camera)
      $('#wash').style.opacity=huge?clamp(1-Math.abs(age-4.92)/.79):0
      let effect=''
      if(huge){
        if(age<1)effect='Uh oh…'
        else if(age>4.35&&age<5.75)effect='WHOOSH!'
        else if(age>=5.75&&age<8)effect='You’re afloat!'
      }else if(size<.01&&age<.86)effect='Pitter patter'
      else if(size>=.01&&age>1.22&&age<2.12)effect=size<.1?'Plip!':size<1?'SPLAT!':'KERSPLASH!'
      if($('#effect').textContent!==effect){
        $('#effect').textContent=effect
        if(effect&&motion)$('#effect').animate([{scale:'.6'},{scale:'1.12'},{scale:'1'}],{duration:200})
      }
      dirty=false
    }
    requestAnimationFrame(frame)
  }
  frame(previous)
  $('#loading').remove()
}
try{run()}catch(error){
  console.error(error)
  $('#loading').textContent='This street needs WebGL 2. Try a browser with hardware acceleration enabled.'
}
