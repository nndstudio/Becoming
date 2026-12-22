/**
 * The House of Light's shaders (the approved film's own, made for a live screen). The whole house is worked out per
 * pixel: the glass windows and the rose are pictures on its walls, the floor is black water that mirrors them, and
 * the light they throw is gathered along each line of sight. Two passes share one program text:
 *   SOFT  the light in the air and on the water, at a fifth of the size, then blurred
 *   hard  the glass, the water's mirror, the doors, BECOMING, at full size
 * The gold lines are drawn apart as thin bands (LINES), and FINISH puts the picture together: the glow, the rush, the
 * touch's ring, the film's own curve and grain.
 */
import { BAYS } from './score'

/** Half the nave's width, a bay's length, where the arches spring, the rose's wall and radius (metres). */
export const W = 7
export const L = 8
export const SPRING = 8.6
export const ROSE_Z = -(BAYS * L + 9)

export const QUAD = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`

export const world = (soft: boolean, steps: number, taps: number) => `#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;
uniform float fov,time,titleA,titleR,seamI,RY,titleZ,titleH,ring,shift,beam,beamR,fog,roseI,doorA,doorZ,lineI,eyeI;
uniform vec2 R;uniform vec3 eye;uniform mat3 cam;uniform float litL[${BAYS}],litR[${BAYS}];uniform int wl[${BAYS}],wr[${BAYS}];
uniform sampler2DArray win;uniform sampler2D rose,roseL,lines,logo,door,title;out vec4 o;
const float W=${W}.,L=${L}.,SP=${SPRING},RZ=${ROSE_Z}.,RR=10.2,WW=5.6,WB=1.7,WH=11.2;
float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
// a side window at (z,y), blurred by lod
vec3 side(bool left,float z,float y,float lod){float k=floor(-z/L);int i=int(k);if(i<0||i>=${BAYS})return vec3(0);float lit=left?litL[i]:litR[i];if(lit<=0.)return vec3(0);
 float u=(-z-(k+.5)*L)/WW;u=left?u+.5:.5-u;float v=(WB+WH-y)/WH;float mg=lod>2.?.1:0.;if(u<-mg||u>1.+mg||v<-mg||v>1.+mg)return vec3(0);
 vec3 t=textureLod(win,vec3(clamp(u,.002,.998),clamp(v,.002,.998),float(left?wl[i]:wr[i])),max(0.,lod+WLOD)).rgb;float e=lod>2.?smoothstep(-.1,.02,u)*smoothstep(1.1,.98,u)*smoothstep(-.1,.02,v)*smoothstep(1.1,.98,v):1.;return lin(t)*lit*e;}
vec3 roseAt(vec2 q,float lod){q/=RR;float r=length(q);if(r>1.05)return vec3(0);vec2 uv=vec2(q.x,-q.y)*.5+.5;vec3 c=lin(textureLod(rose,uv,max(0.,lod+RLOD)).rgb);
 float l=textureLod(roseL,uv,max(0.,lod+RLOD)).r;c+=l*vec3(1.,.72,.32)*.7*min(1.,lod<1.?1.:.6);c+=eyeI*vec3(1.,.80,.48)*exp(-pow(r/.15,2.))*(lod>2.5?1.:.10);return c;}
vec3 logoAt(vec2 q){q/=RR*.36;if(max(abs(q.x),abs(q.y))>1.)return vec3(0);return lin(texture(logo,vec2(q.x,-q.y)*.5+.5).rgb)*2.6;}
float inArch(vec2 q){return q.y<SP?W-abs(q.x):2.*W-length(vec2(abs(q.x)+W,q.y-SP));}
vec3 leaf(vec2 q){float x=abs(q.x)-doorA;vec2 p=vec2(sign(q.x)*x,q.y);float d=inArch(p);if(d<0.)return vec3(0);vec2 du=vec2(p.x/17.+.5,1.-(q.y+.4)/17.);float e=(q.y<16.6?texture(door,du).r:0.);
 e+=smoothstep(.05,.0,abs(d-.10))+.7*smoothstep(.03,.0,abs(d-.34))+.5*smoothstep(.025,.0,abs(d-.48));float op=max(doorA,0.);
 float near=exp(-x*(.42-.25*min(op/3.,1.)))*(.60+op*.45)+.085;vec3 c=e*vec3(1.,.68,.30)*near*1.5;float top=smoothstep(20.5,12.,q.y);
 c+=vec3(1.,.74,.40)*exp(-x*11.)*(doorA<.08?3.:1.6)*top;c+=vec3(1.,.66,.32)*exp(-x*1.3)*.045*(.4+op)*top*(.5+n3(vec3(q*vec2(7.,.8),1.)));c+=vec3(.0045,.0034,.0024)*(.5+n3(vec3(q*vec2(9.,1.),4.)));return c;}
vec3 seam(float y){return vec3(7.,5.4,3.4)*seamI*smoothstep(20.7,14.,y);}
#ifdef SOFT
vec3 scatter(vec3 p){vec3 s=vec3(0);
 // from the left (the high sun) and, softer, from the right
 {vec3 d=vec3(.74,-.66,.07);float a=(p.x+W)/d.x;vec3 q=p-d*a;if(q.y>0.)s+=side(true,q.z,q.y,2.6+a*.13)*exp(-a*.06)*1.9*beam;}
 {vec3 d=vec3(-.76,-.62,.08);float a=(p.x-W)/d.x;vec3 q=p-d*a;s+=side(false,q.z,q.y,2.8+a*.13)*exp(-a*.07)*beamR*beam;}
 // the rose: light spreading from its centre towards us
 {float a=(p.z-RZ);vec2 q=vec2(p.x,p.y-RY);float sc=1.+a*.0075;q=(q+vec2(0,a*.055))/sc;vec3 r=roseAt(q,3.2+a*.012)/(sc*sc);if(doorZ<0.&&p.z>doorZ){float f=(p.z-doorZ)/a;r*=doorA<.03?.0:smoothstep(doorA+.04+f*2.,doorA-.04-f*.6,abs(p.x*(1.-f)));}s+=r*roseI*.85;}
 return s;}
#else
vec4 titleAt(vec3 ro,vec3 rd){if(titleA<=0.||titleZ>=0.||rd.z>=0.||ro.z<=titleZ)return vec4(0,0,0,1e9);float t=(titleZ-ro.z)/rd.z;vec3 p=ro+rd*t;vec2 q=vec2(p.x/(titleH*6.4)+.5,1.-(p.y+.02)/titleH);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec4(0,0,0,1e9);float a=texture(title,q,-1.).r;float up=smoothstep(titleR*1.25,titleR*1.25-.25,1.-q.y);a=smoothstep(.12,.55,a)*titleA*up;return vec4(vec3(1.,.90,.72)*(.95+.35*(1.-q.y))*a,a>.003?t:1e9);}
#endif
// what glows where the ray ends
vec3 far(vec3 ro,vec3 rd,float tB,float lB,out float tH){vec3 c=vec3(0);tH=200.;float tx=rd.x>0.?(W-ro.x)/rd.x:(-W-ro.x)/rd.x;float tz=rd.z<0.?(RZ-ro.z)/rd.z:1e4;vec3 pr=ro+rd*tz;
 if(tx>0.&&tx<tz){vec3 p=ro+rd*tx;
#ifndef SOFT
  c=side(rd.x<0.,p.z,p.y,max(0.,log2((tx+tB)*1.1/(R.y*.9)*2048./WH)*.9+lB))*1.9*exp(-tx*fog*.35);
#endif
  tH=min(tH,tx);}
 if(tz>0.&&tz<1e3){vec2 q=vec2(pr.x,pr.y-RY);
#ifndef SOFT
  c+=(roseAt(q,max(0.,log2((tz+tB)*1.1/(R.y*.9)*2048./(2.*RR))*.55+lB))*2.1+logoAt(q)*eyeI)*roseI*exp(-tz*fog*.25);
#endif
  tH=max(min(tH,tz),tx<tz&&length(q)<RR?tz:0.);}
#ifndef SOFT
 {vec4 q=titleAt(ro,rd);if(q.w<tH)c=c*(1.-min(1.,q.x/.95))+q.rgb;}
#endif
 return c;}
void main(){vec2 px=gl_FragCoord.xy;float g0=ign(px),g1=ign(px.yx+37.);
 vec2 uv=(px-R*.5)/R.y+vec2(0,shift);vec3 rd=normalize(cam*vec3(uv*2.*tan(fov*.5),-1.));vec3 ro=eye;
 float tF=rd.y<0.?-ro.y/rd.y:1e5,tH=200.,tD=doorZ<0.?(doorZ-ro.z)/rd.z:1e5;bool isDoor=false,floorHit=false;vec3 end=vec3(0);
 if(doorZ<0.&&rd.z<0.&&tD<tF){vec3 p=ro+rd*tD;
  if(abs(p.x)>doorA||inArch(vec2(0.,p.y))<0.){isDoor=true;tH=tD;
#ifndef SOFT
   end=leaf(p.xy);
#endif
  }else if(doorA<.05){isDoor=true;tH=tD;
#ifndef SOFT
   end=seam(p.y);
#endif
  }}
 if(!isDoor){vec3 p=ro+rd*tF;
  if(tF<200.&&p.z>=RZ){floorHit=true;tH=tF;
   // still black water: a slow swell, and rings from our step
   float amp=1.+tF*.012;vec2 g=vec2(n3(vec3(p.x*1.3,p.z*.55,3.+time*.35))-.5,n3(vec3(p.x*1.1,p.z*.6,9.-time*.3))-.5)*.05+vec2(n3(vec3(p.x*5.,p.z*2.4,5.+time*.8))-.5,n3(vec3(p.x*5.,p.z*2.,8.-time*.7))-.5)*.018*exp(-tF*.035);
   vec2 e=p.xz-vec2(eye.x,eye.z-5.2);float r=length(e);g+=normalize(e)*sin(r*7.-time*5.)*.030*ring*exp(-r*.32)*smoothstep(.1,.6,r);
   const int K=${soft ? 1 : taps};
   for(int k=0;k<K;k++){float a=(float(k)+(K>1?g0:.5))/float(K)-.5;
    vec3 n=normalize(vec3(g.x*amp+(g1-.5)*.004,1.,g.y*amp+a*.022));vec3 rr=reflect(rd,n);rr.y=abs(rr.y);float fr=.10+.90*pow(1.-clamp(dot(-rd,n),0.,1.),3.2);
    vec3 w=vec3(0);bool dR=false;if(doorZ<0.&&p.z>doorZ&&rr.z<0.){float t=(doorZ-p.z)/rr.z;vec3 q=p+rr*t;if(abs(q.x)>doorA||inArch(vec2(0.,q.y))<0.){dR=true;w=leaf(q.xy);}else if(doorA<.05){dR=true;w=seam(q.y);}}
#ifdef SOFT
    w=vec3(0);if(!dR){float t2;far(p,rr,0.,0.,t2);float m=min(t2,60.);for(int i=0;i<6;i++){float t=(float(i)+g1)/6.*m;w+=scatter(p+rr*t)*exp(-t*fog*.6);}w*=m/6.*fog*.62;}
#else
    if(!dR){float t2;w=far(p,rr,tF,1.2,t2);vec3 r0=reflect(rd,vec3(0,1,0));vec2 off=vec2((rr.x-r0.x)*.9*R.y/R.x,(rr.y-r0.y)*.9);w+=vec3(1.,.70,.33)*texture(lines,px/R+off*.55).g*lineI*(1.-titleA)*.87;}
#endif
    end+=w*fr*.92/float(K);}
#ifdef SOFT
   end+=scatter(p+vec3(0,.02,0))*.055*(doorZ<0.&&p.z>doorZ?.6:1.);
#else
   {vec4 tt=titleAt(ro,rd);if(tt.w<tF)end=end*(1.-min(1.,tt.x/.95))+tt.rgb;}
#endif
  }else end=far(ro,rd,0.,0.,tH);}
 vec3 c=end*exp(-tH*fog*.12);
#ifdef SOFT
 float m=min(tH,115.);vec3 a=vec3(0);const int S=${steps};
 for(int i=0;i<S;i++){float t=(float(i)+g0)/float(S)*m;vec3 p=ro+rd*t;float den=.35+1.15*n3(p*vec3(.22,.30,.16)+vec3(2.+time*.10,time*.03,-time*.16));a+=scatter(p)*den*exp(-t*fog*.6);}
 c+=a*m/float(S)*fog;
#else
 if(!floorHit&&!isDoor)c+=vec3(1.,.70,.33)*texture(lines,px/R).r*lineI*mix(1.,smoothstep(titleH*1.02,titleH*1.7,ro.y+rd.y*(titleZ-ro.z)/min(rd.z,-1e-3)),titleA*step(titleZ,ro.z));
#endif
 o=vec4(c,1);}`

/** One band of gold light from a to b; an instance each, its mirror in the water by `up` = -1. */
export const LINES_V = `#version 300 es
in vec3 a,b;in vec2 wi;uniform vec2 R;uniform vec3 eye;uniform mat3 cam;uniform float up,F,shift,fog,doorZ;out vec3 v;
void main(){gl_Position=vec4(2.,2.,2.,1.);v=vec3(0);if(doorZ<0.&&(a.z>doorZ-.02||b.z>doorZ-.02))return;if(b.z>eye.z+12.)return;
 vec3 A=(vec3(a.x,a.y*up,a.z)-eye)*cam,B=(vec3(b.x,b.y*up,b.z)-eye)*cam;A.z=-A.z;B.z=-B.z;const float n=.25;if(A.z<n&&B.z<n)return;
 if(A.z<n)A=mix(A,B,(n-A.z)/(B.z-A.z));else if(B.z<n)B=mix(A,B,(n-A.z)/(B.z-A.z));
 vec2 p=A.xy/A.z*F+R*.5-vec2(0,shift*R.y),q=B.xy/B.z*F+R*.5-vec2(0,shift*R.y);float z=(A.z+B.z)*.5,pw=wi.x*F/z;
 float I=wi.y*exp(-z*fog*.55)*(pw<1.?pow(pw,.35):1.)*(wi.y<.5?.7:1.)*clamp((z-.3)/2.2,0.,1.);pw=max(.9*R.y/900.,min(pw,wi.x*F/5.));
 vec2 d=q-p;float l=length(d);if(l<1e-4)return;float e=pw*3.+9.;vec2 N=vec2(-d.y,d.x)/l*e;float s=(gl_VertexID&1)==0?1.:-1.;vec2 at=(gl_VertexID<2?p:q)+N*s;
 v=vec3(e*s,I,pw);gl_Position=vec4(at/R*2.-1.,0,1);}`
export const LINES_F = `#version 300 es
precision highp float;in vec3 v;out vec4 o;void main(){float w=v.z,d=abs(v.x);o=vec4((smoothstep(w*.5+.6,w*.5-.6,d)*min(1.,w)+.05*exp(-d*d/(w*w*9.+14.)))*v.y);}`

export const BLUR = `#version 300 es
precision highp float;uniform sampler2D t;uniform vec2 d,R;uniform float lim;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/R;vec3 c=vec3(0);float w=0.;for(int i=-3;i<=3;i++){float x=float(i)*2.-sign(float(i))*.45,k=exp(-x*x/14.)*(i==0?1.:1.9);c+=min(texture(t,u+d*x).rgb,vec3(lim))*k;w+=k;}o=vec4(c/w,1);}`

export const SUM = `#version 300 es
precision highp float;uniform sampler2D a,b;uniform vec2 R;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/R;o=vec4(texture(a,u).rgb+texture(b,u).rgb,1);}`

export const finish = (taps: number) => `#version 300 es
precision highp float;uniform sampler2D hard,soft,sum,b0,b1,b2,b3;uniform vec2 R;uniform float expo,rush,ringT,flash,vig,seed,dark,mixA;out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031+seed*.37);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 u=gl_FragCoord.xy/R,c=u-.5;float asp=R.x/R.y,rr=length(c*vec2(asp,1.));vec3 a=texture(hard,u).rgb+texture(soft,u).rgb;
 if(rush>.002){vec3 s=vec3(0);float W=0.,j=h(gl_FragCoord.xy);for(int i=0;i<${taps};i++){float t=(float(i)+j)/${taps}.,q=pow(max(1.-t,0.),.8)+.12;s+=texture(sum,.5+c*(1.-rush*t)).rgb*q;W+=q;}a=mix(a,s/W*1.2,pow(clamp((rr-.10)/.35,0.,1.),.8));}
 a*=expo;vec3 b=(texture(b0,u).rgb*.34+texture(b1,u).rgb*.28+texture(b2,u).rgb*.22+texture(b3,u).rgb*.20)*expo;a=a*.84+b*.40;
 // the touch: one ring of light
 if(ringT>0.&&ringT<2.2){float q=length(c*vec2(asp,1.)-vec2(0.,-.02));a+=vec3(1.,.72,.36)*exp(-pow((q-ringT*.62)/(.006+.018*ringT),2.))*.55*exp(-ringT*1.9);}
 a*=1.-vig*pow(clamp(length(c)*1.414,0.,1.2),2.4);a+=flash*vec3(1.,.80,.50)*(.4+1.6*exp(-rr*rr*3.))*6.;a*=1.-dark;
 float l=max(a.r,max(a.g,a.b)),m=1.-exp(-l*1.15);vec3 k=a*(m/max(l,1e-5));k=mix(k,vec3(m),clamp((l-1.3)/5.,0.,1.)*.6);
 k=pow(clamp((k-.010)/.99,0.,1.),vec3(1./2.2));k+=(k-dot(k,vec3(1./3.)))*.12;k=clamp(k,0.,1.);k=mix(k,k*k*(3.-2.*k),.45);
 k+=(h(gl_FragCoord.xy+7.)-.5)*.022;o=vec4(clamp(k,0.,1.)*mixA,mixA);}`

/** The rose's glass alone, once (the drop), to be softened: x,y: -1..1 = the rose. */
export const GLASS = `#version 300 es
precision highp float;uniform sampler2D rose;uniform vec2 R;out vec4 o;void main(){vec2 p=gl_FragCoord.xy/R*2.-1.;o=vec4(pow(textureLod(rose,vec2(p.x,-p.y)*.5+.5,2.).rgb,vec3(2.2))*smoothstep(.95,.93,length(p)),1);}`

/** The rose's rays round the wheel, once (the drop): its glass drawn out from the centre. x,y: -1..1 = 3.7 rings.
    `max(1.-f,0.)`: on Apple's chips 63./63. comes out a hair over 1, and a power of a number below zero is no number: it
    filled this picture, and the light over the wheel stood solid black on his iPhone (recorded there, 2026-12-22). */
export const RAYS = `#version 300 es
precision highp float;uniform sampler2D rose;uniform vec2 R;out vec4 o;const float X=3.7;
void main(){vec2 q=(gl_FragCoord.xy/R*2.-1.)*X*.66;vec3 s=vec3(0);float W=0.;for(int i=0;i<64;i++){float f=float(i)/63.;vec2 p=q/(1.+1.5*f);float k=pow(max(1.-f,0.),1.3)+.03,r=length(p);if(r<.95)s+=pow(textureLod(rose,vec2(p.x,-p.y)*.5+.5,4.).rgb,vec3(2.2))*k;W+=k;}o=vec4(s/W,1);}`

/**
 * After the drop the real wheel stands under this canvas, and the rose's light falls over it and fades: light added on
 * black, the glass's colours laid on the paper as a stain on white. On black what is drawn is that light and how much of
 * the page shows through it (premultiplied). On white the same way: the stain exactly on the paper, the page's ink a
 * little coloured while the light is strong. No mix-blend-mode over the page: a canvas blended with a whole page is the
 * one part of this that a phone may give up as a black sheet (his iPhone, 2026-12-22). The wheel beneath is the page's own.
 */
export const AFTERGLOW = `#version 300 es
precision highp float;uniform sampler2D glass,rays;uniform vec2 C;uniform float ring,rot,e,white,z,k,fl;out vec4 o;const float X=3.7;
vec3 g(vec3 c){return pow(clamp(c,0.,1.),vec3(1./2.2));}float ss(float a,float b,float x){return smoothstep(a,b,x);}
vec3 tint(vec3 x,float s){float m=max(x.r,max(x.g,x.b));return 1.-clamp(m*s,0.,1.)*(1.-x/max(m,1e-4))*.9;}
void main(){vec2 d=(gl_FragCoord.xy-C)/ring;float Q=length(d);vec2 w=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*d/z;float q=Q/z;
 vec3 O=texture(rays,w/X*.5+.5).rgb*step(q,X),G=vec3(0);vec2 r=w*.66;if(max(abs(r.x),abs(r.y))<1.)G=texture(glass,r*.5+.5).rgb;
 if(white<.5){vec3 l=clamp((G*.30*exp(-pow((q-1.)/.42,2.))+O*1.5*clamp((q-.45)/.6,0.,1.)*exp(-max(Q-1.,0.)*.75))*k,0.,.93);l+=fl*vec3(1.,.86,.62)*exp(-Q*Q*.25);l=mix(l,.8+.2*(1.-exp(-(l-.8)/.2)),step(.8,l));
  float rev=ss(0.,.5,e*2.6+.25-Q*.62);vec3 c=g(l);o=vec4(c,1.-rev*(1.-max(c.r,max(c.g,c.b))));}
 else{vec3 T=pow(tint(O,3.4*k),vec3(clamp((q-.98)/.25,0.,1.)*exp(-max(Q-1.2,0.)*.8))),T0=tint(G*1.2,2.6);float m=exp(-e*2.6),in1=clamp((1.45-q)/.05,0.,1.);T=T*(1.-in1*m)+T0*in1*m;T=g(T);
  T=mix(T,vec3(1.),clamp(fl*.5,0.,1.));float lo=min(T.r,min(T.g,T.b));o=vec4(T-lo,1.-lo);}}`
