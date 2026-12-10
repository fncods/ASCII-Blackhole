// Artistic Schwarzschild-inspired ray bending: not an observed image or scientific GR solver.
export const tonShader = `
precision highp float;
varying vec2 vUv;
uniform float uTime,uAspect,uSteps,uMotion;
uniform vec2 uOrbit;
#define PI 3.14159265359
#define TAU 6.28318530718
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float stars(vec2 uv,float phase,float scale,float threshold){
 vec2 p=uv*scale,cell=floor(p),f=fract(p)-.5;float seed=hash(vec3(cell,scale));
 float core=exp(-dot(f,f)*140.)+exp(-dot(f,f)*18.)*.12;
 core+=(exp(-abs(f.x)*70.-abs(f.y)*9.)+exp(-abs(f.y)*70.-abs(f.x)*9.))*.05;
 return core*step(threshold,seed)*(.75+.25*sin(phase*2.+seed*90.));
}
vec3 sky(vec3 rd,float phase){
 vec2 uv=vec2(atan(rd.z,rd.x),asin(clamp(rd.y,-1.,1.)));
 float band=exp(-pow(dot(rd,normalize(vec3(.55,.73,.1)))-.10,2.)*18.);
 vec3 nebula=vec3(0.);
 if(band>.012){
 vec3 drift=vec3(cos(phase),sin(phase),sin(phase*2.))*.035;
 float n=noise(rd*3.5+vec3(10,3,7)+drift);
 float fine=noise(rd*11.+vec3(8,12,6));
 float dust=noise(rd*32.+vec3(3,1,9));
 float wisps=pow(clamp(n*.65+fine*.35,0.,1.),2.)*band;
 nebula=mix(vec3(.07,.11,.28),vec3(.20,.065,.020),n)*wisps*7.0;
 nebula*=.4+.6*dust;
 }
 float star=stars(uv,phase,85.,.989)+stars(uv,phase,23.,.992)*1.6;
 vec3 starlight=mix(vec3(.50,.63,1.),vec3(1.,.83,.57),hash(vec3(floor(uv*85.),9.)))*star;
 return vec3(.0015,.002,.004)+nebula+starlight;
}

// Mild outer warp and flaring give a real 3D emitting sheet, not a flat painted ellipse.
float diskHeight(vec3 p,float phase){
 float radius=length(p.xz),u=clamp((radius-3.2)/5.8,0.,1.);
 float bend=u*u*(3.-2.*u);
 float ripples=.028*sin(radius*6.-phase*4.)+.012*sin(radius*13.+phase*5.);
 return bend*dot(p.xz,vec2(.085+.018*cos(phase),.045+.018*sin(phase)))+ripples;
}
vec3 diskNormal(vec3 p,float phase){
 float radius=max(.001,length(p.xz)),u=clamp((radius-3.2)/5.8,0.,1.);
 float bend=u*u*(3.-2.*u),slope=6.*u*(1.-u)/5.8;
 vec2 axis=vec2(.085+.018*cos(phase),.045+.018*sin(phase));
 float rippleSlope=.168*cos(radius*6.-phase*4.)+.156*cos(radius*13.+phase*5.);
 vec2 gradient=bend*axis+(slope*dot(p.xz,axis)+rippleSlope)*p.xz/radius;
 return normalize(vec3(-gradient.x,1.,-gradient.y));
}
float diskThickness(float radius){return .055+.11*smoothstep(3.,9.,radius);}
// Travelling hot packets and their softer wake: local to the accretion disk.
float ringPulse(float a,float radius,float phase){
 float track=a-phase*10.;
 float wave=track*3.-radius*1.4;
 float head=pow(.5+.5*cos(wave),18.);
 float wake=pow(.5+.5*cos(wave+.58),5.)*.24;
 float lanes=exp(-pow((radius-4.25)/.62,2.))+exp(-pow((radius-6.25)/.7,2.))*.55;
 float breath=.72+.28*sin(phase*9.+radius*.8);
 float progress=fract(phase*16./TAU);
 float waveRadius=3.35+4.9*progress;
 float envelope=smoothstep(0.,.12,progress)*(1.-smoothstep(.76,1.,progress));
 float travellingWave=exp(-pow((radius-waveRadius)/.16,2.))*envelope;
 return (head+wake)*lanes*breath+travellingWave*.52*(.72+.28*sin(a*3.-phase*16.));
}
// Seeded sparks advect with the disk. Wrapped angular cells make a repeatable 120 s loop.
float ringSparks(float a,float radius,float phase){
 float angular=fract((a-phase*12.)/TAU+.5)*64.;
 float cell=floor(angular),local=fract(angular);
 float seed=hash(vec3(cell,12.,31.));
 float sparkRadius=3.45+4.6*seed;
 float radial=exp(-pow((radius-sparkRadius)/.070,2.));
 float core=exp(-pow((local-.50)/.12,2.));
 float trail=exp(-pow((local-.70)/.28,2.))*.18;
 float shimmer=.45+.55*pow(.5+.5*sin(phase*24.+seed*80.),2.);
 float boundary=smoothstep(0.,.12,local)*(1.-smoothstep(.90,1.,local));
 return radial*(core+trail)*shimmer*step(.28,seed)*boundary;
}
vec3 disk(vec3 p,vec3 direction,float phase){
 float radius=length(p.xz);if(radius<2.85||radius>9.)return vec3(0.);
 float a=atan(p.z,p.x);
 float edge=smoothstep(2.85,3.15,radius)*(1.-smoothstep(7.6,9.,radius));
 float heat=pow(3.1/max(radius,3.1),1.42);
 float angle=a-phase*8.-sin(phase*12.)*.85/radius;
 vec3 polar=vec3(cos(angle)*radius*2.1,sin(angle)*radius*2.1,radius*1.7);
 vec3 innerPolar=vec3(cos(a-phase*16.)*radius*2.1,sin(a-phase*16.)*radius*2.1,radius*1.7);
 float outerCloud=noise(polar),innerCloud=noise(innerPolar);
 float cloud=mix(outerCloud,innerCloud,smoothstep(.30,.82,heat));
 float grain=noise(polar*3.2);
 // Nested spiral ribbons, stretched turbulent cells, and fine radial plasma filaments.
 float ribbons=pow(.5+.5*sin(radius*7.5-angle*4.+cloud*3.5),7.);
 float filaments=pow(.5+.5*sin(radius*36.+sin(angle*9.)*1.5+cloud*2.),2.);
 float micro=.68+.32*sin(radius*101.+angle*13.+grain*3.);
 float knots=pow(max(0.,sin(angle*11.+radius*4.+cloud)),16.);
 vec3 outer=vec3(1.,.09,.005),mid=vec3(1.,.40,.035),inner=vec3(1.,.90,.62);
 vec3 color=mix(outer,mid,smoothstep(.15,.72,heat));color=mix(color,inner,pow(heat,3.8));
 vec3 normal=diskNormal(p,phase);
 float facing=abs(dot(normal,direction));
 float limb=.54+.46*sqrt(facing);
 vec3 tangent=normalize(vec3(-p.z,0.,p.x));
 float doppler=pow(clamp(1.+dot(direction,tangent)*sqrt(1./radius)*.85,.5,1.6),2.35);
 float redshift=sqrt(max(.05,1.-1./radius));
 // Inner radiation heats curved slopes differently; this is artistic transport, not Lambert-lit rock.
 vec3 inward=normalize(vec3(-p.x,.9,-p.z));
 float irradiation=.54+.95*max(0.,dot(normal,inward));
 float emissivity=edge*heat*(.35+cloud*.55+grain*.25+filaments*.35+ribbons*.65)*micro;
 float innerRim=exp(-pow((radius-3.16)/.075,2.))*.82;
 float wave1=exp(-pow((radius-4.65-.10*sin(angle*3.))/.095,2.));
 float wave2=exp(-pow((radius-5.85-.13*sin(angle*4.+cloud))/.105,2.));
 float wave3=exp(-pow((radius-7.15-.15*sin(angle*2.))/.12,2.));
 float densityWaves=(wave1*.85+wave2*.65+wave3*.42)*(.65+.35*sin(angle*5.+cloud));
 float hotSpots=knots*exp(-pow((radius-3.85)/.75,2.))*.48;
 float flareGate=pow(max(0.,sin(phase*11.+radius*.8)),10.);
 float flareSector=pow(.5+.5*cos(a*5.-phase*15.),12.);
 float flares=flareGate*flareSector*exp(-pow((radius-4.4)/1.35,2.));
 float travellingLight=ringPulse(a,radius,phase);
 float sparks=ringSparks(a,radius,phase);
 float height=p.y-diskHeight(p,phase),thickness=diskThickness(radius);
 float deepLayer=mix(.52,1.,smoothstep(-thickness,thickness,height));
 vec3 material=color*(emissivity*2.6*(.38+.62*heat)+densityWaves*1.8+innerRim+hotSpots);
 material+=mix(vec3(1.4,.42,.06),vec3(1.7,1.2,.65),heat)*travellingLight*.85;
 material+=vec3(2.1,1.18,.38)*flares*.72+vec3(3.,1.8,.6)*sparks*.80;
 return material*doppler*redshift*limb*irradiation*deepLayer;
}
void main(){
 float phase=TAU*uTime/120.*uMotion;
 float yaw=uOrbit.x,pitch=uOrbit.y;
 vec3 ro=vec3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))*17.;
 vec3 fw=normalize(-ro),rt=vec3(cos(yaw),0.,-sin(yaw)),up=normalize(cross(rt,fw));
 vec2 q=(vUv-.5)*2.;q.x*=uAspect;
 float fov=1.50*min(1.,uAspect);
 vec3 direction=normalize(fw*fov+rt*q.x+up*q.y);
 vec3 initialDirection=direction,p=ro,color=vec3(0.);float transmittance=1.;bool captured=false;
 float h2=dot(cross(ro,direction),cross(ro,direction)),impact=sqrt(h2);
 // Empty-space early out: retain weak-field lensing without marching every background ray.
 if(impact>10.5){
   vec3 tangent=normalize(ro-direction*dot(ro,direction));
   vec3 bent=normalize(direction-tangent*1.3/impact);
   gl_FragColor=vec4(1.-exp(-sky(bent,phase)*1.15),1.);return;
 }
 float entry=max(0.,-dot(ro,direction)-sqrt(max(0.,110.25-h2)));
 p=ro+direction*entry;
 for(int i=0;i<160;i++){
   if(float(i)>=uSteps)break;
   float r=length(p);if(r<1.015){captured=true;break;}
   float ds=clamp((r-1.)*.20,.035,.62)*(144./uSteps);
   vec3 previous=p;
   vec3 gravity=-1.5*h2*p/(r*r*r*r*r);
   gravity-=direction*dot(gravity,direction);
   direction=normalize(direction+gravity*ds);p+=direction*ds;
   float radius=length(p.xz);
   float height=p.y-diskHeight(p,phase);
   float previousHeight=previous.y-diskHeight(previous,phase);
   // Raised, braided plasma streams have their own 3D cross-section above the disk.
   // They rotate in space and are lensed/occluded by the same ray path as the disk.
   if(radius>3.0 && radius<4.9 && abs(height)<.7){
     float a=atan(p.z,p.x);
     float strandRadius=3.55+.12*sin(a*4.-phase*18.);
     float strandHeight=.17*sin(a*3.-phase*14.);
     float d1=length(vec2(radius-strandRadius,height-strandHeight));
     float d2=length(vec2(radius-4.26-.08*sin(a*5.+phase*16.),height+.12*sin(a*4.+phase*12.)));
     float strand=exp(-d1*d1/0.012)+exp(-d2*d2/0.007)*.5;
     if(strand>.006){
       float alpha=1.-exp(-strand*ds*3.6);
       float pulse=.42+.58*pow(.5+.5*sin(a*7.-phase*35.),3.);
       color+=transmittance*vec3(2.3,1.08,.23)*alpha*pulse;
       transmittance*=1.-alpha*.65;
     }
   }
   if(previousHeight*height<=0. && abs(previousHeight-height)>.00001){
     float k=previousHeight/(previousHeight-height);vec3 hit=mix(previous,p,k);
     // Refine the curved-surface intersection rather than projecting onto a flat y=0 plane.
     float error=hit.y-diskHeight(hit,phase);
     k=clamp(k+error/(previousHeight-height),0.,1.);hit=mix(previous,p,k);
     vec3 emission=disk(hit,direction,phase);
     float alpha=.55+.25*abs(dot(diskNormal(hit,phase),direction));
     if(max(emission.r,max(emission.g,emission.b))>.001){color+=transmittance*emission*alpha;transmittance*=1.-alpha;}
   }
   if(radius>2.85&&radius<9.){
     float thickness=diskThickness(radius);
     if(abs(height)<thickness*3.){
       float density=exp(-height*height/(thickness*thickness));
       vec3 emission=disk(p,direction,phase);
       float alpha=1.-exp(-density*ds*3.2);
       color+=transmittance*emission*alpha;transmittance*=1.-alpha;
     }
     // Two warm atmospheric layers separate the near and far parts of the accretion flow.
     float corona=exp(-abs(height)*3.6)*exp(-pow((radius-3.7)/1.3,2.));
     color+=transmittance*vec3(1.,.25,.025)*corona*ds*.13;
   }
   if(dot(p,p)>156.25 && dot(p,direction)>0.)break;
 }
 if(!captured)color+=transmittance*sky(direction,phase);
 float photon=exp(-pow((impact-2.60)/.033,2.));
 float secondary=exp(-pow((impact-2.67)/.016,2.));
 color+=vec3(1.,.69,.32)*(photon*.48+secondary*.16);
 // Faint, broad halo around the photon sphere while leaving the shadow interior dark.
 color+=vec3(.16,.046,.008)*exp(-pow((impact-2.85)/.45,2.))*.18;
 color=1.-exp(-color*1.18);
 gl_FragColor=vec4(color,1.);
}
`;
