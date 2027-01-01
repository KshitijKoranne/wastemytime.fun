export const radius=6371
export const surface=4*Math.PI*radius**2
const rad=Math.PI/180
export function distance(a,b,c,d){
  const h=Math.sin((c-a)*rad/2)**2+Math.cos(a*rad)*Math.cos(c*rad)*Math.sin((d-b)*rad/2)**2
  return 2*radius*Math.asin(Math.sqrt(Math.min(1,h)))
}
// Integrate the ocean area curve in km² × km up to the available volume.
// Each band only opens when the ocean can reach it through lower cells.
export function ocean(volume,levels){
  let left=volume
  for(let i=0;i<levels.length-1;i++){
    const [z,area]=levels[i]
    const band=(levels[i+1][0]-z)*area/1000
    if(left<band)return {rise:z+left*1000/area,wet:area-levels[0][1],index:i}
    left-=band
  }
  throw RangeError('Volume exceeds sampled ocean capacity')
}
export function impact(km,spread,speed,levels){
  const volume=Math.PI*km**3/6
  const reach=km*spread/2
  const angle=reach/radius
  const area=surface*Math.sin(angle/2)**2
  const peak=2000*volume/area
  const energy=.5*volume*1e12*(speed*1000)**2
  return {volume,angle,area,peak,reach,energy,...ocean(volume,levels)}
}
// Squared chord distance is proportional to spherical cap area. Linear
// falloff in this coordinate puts exactly half the peak over the mean.
export function rainAt(km,shot){
  if(km>=shot.reach)return 0
  return shot.peak*(1-(Math.sin(km/(2*radius))/Math.sin(shot.angle/2))**2)
}
