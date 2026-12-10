export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
export type Cue = { start: number; end: number; text: string; subtitle?: string };
/** Deterministic, seekable film clock. All motion must derive from time, not frame count. */
export class Timeline {
  time = 0; paused = false;
  constructor(public duration = 90, public loop = true, public cues: Cue[] = []) {
    if (!(duration > 0)) throw new Error('Timeline duration must be positive');
  }
  tick(dt: number) { if (!this.paused) this.seek(this.time + Math.max(0, dt)); }
  seek(t: number) { this.time = this.loop ? ((t % this.duration) + this.duration) % this.duration : clamp(t, 0, this.duration); }
  cue() { return this.cues.find(c => this.time >= c.start && this.time < c.end); }
  envelope(c: Cue, fade = 1.5) { return smooth((this.time - c.start) / fade) * smooth((c.end - this.time) / fade); }
}
