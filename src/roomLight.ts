import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Screen-space contact shading, reconstructed from the depth already drawn for the
// scene. This also works on the unlit printed panels and instanced furniture.
export function roomLight(renderer:T.WebGLRenderer){
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const gl=renderer.getContext() as WebGL2RenderingContext
  const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES) as Int32Array|null
  const multisample=samples?.includes(4)===true
  const target=new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  })
  const size=new T.Vector2(),lens=new T.Vector2(),planes=new T.Vector2()
  const uniforms={
    uImage:{value:target.texture},uDepth:{value:target.depthTexture},uSize:{value:size},
    uLens:{value:lens},uClip:{value:planes},uSteps:{value:12},
    uCamera:{value:new T.Matrix4()},uHDR:{value:hdr},uOutdoors:{value:false}
  }
  const screen=new FullScreenQuad(new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms,
    vertexShader:`
      varying vec2 texcoord;
      void main(){texcoord=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 texcoord;
      uniform vec2 uSize,uLens,uClip;
      uniform mat4 uCamera;
      uniform sampler2D uImage,uDepth;
      uniform int uSteps;
      uniform bool uHDR,uOutdoors;
      vec3 eye(vec2 uv){
        float depth=texture2D(uDepth,uv).x;
        float z=(uClip.x*uClip.y)/(uClip.y-depth*(uClip.y-uClip.x));
        return vec3((uv*2.-1.)*uLens,-1.)*z;
      }
      float random(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){
        vec2 uv=texcoord;
        vec3 p=eye(uv);
        vec2 sx=vec2(1./uSize.x,0.),sy=vec2(0.,1./uSize.y);
        vec3 l=p-eye(uv-sx),r=eye(uv+sx)-p,b=p-eye(uv-sy),a=eye(uv+sy)-p;
        vec3 normal=cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(a.z)?b:a);
        normal*=inversesqrt(max(dot(normal,normal),1e-17));
        float angle=6.2831853*random(floor(gl_FragCoord.xy));
        vec2 axis=vec2(cos(angle),sin(angle));
        float shade=0.;
        float limit=min(uOutdoors?1.55:.86,-p.z*.5);
        vec2 scale=limit/(-2.*p.z*uLens);
        float count=float(uSteps);
        if(!uOutdoors||p.z>-90.)for(int i=0;i<32;i++){
          if(i>=uSteps)break;
          float t=(float(i)+.73)/count;
          vec2 o=axis*(t*t*.96+.024)*scale;
          axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
          vec3 v=eye(uv+o)-p;
          float d2=dot(v,v);
          float alignment=max(0.,dot(v,normal)*inversesqrt(.00019+d2)-.065);
          shade+=alignment*(1.-smoothstep(.009,limit*limit+.01,d2));
        }
        vec3 rgb=texture2D(uImage,uv).rgb;
        vec3 q=(uCamera*vec4(p,1.)).xyz;
        float grain=random(floor(vec2(q.x+.42*q.y,q.z+.91*q.y)*275.))-.5;
        float occlusion=clamp(2.45*shade/count,0.,.64);
        if(uOutdoors){
          // Shape recesses at windows, tyres and rail feet. Fade the screen
          // contribution away where the baked distant lighting takes over.
          float closeRange=1.-smoothstep(47.,90.,-p.z);
          rgb*=1.-closeRange*min(.49,occlusion);
          vec3 c=max(vec3(.00001),rgb);
          float luma=dot(c,vec3(.2126,.7152,.0722));
          float exposure=clamp(pow(luma/.188,.093),.77,1.12);
          rgb=mix(vec3(luma),c,1.035)*exposure+.0025;
          rgb*=1.+grain*.029*closeRange;
        }else rgb*=vec3(.87,.89,.92)*(1.-occlusion)*(.99+grain*.075);
        // A gentle shoulder retains texture beside strip lights and windows.
        if(uHDR){
          vec3 k=max(rgb-.57,vec3(0.));
          rgb=min(rgb,vec3(.57))+.45*k/(.45+k);
        }
        rgb*=1.-(uOutdoors?.31:.24)*dot(uv-.5,uv-.5);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }
    `
  }))
  return function render(scene:T.Scene,camera:T.PerspectiveCamera,quality:number,outdoors=false){
    renderer.getDrawingBufferSize(size)
    // A 4x half-float framebuffer at Ultra resolution alone can exceed 250 MB.
    const count=multisample&&quality>=2&&size.x*size.y<=2300000?4:0
    if(target.samples!==count){target.dispose();target.samples=count}
    target.setSize(size.x,size.y)
    uniforms.uOutdoors.value=outdoors
    uniforms.uSteps.value=(outdoors?[0,0,12,21]:[10,16,24,32])[quality]
    uniforms.uCamera.value=camera.matrixWorld
    planes.set(camera.near,camera.far)
    const m=camera.projectionMatrix.elements
    lens.set(1/m[0],1/m[5])
    const prev=renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(prev)
    screen.render(renderer)
  }
}
