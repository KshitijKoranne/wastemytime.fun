import {makeCase} from './engine.mjs'
import {setupRegister,resetRegister} from './register.mjs'

import {guestIndex,locked as sealed,unlockedCount,normalize,loadProgress} from './progress.mjs'
import {clockPuzzle,keyPuzzle,clockEntry} from './locks.mjs'

const $ = selector => document.querySelector(selector)
const requested = Number(new URLSearchParams(location.search).get('case'))
const caseNumber = Number.isInteger(requested) && requested>=1 && requested<=1024 ? requested : 1
const {names,clues,answer,ending} = makeCase(caseNumber)
const key = 'ashford-v2-'+caseNumber
let saved
try {saved=JSON.parse(localStorage.getItem(key))} catch {}
const state=loadProgress(saved,answer)
const identify=guestIndex(names)
const input = $('.field input')
const evidence = $('#evidence')
const message = $('#message')
const matches = () => normalize(input.value) === normalize(answer)
const safe=clockPuzzle(caseNumber), keys=keyPuzzle(caseNumber)
const locked = i => sealed(state,i)
const latest = () => state.count-1
const save = () => {
  try {localStorage.setItem(key, JSON.stringify(state))} catch {}
}
$('.case').textContent = 'CASE NO. '+String(caseNumber).padStart(3,'0')
input.value = state.guess
$('#list').onclick = setupRegister({
  dialog:$('#register'), names,caseNumber,
  onPick(name){input.value=name; update(); $('.field').scrollIntoView({block:'nearest'})},
  getClue:()=>locked(latest()) ? 'Decipher the note on your desk first.' : clues[latest()].text,
  matchesEarlier:name=>clues.slice(0,latest()).every(c=>c.test(name))
})
function shift(text,offset){
  return text.toUpperCase().replace(/[A-Z]/g,l=>String.fromCharCode(65+(l.charCodeAt(0)-65+offset+26)%26))
}
function drawLock(card,i){
  const puzzle=i===4?safe:keys
  card.querySelector('p').textContent=puzzle.text
  const choices=document.createElement('div')
  choices.className='choices'
  const error=document.createElement('div')
  error.setAttribute('role','status')
  const attempt=value=>{
    if(value!==puzzle.answer){
      error.textContent=i===4?'The safe stays shut. Try another time.':'The key sticks. Try another.'
      return
    }
    state[i===4?'safe':'keys']=true
    render()
    update()
  }
  if(i===4){
    const face=document.createElementNS('http://www.w3.org/2000/svg','svg')
    face.setAttribute('viewBox','-54 -54 108 108')
    face.setAttribute('class','clock')
    face.setAttribute('aria-hidden','true')
    face.innerHTML='<circle r="51"/><circle r="47"/>'+Array.from({length:12},(_,j)=>'<path d="M0 -40V-45" transform="rotate('+j*30+')"/>').join('')+
      '<path stroke-width="4" d="M0 0V-25" transform="rotate('+safe.reflected/2+')"/><path d="M0 0V-36" transform="rotate('+safe.reflected*6+')"/><circle r="2" fill="currentColor"/>'
    card.querySelector('p').before(face)
    choices.innerHTML='<input aria-label="Time on the clock" inputmode="numeric" maxlength="5" placeholder="H:MM"><button>Open safe</button>'
    const time=choices.querySelector('input')
    const submit=()=>{
      const entry=clockEntry(time.value)
      if(entry)attempt(entry)
      else error.textContent='Use a 12-hour time like 4:05 or 405.'
    }
    time.onkeydown=e=>{if(e.key==='Enter')submit()}
    choices.querySelector('button').onclick=submit
  }else{
    for(const [key,tag] of keys.tags){
      const button=document.createElement('button')
      button.innerHTML='<strong><svg viewBox="0 0 24 24"><circle cx="6" cy="9" r="4"/><path d="M10 9h12m-2 0v5m-4-5v3"/></svg> '+key+'</strong> '+tag
      button.onclick=()=>attempt(key)
      choices.append(button)
    }
  }
  card.append(choices,error)
}
function addNote(i){
  const card=document.createElement('article')
  card.className='note'
  card.innerHTML='<b>CLUE '+String(i+1).padStart(2,'0')+' / 10 <span></span></b><p></p>'
  const p=card.querySelector('p')
  p.textContent=clues[i].text
  if(locked(i) && (i===4||i===8)) drawLock(card,i)
  else if(locked(i)){
    const action=document.createElement('button')
    if(i===2){
      p.className='mirror'
      action.textContent='Read in a mirror'
      action.onclick=()=>{state.mirror=true; render(); update()}
    }else{
      p.textContent=shift(clues[i].text,3-state.dial)
      action.textContent='↶ Shift back one letter'
      action.onclick=()=>{state.dial++; render(); update()}
    }
    card.append(action)
  }
  if(state.hints.includes(i)){
    const hint=document.createElement('small')
    hint.textContent=locked(i)&&i===4?safe.hint:locked(i)&&i===8?keys.hint:locked(i) ? (i===2?'Flip the writing using the mirror.':'Turn each letter back three places. The message will unlock automatically.') : clues[i].hint
    card.append(hint)
  }
  evidence.prepend(card)
}
function render(){
  evidence.replaceChildren()
  for(let i=0;i<state.count;i++) addNote(i)
}
function update(){
  message.textContent=''
  state.guess=input.value
  const kind=identify(input.value)
  const checks=clues.map(c=>c.test(input.value))
  const count=unlockedCount(state,checks,kind)
  while(state.count<count)addNote(state.count++)
  Array.from(evidence.children).forEach((card,index)=>{
    const i=latest()-index
    const ready=kind==='full'||(kind==='first'&&clues[i].firstOnly)
    const pass=ready&&i!==9&&!locked(i)&&checks[i]
    card.classList.toggle('pass',pass)
    card.querySelector('span').textContent=i===9?'FINAL':locked(i)?'SEALED':!ready?'':pass?'✓ MATCH':'× NO MATCH'
  })
  const firstFail=checks.indexOf(false)
  if(kind==='unknown'){
    message.textContent='Use a name from the suspect list.'
  }else if(kind==='first' && !locked(latest()) && firstFail!==-1 && !clues[firstFail].firstOnly){
    message.textContent='Add the guest’s surname to check the full name.'
  }else if((kind==='full'||kind==='first') && firstFail!==-1 && firstFail<latest()){
    message.textContent='Check clue '+(firstFail+1)+' again.'
  }
  if(kind==='full' && state.count===10 && checks.slice(0,9).every(Boolean)){
    message.textContent='The final clue is yours to judge. Who did it?'
  }
  $('.field button').textContent=state.count===10?'Accuse':'Check'
  $('#hint').hidden=state.hints.includes(latest())
  save()
}
$('#hint').onclick=()=>{
  const entry=$('.choices input')?.value
  state.hints.push(latest())
  render()
  if(entry) $('.choices input').value=entry
  update()
}
input.oninput=update
$('form').onsubmit=e=>{
  e.preventDefault()
  if(!input.value.trim()) {message.textContent='Enter a name or open the suspect list.';input.focus();return}
  if(identify(input.value)==='partial'){message.textContent='Finish typing the guest’s name.';return}
  if(identify(input.value)==='unknown'){
    message.textContent='That name isn’t on the guest list.';return
  }
  if(state.count<10 || locked(latest())){
    message.textContent=locked(latest())?'Solve the sealed clue below first.':'Try a name that matches clue '+(clues.slice(0,state.count).findIndex(c=>!c.test(input.value))+1)+'.'
    return
  }
  if(identify(input.value)!=='full'){
    message.textContent='Enter a full name from the suspect list.';return
  }
  if(!matches()){
    state.misses++
    message.textContent='The inspector finds an alibi. Try another name.'
  }else{
    state.solved=true
    solve()
  }
  save()
}
function solve(){
  $('form').hidden=evidence.hidden=true
  $('#solved').hidden=false
  $('#solved h2').textContent=answer
  $('#solved p').textContent=ending
  $('#solved small').textContent='10 clues solved · '+state.hints.length+(state.hints.length===1?' hint · ':' hints · ')+state.misses+' wrong accusation'+(state.misses===1?'':'s')
  $('#next').href='?case='+(caseNumber%1024+1)
}
$('#share').onclick=async()=>{
  const result='I cracked case '+caseNumber+' in Find the Killer with '+state.hints.length+(state.hints.length===1?' hint':' hints')+'. Can you solve it? '+location.href
  try {await navigator.clipboard.writeText(result);$('#share').textContent='Copied!'}
  catch {window.prompt('Copy your result',result)}
}
$('#help').onclick=()=>$('#instructions').showModal()
$('#instructions button').onclick=()=>$('#instructions').close()
$('#restart').onclick=()=>$('#confirm').showModal()
$('#confirm button').onclick=()=>$('#confirm').close()
$('#confirm .black').onclick=()=>{
  resetRegister(caseNumber)
  try {localStorage.removeItem(key)} catch {}
  location.reload()
}
render()
update()
if(state.solved)solve()
