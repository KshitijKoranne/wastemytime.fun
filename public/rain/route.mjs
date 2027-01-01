// x is measured from the street centre and z is progress along the route.
// Recycle the blocks behind the player, keeping the same coordinates for
// moving traffic, rain, the flood front and the camera.
export const length=100
const k=2*Math.PI/length
export const bend=z=>11*(Math.cos((z-9)*k)-1)
export const heading=z=>Math.atan(-11*k*Math.sin((z-9)*k))
export const repeat=(z,near)=>z+length*Math.round((near-z)/length)
export const inJunction=z=>Math.abs(repeat(z,-24)+24)<4

export function blocks(group,center){
  const copies=[group,group.clone(),group.clone()]
  group.parent.add(copies[1],copies[2])
  return z=>{
    const offset=repeat(center,z)-center
    copies.forEach((part,index)=>{part.position.z=offset+(index-1)*length})
  }
}
