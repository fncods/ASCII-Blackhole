var b=Object.defineProperty;var M=(s,e,i)=>e in s?b(s,e,{enumerable:!0,configurable:!0,writable:!0,value:i}):s[e]=i;var t=(s,e,i)=>M(s,typeof e!="symbol"?e+"":e,i);import{C as S,L as u,N as k,W as C,a as R,S as d,V as f,M as z,O as P,b as T,P as D,c as v,d as L}from"./three-p-09f1iW.js";(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const r of document.querySelectorAll('link[rel="modulepreload"]'))a(r);new MutationObserver(r=>{for(const o of r)if(o.type==="childList")for(const n of o.addedNodes)n.tagName==="LINK"&&n.rel==="modulepreload"&&a(n)}).observe(document,{childList:!0,subtree:!0});function i(r){const o={};return r.integrity&&(o.integrity=r.integrity),r.referrerPolicy&&(o.referrerPolicy=r.referrerPolicy),r.crossOrigin==="use-credentials"?o.credentials="include":r.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function a(r){if(r.ep)return;r.ep=!0;const o=i(r);fetch(r.href,o)}})();function E(s,e,i=38e4){s=Math.max(64,Math.min(1536,Math.round(s))),e=Math.max(.2,e);const a=Math.max(32,Math.min(2400,Math.round(s/e*2/3))),r=Math.min(1,Math.sqrt(i/(s*a)),768/s);return{columns:s,rows:a,rayColumns:Math.max(64,Math.round(s*r)),rayRows:Math.max(32,Math.round(a*r))}}class A{constructor(){t(this,"yaw",0);t(this,"pitch",.55);t(this,"targetYaw",0);t(this,"targetPitch",.55)}drag(e,i,a,r){this.targetYaw-=e/Math.max(1,a)*Math.PI*2,this.targetPitch=Math.max(-1.48,Math.min(1.48,this.targetPitch+i/Math.max(1,r)*Math.PI))}tick(e){const i=1-Math.exp(-Math.max(0,e)*16);return this.yaw+=(this.targetYaw-this.yaw)*i,this.pitch+=(this.targetPitch-this.pitch)*i,Math.abs(this.yaw-this.targetYaw)+Math.abs(this.pitch-this.targetPitch)>1e-4}get angles(){return[this.yaw,this.pitch]}}const g=[{name:"low",columns:125,steps:48,dpr:1},{name:"medium",columns:185,steps:64,dpr:1.25},{name:"high",columns:255,steps:80,dpr:1.5},{name:"ultra",columns:340,steps:104,dpr:2}];class q{constructor(e=!1){t(this,"mode","auto");t(this,"tier");t(this,"samples",0);t(this,"sum",0);t(this,"cooldown",0);this.tier=e?1:2}setMode(e){this.mode=e,e!=="auto"&&(this.tier=g.findIndex(i=>i.name===e)),this.reset()}reset(){this.samples=0,this.sum=0,this.cooldown=0}sample(e,i){if(this.mode!=="auto"||e>100||e<=0||(this.sum+=e,this.samples++,this.samples<180))return!1;const a=this.sum/this.samples;if(this.samples=0,this.sum=0,this.cooldown>0)return this.cooldown--,!1;const r=this.tier,o=i===120?1e3/60:1e3/i;return a>o*1.18&&this.tier>0?this.tier--:a<o*.72&&this.tier<3&&this.tier++,r!==this.tier&&(this.cooldown=2),r!==this.tier}get preset(){return g[this.tier]}}const c={classic:" .,:;i!+*oO0#%@",stars:" .·:✧+*x✦oO#%@",blocks:" .:░▒▓█"};function x(s){const e=document.createElement("canvas"),i=64;e.width=s.length*i,e.height=96;const a=e.getContext("2d");if(!a)throw new Error("Canvas 2D недоступен");a.fillStyle="#000",a.fillRect(0,0,e.width,e.height),a.fillStyle="#fff",a.font='bold 70px "Courier New", monospace',a.textAlign="center",a.textBaseline="middle",[...s].forEach((o,n)=>a.fillText(o,(n+.5)*i,49,60));const r=new S(e);return r.minFilter=u,r.magFilter=u,r.colorSpace=k,r.generateMipmaps=!1,r}const p=`
varying vec2 vUv;
void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }
`,F=`
precision highp float;
varying vec2 vUv;
uniform sampler2D uSource;
uniform vec2 uDirection;
void main(){
 vec3 c=texture2D(uSource,vUv).rgb*.227027;
 c+=(texture2D(uSource,vUv+uDirection*1.384615).rgb+texture2D(uSource,vUv-uDirection*1.384615).rgb)*.316216;
 c+=(texture2D(uSource,vUv+uDirection*3.230769).rgb+texture2D(uSource,vUv-uDirection*3.230769).rgb)*.070270;
 gl_FragColor=vec4(c,1.);
}
`,G=`
precision highp float;
varying vec2 vUv;
uniform sampler2D uSource,uBloom,uAtlas;
uniform vec2 uGrid;
uniform float uGlyphCount,uGlow,uExposure,uPalette;
vec3 palette(vec3 c){
 if(uPalette<.5)return c;
 float l=max(c.r,max(c.g,c.b));
 if(uPalette<1.5)return mix(vec3(.24,.42,.7),vec3(.78,.9,1.),l)*l*1.2;
 return mix(vec3(.38,.20,.49),vec3(1.,.67,.79),l)*l*1.2;
}
void main(){
 vec2 id=floor(vUv*uGrid), local=fract(vUv*uGrid);
 vec3 src=palette(texture2D(uSource,(id+.5)/uGrid).rgb)*uExposure;
 float light=dot(src,vec3(.26,.60,.14));
 float index=floor(clamp(pow(light,.72),0.,.999)*uGlyphCount);
 float glyph=texture2D(uAtlas,vec2((index+local.x)/uGlyphCount,local.y)).r;
 vec3 ink=src*glyph*1.65;
 vec3 glow=palette(texture2D(uBloom,vUv).rgb)*uGlow*.52;
 // Tiny local glyph halo keeps the characters luminous, rather than a flat image filter.
 vec2 d=vec2(1./(uGlyphCount*32.),0.);
 vec2 au=vec2((index+local.x)/uGlyphCount,local.y);
 float halo=(texture2D(uAtlas,au+d).r+texture2D(uAtlas,au-d).r)*.12;
 vec3 color=ink+src*halo*uGlow+glow;
 float vignette=1.-.22*pow(length((vUv-.5)*1.4),2.);
 color*=vignette;
 color+=vec3(.0015,.0015,.002);
 gl_FragColor=vec4(color,1.);
}
`,I=`
varying vec2 vUv;
uniform sampler2D uFrom,uTo;
uniform float uMix;
void main(){gl_FragColor=mix(texture2D(uFrom,vUv),texture2D(uTo,vUv),uMix);}
`;class O{constructor(e){t(this,"renderer");t(this,"quality",new q(matchMedia("(max-width: 700px)").matches));t(this,"targetFps",120);t(this,"glow",1);t(this,"exposure",1);t(this,"reducedMotion",matchMedia("(prefers-reduced-motion: reduce)").matches);t(this,"orbit",new A);t(this,"fixedColumns");t(this,"rayColumns",1);t(this,"rayRows",1);t(this,"dragId",null);t(this,"dragPosition",[0,0]);t(this,"onStats");t(this,"camera",new P(-1,1,1,-1,0,1));t(this,"stage",new T);t(this,"geometry",new D(2,2));t(this,"quad");t(this,"sceneMaterial");t(this,"ascii");t(this,"blur");t(this,"blend");t(this,"atlas");t(this,"source",new v(1,1,{minFilter:L,magFilter:u,depthBuffer:!0,stencilBuffer:!1}));t(this,"bloomA",new v(1,1,{minFilter:u,magFilter:u,depthBuffer:!1,stencilBuffer:!1}));t(this,"bloomB",this.bloomA.clone());t(this,"frozen",this.bloomA.clone());t(this,"mixed",this.bloomA.clone());t(this,"transition",0);t(this,"transitionDuration",0);t(this,"scene");t(this,"raf",0);t(this,"lastRaf",0);t(this,"lastRender",0);t(this,"lastStats",0);t(this,"frames",0);t(this,"width",1);t(this,"height",1);t(this,"columns",1);t(this,"rows",1);t(this,"pointer",[0,0]);t(this,"desiredPointer",[0,0]);t(this,"resizeObserver");t(this,"disposed",!1);t(this,"dirty",!0);t(this,"visibility",()=>{this.lastRaf=0,this.lastRender=0,this.lastStats=0,this.frames=0,this.quality.reset()});t(this,"down",e=>{this.dragId!==null||e.pointerType==="mouse"&&e.button!==0||(this.dragId=e.pointerId,this.dragPosition=[e.clientX,e.clientY],this.canvas.setPointerCapture(e.pointerId),this.canvas.classList.add("dragging"))});t(this,"move",e=>{if(e.pointerId!==this.dragId)return;const i=this.canvas.getBoundingClientRect();this.orbit.drag(e.clientX-this.dragPosition[0],e.clientY-this.dragPosition[1],i.width,i.height),this.dragPosition=[e.clientX,e.clientY],this.dirty=!0});t(this,"up",e=>{e.pointerId===this.dragId&&(this.dragId=null,this.canvas.hasPointerCapture(e.pointerId)&&this.canvas.releasePointerCapture(e.pointerId),this.canvas.classList.remove("dragging"))});t(this,"contextLost",e=>{e.preventDefault(),this.stop(),this.canvas.dispatchEvent(new CustomEvent("engine-error",{detail:"Графический контекст потерян. Перезагрузи страницу, чтобы восстановить сцену."}))});t(this,"frame",e=>{var n;if(this.raf=requestAnimationFrame(this.frame),document.hidden||!this.scene||(this.lastRaf=e,this.lastRender&&e-this.lastRender<1e3/this.targetFps-1))return;const i=this.lastRender?Math.min((e-this.lastRender)/1e3,.1):0;this.lastRender=e,this.scene.timeline.tick(i);const a=1-Math.exp(-i*4);this.pointer[0]+=(this.desiredPointer[0]-this.pointer[0])*a,this.pointer[1]+=(this.desiredPointer[1]-this.pointer[1])*a;const o=this.orbit.tick(i)||Math.abs(this.pointer[0]-this.desiredPointer[0])+Math.abs(this.pointer[1]-this.desiredPointer[1])>.001;if(!this.scene.timeline.paused||this.dirty||o||this.transitionDuration>0){this.scene.update({time:this.scene.timeline.time,aspect:this.width/this.height,pointer:this.pointer,orbit:this.orbit.angles,reducedMotion:this.reducedMotion}),this.scene.uniforms.uSteps&&(this.scene.uniforms.uSteps.value=this.fixedColumns&&this.fixedColumns>=680?144:this.quality.preset.steps),this.renderer.setRenderTarget(this.source),this.sceneMaterial?(this.quad.material=this.sceneMaterial,this.renderer.render(this.stage,this.camera)):this.scene.world&&this.scene.camera&&this.renderer.render(this.scene.world,this.scene.camera);let m=this.source.texture;if(this.transitionDuration>0){this.transition+=i;let h=Math.min(1,this.transition/this.transitionDuration);h=h*h*(3-2*h),this.quad.material=this.blend,this.blend.uniforms.uFrom.value=this.frozen.texture,this.blend.uniforms.uTo.value=this.source.texture,this.blend.uniforms.uMix.value=h,this.renderer.setRenderTarget(this.mixed),this.renderer.render(this.stage,this.camera),m=this.mixed.texture,h>=1&&(this.transitionDuration=0)}this.ascii.uniforms.uSource.value=m,this.glow>0&&(this.quad.material=this.blur,this.blur.uniforms.uSource.value=m,this.blur.uniforms.uDirection.value.set(3/this.rayColumns,0),this.renderer.setRenderTarget(this.bloomA),this.renderer.render(this.stage,this.camera),this.blur.uniforms.uSource.value=this.bloomA.texture,this.blur.uniforms.uDirection.value.set(0,3/this.rayRows),this.renderer.setRenderTarget(this.bloomB),this.renderer.render(this.stage,this.camera)),this.ascii.uniforms.uGlow.value=this.glow,this.ascii.uniforms.uExposure.value=this.exposure,this.quad.material=this.ascii,this.renderer.setRenderTarget(null),this.renderer.render(this.stage,this.camera),this.dirty=!1,this.frames++}!this.scene.timeline.paused&&this.quality.sample(i*1e3,this.targetFps)&&this.resize(),this.lastStats||(this.lastStats=e),e-this.lastStats>=500&&((n=this.onStats)==null||n.call(this,{fps:Math.round(this.frames*1e3/(e-this.lastStats)),columns:this.columns,rows:this.rows,tier:this.quality.preset.name,target:this.targetFps,playing:!this.scene.timeline.paused,time:this.scene.timeline.time,duration:this.scene.timeline.duration,draws:(this.glow>0?4:2)+(this.transitionDuration>0?1:0),reducedMotion:this.reducedMotion}),this.lastStats=e,this.frames=0)});this.canvas=e,this.renderer=new C({canvas:e,antialias:!1,alpha:!1,powerPreference:"high-performance",stencil:!1,depth:!1}),this.renderer.outputColorSpace=R,this.atlas=x(c.classic),this.ascii=new d({vertexShader:p,fragmentShader:G,depthTest:!1,depthWrite:!1,uniforms:{uSource:{value:this.source.texture},uBloom:{value:this.bloomB.texture},uAtlas:{value:this.atlas},uGrid:{value:new f(1,1)},uGlyphCount:{value:c.classic.length},uGlow:{value:1},uExposure:{value:1},uPalette:{value:0}}}),this.blur=new d({vertexShader:p,fragmentShader:F,depthTest:!1,depthWrite:!1,uniforms:{uSource:{value:null},uDirection:{value:new f}}}),this.blend=new d({vertexShader:p,fragmentShader:I,depthTest:!1,depthWrite:!1,uniforms:{uFrom:{value:null},uTo:{value:null},uMix:{value:0}}}),this.quad=new z(this.geometry,this.ascii),this.quad.frustumCulled=!1,this.stage.add(this.quad),this.resizeObserver=new ResizeObserver(()=>this.resize()),this.resizeObserver.observe(e),document.addEventListener("visibilitychange",this.visibility),e.addEventListener("pointerdown",this.down),e.addEventListener("pointermove",this.move),e.addEventListener("pointerup",this.up),e.addEventListener("pointercancel",this.up),e.addEventListener("lostpointercapture",this.up),e.addEventListener("webglcontextlost",this.contextLost),this.resize()}setScene(e,i=0){var a,r,o;if(!e.fragmentShader&&!(e.world&&e.camera))throw new Error("A scene needs a shader or a world + camera");if(this.scene&&i>0){const n=this.transitionDuration>0?this.mixed.texture:this.source.texture;this.quad.material=this.blend,this.blend.uniforms.uFrom.value=n,this.blend.uniforms.uTo.value=n,this.blend.uniforms.uMix.value=0,this.renderer.setRenderTarget(this.frozen),this.renderer.render(this.stage,this.camera),this.renderer.setRenderTarget(null),this.transition=0,this.transitionDuration=i}else this.transitionDuration=0;(r=(a=this.scene)==null?void 0:a.dispose)==null||r.call(a),(o=this.sceneMaterial)==null||o.dispose(),this.scene=e,this.sceneMaterial=e.fragmentShader?new d({vertexShader:p,fragmentShader:e.fragmentShader,uniforms:e.uniforms,depthTest:!1,depthWrite:!1}):void 0,this.dirty=!0}setQuality(e){this.quality.setMode(e),this.resize()}setColumns(e){this.fixedColumns=e===void 0?void 0:Math.max(64,Math.min(1536,Math.round(e))),this.resize()}setRamp(e){this.atlas.dispose(),this.atlas=x(c[e]),this.ascii.uniforms.uAtlas.value=this.atlas,this.ascii.uniforms.uGlyphCount.value=c[e].length,this.dirty=!0}setPalette(e){this.ascii.uniforms.uPalette.value=e,this.dirty=!0}setGlow(e){this.glow=e,this.dirty=!0}setExposure(e){this.exposure=e,this.dirty=!0}setTargetFps(e){this.targetFps=e,this.quality.reset()}setReducedMotion(e){this.reducedMotion=e,this.dirty=!0}togglePause(){var e;return this.scene&&(this.scene.timeline.paused=!this.scene.timeline.paused),this.dirty=!0,(e=this.scene)==null?void 0:e.timeline.paused}seek(e){var i;(i=this.scene)==null||i.timeline.seek(e),this.dirty=!0}get activeScene(){return this.scene}resize(){if(this.disposed)return;const e=this.canvas.getBoundingClientRect();this.width=Math.max(1,e.width),this.height=Math.max(1,e.height);const i=this.quality.preset,a=this.width/this.height;if(this.fixedColumns){const o=E(this.fixedColumns,a);this.columns=o.columns,this.rows=o.rows,this.rayColumns=o.rayColumns,this.rayRows=o.rayRows}else this.columns=Math.max(64,Math.min(i.columns,Math.round(this.width/3.2))),this.rows=Math.max(32,Math.min(280,Math.round(this.columns/a*2/3))),this.rayColumns=this.columns,this.rayRows=this.rows;this.transitionDuration=0,this.frozen.setSize(this.rayColumns,this.rayRows),this.mixed.setSize(this.rayColumns,this.rayRows),this.source.setSize(this.rayColumns,this.rayRows),this.bloomA.setSize(this.rayColumns,this.rayRows),this.bloomB.setSize(this.rayColumns,this.rayRows);const r=this.fixedColumns&&this.fixedColumns>=680?Math.min(2,Math.sqrt(4e6/(this.width*this.height))):Math.min(window.devicePixelRatio||1,i.dpr);this.renderer.setPixelRatio(Math.max(1,r)),this.renderer.setSize(this.width,this.height,!1),this.ascii.uniforms.uGrid.value.set(this.columns,this.rows),this.dirty=!0}start(){!this.raf&&!this.disposed&&(this.raf=requestAnimationFrame(this.frame))}stop(){cancelAnimationFrame(this.raf),this.raf=0}dispose(){var e,i,a;this.stop(),this.disposed=!0,this.resizeObserver.disconnect(),document.removeEventListener("visibilitychange",this.visibility),this.canvas.removeEventListener("pointerdown",this.down),this.canvas.removeEventListener("pointermove",this.move),this.canvas.removeEventListener("pointerup",this.up),this.canvas.removeEventListener("pointercancel",this.up),this.canvas.removeEventListener("lostpointercapture",this.up),this.canvas.removeEventListener("webglcontextlost",this.contextLost),(i=(e=this.scene)==null?void 0:e.dispose)==null||i.call(e),(a=this.sceneMaterial)==null||a.dispose(),this.ascii.dispose(),this.blur.dispose(),this.blend.dispose(),this.atlas.dispose(),this.geometry.dispose(),this.source.dispose(),this.bloomA.dispose(),this.bloomB.dispose(),this.frozen.dispose(),this.mixed.dispose(),this.renderer.dispose()}}const y=(s,e=0,i=1)=>Math.max(e,Math.min(i,s)),w=s=>{const e=y(s);return e*e*(3-2*e)};class U{constructor(e=90,i=!0,a=[]){t(this,"time",0);t(this,"paused",!1);if(this.duration=e,this.loop=i,this.cues=a,!(e>0))throw new Error("Timeline duration must be positive")}tick(e){this.paused||this.seek(this.time+Math.max(0,e))}seek(e){this.time=this.loop?(e%this.duration+this.duration)%this.duration:y(e,0,this.duration)}cue(){return this.cues.find(e=>this.time>=e.start&&this.time<e.end)}envelope(e,i=1.5){return w((this.time-e.start)/i)*w((e.end-this.time)/i)}}const B=`
precision highp float;
varying vec2 vUv;
uniform float uTime,uAspect,uSteps,uMotion;
uniform vec2 uOrbit;
#define PI 3.14159265359
#define TAU 6.28318530718
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float stars(vec2 uv,float phase,float scale,float threshold){
 vec2 p=uv*scale,cell=floor(p),f=fract(p)-.5;float seed=hash(vec3(cell,scale));
 float core=exp(-dot(f,f)*140.)+exp(-dot(f,f)*18.)*.12;
 core+=(exp(-abs(f.x)*70.-abs(f.y)*9.)+exp(-abs(f.y)*70.-abs(f.x)*9.))*.05;
 return core*step(threshold,seed)*(.75+.25*sin(phase*2.+seed*90.));
}
vec3 sky(vec3 rd,float phase){
 vec2 uv=vec2(atan(rd.z,rd.x),asin(clamp(rd.y,-1.,1.)));
 float band=exp(-pow(dot(rd,normalize(vec3(.55,.73,.1)))-.10,2.)*18.);
 vec3 nebula=vec3(0.);
 if(band>.012){
 vec3 drift=vec3(cos(phase),sin(phase),sin(phase*2.))*.035;
 float n=noise(rd*3.5+vec3(10,3,7)+drift);
 float fine=noise(rd*11.+vec3(8,12,6));
 float dust=noise(rd*32.+vec3(3,1,9));
 float wisps=pow(clamp(n*.65+fine*.35,0.,1.),2.)*band;
 nebula=mix(vec3(.07,.11,.28),vec3(.20,.065,.020),n)*wisps*7.0;
 nebula*=.4+.6*dust;
 }
 float star=stars(uv,phase,85.,.989)+stars(uv,phase,23.,.992)*1.6;
 vec3 starlight=mix(vec3(.50,.63,1.),vec3(1.,.83,.57),hash(vec3(floor(uv*85.),9.)))*star;
 return vec3(.0015,.002,.004)+nebula+starlight;
}

// Mild outer warp and flaring give a real 3D emitting sheet, not a flat painted ellipse.
float diskHeight(vec3 p,float phase){
 float radius=length(p.xz),u=clamp((radius-3.2)/5.8,0.,1.);
 float bend=u*u*(3.-2.*u);
 float ripples=.028*sin(radius*6.-phase*4.)+.012*sin(radius*13.+phase*5.);
 return bend*dot(p.xz,vec2(.085+.018*cos(phase),.045+.018*sin(phase)))+ripples;
}
vec3 diskNormal(vec3 p,float phase){
 float radius=max(.001,length(p.xz)),u=clamp((radius-3.2)/5.8,0.,1.);
 float bend=u*u*(3.-2.*u),slope=6.*u*(1.-u)/5.8;
 vec2 axis=vec2(.085+.018*cos(phase),.045+.018*sin(phase));
 float rippleSlope=.168*cos(radius*6.-phase*4.)+.156*cos(radius*13.+phase*5.);
 vec2 gradient=bend*axis+(slope*dot(p.xz,axis)+rippleSlope)*p.xz/radius;
 return normalize(vec3(-gradient.x,1.,-gradient.y));
}
float diskThickness(float radius){return .055+.11*smoothstep(3.,9.,radius);}
// Travelling hot packets and their softer wake: local to the accretion disk.
float ringPulse(float a,float radius,float phase){
 float track=a-phase*10.;
 float wave=track*3.-radius*1.4;
 float head=pow(.5+.5*cos(wave),18.);
 float wake=pow(.5+.5*cos(wave+.58),5.)*.24;
 float lanes=exp(-pow((radius-4.25)/.62,2.))+exp(-pow((radius-6.25)/.7,2.))*.55;
 float breath=.72+.28*sin(phase*9.+radius*.8);
 float progress=fract(phase*16./TAU);
 float waveRadius=3.35+4.9*progress;
 float envelope=smoothstep(0.,.12,progress)*(1.-smoothstep(.76,1.,progress));
 float travellingWave=exp(-pow((radius-waveRadius)/.16,2.))*envelope;
 return (head+wake)*lanes*breath+travellingWave*.52*(.72+.28*sin(a*3.-phase*16.));
}
// Seeded sparks advect with the disk. Wrapped angular cells make a repeatable 120 s loop.
float ringSparks(float a,float radius,float phase){
 float angular=fract((a-phase*12.)/TAU+.5)*64.;
 float cell=floor(angular),local=fract(angular);
 float seed=hash(vec3(cell,12.,31.));
 float sparkRadius=3.45+4.6*seed;
 float radial=exp(-pow((radius-sparkRadius)/.070,2.));
 float core=exp(-pow((local-.50)/.12,2.));
 float trail=exp(-pow((local-.70)/.28,2.))*.18;
 float shimmer=.45+.55*pow(.5+.5*sin(phase*24.+seed*80.),2.);
 float boundary=smoothstep(0.,.12,local)*(1.-smoothstep(.90,1.,local));
 return radial*(core+trail)*shimmer*step(.28,seed)*boundary;
}
vec3 disk(vec3 p,vec3 direction,float phase){
 float radius=length(p.xz);if(radius<2.85||radius>9.)return vec3(0.);
 float a=atan(p.z,p.x);
 float edge=smoothstep(2.85,3.15,radius)*(1.-smoothstep(7.6,9.,radius));
 float heat=pow(3.1/max(radius,3.1),1.42);
 float angle=a-phase*8.-sin(phase*12.)*.85/radius;
 vec3 polar=vec3(cos(angle)*radius*2.1,sin(angle)*radius*2.1,radius*1.7);
 vec3 innerPolar=vec3(cos(a-phase*16.)*radius*2.1,sin(a-phase*16.)*radius*2.1,radius*1.7);
 float outerCloud=noise(polar),innerCloud=noise(innerPolar);
 float cloud=mix(outerCloud,innerCloud,smoothstep(.30,.82,heat));
 float grain=noise(polar*3.2);
 // Nested spiral ribbons, stretched turbulent cells, and fine radial plasma filaments.
 float ribbons=pow(.5+.5*sin(radius*7.5-angle*4.+cloud*3.5),7.);
 float filaments=pow(.5+.5*sin(radius*36.+sin(angle*9.)*1.5+cloud*2.),2.);
 float micro=.68+.32*sin(radius*101.+angle*13.+grain*3.);
 float knots=pow(max(0.,sin(angle*11.+radius*4.+cloud)),16.);
 vec3 outer=vec3(1.,.09,.005),mid=vec3(1.,.40,.035),inner=vec3(1.,.90,.62);
 vec3 color=mix(outer,mid,smoothstep(.15,.72,heat));color=mix(color,inner,pow(heat,3.8));
 vec3 normal=diskNormal(p,phase);
 float facing=abs(dot(normal,direction));
 float limb=.54+.46*sqrt(facing);
 vec3 tangent=normalize(vec3(-p.z,0.,p.x));
 float doppler=pow(clamp(1.+dot(direction,tangent)*sqrt(1./radius)*.85,.5,1.6),2.35);
 float redshift=sqrt(max(.05,1.-1./radius));
 // Inner radiation heats curved slopes differently; this is artistic transport, not Lambert-lit rock.
 vec3 inward=normalize(vec3(-p.x,.9,-p.z));
 float irradiation=.54+.95*max(0.,dot(normal,inward));
 float emissivity=edge*heat*(.35+cloud*.55+grain*.25+filaments*.35+ribbons*.65)*micro;
 float innerRim=exp(-pow((radius-3.16)/.075,2.))*.82;
 float wave1=exp(-pow((radius-4.65-.10*sin(angle*3.))/.095,2.));
 float wave2=exp(-pow((radius-5.85-.13*sin(angle*4.+cloud))/.105,2.));
 float wave3=exp(-pow((radius-7.15-.15*sin(angle*2.))/.12,2.));
 float densityWaves=(wave1*.85+wave2*.65+wave3*.42)*(.65+.35*sin(angle*5.+cloud));
 float hotSpots=knots*exp(-pow((radius-3.85)/.75,2.))*.48;
 float flareGate=pow(max(0.,sin(phase*11.+radius*.8)),10.);
 float flareSector=pow(.5+.5*cos(a*5.-phase*15.),12.);
 float flares=flareGate*flareSector*exp(-pow((radius-4.4)/1.35,2.));
 float travellingLight=ringPulse(a,radius,phase);
 float sparks=ringSparks(a,radius,phase);
 float height=p.y-diskHeight(p,phase),thickness=diskThickness(radius);
 float deepLayer=mix(.52,1.,smoothstep(-thickness,thickness,height));
 vec3 material=color*(emissivity*2.6*(.38+.62*heat)+densityWaves*1.8+innerRim+hotSpots);
 material+=mix(vec3(1.4,.42,.06),vec3(1.7,1.2,.65),heat)*travellingLight*.85;
 material+=vec3(2.1,1.18,.38)*flares*.72+vec3(3.,1.8,.6)*sparks*.80;
 return material*doppler*redshift*limb*irradiation*deepLayer;
}
void main(){
 float phase=TAU*uTime/120.*uMotion;
 float yaw=uOrbit.x,pitch=uOrbit.y;
 vec3 ro=vec3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))*17.;
 vec3 fw=normalize(-ro),rt=vec3(cos(yaw),0.,-sin(yaw)),up=normalize(cross(rt,fw));
 vec2 q=(vUv-.5)*2.;q.x*=uAspect;
 float fov=1.50*min(1.,uAspect);
 vec3 direction=normalize(fw*fov+rt*q.x+up*q.y);
 vec3 initialDirection=direction,p=ro,color=vec3(0.);float transmittance=1.;bool captured=false;
 float h2=dot(cross(ro,direction),cross(ro,direction)),impact=sqrt(h2);
 // Empty-space early out: retain weak-field lensing without marching every background ray.
 if(impact>10.5){
   vec3 tangent=normalize(ro-direction*dot(ro,direction));
   vec3 bent=normalize(direction-tangent*1.3/impact);
   gl_FragColor=vec4(1.-exp(-sky(bent,phase)*1.15),1.);return;
 }
 float entry=max(0.,-dot(ro,direction)-sqrt(max(0.,110.25-h2)));
 p=ro+direction*entry;
 for(int i=0;i<160;i++){
   if(float(i)>=uSteps)break;
   float r=length(p);if(r<1.015){captured=true;break;}
   float ds=clamp((r-1.)*.20,.035,.62)*(144./uSteps);
   vec3 previous=p;
   vec3 gravity=-1.5*h2*p/(r*r*r*r*r);
   gravity-=direction*dot(gravity,direction);
   direction=normalize(direction+gravity*ds);p+=direction*ds;
   float radius=length(p.xz);
   float height=p.y-diskHeight(p,phase);
   float previousHeight=previous.y-diskHeight(previous,phase);
   // Raised, braided plasma streams have their own 3D cross-section above the disk.
   // They rotate in space and are lensed/occluded by the same ray path as the disk.
   if(radius>3.0 && radius<4.9 && abs(height)<.7){
     float a=atan(p.z,p.x);
     float strandRadius=3.55+.12*sin(a*4.-phase*18.);
     float strandHeight=.17*sin(a*3.-phase*14.);
     float d1=length(vec2(radius-strandRadius,height-strandHeight));
     float d2=length(vec2(radius-4.26-.08*sin(a*5.+phase*16.),height+.12*sin(a*4.+phase*12.)));
     float strand=exp(-d1*d1/0.012)+exp(-d2*d2/0.007)*.5;
     if(strand>.006){
       float alpha=1.-exp(-strand*ds*3.6);
       float pulse=.42+.58*pow(.5+.5*sin(a*7.-phase*35.),3.);
       color+=transmittance*vec3(2.3,1.08,.23)*alpha*pulse;
       transmittance*=1.-alpha*.65;
     }
   }
   if(previousHeight*height<=0. && abs(previousHeight-height)>.00001){
     float k=previousHeight/(previousHeight-height);vec3 hit=mix(previous,p,k);
     // Refine the curved-surface intersection rather than projecting onto a flat y=0 plane.
     float error=hit.y-diskHeight(hit,phase);
     k=clamp(k+error/(previousHeight-height),0.,1.);hit=mix(previous,p,k);
     vec3 emission=disk(hit,direction,phase);
     float alpha=.55+.25*abs(dot(diskNormal(hit,phase),direction));
     if(max(emission.r,max(emission.g,emission.b))>.001){color+=transmittance*emission*alpha;transmittance*=1.-alpha;}
   }
   if(radius>2.85&&radius<9.){
     float thickness=diskThickness(radius);
     if(abs(height)<thickness*3.){
       float density=exp(-height*height/(thickness*thickness));
       vec3 emission=disk(p,direction,phase);
       float alpha=1.-exp(-density*ds*3.2);
       color+=transmittance*emission*alpha;transmittance*=1.-alpha;
     }
     // Two warm atmospheric layers separate the near and far parts of the accretion flow.
     float corona=exp(-abs(height)*3.6)*exp(-pow((radius-3.7)/1.3,2.));
     color+=transmittance*vec3(1.,.25,.025)*corona*ds*.13;
   }
   if(dot(p,p)>156.25 && dot(p,direction)>0.)break;
 }
 if(!captured)color+=transmittance*sky(direction,phase);
 float photon=exp(-pow((impact-2.60)/.033,2.));
 float secondary=exp(-pow((impact-2.67)/.016,2.));
 color+=vec3(1.,.69,.32)*(photon*.48+secondary*.16);
 // Faint, broad halo around the photon sphere while leaving the shadow interior dark.
 color+=vec3(.16,.046,.008)*exp(-pow((impact-2.85)/.45,2.))*.18;
 color=1.-exp(-color*1.18);
 gl_FragColor=vec4(color,1.);
}
`;class W{constructor(){t(this,"id","ton-618");t(this,"fragmentShader",B);t(this,"uniforms",{uTime:{value:0},uAspect:{value:1},uSteps:{value:104},uMotion:{value:1},uOrbit:{value:new f(0,.55)}});t(this,"timeline",new U(120,!0))}update(e){this.uniforms.uTime.value=e.time,this.uniforms.uAspect.value=e.aspect,this.uniforms.uOrbit.value.set(...e.orbit??[0,.55]),this.uniforms.uMotion.value=e.reducedMotion?0:1}}const l=document.createElement("canvas");l.id="universe";l.setAttribute("aria-label","Вращаемая трёхмерная ASCII-визуализация чёрной дыры");document.getElementById("app").append(l);try{const s=new O(l);s.setQuality("ultra"),s.setColumns(1020),s.setTargetFps(120),s.setRamp("classic"),s.setPalette(0),s.setGlow(1.25),s.setExposure(1.15),s.setScene(new W),s.start();let e;s.onStats=i=>{e=i},Object.defineProperty(window,"glyphDiagnostics",{get:()=>{var i,a,r;return{scene:(i=s.activeScene)==null?void 0:i.id,time:(a=s.activeScene)==null?void 0:a.timeline.time,paused:(r=s.activeScene)==null?void 0:r.timeline.paused,tier:s.quality.preset.name,target:s.targetFps,orbit:s.orbit.angles,webgl:s.renderer.capabilities.isWebGL2,canvas:[l.width,l.height],stats:e}}}),l.addEventListener("engine-error",i=>console.error(i.detail)),window.addEventListener("pagehide",()=>s.stop()),window.addEventListener("pageshow",i=>{i.persisted&&s.start()})}catch(s){console.error("WebGL2 initialization failed",s)}
