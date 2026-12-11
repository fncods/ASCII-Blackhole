import { Scene, PerspectiveCamera, type IUniform, Mesh, Points, Line, type Material } from 'three';
import { Timeline } from './Timeline';
import type { GlyphScene, SceneContext } from './types';
/** Base for flowers, bouquets, typography meshes, snow, or any regular Three.js scene. */
export abstract class WorldScene implements GlyphScene {
  abstract id: string;
  readonly world = new Scene();
  readonly camera = new PerspectiveCamera(45,1,.1,200);
  uniforms: Record<string,IUniform> = {};
  timeline = new Timeline(90,true);
  constructor() {this.camera.position.set(0,0,12);}
  update(context: SceneContext) {this.camera.aspect=context.aspect;this.camera.updateProjectionMatrix();this.animate(context);}
  abstract animate(context: SceneContext): void;
  dispose() {
    this.world.traverse(object=>{if(object instanceof Mesh || object instanceof Points || object instanceof Line){object.geometry.dispose();const materials:Material[]=Array.isArray(object.material)?object.material:[object.material];materials.forEach(m=>m.dispose());}});
    this.world.clear();
  }
}
