import { describe,test,expect } from 'bun:test';
import { Orbit } from '../src/engine/Orbit';
describe('360 degree drag orbit',()=>{
 test('one viewport width gives one full revolution',()=>{const o=new Orbit();o.drag(800,0,800,600);expect(o.targetYaw).toBeCloseTo(-Math.PI*2);});
 test('azimuth is not restricted after multiple turns',()=>{const o=new Orbit();for(let i=0;i<4;i++)o.drag(800,0,800,600);expect(o.targetYaw).toBeCloseTo(-Math.PI*8);});
 test('opposite drags return to the original angle',()=>{const o=new Orbit();o.drag(250,0,800,600);o.drag(-250,0,800,600);expect(o.targetYaw).toBeCloseTo(0);});
 test('polar motion supports top and bottom views without camera flips',()=>{const o=new Orbit();o.drag(0,5000,800,600);expect(o.targetPitch).toBe(1.48);o.drag(0,-10000,800,600);expect(o.targetPitch).toBe(-1.48);});
 test('damping converges while preserving the release position',()=>{const o=new Orbit();o.drag(800,120,800,600);for(let i=0;i<240;i++)o.tick(1/120);expect(o.yaw).toBeCloseTo(-Math.PI*2,5);expect(o.pitch).toBeCloseTo(o.targetPitch,5);const before=o.yaw;for(let i=0;i<120;i++)o.tick(1/120);expect(o.yaw).toBeCloseTo(before,5);});
 test('no frame time produces no movement',()=>{const o=new Orbit();o.drag(100,0,800,600);o.tick(0);expect(o.yaw).toBe(0);});
 test('zero dimension cannot produce nonfinite angles',()=>{const o=new Orbit();o.drag(1,1,0,0);o.tick(.1);expect(Number.isFinite(o.yaw)).toBe(true);expect(Number.isFinite(o.pitch)).toBe(true);});
});
