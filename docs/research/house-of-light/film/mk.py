D='/tmp/claude-0/s/697196115206/scratchpad/'
s=open(D+'entrance/scene.html').read()
def r(a,b,c=1):
    global s
    assert s.count(a)>=1,('MISSING',a[:80]); s=s.replace(a,b)
r("uniform float fov;\n","uniform float fov,time,titleA,titleR,seamI,lodR;\n")
r("vec3 lin(vec3 c)","uniform sampler2D dummy;\nvec3 lin(vec3 c)") if False else None
# title: a mix, rising out of the water
r("return a>.5?vec4(vec3(1.,.90,.72)*(.95+.35*(1.-q.y))*titleI,t):vec4(0,0,0,1e9);}","float up=smoothstep(titleR*1.25-.0,titleR*1.25-.25,1.-q.y);a=smoothstep(.35,.65,a)*titleA*up;return vec4(vec3(1.,.90,.72)*(.95+.35*(1.-q.y))*titleI*a,a>.003?t:1e9);}")
r("if(q.w<tH&&q.x>0.)c=q.rgb,tH=q.w;","if(q.w<tH){c=c*(1.-titleA*step(.001,q.x))+q.rgb;}")
r("vec4 tt=titleAt(ro,rd);if(tt.x>0.&&tt.w<tF)tF=1e5;","vec4 tt=titleAt(ro,rd);")
r("  if(!floorHit){","#ifndef SOFT\n  if(floorHit&&tt.w<tF)end=end*(1.-titleA*step(.001,tt.x))+tt.rgb;\n#endif\n  if(!floorHit){")
r("if(titleZ>=0.||","if(titleA<=0.||titleZ>=0.||")
# reflections soften with distance instead of noise
r("log2(tx*1.1/(R.y*.9)*2048./WH)*.9)","log2((tx+tB)*1.1/(R.y*.9)*2048./WH)*.9+lB)"); r("log2(tz*1.1/(R.y*.9)*2048./(2.*RR))*.55)","log2((tz+tB)*1.1/(R.y*.9)*2048./(2.*RR))*.55+lB)")
r("vec4 titleAt(","float tB=0.,lB=0.;\nvec4 titleAt(")
r("3.))-.5,n3(vec3(p.x*1.1,p.z*.6,9.))","3.+time*.35))-.5,n3(vec3(p.x*1.1,p.z*.6,9.-time*.3))"); r("vec2(n3(vec3(p.x*5.,p.z*2.4,5.))-.5,n3(vec3(p.x*5.,p.z*2.,8.))-.5)*.018","vec2(n3(vec3(p.x*5.,p.z*2.4,5.+time*.8))-.5,n3(vec3(p.x*5.,p.z*2.,8.-time*.7))-.5)*.018*exp(-tF*.035)")
r("sin(r*7.)","sin(r*7.-time*5.)")
r("g.x*amp+(s1-.5)*.010,1.,g.y*amp+(s2-.5)*.05","g.x*amp+(s1-.5)*.004,1.,g.y*amp+(s2-.5)*.022")
r("vec3 end=w","vec3 end=w") if False else None
r("w=world(p,rr,t2);\n","tB=tF;lB=1.2;w=world(p,rr,t2);tB=0.;lB=0.;\n#ifdef SOFT\n w=vec3(0);\n")
r("w+=a2*m/8.*fog*.62;}\n","w+=a2*m/8.*fog*.62;\n#endif\n}\n#ifdef SOFT\n if(dR)w=vec3(0);\n#endif\n")
r("    vec3 pl=scatter(","#ifdef SOFT\n    vec3 pl=scatter("); r("(doorZ<0.&&p.z>doorZ?.6:1.);","(doorZ<0.&&p.z>doorZ?.6:1.);\n#else\n")
r("*lineI*fr*.8*(dR?0.:1.);\n","*lineI*fr*.8*(dR?0.:1.);\n#endif\n")
r("vec3(7.,5.4,3.4)*smoothstep","vec3(7.,5.4,3.4)*seamI*smoothstep")
r("{end=world(ro,rd,tH);}","{end=world(ro,rd,tH);\n#ifdef SOFT\n end=vec3(0);\n#endif\n}")
r("vec3 a=vec3(0);const int S=40;","vec3 a=vec3(0);\n#ifdef SOFT\n if(isDoor)end=vec3(0);\n const int S=26;"); r("vec3(2.,0,seed*0.))","vec3(2.+time*.10,time*.03,-time*.16))")
r("a+=scatter(p,t)*den*exp(-t*fog*.6);}\n","a+=scatter(p,t)*den*exp(-t*fog*.6);}\n#else\n const int S=1;\n#endif\n")
r("if(!floorHit&&!isDoor)c+=texture(lines","\n#ifndef SOFT\n if(!floorHit&&!isDoor)c+=texture(lines"); r("suv).rgb*lineI;\n","suv).rgb*lineI;\n#endif\n")
s=s.replace("vec3(0,0,0,0)","vec4(0)")
# two programs
r("prog=mk(VS,FS);","prog=mk(VS,FS);soft=mk(VS,FS.replace('300 es','300 es\\n#define SOFT'));post=mk(VS,PS);blur=mk(VS,BS);")
r("let gl,prog,","let soft,post,blur,gl,prog,")
i=s.index("let ft={}\nasync function shot"); s=s[:i]+open(D+'film/run_part.js').read()+"</script>\n"
s=s.replace("const VS=","const BS=`"+open(D+'film/blur.glsl').read()+"`\nconst PS=`"+open(D+'film/post.glsl').read()+"`\nconst VS=",1)
s=s.replace("await t2(10,'tex/title.png')","await t2(10,'tex/title.png');await t2(11,'ov-door.png');await t2(12,'ov-skip.png')")
open(D+'film/film.html','w').write(s)
# the title: true thin strokes, clean edges, and nothing running behind the letters in the water
s=open(D+'film/film.html').read()
r("*lineI*fr*.8*(dR?0.:1.);","*lineI*(1.-titleA)*fr*.8*(dR?0.:1.);")
r("texture(title,q).r","texture(title,q,-1.2).r"); r("smoothstep(.35,.65,a)*titleA","smoothstep(.12,.55,a)*titleA")
r("(1.-titleA*step(.001,q.x))","(1.-min(1.,q.x/.95))"); r("(1.-titleA*step(.001,tt.x))","(1.-min(1.,tt.x/.95))")
r("texture(lines,suv).rgb*lineI;","texture(lines,suv).rgb*lineI*mix(1.,smoothstep(titleH*1.02,titleH*1.7,ro.y+rd.y*(titleZ-ro.z)/min(rd.z,-1e-3)),titleA*step(titleZ,ro.z));")
open(D+'film/film.html','w').write(s)
