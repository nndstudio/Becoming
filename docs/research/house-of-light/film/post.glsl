#version 300 es
precision highp float;uniform sampler2D hard,soft,b0,b1,b2,b3,ovD,ovS;uniform vec2 R;uniform float expo,rush,aD,aS,ringT,flash,gold,vig,seed,dark;out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031+seed*.37);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 get(vec2 u){return texture(hard,u).rgb+texture(soft,u).rgb;}
void main(){vec2 u=gl_FragCoord.xy/R;vec2 c=u-.5;float asp=R.x/R.y;vec3 a=get(u);float rr=length(c*vec2(asp,1.));
 if(rush>.002){vec3 s=vec3(0);float W=0.;float j=h(gl_FragCoord.xy);for(int i=0;i<28;i++){float t=(float(i)+j)/28.;float z=1.-rush*t;float q=pow(1.-t,.8)+.12;s+=get(.5+c*z)*q;W+=q;}float f=pow(clamp((rr-.10)/.35,0.,1.),.8);a=mix(a,s/W*1.2,f);}
 a*=expo;vec3 b=(texture(b0,u).rgb*.34+texture(b1,u).rgb*.28+texture(b2,u).rgb*.22+texture(b3,u).rgb*.20)*expo;a=a*.84+b*.40;
 // the touch: one ring of light
 if(ringT>0.&&ringT<2.2){float q=length(c*vec2(asp,1.)-vec2(0.,-.02));float R0=ringT*.62;a+=vec3(1.,.72,.36)*exp(-pow((q-R0)/(.006+.018*ringT),2.))*.55*exp(-ringT*1.9);}
 a*=1.-vig*pow(clamp(length(c*vec2(1.,1.))*1.414,0.,1.2),2.4);
 a+=flash*mix(vec3(1.),vec3(1.,.80,.50),gold)*(.4+1.6*exp(-rr*rr*3.))*6.;
 a*=1.-dark;
 float l=max(a.r,max(a.g,a.b)),m=1.-exp(-l*1.15);vec3 k=a*(m/max(l,1e-5));float w=clamp((l-1.3)/5.,0.,1.)*.6;k=mix(k,vec3(m),w);
 k=pow(clamp((k-.010)/.99,0.,1.),vec3(1./2.2));k+=(k-dot(k,vec3(1./3.)))*.12;k=clamp(k,0.,1.);k=mix(k,k*k*(3.-2.*k),.45);
 vec4 d=texture(ovD,vec2(u.x,1.-u.y));k=mix(k,d.rgb,d.a*aD);d=texture(ovS,vec2(u.x,1.-u.y));k=mix(k,d.rgb,d.a*aS);
 k+=(h(gl_FragCoord.xy+7.)-.5)*.022;o=vec4(k,1);}
