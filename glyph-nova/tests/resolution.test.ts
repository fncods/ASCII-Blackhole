import { test,expect } from 'bun:test';
import { resolveDensity } from '../src/engine/Resolution';
test('1020 columns remain fixed across screen aspects',()=>{for(const a of [.46,.66,1,1.77,2.4])expect(resolveDensity(1020,a).columns).toBe(1020);});
test('ray buffer has a bounded budget independent of glyph density',()=>{for(const a of [.2,.46,.66,1,1.77]){const r=resolveDensity(1020,a);expect(r.rayColumns*r.rayRows).toBeLessThanOrEqual(382000);expect(r.rayColumns).toBeLessThanOrEqual(768);}});
test('character geometry preserves the monospace cell ratio',()=>{const r=resolveDensity(1020,1.7);expect(r.columns/r.rows/1.7).toBeCloseTo(1.5,2);});
test('small scenes are not needlessly downsampled',()=>{const r=resolveDensity(340,1);expect(r.rayColumns).toBe(340);expect(r.rayRows).toBe(r.rows);});
test('invalid or extreme density is safely bounded',()=>{expect(resolveDensity(9999,1).columns).toBe(1536);expect(resolveDensity(1,1).columns).toBe(64);expect(resolveDensity(1020,.01).rows).toBeLessThanOrEqual(2400);});
