import { Vector2 } from 'three';
import { Timeline } from '../engine/Timeline';
import type { GlyphScene, SceneContext } from '../engine/types';
import { tonShader } from '../shaders/ton618';
export class Ton618 implements GlyphScene {
  id='ton-618';fragmentShader=tonShader;
  uniforms={uTime:{value:0},uAspect:{value:1},uSteps:{value:104},uMotion:{value:1},uOrbit:{value:new Vector2(0,.55)}};
  // Every animated term in the shader uses integer harmonics of this exact period.
  timeline=new Timeline(120,true);
  update(c:SceneContext){this.uniforms.uTime.value=c.time;this.uniforms.uAspect.value=c.aspect;this.uniforms.uOrbit.value.set(...(c.orbit??[0,.55]));this.uniforms.uMotion.value=c.reducedMotion?0:1;}
}
