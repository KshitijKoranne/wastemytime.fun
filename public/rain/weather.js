import {bend,repeat,inJunction} from './route.mjs'
import * as T from './three.module.js'

import {crossedImpact,giantImpact} from './model.mjs'

export function weather(scene){
  const max=2600
  const pos=new Float32Array(max*6)
  const lines=new T.BufferGeometry()
  lines.setAttribute('position',new T.BufferAttribute(pos,3))
  const rain=new T.LineSegments(lines,new T.LineBasicMaterial({color:0xd3f7ff,transparent:true,opacity:.54,depthWrite:false}))
  rain.frustumCulled=false
  scene.add(rain)
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,18,13),new T.ShaderMaterial({
    transparent:true,
    vertexShader:`
      varying vec3 n;
      void main(){
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 n;
      void main(){
        vec3 v=normalize(n);
        float rim=1.-abs(v.z);
        vec3 c=mix(vec3(.005,.26,.61),vec3(.04,.8,1.),clamp(.46-.58*v.y+.37*rim,0.,1.));
        float opacity=.64+rim*.4;
        if (rim>.59) c=vec3(.51,.94,1.);
        if (rim>.8) c=vec3(.006,.044,.095);
        if(length((v.xy-vec2(-.42,.52))*vec2(1.,1.45))<.155||length(v.xy-vec2(-.64,.28))<.06|| (rim>.36&&rim<.45&&v.y<-.58)) {
          c=vec3(1.);
          opacity=.97;
        }
        gl_FragColor=vec4(c,opacity);
      }`
  }),650)
  const rings=new T.InstancedMesh(new T.RingGeometry(.87,1,18),new T.MeshBasicMaterial({color:0xacf1ff,transparent:true,opacity:.65,side:T.DoubleSide,depthWrite:false}),460)
  const spray=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xc5f9ff}),1100)
  for(const mesh of [drops,rings,spray]){mesh.frustumCulled=false;scene.add(mesh)}
  const obj=new T.Object3D()
  function put(mesh,x,y,z,w,h,d,angle=0){
    if(mesh.count>=mesh.instanceMatrix.count)return
    obj.position.set(x+bend(z),y,z)
    obj.scale.set(w,h,d)
    obj.rotation.x=angle
    obj.updateMatrix()
    mesh.setMatrixAt(mesh.count++,obj.matrix)
  }
  const streaks=Array.from({length:max},()=>[Math.random()*14-7,Math.random(),50-Math.random()*100])
  const big=streaks.slice(0,640)
  // Keep a few impacts close enough to see from the starting pavement.
  big[0]=[-3.1,.04,4.8]
  big[1]=[-4.56,.43,5.5]
  big[2]=[-2.63,.86,2.2]
  let hits=[],previous=-1,last=-1,lastTime=-1
  function hit(x,z,t,r){
    hits.push({x,z,t,r})
  }
  return (t,age,size,water,offset=0,viewerZ=9)=>{
    spray.count=rings.count=drops.count=0
    if(size!==previous||age<last){hits=[];previous=size;last=-1;lastTime=-1}
    const count=size<.01?Math.min(max,Math.ceil(550+size*850000)):220
    lines.setDrawRange(0,count*2)
    const speed=Math.min(15,4+size*3300)
    rain.material.opacity=size<.01?.73:.32
    for(let i=0;i<count;i++){
      const [x,f,base]=streaks[i]
      const z=repeat(base,viewerZ)
      const y=(1-(f+t*speed/15)%1)*15
      const j=i*6
      pos[j]=bend(z)+x+y*.075;pos[j+1]=y;pos[j+2]=z
      pos[j+3]=pos[j]-.026;pos[j+4]=y-.24-speed*.012;pos[j+5]=z
      // Generate one ring per ground crossing, independent of frame rate.
      if(i<430 && lastTime>=0 && water<.22 && size===previous &&
         Math.floor(f+t*speed/15)>Math.floor(f+lastTime*speed/15))hit(x,z,t,.105)
    }
    lines.attributes.position.needsUpdate=true
    if(size>=.01&&size<5){
      const n=Math.min(640,Math.ceil(105/size**.64))
      for(let i=0;i<n;i++){
        const [x,f,baseZ]=big[i]
        const z=i<3?baseZ+offset:repeat(baseZ,viewerZ)
        const radius=size*.5
        const delay=f*1.65
        const fall=age-delay
        if(fall<0)continue
        const u=fall%1.7
        const floor=Math.max(water,Math.abs(x)>3.6&&!inJunction(z)?.164:0)
        const y=floor+radius+15-5*u-6*u*u
        if(y>floor+radius)put(drops,x,y,z,radius,radius,radius)
        if(crossedImpact(last,age,delay))hit(x,z,t,Math.max(.16,Math.sqrt(size)*1.65))
      }
    }
    if(size>=5){
      const r=Math.min(size/2,29,2.5+11*Math.log10(size/5))
      const u=Math.min(1,age/giantImpact)
      if(u<1)put(drops,0,r+(1-u*u)*(16+r*.82),-12+offset,r,r,r)
      if(last<giantImpact&&age>=giantImpact)for(let k=0;k<15;k++)hit(Math.random()*12-6,-12+offset+Math.random()*6,t,5)
    }
    lastTime=t
    last=age
    hits=hits.filter(a=>t-a.t<Math.min(1.4,.33+a.r*.43)).slice(-440)
    for(const {x,z,t:start,r} of hits){
      const u=(t-start)/Math.min(1.4,.33+r*.43)
      const floor=Math.max(water,Math.abs(x)>3.6&&!inJunction(z)?.164:0)
      const width=(.28+u)*r
      if(u<.89)put(rings,x,floor+.012,z,width,width,width,-Math.PI/2)
      if(r>.12)for(let k=0;k<Math.min(24,r*9+3);k++){
        const angle=k*2.4+x
        const s=(1-u)*.036*r
        put(spray,x+Math.cos(angle)*width,floor+r*(.45+.48*Math.sin(k*26)**2)*4*u*(1-u),z+Math.sin(angle)*width,s,s*2,s)
      }
    }
    for(const mesh of [drops,rings,spray])mesh.instanceMatrix.needsUpdate=true
  }
}
