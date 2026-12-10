export const blurShader = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uSource;
uniform vec2 uDirection;
void main(){
 vec3 c=texture2D(uSource,vUv).rgb*.227027;
 c+=(texture2D(uSource,vUv+uDirection*1.384615).rgb+texture2D(uSource,vUv-uDirection*1.384615).rgb)*.316216;
 c+=(texture2D(uSource,vUv+uDirection*3.230769).rgb+texture2D(uSource,vUv-uDirection*3.230769).rgb)*.070270;
 gl_FragColor=vec4(c,1.);
}
`;
export const asciiShader = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uSource,uBloom,uAtlas;
uniform vec2 uGrid;
uniform float uGlyphCount,uGlow,uExposure,uPalette;
vec3 palette(vec3 c){
 if(uPalette<.5)return c;
 float l=max(c.r,max(c.g,c.b));
 if(uPalette<1.5)return mix(vec3(.24,.42,.7),vec3(.78,.9,1.),l)*l*1.2;
 return mix(vec3(.38,.20,.49),vec3(1.,.67,.79),l)*l*1.2;
}
void main(){
 vec2 id=floor(vUv*uGrid), local=fract(vUv*uGrid);
 vec3 src=palette(texture2D(uSource,(id+.5)/uGrid).rgb)*uExposure;
 float light=dot(src,vec3(.26,.60,.14));
 float index=floor(clamp(pow(light,.72),0.,.999)*uGlyphCount);
 float glyph=texture2D(uAtlas,vec2((index+local.x)/uGlyphCount,local.y)).r;
 vec3 ink=src*glyph*1.65;
 vec3 glow=palette(texture2D(uBloom,vUv).rgb)*uGlow*.52;
 // Tiny local glyph halo keeps the characters luminous, rather than a flat image filter.
 vec2 d=vec2(1./(uGlyphCount*32.),0.);
 vec2 au=vec2((index+local.x)/uGlyphCount,local.y);
 float halo=(texture2D(uAtlas,au+d).r+texture2D(uAtlas,au-d).r)*.12;
 vec3 color=ink+src*halo*uGlow+glow;
 float vignette=1.-.22*pow(length((vUv-.5)*1.4),2.);
 color*=vignette;
 color+=vec3(.0015,.0015,.002);
 gl_FragColor=vec4(color,1.);
}
`;
export const blendShader = `
varying vec2 vUv;
uniform sampler2D uFrom,uTo;
uniform float uMix;
void main(){gl_FragColor=mix(texture2D(uFrom,vUv),texture2D(uTo,vUv),uMix);}
`;
