#version 300 es
precision highp float;uniform sampler2D t;uniform vec2 d,R;uniform float lim;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/R;vec3 c=vec3(0);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/14.);c+=min(texture(t,u+d*float(i)).rgb,vec3(lim))*k;w+=k;}o=vec4(c/w,1);}
