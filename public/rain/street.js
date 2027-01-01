import * as T from './three.module.js'

export function street(scene){
  const cube=new T.BoxGeometry(), leaf=new T.DodecahedronGeometry(.5), pole=new T.CylinderGeometry(.5,.5,1,8)
  const parts=new Map(), obj=new T.Object3D()
  function add(x,y,z,w,h,d,c,g=cube,a=0){
    if(!parts.has(g)) parts.set(g,[])
    obj.position.set(x,y,z)
    obj.scale.set(w,h,d)
    obj.rotation.z=a
    obj.updateMatrix()
    parts.get(g).push([obj.matrix.clone(),new T.Color(c)])
  }
  const metal=0x243852, brass=0xffb321
  for(const s of [-1,1]){
    for(let i=0;i<54;i++){
      const z=15-i*2
      if(z<-20&&z>-28)continue
      add(s*5.42,.07,z,3.66,.17,1.982,i%3===0?0x99a3ab:0xaab1b4)
      add(s*3.64,.095,z,.22,.17,1.98,0xdce2dc)
      if(i%4===1) add(s*3.65,.186,z,.23,.01,1.82,brass)
    }
    for(let z=5;z>-72;z-=14){
      if((z<-20&&z>-28)||(z===5&&s<0))continue
      const x=s*3.99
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
      add(x,1.48,z,.25,2.8,.24,0x623e37,pole)
      add(x,.19,z,.82,.1,1.13,metal)
      for(let j=0;j<10;j++){
        const a=j*2.4+i
        add(x+Math.sin(a)*.74,3.4+Math.cos(j*1.86)*.83,z+Math.cos(a)*.98,1.65,1.89,1.8,[0x0f655e,0x24865f,0x74aa43,0x53a854][j%4],leaf,a)
      }
    }
    for(let z=-11;z>-69;z-=17){
      const x=s*3.95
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
    for(let i=-8;i<8;i++)for(const x of [i,i+1])wires.push(x,6+j*.36+x*x*.025,z+j*.46)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(wires,3))
  scene.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:metal})))
}

// Render the street upside down below the pavement, then sample it through ripples.
export function wetRoad(scene,camera,renderer){
  const reflection=new T.WebGLRenderTarget(512,384)
  const mirror=new T.PerspectiveCamera()
  const uniforms={
    image:{value:reflection.texture},clock:{value:0},level:{value:0},
    crest:{value:-100},height:{value:0}
  }
  const geo=new T.PlaneGeometry(160,180,80,280)
  geo.rotateX(-Math.PI/2)
  const road=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      varying vec3 world;
      varying vec4 screen;
      uniform float clock,level,crest,height;
      void main(){
        world=position;
        world.z-=28.;
        float wave=exp(-pow(abs((world.z-crest+.45*sin(world.x*1.6))/3.5),2.));
        world.y=level+height*wave+min(.15,level*.16)*(sin(world.z*2.-clock*3.)+sin(world.x*3.+clock*2.));
        screen=projectionMatrix*viewMatrix*vec4(world,1.);
        gl_Position=screen;
      }`,
    fragmentShader:`
      varying vec3 world;
      varying vec4 screen;
      uniform sampler2D image;
      uniform float clock,level,crest,height;
      void main(){
        vec2 p=world.xz;
        float wet=smoothstep(.025,.22,level+world.y*.2);
        float r=sin(p.x*3.+sin(p.y*5.+clock*3.))*sin(30.*p.y+clock*4.);
        float b=sin(p.y*63.+clock*5.+sin(p.x*11.));
        vec2 uv=screen.xy/screen.w*.5+.5;
        uv.y=1.-uv.y;
        uv+=vec2(r*.004,(r+b)*(.011+wet*.022));
        vec3 reflected=texture2D(image,clamp(uv,.002,.998)).rgb;
        vec3 road=vec3(.057,.098,.16);
        if(abs(p.x)<.075&&mod(p.y,5.)<2.6)road=vec3(.95,.62,.12);
        if(abs(p.x)>3.18&&abs(p.x)<3.28)road=vec3(.65,.73,.79);
        if(abs(p.x)<3.45&&abs(p.y+7.)<1.55&&mod(p.x+.39,.84)<.46)road=vec3(.78,.81,.76);
        float width=distance(cameraPosition.xz,p);
        road=mix(road,reflected,.28+.12*r+.16*smoothstep(2.,25.,width));
        vec3 flood=mix(vec3(.012,.32,.53)+.042*r,reflected,.31);
        float foam=world.y-level;
        if(foam>.185+height*.68+.045*b) flood=vec3(.65,.97,1.);
        gl_FragColor=vec4(mix(mix(road,flood,wet),vec3(.38,.69,.82),smoothstep(10.,72.,width)),1.);
      }`
  }))
  road.frustumCulled=false
  scene.add(road)
  return (time,level,crest,height)=>{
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
