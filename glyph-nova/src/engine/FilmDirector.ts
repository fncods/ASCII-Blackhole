import type { GlyphScene } from './types';
import type { GlyphEngine } from './GlyphEngine';
import { clamp } from './Timeline';
export type FilmClip = { duration: number; create: () => GlyphScene; crossfade?: number };
/** Film orchestration by absolute time. Call seek from an external master clock.
 * Scenes are created lazily and disposed by the engine when changing clips.
 * Engine-local playback can remain paused: seek marks the frame dirty.
 */
export class FilmDirector {
  readonly duration: number; private index = -1;
  constructor(readonly engine: GlyphEngine, readonly clips: FilmClip[]) {
    if(!clips.length||clips.some(c=>c.duration<=0))throw new Error('Film clips need positive durations');
    this.duration=clips.reduce((sum,c)=>sum+c.duration,0);
  }
  seek(time: number, animateTransition = false) {
    time=clamp(time,0,this.duration);let start=0,index=this.clips.length-1;
    for(let i=0;i<this.clips.length;i++){if(time<start+this.clips[i].duration||i===this.clips.length-1){index=i;break;}start+=this.clips[i].duration;}
    if(index!==this.index){const scene=this.clips[index].create();scene.timeline.duration=this.clips[index].duration;scene.timeline.loop=false;scene.timeline.paused=true;this.engine.setScene(scene,animateTransition?this.clips[index].crossfade??1.5:0);this.index=index;}
    this.engine.seek(time-start);
  }
}
