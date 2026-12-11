import './style.css';
import { GlyphEngine } from './engine/GlyphEngine';
import { Ton618 } from './scenes/Ton618';
const canvas=document.createElement('canvas');
canvas.id='universe';canvas.setAttribute('aria-label','Вращаемая трёхмерная ASCII-визуализация чёрной дыры');
document.getElementById('app')!.append(canvas);
try {
  const engine=new GlyphEngine(canvas);
  engine.setQuality('ultra');engine.setColumns(1020);engine.setTargetFps(120);
  engine.setRamp('classic');engine.setPalette(0);engine.setGlow(1.25);engine.setExposure(1.15);
  engine.setScene(new Ton618());engine.start();
  let stats: unknown;
  engine.onStats=s=>{stats=s;};
  Object.defineProperty(window,'glyphDiagnostics',{get:()=>({scene:engine.activeScene?.id,time:engine.activeScene?.timeline.time,paused:engine.activeScene?.timeline.paused,tier:engine.quality.preset.name,target:engine.targetFps,orbit:engine.orbit.angles,webgl:engine.renderer.capabilities.isWebGL2,canvas:[canvas.width,canvas.height],stats})});
  canvas.addEventListener('engine-error',e=>console.error((e as CustomEvent).detail));
  window.addEventListener('pagehide',()=>engine.stop());
  window.addEventListener('pageshow',e=>{if(e.persisted)engine.start();});
} catch(e) {console.error('WebGL2 initialization failed',e);}
