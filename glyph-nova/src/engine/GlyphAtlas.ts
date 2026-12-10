import { CanvasTexture, LinearFilter, NoColorSpace } from 'three';
export const RAMPS = {
  classic: ' .,:;i!+*oO0#%@',
  stars: ' .·:✧+*x✦oO#%@',
  blocks: ' .:░▒▓█',
} as const;
export type RampName = keyof typeof RAMPS;
export function createAtlas(ramp: string) {
  const canvas = document.createElement('canvas');
  const size = 64; canvas.width = ramp.length * size; canvas.height = 96;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Canvas 2D недоступен');
  ctx.fillStyle = '#000'; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 70px "Courier New", monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  [...ramp].forEach((char, i) => ctx.fillText(char, (i + .5) * size, 49, 60));
  const texture = new CanvasTexture(canvas); texture.minFilter = LinearFilter; texture.magFilter = LinearFilter;
  texture.colorSpace = NoColorSpace; texture.generateMipmaps = false;
  return texture;
}
