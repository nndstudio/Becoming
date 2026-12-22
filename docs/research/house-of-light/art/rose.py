import sys,math,numpy as np; sys.path.insert(0,'/tmp/claude-0/s/697196115206/scratchpad/entrance')
from glass import *
S=2048; C=S/2; yy,xx=np.mgrid[0:S,0:S].astype(np.float32); X=(xx-C)/C; Y=(yy-C)/C; rr=np.hypot(X,Y); th=np.arctan2(X,-Y)
ids=['film','awakening','prologue','beginning','create','listen','explore','design','believe','breaking','life','becoming']
PR,Pr=.66,.166
col=np.zeros((S,S,3),np.float32); H=np.zeros((S,S),np.uint64); r=np.random.default_rng(4)
key=lambda:np.uint64(r.integers(1,2**63))
warm=np.array([1,.84,.55],np.float32); hue=[]; petals=np.zeros((S,S),bool); pd=np.zeros((S,S),np.float32)
for k,i in enumerate(ids):
    a=k*math.pi/6; cx,cy=PR*math.sin(a),-PR*math.cos(a); R=int(Pr*C); D=2*R
    im=Image.open(f'/home/user/becoming/public/ed/heart-{i}-1280.webp').convert('RGBA'); w=im.width; q=.27 if i not in('believe','listen','becoming') else .25
    im=im.crop((int(w*q),int(w*q),int(w*(1-q)),int(w*(1-q)))).resize((D,D),Image.LANCZOS); m=np.asarray(im).astype(np.float32)/255
    al=m[...,3:]; c=m[...,:3]; drawn=i in('believe','listen','becoming','design')
    g=c.mean(-1,keepdims=True); c=np.clip(g+(c-g)*(1.35 if not drawn else 1),0,1)
    h=(c*al).sum((0,1))/al.sum() if not drawn else np.array({'believe':[1,.55,.16],'listen':[.95,.32,.42],'becoming':[1,.72,.2],'design':[.35,.75,1]}[i])
    h=h/max(h.max(),.01); h=np.clip(h.mean()+(h-h.mean())*1.7,0,1); hue.append(h)
    base=(h*.8+warm*.2) if drawn else (h*.7+warm*.3)
    px=c*al+base*(1-al)
    if drawn: b2=np.array({'believe':[1,.60,.20],'listen':[1,.42,.40],'becoming':[1,.74,.26],'design':[.45,.80,1]}[i],np.float32); l_=(c*al+(1-al)).mean(-1,keepdims=True); px=b2*np.clip(l_*1.05,0,1)**1.3
    x0,y0=int(C+cx*C)-R,int(C+cy*C)-R
    d=np.hypot(X-cx,Y-cy); ins=d<Pr; sub=np.s_[y0:y0+D,x0:x0+D]; mm=ins[sub][...,None]; col[sub]=np.where(mm,px,col[sub]); petals|=ins; pd=np.where(ins,Pr-d,pd)
hue=np.array(hue,np.float32)
import colorsys
HU=[(.055,.95),(.87,.9),(.60,.85),(.985,.95),(.13,.95),(.95,.8),(.0,.92),(.52,.85),(.08,.95),(.045,.95),(.585,.85),(.115,.95)]   # each story's own light, from its work
hue=np.array([colorsys.hsv_to_rgb(h,s_,1) for h,s_ in HU],np.float32)
def circ(x,y,q): return np.hypot(X-x,Y-y)<q
def ringof(n,R,q,off=0,far=0):
    global H
    for k in range(n):
        a=(k+off)*2*math.pi/n; H^=circ(R*math.sin(a),-R*math.cos(a),q)*key()
ringof(12,.335,.335); ringof(12,.335,.19); ringof(24,.47,.085,.5); ringof(12,.27,.07); ringof(24,.86,.062,.5); ringof(12,PR,.215); ringof(12,.50,.055,.5); ringof(12,.79,.09,.5)
ringof(36,.93,.055); 
for q in (.205,.235,.44,.505,.835,.885,.96): H^=(rr<q)*key()
for k in range(48): H^=((np.floor(th/(math.pi/24)+.5)%48==k)&(rr>.885)&(rr<.96))*key()
H=np.where(petals,np.uint64(1)+((np.floor(th/(math.pi/6)+.5)%12).astype(np.uint64)),H)
_,lab=np.unique(H,return_inverse=True); lab=lab.reshape(S,S); e=np.zeros((S,S),bool); e[:,1:]|=lab[:,1:]!=lab[:,:-1]; e[1:]|=lab[1:]!=lab[:-1]
lab2,_=nd.label(~e); ed=nd.distance_transform_edt(~e); n=lab2.max()+1
c0=cellmean(lab2,np.dstack([X,Y])); ca=np.arctan2(c0[:,0],-c0[:,1]); cr=np.hypot(c0[:,0],c0[:,1])
pick=np.floor(ca/(math.pi/6)+.5+r.normal(0,.28,n)).astype(int)%12
jew=np.array([[.02,.10,.75],[.62,.0,.06],[1,.62,.10],[.30,.02,.55],[0,.42,.50]],np.float32)   # the old glassmakers' cobalt, ruby, gold, violet, sea green
alt=jew[r.choice(5,n,p=[.42,.22,.18,.10,.08])]; use=(r.random(n)<.5)[:,None]
gc=np.where(use,alt,hue[pick]**1.35); v=(.42+.75*r.random((n,1))**1.2); v=np.where((r.random((n,1))<.10),1.5,v); gc=np.clip(gc*v,0,1)
gc=np.clip(gc+np.exp(-((cr-.2)/.12)**2)[:,None]*np.array([.55,.34,.10]),0,1)      # gold near the heart
col=np.where(petals[...,None],col,gc[lab2])
keep=np.where(r.random(n)<ss(.86,1.0,cr)*.8,.12,1.)*(1-.75*ss(.9,.97,cr)*r.random(n))
lead=np.where(petals,ss(1.5,5,pd*C),ss(1.2,3.4,ed)); A=lead*np.where(petals,1,.9*keep[lab2]); A=np.where((rr<.205)|(rr>.96),0,A)
nz=nd.gaussian_filter(r.random((128,128)),4); nz=(nz-nz.min())/np.ptp(nz); nz=np.asarray(Image.fromarray(nz.astype(np.float32)).resize((S,S),Image.BICUBIC)); A=A*(.78+.32*nz)
Image.fromarray((np.clip(np.dstack([col,A]),0,1)*255+.5).astype(np.uint8),'RGBA').save(E+'tex/rose.png')
L=np.zeros((S,S)); 
def arc(x,y,q,w=1.3): 
    global L
    L=np.maximum(L,np.exp(-((np.hypot(X-x,Y-y)-q)*C/w)**2))
for k in range(12): a=k*math.pi/6; arc(PR*math.sin(a),-PR*math.cos(a),Pr,2.0); arc(.335*math.sin(a),-.335*math.cos(a),.335,1.1)
for q in (.205,.835,.885): arc(0,0,q,1.6)
arc(0,0,.96,1.2)
L=np.where((petals&(pd>.004))|(rr<.203),0,L); Image.fromarray((np.clip(L,0,1)*255).astype(np.uint8)).save(E+'tex/rose-lines.png')
