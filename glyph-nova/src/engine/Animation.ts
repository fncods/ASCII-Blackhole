import { clamp, smooth } from './Timeline';
export type Keyframe = { time: number; value: number; ease?: 'linear' | 'smooth' };
/** Stateless tracks make playback, seeking, looping and 120 Hz deterministic. */
export class ScalarTrack {
  readonly keys: Keyframe[];
  constructor(keys: Keyframe[]) {
    if(!keys.length)throw new Error('A track needs at least one keyframe');
    this.keys=keys.map(k=>({...k})).sort((a,b)=>a.time-b.time);
    if(this.keys.some((k,i)=>i>0&&k.time===this.keys[i-1].time))throw new Error('Duplicate keyframe time');
  }
  at(time: number) {
    if(time<=this.keys[0].time)return this.keys[0].value;
    for(let i=1;i<this.keys.length;i++){const b=this.keys[i],a=this.keys[i-1];if(time<=b.time){const t=clamp((time-a.time)/(b.time-a.time));return a.value+(b.value-a.value)*(b.ease==='linear'?t:smooth(t));}}
    return this.keys[this.keys.length-1].value;
  }
}
export class VectorTrack {
  constructor(public x: ScalarTrack,public y: ScalarTrack,public z: ScalarTrack){}
  at(time: number): [number,number,number] {return [this.x.at(time),this.y.at(time),this.z.at(time)];}
}
/** Seeded generator avoids layout changes after seeking or across phones. */
export function seededRandom(seed: number) {
 return () => {seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
}
