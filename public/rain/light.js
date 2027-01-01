import {bend} from './route.mjs'
import * as T from './three.module.js'

// Layers of storm clouds over a brighter horizon. Directions are world-space
// so the sky turns with the street and reflects in puddles.
export function lighting(scene,renderer){
  const time={value:0}, storm={value:0}
  const sky=new T.Mesh(new T.SphereGeometry(132,32,24),new T.ShaderMaterial({
    uniforms:{time,storm},side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform float time,storm;
      float hash(vec2 p){return fract(sin(dot(p,vec2(113.7,91.3)))*4375.13);}
      float noise(vec2 p){
        vec2 a=floor(p),b=fract(p);
        b=b*b*(3.-2.*b);
        return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
      }
      void main(){
        vec3 d=normalize(ray);
        float h=max(d.y,0.);
        vec2 p=d.xz/(h+.12)*2.3+time*vec2(.024,.009);
        float cl=noise(p)*.61+noise(p*2.18)*.27+noise(p*4.51)*.12;
        vec3 base=mix(vec3(.45,.8,.95),vec3(.036,.33,.65),sqrt(h));
        vec3 cloud=mix(vec3(.78,.94,1.),vec3(.15,.36,.52),smoothstep(.42,.76,cl));
        vec3 light=mix(base,cloud,smoothstep(.45,.56,cl)*smoothstep(.01,.28,h));
        gl_FragColor=vec4(light*(1.-storm*.46),1.);
      }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=-10
  const fill=new T.HemisphereLight(0xd7efff,0xffd0a7,1.68)
  const sun=new T.DirectionalLight(0xffefcb,1.98)
  scene.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.material.isMeshLambertMaterial)return
    mesh.castShadow=mesh.receiveShadow=true
  })
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  sun.castShadow=true
  sun.shadow.mapSize.set(1536,1536)
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:22,bottom:-22,near:.5,far:75})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.025
  sun.shadow.bias=-.00032
  scene.add(sky,fill,sun,sun.target)
  let last=-1
  return (t,z,size)=>{
    const amount=T.MathUtils.clamp(Math.log10(size/.003)*.28,0,1)
    storm.value=amount
    time.value=t
    fill.intensity=1.8-.28*amount
    sun.intensity=1.93-amount*.74
    if(t-last>.04||last<0){
      const center=Math.round(z-6)
      sun.target.position.set(bend(center),0,center)
      sun.position.set(bend(center)+8,36,center+17)
      renderer.shadowMap.needsUpdate=true
      last=t
    }
  }
}
