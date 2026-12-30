{
  let elapsed = 0, start = performance.now()
  try {elapsed = Number(sessionStorage.wasted) || 0} catch {}
  function tick(){
    const now = performance.now()
    if (!document.hidden) elapsed += now - start
    start = now
    const seconds = Math.floor(elapsed/1000)
    const label = document.querySelector('time')
    if(label) label.textContent = [Math.floor(seconds/60), seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
    try {sessionStorage.wasted = elapsed} catch {}
  }
  window.addEventListener('pageshow',()=>{
    try {elapsed = Number(sessionStorage.wasted) || elapsed} catch {}
    start = performance.now()
    tick()
  })
  document.addEventListener('visibilitychange',()=>{start=performance.now()})
  setInterval(tick,1000)
}
