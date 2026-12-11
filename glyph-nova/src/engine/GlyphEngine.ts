import { WebGLRenderer, WebGLRenderTarget, Scene, OrthographicCamera, Mesh, PlaneGeometry, ShaderMaterial, Vector2, NearestFilter, LinearFilter, LinearSRGBColorSpace, type CanvasTexture } from 'three';
import { resolveDensity } from './Resolution';
import { Orbit } from './Orbit';
import { AdaptiveQuality, type QualityMode } from './Quality';
import { createAtlas, RAMPS, type RampName } from './GlyphAtlas';
import type { GlyphScene } from './types';
import { vertexShader } from '../shaders/fullscreen';
import { asciiShader, blurShader, blendShader } from '../shaders/post';
export type EngineStats = { fps: number; columns: number; rows: number; tier: string; target: number; playing: boolean; time: number; duration: number; draws: number; reducedMotion: boolean };
export class GlyphEngine {
  readonly renderer: WebGLRenderer;
  readonly quality = new AdaptiveQuality(matchMedia('(max-width: 700px)').matches);
  targetFps = 120; glow = 1; exposure = 1; reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly orbit = new Orbit();
  private fixedColumns?: number; private rayColumns=1;private rayRows=1; private dragId: number | null = null; private dragPosition: [number,number] = [0,0];
  onStats?: (stats: EngineStats) => void;
  private camera = new OrthographicCamera(-1,1,1,-1,0,1);
  private stage = new Scene(); private geometry = new PlaneGeometry(2,2);
  private quad: Mesh; private sceneMaterial?: ShaderMaterial;
  private ascii: ShaderMaterial; private blur: ShaderMaterial; private blend: ShaderMaterial; private atlas: CanvasTexture;
  private source = new WebGLRenderTarget(1,1,{minFilter:NearestFilter,magFilter:LinearFilter,depthBuffer:true,stencilBuffer:false});
  private bloomA = new WebGLRenderTarget(1,1,{minFilter:LinearFilter,magFilter:LinearFilter,depthBuffer:false,stencilBuffer:false});
  private bloomB = this.bloomA.clone();
  private frozen = this.bloomA.clone(); private mixed = this.bloomA.clone();
  private transition = 0; private transitionDuration = 0;
  private scene?: GlyphScene; private raf = 0; private lastRaf = 0; private lastRender = 0; private lastStats = 0;
  private frames = 0; private width = 1; private height = 1; private columns = 1; private rows = 1;
  private pointer: [number,number] = [0,0]; private desiredPointer: [number,number] = [0,0];
  private resizeObserver: ResizeObserver; private disposed = false; private dirty = true;
  private visibility = () => { this.lastRaf = 0; this.lastRender = 0; this.lastStats = 0; this.frames = 0; this.quality.reset(); };
  private down = (e: PointerEvent) => {
    if(this.dragId!==null || (e.pointerType==='mouse' && e.button!==0))return;
    this.dragId=e.pointerId;this.dragPosition=[e.clientX,e.clientY];this.canvas.setPointerCapture(e.pointerId);this.canvas.classList.add('dragging');
  };
  private move = (e: PointerEvent) => {
    if(e.pointerId!==this.dragId)return;
    const r=this.canvas.getBoundingClientRect();this.orbit.drag(e.clientX-this.dragPosition[0],e.clientY-this.dragPosition[1],r.width,r.height);
    this.dragPosition=[e.clientX,e.clientY];this.dirty=true;
  };
  private up = (e: PointerEvent) => {
    if(e.pointerId!==this.dragId)return;
    this.dragId=null;if(this.canvas.hasPointerCapture(e.pointerId))this.canvas.releasePointerCapture(e.pointerId);this.canvas.classList.remove('dragging');
  };
  private contextLost = (e: Event) => { e.preventDefault(); this.stop(); this.canvas.dispatchEvent(new CustomEvent('engine-error',{detail:'Графический контекст потерян. Перезагрузи страницу, чтобы восстановить сцену.'})); };
  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false,depth:false});
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.atlas = createAtlas(RAMPS.classic);
    this.ascii = new ShaderMaterial({vertexShader,fragmentShader:asciiShader,depthTest:false,depthWrite:false,uniforms:{uSource:{value:this.source.texture},uBloom:{value:this.bloomB.texture},uAtlas:{value:this.atlas},uGrid:{value:new Vector2(1,1)},uGlyphCount:{value:RAMPS.classic.length},uGlow:{value:1},uExposure:{value:1},uPalette:{value:0}}});
    this.blur = new ShaderMaterial({vertexShader,fragmentShader:blurShader,depthTest:false,depthWrite:false,uniforms:{uSource:{value:null},uDirection:{value:new Vector2()}}});
    this.blend = new ShaderMaterial({vertexShader,fragmentShader:blendShader,depthTest:false,depthWrite:false,uniforms:{uFrom:{value:null},uTo:{value:null},uMix:{value:0}}});
    this.quad = new Mesh(this.geometry,this.ascii); this.quad.frustumCulled = false; this.stage.add(this.quad);
    this.resizeObserver = new ResizeObserver(()=>this.resize()); this.resizeObserver.observe(canvas);
    document.addEventListener('visibilitychange',this.visibility);
    canvas.addEventListener('pointerdown',this.down);canvas.addEventListener('pointermove',this.move);canvas.addEventListener('pointerup',this.up);canvas.addEventListener('pointercancel',this.up);canvas.addEventListener('lostpointercapture',this.up);canvas.addEventListener('webglcontextlost',this.contextLost);
    this.resize();
  }
  setScene(scene: GlyphScene, crossfadeSeconds = 0) {
    if(!scene.fragmentShader && !(scene.world && scene.camera))throw new Error('A scene needs a shader or a world + camera');
    if(this.scene && crossfadeSeconds > 0){
      const previous=this.transitionDuration>0?this.mixed.texture:this.source.texture;
      this.quad.material=this.blend;this.blend.uniforms.uFrom.value=previous;this.blend.uniforms.uTo.value=previous;this.blend.uniforms.uMix.value=0;
      this.renderer.setRenderTarget(this.frozen);this.renderer.render(this.stage,this.camera);this.renderer.setRenderTarget(null);
      this.transition=0;this.transitionDuration=crossfadeSeconds;
    }else this.transitionDuration=0;
    this.scene?.dispose?.(); this.sceneMaterial?.dispose(); this.scene = scene;
    this.sceneMaterial = scene.fragmentShader ? new ShaderMaterial({vertexShader,fragmentShader:scene.fragmentShader,uniforms:scene.uniforms,depthTest:false,depthWrite:false}) : undefined;
    this.dirty = true;
  }
  setQuality(mode: QualityMode) {this.quality.setMode(mode);this.resize();}
  setColumns(columns?: number) {this.fixedColumns=columns===undefined?undefined:Math.max(64,Math.min(1536,Math.round(columns)));this.resize();}
  setRamp(name: RampName) {this.atlas.dispose();this.atlas=createAtlas(RAMPS[name]);this.ascii.uniforms.uAtlas.value=this.atlas;this.ascii.uniforms.uGlyphCount.value=RAMPS[name].length;this.dirty=true;}
  setPalette(index: number) {this.ascii.uniforms.uPalette.value=index;this.dirty=true;}
  setGlow(value: number) {this.glow=value;this.dirty=true;}
  setExposure(value: number) {this.exposure=value;this.dirty=true;}
  setTargetFps(value: number) {this.targetFps=value;this.quality.reset();}
  setReducedMotion(value: boolean) {this.reducedMotion=value;this.dirty=true;}
  togglePause() {if(this.scene)this.scene.timeline.paused=!this.scene.timeline.paused;this.dirty=true;return this.scene?.timeline.paused;}
  seek(seconds: number) {this.scene?.timeline.seek(seconds);this.dirty=true;}
  get activeScene() {return this.scene;}
  resize() {
    if(this.disposed)return;
    const r=this.canvas.getBoundingClientRect();this.width=Math.max(1,r.width);this.height=Math.max(1,r.height);
    const p=this.quality.preset; const aspect=this.width/this.height;
    // Keep large compositions, but cap portrait rows and total cell count for GPU safety.
    if(this.fixedColumns){
      const size=resolveDensity(this.fixedColumns,aspect);this.columns=size.columns;this.rows=size.rows;this.rayColumns=size.rayColumns;this.rayRows=size.rayRows;
    }else{
      this.columns=Math.max(64,Math.min(p.columns,Math.round(this.width/3.2)));this.rows=Math.max(32,Math.min(280,Math.round(this.columns/aspect*2/3)));this.rayColumns=this.columns;this.rayRows=this.rows;
    }
    this.transitionDuration=0;this.frozen.setSize(this.rayColumns,this.rayRows);this.mixed.setSize(this.rayColumns,this.rayRows);
    this.source.setSize(this.rayColumns,this.rayRows);this.bloomA.setSize(this.rayColumns,this.rayRows);this.bloomB.setSize(this.rayColumns,this.rayRows);
    const screenDpr=this.fixedColumns && this.fixedColumns>=680?Math.min(2,Math.sqrt(4000000/(this.width*this.height))):Math.min(window.devicePixelRatio||1,p.dpr);
    this.renderer.setPixelRatio(Math.max(1,screenDpr));this.renderer.setSize(this.width,this.height,false);
    this.ascii.uniforms.uGrid.value.set(this.columns,this.rows);this.dirty=true;
  }
  start() {if(!this.raf&&!this.disposed)this.raf=requestAnimationFrame(this.frame);}
  stop() {cancelAnimationFrame(this.raf);this.raf=0;}
  private frame = (now: number) => {
    this.raf=requestAnimationFrame(this.frame);
    if(document.hidden||!this.scene)return;
    this.lastRaf=now;
    // RAF is refresh-rate limited. A small tolerance avoids accidentally halving 120 Hz.
    if(this.lastRender&&now-this.lastRender<1000/this.targetFps-1)return;
    const dt=this.lastRender?Math.min((now-this.lastRender)/1000,.1):0;this.lastRender=now;
    this.scene.timeline.tick(dt);
    const ease=1-Math.exp(-dt*4);
    this.pointer[0]+=(this.desiredPointer[0]-this.pointer[0])*ease;this.pointer[1]+=(this.desiredPointer[1]-this.pointer[1])*ease;
    const orbitMoving=this.orbit.tick(dt);
    const moving=orbitMoving || Math.abs(this.pointer[0]-this.desiredPointer[0])+Math.abs(this.pointer[1]-this.desiredPointer[1])>.001;
    if(!this.scene.timeline.paused||this.dirty||moving||this.transitionDuration>0) {
      this.scene.update({time:this.scene.timeline.time,aspect:this.width/this.height,pointer:this.pointer,orbit:this.orbit.angles,reducedMotion:this.reducedMotion});
      if(this.scene.uniforms.uSteps)this.scene.uniforms.uSteps.value=this.fixedColumns && this.fixedColumns>=680?144:this.quality.preset.steps;
      this.renderer.setRenderTarget(this.source);
      if(this.sceneMaterial){this.quad.material=this.sceneMaterial;this.renderer.render(this.stage,this.camera);}
      else if(this.scene.world && this.scene.camera)this.renderer.render(this.scene.world,this.scene.camera);
      let sourceTexture=this.source.texture;
      if(this.transitionDuration>0){
        this.transition+=dt;let mix=Math.min(1,this.transition/this.transitionDuration);mix=mix*mix*(3-2*mix);
        this.quad.material=this.blend;this.blend.uniforms.uFrom.value=this.frozen.texture;this.blend.uniforms.uTo.value=this.source.texture;this.blend.uniforms.uMix.value=mix;
        this.renderer.setRenderTarget(this.mixed);this.renderer.render(this.stage,this.camera);sourceTexture=this.mixed.texture;
        if(mix>=1)this.transitionDuration=0;
      }
      this.ascii.uniforms.uSource.value=sourceTexture;
      if(this.glow>0){
      this.quad.material=this.blur;this.blur.uniforms.uSource.value=sourceTexture;this.blur.uniforms.uDirection.value.set(3/this.rayColumns,0);
      this.renderer.setRenderTarget(this.bloomA);this.renderer.render(this.stage,this.camera);
      this.blur.uniforms.uSource.value=this.bloomA.texture;this.blur.uniforms.uDirection.value.set(0,3/this.rayRows);
      this.renderer.setRenderTarget(this.bloomB);this.renderer.render(this.stage,this.camera);
      }
      this.ascii.uniforms.uGlow.value=this.glow;this.ascii.uniforms.uExposure.value=this.exposure;
      this.quad.material=this.ascii;this.renderer.setRenderTarget(null);this.renderer.render(this.stage,this.camera);this.dirty=false;this.frames++;
    }
    if(!this.scene.timeline.paused&&this.quality.sample(dt*1000,this.targetFps))this.resize();
    if(!this.lastStats)this.lastStats=now;
    if(now-this.lastStats>=500){
      this.onStats?.({fps:Math.round(this.frames*1000/(now-this.lastStats)),columns:this.columns,rows:this.rows,tier:this.quality.preset.name,target:this.targetFps,playing:!this.scene.timeline.paused,time:this.scene.timeline.time,duration:this.scene.timeline.duration,draws:(this.glow>0?4:2)+(this.transitionDuration>0?1:0),reducedMotion:this.reducedMotion});
      this.lastStats=now;this.frames=0;
    }
  };
  dispose() {
    this.stop();this.disposed=true;this.resizeObserver.disconnect();document.removeEventListener('visibilitychange',this.visibility);
    this.canvas.removeEventListener('pointerdown',this.down);this.canvas.removeEventListener('pointermove',this.move);this.canvas.removeEventListener('pointerup',this.up);this.canvas.removeEventListener('pointercancel',this.up);this.canvas.removeEventListener('lostpointercapture',this.up);this.canvas.removeEventListener('webglcontextlost',this.contextLost);
    this.scene?.dispose?.();this.sceneMaterial?.dispose();this.ascii.dispose();this.blur.dispose();this.blend.dispose();this.atlas.dispose();this.geometry.dispose();this.source.dispose();this.bloomA.dispose();this.bloomB.dispose();this.frozen.dispose();this.mixed.dispose();this.renderer.dispose();
  }
}
