import * as T from './three.module.js'

const pi = Math.PI
const clamp = x => Math.min(1, Math.max(0,x))
const wrap = (z, start, length) => start + T.MathUtils.euclideanModulo(z-start,length)

// Slightly scalloped canopy, with seams running down from the ferrule.
function umbrella() {
  const vertices=[], colors=[]
  const ring=(i,r,y)=>[Math.cos(i*pi/10)*r,y,Math.sin(i*pi/10)*r]
  for(let i=0;i<20;i++){
    const a=ring(i,0,.29)
    const b=ring(i,.38,.19), c=ring(i+1,.38,.19)
    const d=ring(i,.66,i%2?.047:0), e=ring(i+1,.66,i%2?0:.047)
    const v=i%4<2?1:.68
    for(const point of [a,c,b,b,c,e,b,e,d]){
      vertices.push(...point)
      colors.push(v,v,v)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  return geo
}

// The glass narrows towards the roof. The ends slope towards the hood and trunk.
function glass(){
  const geo=new T.BoxGeometry()
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++)if(p.getY(i)>0){
    p.setX(i,p.getX(i)*.88)
    p.setZ(i,p.getZ(i)*.68)
  }
  geo.computeVertexNormals()
  return geo
}

function radialTexture(){
  const size=64, pixels=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++){
    const r=Math.hypot((i%size)-31.5,Math.floor(i/size)-31.5)/32
    pixels.set([255,255,255,255*clamp(1-r*r)**3],i*4)
  }
  const texture=new T.DataTexture(pixels,size,size)
  texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

export function buildActors(scene){
  // One instancing batch per geometry/material. Each actor moves a set of
  // precomputed local matrices together, with separate pivots for walking.
  const cube=new T.BoxGeometry()
  const plane=new T.PlaneGeometry()
  const radial=radialTexture()
  const solid=new T.MeshLambertMaterial()
  const lit=new T.MeshBasicMaterial()
  const soft=(opacity,blend=T.NormalBlending)=>new T.MeshBasicMaterial({
    map:radial,transparent:true,opacity,depthWrite:false,blending:blend
  })
  const batches={
    body:[cube,solid],
    window:[glass(),solid],
    light:[cube,lit],
    round:[new T.CylinderGeometry(.5,.5,1,12),solid],
    umbrella:[umbrella(),new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})],
    shadow:[plane,soft(.72)],
    pool:[plane,soft(.46,T.AdditiveBlending)],
    glow:[plane,soft(.32,T.AdditiveBlending)]
  }
  for(const batch of Object.values(batches))batch.parts=[]
  const joints=[]
  function pivot(parent=null){
    const joint=new T.Object3D()
    joint.base=parent
    joints.push(joint)
    return joint
  }
  const scratch=new T.Object3D()
  function add(joint,kind,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    scratch.position.set(x,y,z)
    scratch.scale.set(w,h,d)
    scratch.rotation.set(rx,ry,rz)
    scratch.updateMatrix()
    batches[kind].parts.push({joint,color,local:scratch.matrix.clone()})
  }
  const ink=0x1b2334, rubber=0x171a25, trim=0xabbbcd
  const cars=[], walkers=[]
  const paints=[0xffb20e,0xe04e41,0xdee7ed,0x4889b7,0x59ada7,0xffb20e,0x667997,0xdce7e4]
  function car(dir,z,index){
    const root=pivot(), contact=pivot(), axles=[]
    const color=paints[index%paints.length]
    const taxi=color===paints[0], van=index===2||index===7
    const box=(...p)=>add(root,'body',...p)
    const light=(...p)=>add(root,'light',...p)
    const length=van?4.7:4.1, end=length/2
    const front=van?1.38:1.28
    box(ink,0,.36,0,1.73,.28,length-.1)
    box(color,0,.65,0,1.8,.52,length)
    box(color,0,.924,0,1.76,.065,length-.1)
    box(ink,0,.637,end,1.03,.225,.045)
    box(ink,0,.73,-end,1.77,.165,.04)
    if(van){
      box(color,0,1.51,-.716,1.84,1.37,3.29)
      box(0x496478,0,1.35,1.366,1.65,.815,.86)
      box(color,0,1.78,1.345,1.77,.116,1.02)
      box(color,0,1.37,.97,1.76,.83,.17)
      box(0x547387,0,1.41,-end-.013,1.49,.59,.04)
      box(color,0,1.56,-end-.05,.055,1.2,.06)
    }else{
      add(root,'window',0x384d64,0,1.192,-.185,1.706,.5,2.586)
      box(color,0,1.47,-.185,1.55,.112,1.854)
      if(taxi){
        box(ink,0,1.55,-.17,.63,.072,.228)
        light(0xffe5a0,0,1.648,-.17,.566,.151,.172)
        for(let i=-2;i<=2;i++)box(ink,.073*i,1.65,-.079,.031,.08,.013)
      }
    }
    add(contact,'shadow',0x080d1d,0,.009,0,3.66,7.25,1,-pi/2)
    for(const s of [-1,1]){
      box(trim,0,.394,s*end,1.805,.108,.136)
      box(s>0?0xece6cf:0xf8bd4a,0,.483,s*(end+.082),.427,.16,.032)
      const axle=pivot(root)
      axle.position.set(0,.305,s*front)
      axles.push(axle)
      for(const x of [-1,1]){
        const wx=x*.87, wz=s*front
        add(root,'round',rubber,wx,.305,wz,.62,.195,.62,0,0,pi/2)
        add(root,'round',trim,x*.976,.305,wz,.36,.02,.36,0,0,pi/2)
        add(root,'round',ink,x*.989,.305,wz,.15,.022,.15,0,0,pi/2)
        for(let j=0;j<3;j++){
          add(axle,'body',ink,x*.991,0,0,.012,.30,.037,pi*j/3)
        }
        const lamp=s>0?0xfff5ce:0xff3527
        light(lamp,x*.705,.733,s*(end+.035),.328,.157,.056)
        add(root,'glow',lamp,x*.705,.733,s*(end+.071),1.09,.77,1,0,s>0?0:pi)
        add(contact,'pool',lamp,x*.71,.013,s*(end+1),.91,4.2,1,-pi/2)
      }
      const mirror=van?1.635:.895
      box(ink,s*.942,1.02,mirror,.237,.138,.157)
      box(color,s*.942,1.058,mirror,.237,.085,.163)
      if(van){
        box(0x1493a9,s*.93,1.43,-.716,.02,.47,3.24)
        for(let i=0;i<3;i++)box(0xecfeff,s*.949,1.43,-.56-.24*i,.02,.26,.095,.3)
      }else{
        for(const k of [-1,0,1]){
          box(color,s*.806,1.192,-.185+k*1.076,.076,k?.65:.52,.085,k?-.69*k:0,0,.19*s)
        }
        box(ink,s*.905,.874,-.15,.026,.038,2.2)
        if(taxi)for(let i=0;i<14;i++){
          box(ink,s*.908,.65+(i%2)*.094,-.91+i*.14,.02,.091,.14)
        }
        else for(const k of [-1,1])box(trim,s*.91,.783,-.52+k*.54,.032,.045,.215)
      }
    }
    cars.push({root,contact,dir,z,index,axles})
  }
  for(let i=0;i<6;i++){
    car(1,1-13.4*i,i)
    car(-1,4-13.4*i,i+6)
  }

  const umbrellas=[0xff5548,0x2babb1,0xffbe22,0x556aa1,0xff87a6,0xfff1cf,0x835cce,0x269276]
  const coats=[0xffbd35,0x536582,0x269e92,0xd5714b,0xbd4364,0x4776a5,0xeae2d2]
  const skin=[0xd58f68,0xffcca1,0xae6c50,0xf6b986,0x8a5445]
  function walker(side,z,i){
    const root=pivot(), contact=pivot(), canopy=pivot(root)
    const legs=[pivot(root),pivot(root)]
    const tone=skin[i%skin.length], coat=coats[(3*i+1)%coats.length]
    const dir=i%2===0?1:-1
    const box=(...p)=>add(root,'body',...p)
    box(coat,0,.955,0,.404,.599,.283)
    box(ink,0,.76,0,.343,.25,.223)
    box(tone,0,1.432,.024,.295,.338,.287)
    box(i%3?0x48303a:0x81533b,0,1.611,0,.333,.148,.352)
    box(i%3?0x48303a:0x81533b,0,1.49,-.11,.326,.216,.128)
    box(ink,0,1.257,.01,.396,.07,.299)
    box(tone,.222,.942,.288,.098,.104,.098)
    box(coat,.228,1.053,.022,.126,.321,.126,-.165)
    box(coat,.228,.918,.157,.121,.132,.279,-.3)
    box(coat,-.23,.981,0,.129,.482,.139,.06)
    box(tone,-.23,.73,-.01,.101,.101,.102)
    if(i%3===0){
      box(0x754537,0,1.05,-.201,.343,.423,.156)
      box(0xad6444,0,.989,-.282,.263,.141,.071)
    }
    for(const s of [-1,1]){
      box(ink,s*.066,1.46,.17,.027,.034,.02)
      const joint=legs[s>0?1:0]
      joint.position.set(s*.101,.676,0)
      add(joint,'body',ink,0,-.296,0,.145,.581,.168)
      add(joint,'body',rubber,0,-.606,.038,.163,.122,.244)
    }
    canopy.position.set(.224,.96,.292)
    add(canopy,'body',ink,0,.46,0,.023,1.27,.023)
    add(canopy,'umbrella',umbrellas[i%umbrellas.length],0,.712,0,1,1,1)
    add(canopy,'body',ink,0,1.026,0,.035,.084,.035)
    const scale=.944+.08*Math.cos(i*11.2)
    root.scale.setScalar(scale)
    add(contact,'shadow',0x101427,0,0,0,1.36,1.9,1,-pi/2)
    walkers.push({root,contact,legs,canopy,side,z,dir,i,phase:i})
  }
  for(let i=0;i<13;i++){
    walker(-1,3-i*6.3,i)
    walker(1,6-i*6.3,i+13)
  }

  const groups=Object.values(batches)
  for(const batch of groups){
    const mesh=batch.mesh=new T.InstancedMesh(batch[0],batch[1],batch.parts.length)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    batch.parts.forEach((part,i)=>mesh.setColorAt(i,new T.Color(part.color)))
    scene.add(mesh)
  }
  const mat=new T.Matrix4()
  function flush(){
    for(const joint of joints){
      joint.updateMatrix()
      if(joint.base)joint.matrix.premultiply(joint.base.matrix)
    }
    for(const {mesh,parts} of groups){
      for(let i=0;i<parts.length;i++){
        const part=parts[i]
        mesh.setMatrixAt(i,mat.multiplyMatrices(part.joint.matrix,part.local))
      }
      mesh.instanceMatrix.needsUpdate=true
    }
  }

  function update(t,dt,diameter,water,surge){
    const panic=clamp(Math.log10(Math.max(.005,diameter)/.005)*.6)
    const float=clamp((water-.26)*2.25)
    const drift=clamp((water-.37)*1.48)
    for(const a of cars){
      const {root,contact,dir,index}=a, sw=t*2+index*3
      const distance=dt*(6.35-.83*dir)*(1-.62*panic)*(1-float)
      for(const axle of a.axles)axle.rotation.x+=distance/.305
      a.z=wrap(a.z+dir*distance+dt*(float*2.4+surge*11),-65,80.4)
      const x=-dir*1.78+float*.68*Math.sin(sw*.48)
      const y=Math.max(0,water-.383+float*.089*Math.sin(sw))
      root.position.set(x,y,a.z)
      root.rotation.set((.088*float+.34*surge)*Math.sin(sw),dir===1?0:pi,
        (.155*float+.632*surge)*Math.cos(sw*.88))
      root.rotation.y+=float*.39*Math.sin(sw*.63)
      contact.position.set(x,0,a.z)
      contact.scale.setScalar(water>.03?0:1)
    }
    for(const a of walkers){
      const {root,contact,legs,canopy,side,dir,i}=a
      const speed=1.16+1.9*panic
      a.phase+=dt*(5.4+5*panic)
      a.z=wrap(a.z+dt*(dir*speed*(1-drift)+drift*2.94+surge*12),-68,81.9)
      const step=Math.sin(a.phase)
      const x=side*((dir===1?5.18:6.12)+.048*Math.cos(a.phase)-drift*(.9+.68*Math.sin(t+i)))
      const y=Math.max(.16,water-.97+.085*Math.sin(i+t*2))+(1-drift)*(.04+.045*panic)*step*step
      root.position.set(x,y,a.z)
      root.rotation.set(panic*.126-drift*.51,dir===1?0:pi,drift*.31*Math.sin(t+i))
      legs[0].rotation.x=(.342+.367*panic)*step
      legs[1].rotation.x=-legs[0].rotation.x
      canopy.rotation.set(-.222+.042*step,-.18,-.241+panic*.098*Math.sin(a.phase*.62))
      const lift=clamp((drift-.2)/.8)
      canopy.position.y=.96+lift*.78
      canopy.rotation.z+=lift*1.88
      contact.position.set(x,.167,a.z)
      contact.scale.setScalar(water>.17?0:1)
    }
    flush()
  }
  update(0,0,.001,0,0)
  return update
}
