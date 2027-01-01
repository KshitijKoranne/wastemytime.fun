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
export function flood(d,t){
  const giant=d>=5
  const after=t-giantImpact
  const wall=giant?Math.min(12,1.48/.62+4.8*Math.log10(d/5)):0
  const crest=giant?-12+after*12:-100
  const rise=giant?Math.min(1,Math.max(0,after/1.85)):Math.min(1,Math.max(0,(t-impactTime)/6))
  const water=rise*(giant?wall*.62:Math.min(1.48,d**1.65*.72))
  const surge=giant?Math.max(0,1-Math.abs(crest-8)/13):0
  return {crest,water,surge,height:after>=0?wall:0}
}
