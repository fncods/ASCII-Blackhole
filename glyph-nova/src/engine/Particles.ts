import { BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial, Color, AdditiveBlending } from 'three';
import { seededRandom } from './Animation';
/** One draw call, no per-frame CPU loops. Snow, fireflies, dust and petals. */
export function createParticles(options: { count?: number; seed?: number; color?: string; size?: number; speed?: number; spread?: number } = {}) {
 const {count=2000,seed=618,color='#ddc6ee',size=3,speed=.25,spread=15}=options;
 if(count<1||count>100000)throw new Error('Particle count must be 1…100000');
 const rng=seededRandom(seed),positions=new Float32Array(count*3),seeds=new Float32Array(count);
 for(let i=0;i<count;i++){positions[i*3]=(rng()-.5)*spread;positions[i*3+1]=(rng()-.5)*spread;positions[i*3+2]=(rng()-.5)*spread;seeds[i]=rng();}
 const geometry=new BufferGeometry();geometry.setAttribute('position',new Float32BufferAttribute(positions,3));geometry.setAttribute('aSeed',new Float32BufferAttribute(seeds,1));
 const material=new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,uniforms:{uTime:{value:0},uSize:{value:size},uSpeed:{value:speed},uSpread:{value:spread},uColor:{value:new Color(color)}},vertexShader:`
 attribute float aSeed;uniform float uTime,uSize,uSpeed,uSpread;varying float vLight;
 void main(){vec3 p=position;p.y=mod(p.y-uTime*uSpeed+uSpread*.5,uSpread)-uSpread*.5;p.x+=sin(uTime*.4+aSeed*60.)*.35;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(uSize*100./max(1.,-mv.z),1.,30.);vLight=.5+.5*sin(aSeed*80.+uTime*.6);}
 `,fragmentShader:`uniform vec3 uColor;varying float vLight;void main(){float a=smoothstep(.5,.08,length(gl_PointCoord-.5));gl_FragColor=vec4(uColor,a*vLight);}`});
 const points=new Points(geometry,material);points.frustumCulled=false;
 return {points,update:(time:number)=>{material.uniforms.uTime.value=time;},dispose:()=>{geometry.dispose();material.dispose();}};
}
