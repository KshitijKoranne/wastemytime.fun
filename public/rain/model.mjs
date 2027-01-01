export function describe(mm){
  const litres=Math.PI*mm**3/6e6
  const [factor,unit]=litres<.001?[1e6,'µL']:litres<1?[1000,'mL']:litres<1e6?[1,'L']:litres<1e9?[1e-6,'million L']:[1e-9,'billion L']
  const volume=(litres*factor).toLocaleString('en-US',{maximumSignificantDigits:3})+' '+unit
  const label=mm<.5?'Misty drizzle':mm<3?'Normal rain':mm<=6?'Heavy rain':mm<30?'Marbles':mm<75?'Golf balls':mm<180?'Grapefruits':mm<500?'Beach balls':mm<1800?'Washing machines':mm<5000?'Small cars':mm<20000?'Houses':mm<100000?'Apartment blocks':mm<500000?'Skyscrapers':'A whole neighbourhood'
  return {label,litres,volume}
}
// Solve 15 - 5t - 6t² = 0 once for the drop's contact with the pavement.
export const impactTime=(Math.sqrt(385)-5)/12
export const giantImpact=3
export function crossedImpact(previous,now,delay){
  const first=delay+impactTime
  if(now<first)return false
  return previous<first || Math.floor((now-first)/1.7)>Math.floor((previous-first)/1.7)
}
export function flood(d,t,origin=9){
  const giant=d>=5
  const after=t-giantImpact
  const wall=giant?Math.min(12,1.48/.62+4.8*Math.log10(d/5)):0
  const crest=giant?waveFront(t,origin):-100
  const rise=giant?Math.min(1,Math.max(0,after/1.85)):Math.min(1,Math.max(0,(t-impactTime)/6))
  const water=rise*(giant?wall*.62:Math.min(1.48,d**1.65*.72))
  const surge=0
  return {crest,water,surge,height:after>=0?wall:0}
}

// Shared current for pedestrians, cars and the viewer. Ease off the ground
// before tyres start to lift. Once adrift, feet no longer drive motion.
export function current(water,surge=0){
  const ease=x=>{const v=Math.min(1,Math.max(0,x));return v*v*(3-2*v)}
  const drift=Math.max(ease((water-.18)/.26),ease(surge*2))
  const float=Math.max(ease((water-.32)/.34),ease(surge))
  return {drift,float,flow:2.9+surge*3.8,footing:1-drift}
}

// The crest starts slowly. Even at full sprint the player cannot outrun
// the accelerating wave. Positions are measured along the winding street.
export function waveFront(age,origin){
  const t=Math.max(0,age-giantImpact)
  return origin-21+3*t+.86*t*t
}
export function localFlood(storm,z){
  if(!storm.height)return storm
  const gap=storm.crest-z
  const wet=Math.max(0,Math.min(1,(gap+2)/4))
  return {water:storm.water*wet+storm.height*Math.exp(-((gap/3.5)**2)),surge:Math.max(0,1-Math.abs(gap)/5)}
}
