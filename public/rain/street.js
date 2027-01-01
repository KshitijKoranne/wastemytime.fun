import * as T from './three.module.js'

import {bend,blocks,heading} from './route.mjs'
export function street(world){
  const scene=new T.Group()
  world.add(scene)
  const cube=new T.BoxGeometry(), leaf=new T.DodecahedronGeometry(.5), pole=new T.CylinderGeometry(.5,.5,1,8)
  const obstacles=[]
  const parts=new Map(), obj=new T.Object3D()
  function add(x,y,z,w,h,d,c,g=cube,a=0){
    if(!parts.has(g)) parts.set(g,[])
    obj.position.set(x,y,z)
    obj.scale.set(w,h,d)
    obj.rotation.z=a
    obj.updateMatrix()
    const slope=Math.tan(heading(z))
    obj.matrix.premultiply(new T.Matrix4().makeShear(0,0,0,0,slope,0).setPosition(bend(z)-slope*z,0,0))
    parts.get(g).push([obj.matrix.clone(),new T.Color(c)])
  }
  const metal=0x243852, brass=0xffb321
  for(const s of [-1,1]){
    for(let i=0;i<50;i++){
      const z=15-i*2
      if(z<-20&&z>-28)continue
      add(s*5.42,.07,z,3.66,.17,1.982,i%3===0?0x758897:0x8598a6)
      add(s*3.64,.095,z,.22,.17,1.98,0xdce2dc)
      if(i%4===1) add(s*3.65,.186,z,.23,.01,1.82,brass)
    }
    for(let z=5;z>-72;z-=14){
      if((z<-20&&z>-28)||(z===5&&s<0))continue
      const x=s*3.99
      obstacles.push({x,z,w:.37,d:.37})
      add(x,2.48,z,.11,4.8,.11,metal,pole)
      add(x,.56,z,.24,.82,.24,metal,pole)
      add(x-s*.77,4.87,z,1.68,.11,.1,metal)
      add(x-s*1.53,4.78,z,.83,.18,.45,metal)
      add(x-s*1.53,4.66,z,.7,.08,.4,0xfff8ba)
      if(z===5||z===-9){
        add(x,2.2,z+.07,.45,.48,.13,metal)
        add(x,2.2,z+.143,.33,.34,.02,0xffc744)
      }
    }
    for(let i=0;i<10;i++){
      let z=1.1-i*8+s*.6
      if(z<-20&&z>-28)continue
      const x=s*4
      obstacles.push({x,z,w:.45,d:.54})
      add(x,1.48,z,.25,2.8,.24,0x623e37,pole)
      add(x,.19,z,.82,.1,1.13,metal)
      for(let j=0;j<10;j++){
        const a=j*2.4+i
        add(x+Math.sin(a)*.74,3.4+Math.cos(j*1.86)*.83,z+Math.cos(a)*.98,1.65,1.89,1.8,[0x0f655e,0x24865f,0x74aa43,0x53a854][j%4],leaf,a)
      }
    }
    for(let z=-11;z>-69;z-=17){
      const x=s*3.95
      obstacles.push({x,z,w:.36,d:.36})
      add(x,2.85,z,.14,5.5,.14,metal,pole)
      add(x-s*1.2,5.45,z,2.45,.12,.13,metal)
      add(x-s*2.1,4.86,z,.5,1.35,.35,metal)
      for(let j=0;j<3;j++)add(x-s*2.1,5.28-j*.41,z+.19,.31,.31,.1,j===(s===1?0:2)?(j?0x35ff9a:0xff4721):0x081b30,leaf)
    }
  }
  for(const [g,list] of parts){
    const mesh=new T.InstancedMesh(g,new T.MeshLambertMaterial(),list.length)
    list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    scene.add(mesh)
  }
  const wires=[]
  for(let z=-5;z>-62;z-=15)for(let j=0;j<3;j++){
    for(let i=-8;i<8;i++)for(const x of [i,i+1])wires.push(x+bend(z+j*.46),6+j*.36+x*x*.025,z+j*.46)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(wires,3))
  scene.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:metal})))
  return {obstacles,update:blocks(scene,-34)}
}

// Render the street upside down below the pavement, then sample it through ripples.
export function wetRoad(scene,camera,renderer){
  const reflection=new T.WebGLRenderTarget(720,480)
  const mirror=new T.PerspectiveCamera()
  const uniforms={
    origin:{value:0},image:{value:reflection.texture},clock:{value:0},level:{value:0},
    crest:{value:-100},height:{value:0}
  }
  const geo=new T.PlaneGeometry(160,180,80,280)
  geo.rotateX(-Math.PI/2)
  const road=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      varying vec3 world;
      varying vec4 screen;
      uniform float clock,level,crest,height,origin;
      void main(){
        world=position;
        world.z+=origin;
        world.x+=11.*(cos((world.z-9.)*.062831853)-1.);
        float wave=exp(-pow(abs((world.z-crest+.45*sin(world.x*1.6))/3.5),2.));
        float localLevel=height>0.?level*smoothstep(-2.,2.,crest-world.z):level;
        world.y=localLevel+height*wave+min(.15,localLevel*.16)*(sin(world.z*2.-clock*3.)+sin(world.x*3.+clock*2.));
        screen=projectionMatrix*viewMatrix*vec4(world,1.);
        gl_Position=screen;
      }`,
    fragmentShader:`
      varying vec3 world;
      varying vec4 screen;
      uniform sampler2D image;
      uniform float clock,level,crest,height,origin;
      void main(){
        vec2 p=world.xz;
        p.x-=11.*(cos((p.y-9.)*.062831853)-1.);
        float wet=smoothstep(.025,.22,height>0.?world.y:level+world.y*.2);
        float r=sin(p.x*3.+sin(p.y*5.+clock*3.))*sin(30.*p.y+clock*4.);
        float broad=sin(p.x*1.8+1.4*sin(p.y*1.1+clock)+clock*1.3)*sin(p.y*3.-clock*2.8);
        float undulation=sin(p.y*8.+sin(p.x*3.+p.y*1.7)-clock*6.);
        float glitter=broad+.39*undulation+.17*r;
        float b=sin(p.y*63.+clock*5.+sin(p.x*11.));
        vec2 uv=screen.xy/screen.w*.5+.5;
        uv.y=1.-uv.y;
        uv+=vec2(r*.003+wet*.018*glitter,(r+b)*.009+wet*.038*glitter);
        vec3 reflected=texture2D(image,clamp(uv,.002,.998)).rgb;
        vec3 road=vec3(.057,.098,.16);
        if(abs(p.x)<.075&&mod(p.y,5.)<2.6)road=vec3(.95,.62,.12);
        if(abs(p.x)>3.18&&abs(p.x)<3.28)road=vec3(.65,.73,.79);
        if(abs(p.x)<3.45&&abs(mod(p.y+7.+50.,100.)-50.)<1.55&&mod(p.x+.39,.84)<.46)road=vec3(.78,.81,.76);
        float width=distance(cameraPosition.xz,world.xz);
        road=mix(road,reflected,.28+.12*r+.16*smoothstep(2.,25.,width));
        float fresnel=smoothstep(1.,19.,width);
        vec3 blue=mix(vec3(.006,.24,.47),vec3(.025,.62,.75),.52+glitter*.32);
        vec3 flood=mix(blue,reflected,.18+fresnel*.27);
        flood+=vec3(.49,.75,.83)*smoothstep(1.07,1.22,glitter);
        float foam=world.y-level;
        if(foam>.198+height*.68+.056*glitter) flood=vec3(.65,.97,1.);
        gl_FragColor=vec4(mix(mix(road,flood,wet),vec3(.38,.69,.82),smoothstep(10.,72.,width)),1.);
      }`
  }))
  road.frustumCulled=false
  scene.add(road)
  return (time,level,crest,height)=>{
    uniforms.origin.value=Math.round(camera.position.z)
    uniforms.clock.value=time
    uniforms.level.value=level
    uniforms.crest.value=crest
    uniforms.height.value=height
    mirror.copy(camera)
    mirror.position.y=2*level-camera.position.y
    mirror.rotation.x=-camera.rotation.x
    mirror.rotation.z=-camera.rotation.z
    road.visible=false
    renderer.setRenderTarget(reflection)
    renderer.render(scene,mirror)
    road.visible=true
  }
}
