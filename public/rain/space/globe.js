import * as T from '../three.module.js'

// Natural Earth 1:110m countries, rounded to hundredths of a degree.
function atlas(polygons){
  const canvas=document.createElement('canvas')
  canvas.width=3600
  canvas.height=1800
  const c=canvas.getContext('2d')
  const paths=polygons.map(([name,rings])=>{
    const p=new Path2D()
    for(const ring of rings){
      ring.forEach(([lon,lat],i)=>p[i?'lineTo':'moveTo'](1800+lon*10,900-lat*10))
      p.closePath()
    }
    return {name,p}
  })
  c.fillStyle='#167ac4'
  c.fillRect(0,0,3600,1800)
  for(const [width,color] of [[30,'#238ed0'],[13,'#3fc6e0'],[5,'#123d64']]){
    c.lineWidth=width
    c.strokeStyle=color
    c.lineJoin='round'
    for(const {p} of paths)c.stroke(p)
  }
  const grass=c.createLinearGradient(0,0,0,1800)
  for(const [stop,color] of [[0,'#fff'],[.12,'#c7eae1'],[.2,'#66c27c'],[.28,'#a8da68'],[.36,'#f4cf74'],[.48,'#5ad17a'],[.58,'#44bf82'],[.65,'#eabe68'],[.76,'#7bcd80'],[.86,'#e4ffff'],[1,'#fff']])grass.addColorStop(stop,color)
  for(const {p,name} of paths){
    c.fillStyle=name==='Greenland'?'#eefcff':grass
    c.fill(p,'evenodd')
  }
  c.lineWidth=1.6
  c.strokeStyle='#11345754'
  for(const {p} of paths)c.stroke(p)
  let seed=73
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<950;i++){
    const x=rnd()*3600,y=rnd()*1800
    c.fillStyle='#e3ffff24'
    c.beginPath()
    c.ellipse(x,y,5+rnd()*27,2,0,0,Math.PI*2)
    c.fill()
  }
  for(let i=0;i<105;i++){
    const x=rnd()*3600,y=160+rnd()*1480
    c.beginPath()
    for(let j=0;j<7;j++){
      const r=4+rnd()*15
      c.moveTo(x+j*15+r,y)
      c.ellipse(x+j*15,y-j*2,r*1.55,r,0,0,Math.PI*2)
    }
    c.fillStyle='#ffffffbc'
    c.fill()
  }
  const texture=new T.CanvasTexture(canvas)
  texture.wrapS=T.RepeatWrapping
  return {texture,locate:(lon,lat)=>paths.find(({p})=>c.isPointInPath(p,1800+lon*10,900-lat*10,'evenodd'))?.name}
}

export function globe(canvas,polygons,grid){
  const {texture,locate}=atlas(polygons)
  function layer(offset,filter){
    const tex=new T.DataTexture(grid.subarray(offset,offset+1620000),1800,900,T.RedFormat)
    tex.minFilter=tex.magFilter=filter
    tex.needsUpdate=true
    return tex
  }
  const renderer=new T.WebGLRenderer({canvas,alpha:true,premultipliedAlpha:false,antialias:true})
  const scene=new T.Scene(),camera=new T.Camera()
  const uniforms={relief:{value:layer(1620000,T.LinearFilter)},spill:{value:layer(0,T.NearestFilter)},level:{value:-1},mapTex:{value:texture},frame:{value:new T.Vector4()},basis:{value:new T.Matrix3()},front:{value:0},hit:{value:new T.Vector3()},pulse:{value:0},zoom:{value:1}}
  const material=new T.ShaderMaterial({uniforms,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
    uniform sampler2D mapTex,relief,spill;
    uniform float level;
    uniform mat3 basis;
    uniform vec4 frame;
    uniform vec3 hit;
    uniform float front,pulse,zoom;
    void main(){
      vec2 p=(gl_FragCoord.xy-frame.xy)/frame.z;
      float r=length(p);
      if(r>1.){
        float a=exp(-14.*(r-1.));
        gl_FragColor=vec4(mix(vec3(.09,.46,1.),vec3(.53,.96,1.),pow(a,6.)),a);
        return;
      }
      if(r<.38){p/=zoom;r=length(p);}
      vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));
      vec3 v=basis*n;
      vec2 uv=vec2(.5+atan(v.x,v.z)/6.2831853,.5+asin(clamp(v.y,-1.,1.))/3.14159265);
      float shade=texture2D(relief,uv).r;
      vec3 col=texture2D(mapTex,uv).rgb*(.62+.76*shade);
      float threshold=floor(texture2D(spill,uv).r*255.+.5);
      if(level>=0.){
        col*=.76;
        if(threshold==0.)col=vec3(.035,.26,.55)*(.62+shade);
        else if(threshold<=level)col=vec3(.14,1.,.95);
      }
      float angle=2.*asin(min(1.,length(hit-v)*.5));
      if(front>0.){
        float delta=(angle-front)*zoom+.003*sin(93.*v.x*zoom)*sin(81.*v.y*zoom);
        float foam=1.-smoothstep(0.,.009+.012*pulse,abs(delta));
        float ripple=pow(.5+.5*cos(115.*delta),7.)*pulse;
        float intensity=1.-pow(sin(.5*angle)/max(.000001,sin(.5*front)),2.);
        vec3 rain=mix(vec3(.06,.72,1.),vec3(.23,.14,.94),smoothstep(.0,.9,intensity));
        col=mix(col,rain+.28*ripple,.78*(1.-smoothstep(-.006,.006,delta)));
        col=mix(col,vec3(.82,1.,1.),foam);
      }
      float sun=dot(n,normalize(vec3(-.65,.55,.63)));
      col*=.58+.34*smoothstep(-.3,.15,sun)+.16*smoothstep(.1,.9,sun);
      col=mix(col,vec3(.32,.91,1.),.78*pow(1.-n.z,2.5));
      gl_FragColor=vec4(col,1.);
    }`})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
  quad.frustumCulled=false
  scene.add(quad)
  return {
    locate,
    resize(w,h,r,y,dpr){
      renderer.setSize(w,h,false)
      uniforms.frame.value.set(w/2,h-y,r,dpr)
    },
    draw(basis,hit,front,pulse,zoom,level){
      uniforms.level.value=level
      uniforms.basis.value=basis
      uniforms.hit.value=hit
      uniforms.front.value=front
      uniforms.pulse.value=pulse
      uniforms.zoom.value=zoom
      renderer.render(scene,camera)
    }
  }
}
