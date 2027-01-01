import * as T from './three.module.js'

// Draw ink at depth discontinuities, keeping distant details soft in the mist.
export function comic(renderer){
  const target=new T.WebGLRenderTarget(1,1)
  target.depthTexture=new T.DepthTexture(1,1)
  const screen=new T.Scene(), ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const step=new T.Vector2()
  const material=new T.ShaderMaterial({
    uniforms:{paper:{value:target.texture},depth:{value:target.depthTexture},pixel:{value:step}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
    varying vec2 v;
    uniform sampler2D paper,depth;
    uniform vec2 pixel;
    float distanceAt(vec2 q){return .08/(1.00044-texture2D(depth,q).x);}
    void main(){
      vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
      float d=distanceAt(v);
      float jump=max(max(distanceAt(v+dx),distanceAt(v-dx)),max(distanceAt(v+dy),distanceAt(v-dy)))-d;
      float edge=smoothstep(.025,.07,jump/d)*(1.-smoothstep(10.,42.,d));
      vec3 c=texture2D(paper,v).rgb;
      vec3 bleed=(texture2D(paper,v+dx*4.).rgb+texture2D(paper,v-dx*4.).rgb+
                  texture2D(paper,v+dy*4.).rgb+texture2D(paper,v-dy*4.).rgb)*.25;
      c+=max(bleed-.64,0.)*.16;
      c=mix(vec3(dot(c,vec3(.25,.65,.10))),c,1.23);
      c=mix(c,vec3(.005,.026,.069),edge*.88);
      c*=1.07-.34*dot(v-.5,v-.5);
      float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.934,77.86)))*4334.36);
      gl_FragColor=vec4(max(c+(.5-grain)*.013,vec3(.004,.012,.024)),1.);
      #include <colorspace_fragment>
    }`
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
  return (scene,camera)=>{
    const {width,height}=renderer.domElement
    if(target.width!==width||target.height!==height)target.setSize(width,height)
    step.set(1.15/width,1.15/height)
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(screen,ortho)
  }
}
