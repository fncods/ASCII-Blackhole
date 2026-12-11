export type QualityMode = 'auto' | 'low' | 'medium' | 'high' | 'ultra';
export const TIERS = [
  { name: 'low', columns: 125, steps: 48, dpr: 1 },
  { name: 'medium', columns: 185, steps: 64, dpr: 1.25 },
  { name: 'high', columns: 255, steps: 80, dpr: 1.5 },
  { name: 'ultra', columns: 340, steps: 104, dpr: 2 },
] as const;
/** Slow hysteresis prevents resolution pumping. Uses RAF interval, not synchronous GPU reads. */
export class AdaptiveQuality {
  mode: QualityMode = 'auto'; tier: number;
  private samples = 0; private sum = 0; private cooldown = 0;
  constructor(mobile = false) { this.tier = mobile ? 1 : 2; }
  setMode(mode: QualityMode) { this.mode = mode; if (mode !== 'auto') this.tier = TIERS.findIndex(t => t.name === mode); this.reset(); }
  reset() { this.samples = 0; this.sum = 0; this.cooldown = 0; }
  sample(ms: number, target: number): boolean {
    if (this.mode !== 'auto' || ms > 100 || ms <= 0) return false;
    this.sum += ms; this.samples++;
    if (this.samples < 180) return false;
    const avg = this.sum / this.samples; this.samples = 0; this.sum = 0;
    if (this.cooldown > 0) { this.cooldown--; return false; }
    const old = this.tier;
    // 60 Hz display in 120 mode should not force low quality merely due to refresh rate.
    const budget = target === 120 ? 1000 / 60 : 1000 / target;
    if (avg > budget * 1.18 && this.tier > 0) this.tier--;
    else if (avg < budget * .72 && this.tier < 3) this.tier++;
    if (old !== this.tier) this.cooldown = 2;
    return old !== this.tier;
  }
  get preset() { return TIERS[this.tier]; }
}
