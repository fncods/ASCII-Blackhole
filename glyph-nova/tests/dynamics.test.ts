import { test,expect } from 'bun:test';
import { tonShader } from '../src/shaders/ton618';
test('inner and outer plasma textures advect at different speeds',()=>{expect(tonShader).toContain('a-phase*8.');expect(tonShader).toContain('a-phase*16.');expect(tonShader).toContain('mix(outerCloud,innerCloud');});
test('ring carries localized moving light packets and their wake',()=>{expect(tonShader).toContain('float ringPulse(');expect(tonShader).toContain('head+wake');expect(tonShader).toContain('travellingLight');});
test('radial energy waves fade at their periodic reset',()=>{expect(tonShader).toContain('progress=fract(phase*16./TAU)');expect(tonShader).toContain('smoothstep(0.,.12,progress)');expect(tonShader).toContain('smoothstep(.76,1.,progress)');});
test('sparks use seeded wrapped cells with a smooth boundary',()=>{expect(tonShader).toContain('float ringSparks(');expect(tonShader).toContain('hash(vec3(cell,12.,31.))');expect(tonShader).toContain('boundary');});
test('flares are limited to radial and angular sectors of the disk',()=>{expect(tonShader).toContain('flareGate');expect(tonShader).toContain('flareSector');expect(tonShader).toContain('radius-4.4');});
