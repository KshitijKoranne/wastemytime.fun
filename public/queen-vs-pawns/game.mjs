import {wave,dash,tick,countFor} from './engine.mjs'
import {display} from './view.mjs'

const $=selector=>document.querySelector(selector)
const canvas=$('canvas'), view=display(canvas), modal=$('dialog')
let combo=0, game, running, aim, pointer, last, frame, comboUntil, action
let record=0
try {record=Number(localStorage.queenBest)||0} catch {}

function load(number, score){
  game=wave(number,score)
  view.load(game)
  aim=null
  running=false
  comboUntil=0
  $('#wave').textContent=number
  $('#record').textContent='Best score · '+record.toLocaleString()
  $('#pause').disabled=true
  $('#slow').disabled=false
  render(performance.now())
}

function render(now){
  view.draw(aim,now)
  const status=now<comboUntil ? combo+" in one sweep!" :
    !running ? 'Tap a pawn to start · Wave '+game.number :
    game.pawns.some(p=>p.y>=6) ? 'Defend rank 1!' : 'Sweep through multiple pawns for bonus points.'
  if($('#status').textContent!==status)$('#status').textContent=status
  $('#count').textContent=game.left
  $('#score').textContent=game.score.toLocaleString()
  $('#slow').setAttribute('aria-pressed',!!game.focusActive)
  $('#slow span').textContent=(Math.ceil(game.focus*10)/10).toFixed(1)+'s'
  $('#slow').disabled=!game.focus
}
function loop(now){
  if(modal.open)return
  if(running){
    tick(game,Math.min(.1,Math.max(0,(now-last)/1000)),(p,n)=>{
      view.hit(p,now)
      if(n>1){combo=n;comboUntil=now+700}
    })
  }
  last=now
  render(now)
  if(game.result){
    const won=game.result==='won'
    const earned=game.score-initialScore
    show(won?'Wave '+game.number+' cleared':'A pawn got through',
      (won?'Next wave · '+countFor(game.number+1)+' pawns':'A pawn reached rank 1 on wave '+game.number)+
      '\n\n'+(game.total-game.left)+' captured · '+earned+' points\nBest sweep · '+game.best+' in one move',
      won?'Next wave':'Retry wave',()=>begin(won?game.number+1:game.number,won?game.score:initialScore))
  } else if(running)frame=requestAnimationFrame(loop)
}

let initialScore
function begin(n=1,score=0){
  initialScore=score
  load(n,score)
}
function save(){
  if(game.score<=record)return
  record=game.score
  $("#record").textContent="Best score · "+record.toLocaleString()
  try{localStorage.queenBest=record}catch{}
}
function show(title,text,label,callback){
  cancelAnimationFrame(frame)
  save()
  aim=null
  pointer=null
  $('h2').textContent=title
  $('#message').textContent=text
  $('#primary').textContent=label
  $('#reset').hidden=label==='Got it'
  action=callback
  modal.showModal()
}
function resume(){
  last=performance.now()
  loop(last)
}
modal.oncancel=e=>{if(game.result)e.preventDefault()}
modal.onclose=()=>action()
$('#reset').onclick=()=>{action=()=>begin()}
$('#pause').onclick=()=>show('Paused','Wave '+game.number+' · '+game.left+' left','Resume',resume)
$('#help').onclick=()=>show('How to play',
  'Stop every pawn before it reaches rank 1 (the bottom row). Pawns take turns moving one square at a time.\n\nTap a square or hold and drag to preview. The queen sweeps through every pawn in her path. She moves diagonally first, then straight if needed.\n\nTap Slow time to switch it on or off. You have 3 seconds per wave.\n\nKeyboard · Arrows to aim, Enter to move, Space to slow time, Esc to pause.',
  'Got it',resume)
$('#slow').onclick=()=>{game.focusActive=!game.focusActive;render(performance.now())}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && running && !modal.open)$('#pause').click()
})
window.addEventListener('pagehide',save)

function move(){
  if(!aim)return
  dash(game,aim)
  aim=null
  if(!running && game.route.length){
    running=true
    $('#pause').disabled=false
    resume()
  }
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0)return
  pointer=e.pointerId
  canvas.setPointerCapture(pointer)
  aim=view.target(e)
  render(performance.now())
}
canvas.onpointermove=e=>{
  if(pointer===e.pointerId || e.pointerType==='mouse'){
    aim=view.target(e)
    if(!running)render(performance.now())
  }
}
canvas.onpointerup=e=>{
  if(pointer!==e.pointerId)return
  pointer=null
  aim=view.target(e)
  move()
}
canvas.onpointercancel=canvas.onpointerleave=()=>{
  aim=null
  if(!running)render(performance.now())
}
document.onkeydown=e=>{
  if(modal.open)return
  if(e.key==='Escape'){e.preventDefault();return $('#pause').click()}
  if(e.target.tagName==='BUTTON' && [' ','Enter'].includes(e.key))return
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(dir){
    const p=aim||game.queen
    aim={x:Math.min(game.cols-1,Math.max(0,Math.round(p.x)+dir[0])),
      y:Math.min(game.rows-1,Math.max(0,Math.round(p.y)+dir[1]))}
    canvas.focus()
    render(performance.now())
  } else if(e.key==='Enter')move()
  else if(e.key===' ' && !e.repeat)$('#slow').click()
  else return
  e.preventDefault()
}
begin()
