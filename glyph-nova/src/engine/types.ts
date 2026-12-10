import type { IUniform, Scene, Camera } from 'three';
import type { Timeline } from './Timeline';
export type SceneContext = { time: number; aspect: number; pointer: [number, number]; orbit?: [number, number]; reducedMotion: boolean };
export interface GlyphScene {
  id: string;
  fragmentShader?: string;
  world?: Scene;
  camera?: Camera;
  uniforms: Record<string, IUniform>;
  timeline: Timeline;
  update(context: SceneContext): void;
  dispose?(): void;
}
