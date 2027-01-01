import * as T from './three.module.js'

// All façades use local coordinates. Positive depth points towards the road.
import {bend,blocks} from './route.mjs'

export function buildCity(scene) {
  const city = new T.Group()
  city.name = 'Market Street'
  scene.add(city)
  let seed = 771
  function random() {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0
    return seed / 4294967296
  }
  const pick = list => list[Math.floor(random() * list.length)]
  const dark = 0x202939, stone = 0xe5d8c1, steel = 0x425467
  const interiors = [0xffcf84,0xffdd9c,0xffe5af,0xffc381]
  const lit = new T.MeshBasicMaterial()
  const paint = new T.MeshLambertMaterial()
  const box = new T.BoxGeometry()
  const drum = new T.CylinderGeometry(.5,.5,1,12)
  const cone = new T.ConeGeometry(.5,1,12)
  const shrub = new T.DodecahedronGeometry(.5,0)
  const batches = new Map()
  const transform = new T.Object3D()
  const shear=new T.Matrix4()
  let slope=0,shift=0
  function solid(x,y,z,w,h,d,color,geometry=box,glow=false,tilt=0,roll=0) {
    const key=geometry.id + ':' + glow
    if(!batches.has(key)) batches.set(key,{geometry,glow,tiles:[]})
    transform.position.set(x,y,z)
    transform.scale.set(w,h,d)
    transform.rotation.set(tilt,0,roll)
    transform.updateMatrix()
    transform.matrix.premultiply(shear)
    batches.get(key).tiles.push([transform.matrix.clone(),new T.Color(color)])
  }
  function flush() {
    for(const {geometry,glow,tiles} of batches.values()) {
      const group = new T.InstancedMesh(geometry,glow?lit:paint,tiles.length)
      tiles.forEach(([matrix,color],i)=>{
        group.setMatrixAt(i,matrix)
        group.setColorAt(i,color)
      })
      city.add(group)
    }
    batches.clear()
  }

  // Rows in the sign atlas hold either a fascia or up to four marquee signs.
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const ctx=canvas.getContext('2d')
  const vertices=[], uvs=[], indices=[]
  let row=0
  function lettering(text,fg,bg,side,x,y,z,w,h,vertical=false){
    const width=vertical?256:1024, height=vertical?768:192
    let cx,cy
    if (vertical) {
      cx=1024 + (row%4)*256
      cy=Math.floor(row/4)*768
      row++
    } else {
      cx=0
      cy=signIndex++*192
    }
    ctx.fillStyle=bg
    ctx.fillRect(cx,cy,width,height)
    ctx.strokeStyle=fg
    ctx.lineWidth=5
    ctx.strokeRect(cx+10,cy+10,width-20,height-20)
    ctx.fillStyle=fg
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    if(vertical) {
      ctx.font='900 150px Arial, sans-serif'
      const step=(height-90)/text.length
      Array.from(text).forEach((c,i)=>ctx.fillText(c,cx+width/2,cy+49+(i+.5)*step,210))
    } else {
      ctx.font=text==='Bellini'?'italic bold 150px Georgia, serif':'900 132px Arial, sans-serif'
      ctx.fillText(text,cx+width/2,cy+height*.54,width-80)
    }
    const i=vertices.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
      const depth=z+(vertical?0:side*(u-.5)*w)
      vertices.push(x+(vertical?(u-.5)*w:0)+shift+depth*slope, y+(v-.5)*h, depth)
      uvs.push((cx+2+u*(width-4))/2048,1-(cy+2+(1-v)*(height-4))/2048)
    }
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  let signIndex=0

  const shops=[
    ['BOOKS',0x518e86,'#154244','#fff2c7',0xe58543],
    ['Bellini',0xe28764,'#a4342e','#ffedbc',0xd53d34],
    ['BAKERY',0xe6b96c,'#19434d','#ffe2ab',0x159b94],
    ['JAZZ',0xb87057,'#2c2943','#ffb333',0x3c3448],
    ['HOTEL',0xd9b990,'#06364b','#ffdf8a',0xd88a44],
    ['RECORDS',0x94b3b0,'#423047','#ffc5af',0xba4a3c],
    ['BLOOM',0xe7c68b,'#09665e','#ffeabb',0x318877],
    ['R I O',0xb66850,'#ffefc6','#c33324',0xda463c],
    ['DINER',0x85aead,'#154853','#ffcb84',0xd94038],
    ['MART',0xc58462,'#246657','#ffefce',0xf9a74d]
  ]
  function building(side,start,end,shopId,floors) {
    slope=(bend(start)-bend(end))/(start-end)
    shift=bend(start)-slope*start
    shear.makeShear(0,0,0,0,slope,0).setPosition(shift,0,0)
    const width=start-end-.08, center=(start+end)/2
    const [name,wall,bg,fg,accent]=shops[shopId]
    const trim=pick([stone,0xdac6a8,0xe2c792,0xb2b8aa])
    const height=4.6+floors*3
    const near=start>-28 && start<=14
    const foreground=near && start> -10
    const x=d=>side*(7.2-d)
    function block(d,y,u,depth,h,w,c,g=box,glow=false,tilt=0,roll=0){
      solid(x(d),y,center+u,depth,h,w,c,g,glow,tilt,roll)
    }
    const light=(d,y,u,depth,h,w,c)=>block(d,y,u,depth,h,w,c,box,true)
    const darkGlass=()=>pick([0x344960,0x34485a,0x52677d,0x253952])
    function plant(d,y,u,s) {
      block(d,y+.19*s,u,.48*s,.46*s,.48*s,0xb35734,drum)
      block(d,y+.66*s,u,.76*s,.86*s,.78*s,pick([0x428452,0x608a42,0x38765a]),shrub)
    }
    block(-5,height/2,0,10,height,width,wall)
    block(.05,2,0,.14,3.98,width,dark)
    block(0,4.28,0,.68,.24,width+.09,trim)
    block(0,4.07,0,.38,.16,width,steel)
    for(const edge of [-1,1]) {
      const u=edge*(width/2-.21)
      block(.13,2,u,.49,4,.37,trim)
      block(.12,2.95+height/2,u,.22,height-5.6,.18,wall)
      if(near) block(.24,height/2,u-edge*.26,.12,height,.12,steel,drum)
      // Exposed end walls at the cross street
      if((end===-20&&edge<0)||(start===-28&&edge>0)){
        for(let level=0;level<=floors;level++){
          for(let k=0;k<4;k++){
            block(-1.55-k*2.3,2.4+level*3,edge*width/2,1.4,1.84,.18,dark)
            light(-1.55-k*2.3,2.4+level*3,edge*(width/2+.11),1.23,1.7,.06,random()<.5?darkGlass():pick(interiors))
          }
        }
      }
    }

    const bays=Math.round((width-.8)/1.48), bw=(width-.8)/bays
    for(let bay=0;bay<bays;bay++){
      const u=(bay-(bays-1)/2)*bw
      const door=bay===1
      light(.14,1.73,u,.04,2.72,bw-.11,pick(interiors))
      block(.2,2.66,u,.1,.08,bw,dark)
      block(.2,door?.32:.56,u,.16,door?.28:.8,bw,steel)
      if(door) {
        block(.23,1.23,u+bw*.35,.12,.44,.065,stone)
        block(.4,.2,u,.68,.1,bw,trim)
      } else if(near) {
        block(.19,1.33,u,.12,.09,bw,dark)
        for(let j=-2;j<=2;j++){
          const h=.16+random()*.51
          block(.18,1.35+h/2,u+j*bw/6,.05,h,bw/7,pick([0x7d5350,0x6a6764,0xb67845,0x8c7a43]))
        }
        block(.18,2.93,u,.06,.23,bw-.08,0xee974e)
      }
    }
    // Projecting awnings and theater canopy
    const cinema=name==='R I O'
    if(cinema){
      block(1,3.2,0,2.1,.57,width-.35,accent)
      for(const y of [3,3.4])light(2.06,y,0,.025,.045,width-.4,0xffc55c)
      for(let k=-width/2+.35;k<width/2-.2;k+=.42)light(2.07,3.2,k,.08,.12,.12,0xfff7cf)
      light(1.14,2.9,0,1.64,.04,width-.6,0xffd38f)
    } else if(near) {
      const bands=Math.floor(width/.43)|1, w=(width-.46)/bands
      for(let j=0;j<bands;j++) {
        const u=(j-(bands-1)/2)*w
        const c=j%2?0xf2e2c3:accent
        block(.78,2.98,u,1.48,.08,w+.003,c,box,false,0,side*.37)
        block(1.45,2.6,u,.08,.24,w,c)
      }
      light(.92,2.85,0,.08,.08,width-.5,0xffedbd)
    }
    block(.21,3.67,0,.36,.77,width-.58,accent)
    if(near) {
      lettering(name,fg,bg,side,x(.404),3.67,center,Math.min(4.6,width-.78),.75)
      const u=width/2-.87
      const tall=cinema||name==='HOTEL'
      const signName=name==='Bellini'?'CAFE':name.replaceAll(' ','')
      const h=tall?4.3:2.37, w=tall?1.37:.86
      const y=(tall?4.78:3.54)+h/2
      for(const offset of [-1,1])block(.66,y+offset*h*.38,u,1.16,.09,.09,dark)
      block(1.13,y,u,w+.1,h+.1,.27,dark)
      lettering(signName,tall?'#ffec93':fg,tall?'#b93133':bg,side,x(1.13),y,center+u+.14,w,h,true)
      if(foreground) {
        plant(.76,.16,-width*.37,1.36)
        plant(.71,.16,-width*.37+.8,.77)
        // A-board outside the door
        block(1.16,.7,width*.23,.52,1,.07,0xa97851,box,false,.13)
        block(1.16,.7,width*.23+.06,.44,.87,.04,0x29423d,box,false,.13)
        for(let k=0;k<5;k++)block(1.16,.98-k*.1,width*.23+.13-k*.013,.32-random()*.1,.025,.023,stone)
      }
    }
    const cols=Math.floor(width/2.34)
    const spacing=(width-.9)/cols
    const balcony=shopId%3===1
    for(let level=0;level<floors;level++) {
      const y=5.86+level*3
      for(let k=0;k<cols;k++) {
        const u=(k-(cols-1)*.5)*spacing
        const glow=random()<.49
        block(.08,y,u,.17,2.05,1.56,dark)
        light(.177,y,u,.035,1.84,1.36,glow?pick(interiors):darkGlass())
        block(.225,y,u,.08,1.95,.074,dark)
        if(near) {
          block(.225,y+.41,u,.08,.074,1.45,dark)
          if(glow)block(.21,y+.76,u,.033,.3,1.36,0xba8154)
          block(.15,y+1.06,u,.3,.13,1.84,trim)
        }
        block(.2,y-1.03,u,.53,.13,1.83,trim)
        if(near&&random()<.13) {
          block(.3,y-.86,u,.44,.53,.93,0xadac9c)
          for(let j=-1;j<2;j++)block(.53,y-.86+.11*j,u,.02,.04,.68,steel)
        }
      }
      if(balcony&&near){
        const span=width-1.12
        block(.6,y-1.25,0,1.25,.18,span,steel)
        for(const delta of [0,.64])block(1.18,y-.35-delta,0,.09,.07,span,dark)
        for(let u=-span/2;u<=span/2;u+=.38)block(1.18,y-.8,u,.055,.91,.055,dark)
        plant(.81,y-1.14,-span*.28,.78)
      }
    }
    block(-4.97,height,0,10.7,.33,width+.12,steel)
    block(.19,height-.36,0,.44,.21,width,trim)
    block(-4.8,height+.66,0,2.48,1.22,3.36,steel)
    if(shopId%3===2){
      for(const u of [-.86,.86])block(-2,height+1,u,.18,1.7,.18,dark)
      block(-2,height+2.4,0,2.4,2.3,2.4,0x9e674b,drum)
      for(const y of [1.5,2.55,3.43])block(-2,height+y,0,2.46,.11,2.46,steel,drum)
      block(-2,height+4,0,2.67,1,2.67,steel,cone)
    }
  }
  const spans=[[14,5],[5,-3],[-3,-12],[-12,-20],[-28,-38],[-38,-50],[-50,-61],[-61,-72],[-72,-86]]
  for(const side of [-1,1]){
    const ids=side<0?[0,1,2,3,4,5,0,3,1]:[5,6,7,8,9,1,2,4,0]
    const heights=side<0?[4,2,4,3,6,3,5,6,4]:[3,3,2,5,3,6,4,3,5]
    spans.forEach(([a,b],i)=>building(side,a,b,ids[i],heights[i]))
    flush()
  }
  shear.identity()
  for(let n=0;n<32;n++){
    const z=8-n*2.6,x=bend(z)+(n%2?1:-1)*(25+random()*22)
    const height=14+random()*31
    solid(x,height*.5,z,7,height,6,pick([0x77859e,0x56728a,0x516982]))
    solid(x,height,z,4,3,3,steel)
    for(let y=4;y<height-1;y+=2.7){
      solid(x,y,z+3,5.8,.94,.09,random()<.25?0xf7cd98:steel,box,true)
    }
  }
  flush()
  const atlas=new T.CanvasTexture(canvas)
  atlas.colorSpace=T.SRGBColorSpace
  atlas.anisotropy=4
  const signs=new T.BufferGeometry()
  signs.setIndex(indices)
  signs.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  signs.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  city.add(new T.Mesh(signs,new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide})))
  return blocks(city,-36)
}
