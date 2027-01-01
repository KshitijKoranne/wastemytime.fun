export const normalize = name => name.trim().replace(/\s+/g,' ').toLowerCase()

export function guestIndex(names){
  const guests = new Set(names.map(normalize))
  const firstNames = new Set([...guests].map(name=>name.split(' ')[0]))
  return name=>{
    const value=normalize(name)
    if(!value)return 'empty'
    if(guests.has(value))return 'full'
    if(firstNames.has(value))return 'first'
    if(names.some(name=>name.toLowerCase().startsWith(value)))return 'partial'
    return 'unknown'
  }
}

export function locked(state,i){
  return (i===4 && !state.safe) || (i===8 && !state.keys) ||
    (i===2 && !state.mirror) || (i===6 && state.dial!==3)
}

export function unlockedCount(state,checks,kind){
  let count=state.count
  if(kind!=='full' && kind!=='first')return count
  while(count<10 && !locked(state,count-1) && checks.slice(0,count).every(Boolean)) count++
  return count
}

export function loadProgress(saved,answer){
  const state={count:1,guess:'',hints:[],misses:0,mirror:false,dial:0,solved:false,safe:false,keys:false}
  if(!saved || typeof saved!=='object')return state
  if(Number.isInteger(saved.count))state.count=Math.max(1,Math.min(10,saved.count))
  if(typeof saved.guess==='string')state.guess=saved.guess.slice(0,48)
  if(Number.isSafeInteger(saved.misses)&&saved.misses>=0)state.misses=saved.misses
  for(const field of ['mirror','safe','keys'])state[field]=saved[field]===true
  if(Number.isInteger(saved.dial)&&saved.dial>=0&&saved.dial<=3)state.dial=saved.dial
  for(let i=0;i<state.count-1;i++){
    if(locked(state,i))state.count=i+1
  }
  if(Array.isArray(saved.hints))state.hints=[...new Set(saved.hints.filter(i=>Number.isInteger(i)&&i>=0&&i<state.count))]
  state.solved=saved.solved===true&&state.count===10&&normalize(state.guess)===normalize(answer)
  return state
}
