export const radius=6371
export const surface=4*Math.PI*radius**2
export function impact(km){
  const volume=Math.PI*km**3/6
  const area=Math.min(surface,volume/.01)
  const angle=2*Math.asin(Math.sqrt(area/surface))
  return {volume,area,angle,depth:1000*volume/area,global:area===surface}
}
export function reaction(km,land,global){
  if(global)return km>=700?'Earth is now a water park.':'Anyone seen the continents?'
  if(!land)return km<20?'The ocean barely blinked.':'The ocean ordered a refill.'
  if(km<5)return 'Somebody get a towel.'
  if(km<50)return 'The drains have resigned.'
  return 'Goodbye roads. Hello gondolas.'
}
