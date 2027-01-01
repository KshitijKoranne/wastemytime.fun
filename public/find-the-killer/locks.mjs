// A reflection reverses the minute hand as well as the hour hand.
export function clockPuzzle(n){
  const reflected = (520 + (n-1)*35) % 720
  const format = t => (Math.floor(t/60)||12)+':'+String(t%60).padStart(2,'0')
  return {
    reflected, text:'The safe opens at the time of the murder. In the mirror, the hall clock read '+format(reflected)+'. What time was it?',
    hint:'Subtract the reflection from 12:00. Try '+format((720-reflected)%720)+'.',
    answer:format((720-reflected)%720).replace(':','')
  }
}
export function keyPuzzle(n){
  const keys=['Brass','Silver','Iron']
  const a=keys[n%3],b=keys[(n+1)%3],c=keys[(n+2)%3]
  return {
    text:'Three keys. Only one tag tells the truth. Which key opens the witness’s trunk?',
    tags:keys.map(k=>[k,k===a?'“It’s the '+b.toLowerCase()+' key.”':k===b?'“It isn’t '+b.toLowerCase()+'.”':'“It isn’t '+c.toLowerCase()+'.”']),
    hint:'The '+a.toLowerCase()+' and '+b.toLowerCase()+' tags contradict each other. One must be true, so the '+c.toLowerCase()+' tag must be false.',
    answer:c
  }
}

// Allow compact input on phone number pads as well as H:MM and HH:MM.
export function clockEntry(value){
  const match=/^(0?[1-9]|1[0-2]):?([0-5]\d)$/.exec(value.trim())
  return match ? Number(match[1])+match[2] : null
}
