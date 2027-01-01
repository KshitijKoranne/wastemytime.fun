import {repeat} from './route.mjs'
const limit=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
export const spawn=()=>({x:-4.65,z:9,stride:0})
export function move(view,side,forward,angle,dt,obstacles,running=false){
  const speed=(running?7.6:3.35)*dt/Math.max(1,Math.hypot(side,forward))
  const dx=speed*(side*Math.cos(angle)-forward*Math.sin(angle))
  const dz=speed*(-side*Math.sin(angle)-forward*Math.cos(angle))
  const occupied=(x,z)=>obstacles.some(p=>Math.abs(x-p.x)<p.w && Math.abs(z-repeat(p.z,z))<p.d)
  const x=limit(view.x+dx,-5.77,5.77)
  const z=view.z+dz
  const lastX=view.x,lastZ=view.z
  if(!occupied(x,view.z))view.x=x
  if(!occupied(view.x,z))view.z=z
  const distance=Math.hypot(view.x-lastX,view.z-lastZ)
  view.stride+=distance*3
  return distance
}

export function walking(stick,guide){
  const held=new Set()
  const sprint=document.querySelector('#sprint')
  let run=false
  function toggle(value){
    run=value
    sprint.textContent=run?'Stop':'Run'
    if(run)guide.hidden=true
    sprint.setAttribute('aria-pressed',run)
  }
  sprint.onclick=()=>toggle(!run)
  let pointer=null,side=0,forward=0
  function release(reset=true){
    pointer=null
    side=forward=0
    stick.firstElementChild.style.transform=''
    if(reset){held.clear();toggle(false)}
  }
  addEventListener('blur',release)
  document.addEventListener('visibilitychange',release)
  addEventListener('keydown',event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||event.target.matches('input,select,textarea')||document.querySelector('dialog[open]'))return
    const code=event.code
    if(code==='ShiftLeft'||code==='ShiftRight'){held.add(code);return}
    if(!['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code))return
    event.preventDefault()
    held.add(code)
    guide.hidden=true
  })
  addEventListener('keyup',event=>held.delete(event.code))
  function aim(e){
    if(pointer!==e.pointerId)return
    const rect=stick.getBoundingClientRect()
    const dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2
    const r=rect.width*.32
    const scale=Math.max(r,Math.hypot(dx,dy))
    side=dx/scale
    forward=-dy/scale
    stick.firstElementChild.style.transform='translate('+side*r+'px,'+(-forward*r)+'px)'
  }
  stick.onpointerdown=e=>{
    if(pointer!==null)return
    pointer=e.pointerId
    stick.setPointerCapture(pointer)
    guide.hidden=true
    aim(e)
  }
  stick.onpointermove=aim
  stick.onlostpointercapture=e=>{if(e.pointerId===pointer)release(false)}
  return {
    release,
    get running(){return run||held.has('ShiftLeft')||held.has('ShiftRight')},
    step(view,angle,dt,obstacles){
      const key=(a,b)=>Number(held.has(a)||held.has(b))
      return move(view,side+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),
        (forward+key('KeyW','ArrowUp')-key('KeyS','ArrowDown'))||(run?1:0),angle,dt,obstacles,this.running)
    }
  }
}
