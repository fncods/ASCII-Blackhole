import { test,expect } from 'bun:test';
import { tonShader } from '../src/shaders/ton618';
function body(name:string){const start=tonShader.indexOf(name+'(');if(start<0)throw new Error(name);const open=tonShader.indexOf('{',start);let depth=1,i=open+1;for(;depth&&i<tonShader.length;i++){if(tonShader[i]==='{')depth++;if(tonShader[i]==='}')depth--;}return tonShader.slice(open,i);}
test('disk surface has a radius-dependent warp and periodic corrugation',()=>{expect(body('diskHeight')).toContain('bend');expect(body('diskHeight')).toContain('ripples');expect(body('diskHeight')).toContain('phase*4.');});
test('surface normals account for both warp and radial waves',()=>{expect(body('diskNormal')).toContain('gradient');expect(body('diskNormal')).toContain('rippleSlope');expect(body('diskNormal')).toContain('normalize');});
test('disk thickness increases toward the outer layers',()=>{expect(body('diskThickness')).toContain('smoothstep(3.,9.,radius)');});
test('ray integration uses curved-surface heights instead of a y=0 hit',()=>{expect(tonShader).toContain('previousHeight*height');expect(tonShader).not.toContain('previous.y*p.y<=0.');expect(tonShader).toContain('height*height/(thickness*thickness)');});
test('raised plasma strands participate in the same volume integration',()=>{expect(tonShader).toContain('strandHeight');expect(tonShader).toContain('strandRadius');expect(tonShader).toContain('transmittance*=1.-alpha*.65');});
test('the approved cosmic background is unchanged from version 0.3',()=>{
 const hash=new Bun.CryptoHasher('sha256').update(body('sky')).digest('hex');
 expect(hash).toBe('c0f36085cab55eea10cc437bda2788ec3652ba3bc7e879fc24579636d26bd834');
});
