/** Unbounded azimuth enables repeated full turns. Polar clamp prevents camera flips. */
export class Orbit {
  yaw = 0; pitch = .55; targetYaw = 0; targetPitch = .55;
  drag(dx: number, dy: number, width: number, height: number) {
    this.targetYaw -= dx / Math.max(1,width) * Math.PI * 2;
    this.targetPitch = Math.max(-1.48,Math.min(1.48,this.targetPitch + dy / Math.max(1,height) * Math.PI));
  }
  tick(dt: number) {
    const ease=1-Math.exp(-Math.max(0,dt)*16);
    this.yaw+=(this.targetYaw-this.yaw)*ease;this.pitch+=(this.targetPitch-this.pitch)*ease;
    return Math.abs(this.yaw-this.targetYaw)+Math.abs(this.pitch-this.targetPitch)>.0001;
  }
  get angles(): [number,number] {return [this.yaw,this.pitch];}
}
