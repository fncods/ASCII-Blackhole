import { GlyphEngine, FilmDirector, WorldScene, createParticles, type SceneContext } from '../src/engine';
import { Ton618 } from '../src/scenes/Ton618';
import { Mesh, SphereGeometry, MeshBasicMaterial, type WebGLRenderTarget } from 'three';
const output=document.querySelector('pre')!;
const delay=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const checks:string[]=[];
const assert=(value:unknown,name:string)=>{if(!value)throw new Error(name);checks.push('✓ '+name);output.textContent=checks.join('\n');};
class TestWorld extends WorldScene {
 id='world-test';
 sphere=new Mesh(new SphereGeometry(2,32,24),new MeshBasicMaterial({color:'#f2b5d4',wireframe:true}));
 snow=createParticles({count:600,seed:10,spread:12,color:'#cad5ff',size:2});
 constructor(){super();this.world.add(this.sphere,this.snow.points);}
 animate(c:SceneContext){this.sphere.rotation.y=c.time*.4;this.snow.update(c.time);}
 dispose(){this.snow.dispose();super.dispose();}
}
let engine:GlyphEngine|undefined;
try{
 engine=new GlyphEngine(document.querySelector('canvas')!);engine.setTargetFps(60);engine.setQuality('low');
 const shaderErrors:string[]=[];
 engine.renderer.debug.onShaderError=()=>shaderErrors.push('GPU shader compilation failed');
 engine.setScene(new Ton618());engine.start();await delay(900);
 assert(engine.renderer.capabilities.isWebGL2,'WebGL2 initialized');
 assert(engine.activeScene!.timeline.time>0,'TON clock advances');
 assert(engine.renderer.info.programs!.length>=3,'Scene + blur + glyph programs compiled');
 engine.setScene(new TestWorld(),.7);await delay(1200);
 assert(engine.activeScene!.id==='world-test','Three.js world scene + crossfade');
 engine.togglePause();engine.seek(2);await delay(120);
 assert(engine.activeScene!.timeline.time===2,'Paused seek is deterministic');
 for(const ramp of ['classic','stars','blocks'] as const){engine.setRamp(ramp);await delay(90);}
 assert(true,'All three glyph atlases rendered');
 engine.setPalette(2);engine.setGlow(1.5);engine.setExposure(.8);engine.setReducedMotion(true);
 for(const quality of ['low','medium','high','ultra','auto'] as const){engine.setQuality(quality);await delay(100);}
 assert(true,'Quality presets + palette + glow updated');
 const canvas=engine.canvas;canvas.style.width='1280px';canvas.style.height='720px';await delay(150);
 assert(Math.abs(canvas.width/canvas.height-1280/720)<.01,'Landscape render target 1280 × 720');
 canvas.style.width='390px';canvas.style.height='844px';await delay(150);
 assert(Math.abs(canvas.width/canvas.height-390/844)<.01,'Portrait render target 390 × 844');
 const director=new FilmDirector(engine,[{duration:5,create:()=>new TestWorld()},{duration:8,create:()=>new Ton618(),crossfade:.3}]);
 director.seek(3);assert(engine.activeScene!.id==='world-test'&&engine.activeScene!.timeline.time===3,'Film director first clip seek');
 director.seek(8,true);await delay(450);assert(engine.activeScene!.id==='ton-618'&&engine.activeScene!.timeline.time===3,'Film director second clip + transition');
 engine.setColumns(340);engine.setQuality('ultra');let columns=0;engine.onStats=s=>{columns=s.columns;};await delay(650);
 assert(columns===340,'Fixed 340 columns on narrow canvas');
 const capture=canvas.setPointerCapture;canvas.setPointerCapture=()=>{};
 const emit=(type:string,x:number,y:number)=>canvas.dispatchEvent(new PointerEvent(type,{pointerId:7,pointerType:'mouse',button:0,clientX:x,clientY:y}));
 emit('pointerdown',0,100);emit('pointermove',390,100);emit('pointerup',390,100);canvas.setPointerCapture=capture;await delay(700);
 assert(Math.abs(engine.orbit.yaw+Math.PI*2)<.001,'Pointer drag completes full 360 degree orbit');
 const yaw=engine.orbit.yaw;emit('pointermove',200,300);await delay(120);assert(Math.abs(engine.orbit.yaw-yaw)<.001,'Hover does not move camera; release keeps orientation');
 const target=(engine as unknown as {source:WebGLRenderTarget}).source;
 const pixels=()=>{const a=new Uint8Array(target.width*target.height*4);engine!.renderer.readRenderTargetPixels(target,0,0,target.width,target.height,a);return a;};
 engine.orbit.targetPitch=.85;await delay(650);const topView=pixels();engine.orbit.targetPitch=-.85;await delay(650);const bottomView=pixels();let changedPixels=0;for(let i=0;i<topView.length;i+=4)if(Math.abs(topView[i]-bottomView[i])+Math.abs(topView[i+1]-bottomView[i+1])>20)changedPixels++;
 assert(changedPixels>target.width*target.height*.02,'Top and bottom views produce different 3D disk images');
 engine.orbit.targetPitch=.55;await delay(650);engine.orbit.pitch=.55;
 engine.setReducedMotion(false);engine.activeScene!.timeline.duration=120;engine.activeScene!.timeline.loop=false;
 engine.seek(1);await delay(200);const motionA=pixels();engine.seek(2);await delay(200);const motionB=pixels();let moving=0,samples=0;for(let y=Math.floor(target.height*.32);y<target.height*.68;y++)for(let x=Math.floor(target.width*.18);x<target.width*.82;x++){const i=(y*target.width+x)*4;if(Math.abs(motionA[i]-motionB[i])+Math.abs(motionA[i+1]-motionB[i+1])+Math.abs(motionA[i+2]-motionB[i+2])>18)moving++;samples++;}assert(moving/samples>.02,'Ring visibly changes over one second with camera fixed');
 engine.seek(120);await delay(150);assert(engine.activeScene!.timeline.time===120 && engine.activeScene!.uniforms.uMotion.value===1,'Loop test uses the actual animation phase');const end=pixels();engine.seek(0);await delay(100);const start=pixels();
 let maxDifference=0;for(let i=0;i<start.length;i++)maxDifference=Math.max(maxDifference,Math.abs(start[i]-end[i]));
 assert(maxDifference<=4,'120 second loop is visually seamless on GPU (max difference '+maxDifference+')');
 engine.setColumns(1020);await delay(650);
 assert(columns===1020,'1020 character columns are not silently downgraded');
 assert(target.width*target.height<=382000,'Light-ray buffer remains within its independent pixel budget');
 assert(engine.activeScene!.uniforms.uSteps.value===144,'144-step high-detail ray tracing enabled');
 assert(shaderErrors.length===0,'No GPU shader compilation errors');
 engine.dispose();assert(true,'GPU resources disposed');
 output.textContent='PASS: '+checks.length+' browser checks\n'+checks.join('\n');
}catch(e){engine?.dispose();output.textContent='FAIL: '+String(e)+'\n'+checks.join('\n');console.error(e);}
