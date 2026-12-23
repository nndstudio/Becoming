import math, json, numpy as np
from shapely.geometry import LineString, Point, Polygon, MultiLineString, MultiPolygon, GeometryCollection
from shapely.ops import substring, unary_union, linemerge
from shapely import affinity, STRtree
T=2*math.pi
def P(r,a): return (r*math.sin(a), -r*math.cos(a))          # a from the top, clockwise (radians)
D=math.radians
def circ(x,y,r,n=None):
    n=n or max(48,int(r*1.6)); return LineString([(x+r*math.cos(T*i/n),y+r*math.sin(T*i/n)) for i in range(n+1)])
def disc(x,y,r): return Polygon(circ(x,y,r).coords)
def poly(pts): return LineString(list(pts)+[pts[0]])
def ngon(n,r,a0=0): return poly([P(r,a0+T*i/n) for i in range(n)])
def star(n,k,r,a0=0):
    g=math.gcd(n,k); return [poly([P(r,a0+T*((s+i*k)%n)/n) for i in range(n//g)]) for s in range(g)]
def lens(p,q,rad):
    (x1,y1),(x2,y2)=p,q; d=math.dist(p,q); mx,my=(x1+x2)/2,(y1+y2)/2; h=math.sqrt(max(rad*rad-d*d/4,0)); ux,uy=-(y2-y1)/d,(x2-x1)/d
    return disc(mx+ux*h,my+uy*h,rad).intersection(disc(mx-ux*h,my-uy*h,rad))
def lines(g):
    if g.is_empty: return []
    if g.geom_type in('LineString','LinearRing'): return [LineString(g.coords)] if g.length>.004 else []
    if g.geom_type=='Polygon': return [LineString(g.exterior.coords)]+[LineString(i.coords) for i in g.interiors]
    if hasattr(g,'geoms'): return [l for x in g.geoms for l in lines(x)]
    return []
class Fig:
    """lines (geom, weight, strength, part) and filled shapes (poly, strength, part); `part` names what moves together"""
    def __init__(s): s.L=[]; s.F=[]; s.part=''; s.solids=[]
    def add(s,g,w=1.3,o=1,part=None):
        for x in (g if isinstance(g,(list,tuple)) else [g]): s.L.append((x if x.geom_type.endswith('LineString') else MultiLineString(lines(x)),w,o,s.part if part is None else part))
    def fill(s,g,o=1):
        for x in (g if isinstance(g,(list,tuple)) else [g]): s.F.append((x,o,s.part))
    def knock(s,area,gap=0):
        a=area.buffer(gap) if gap else area
        s.L=[(g if not g.intersects(a) else g.difference(a),*q) for g,*q in s.L]; s.L=[x for x in s.L if not x[0].is_empty]
        s.F=[(g if not g.intersects(a) else g.difference(a),*q) for g,*q in s.F]; s.F=[x for x in s.F if not x[0].is_empty]
    def clip(s,area): s.L=[(g.intersection(area),*q) for g,*q in s.L]; s.L=[x for x in s.L if not x[0].is_empty]; s.F=[(g.intersection(area),*q) for g,*q in s.F]
    def put(s,o,gap=None,area=None):
        if area is not None: s.knock(area,gap or 0)
        s.L+=[(g,w,k,p or s.part) for g,w,k,p in o.L]; s.F+=[(g,k,p or s.part) for g,k,p in o.F]; s.solids+=o.solids
    def moved(s,f):
        o=Fig(); o.L=[(f(g),*q) for g,*q in s.L]; o.F=[(f(g),*q) for g,*q in s.F]; return o
    def at(s,x,y,k=1,rot=0,wk=None):
        o=s.moved(lambda g:affinity.translate(affinity.rotate(affinity.scale(g,k,k,origin=(0,0)),rot,origin=(0,0)),x,y))
        o.solids=[dict(q,x=x,y=y,k=k) for q in s.solids]
        if wk: o.L=[(g,w*wk,*q) for g,w,*q in o.L]
        return o
    def rose(s,n,fn,a0=0):
        for i in range(n): fn(i,a0+T*i/n)
def weave(paths,width,gap=4,lw=2.2,core=None,flip=False,o=1,fig=None,back=4,parts=None):
    """closed centre lines woven alternately over and under; hidden lines are truly cut"""
    X=[]
    for i,a in enumerate(paths):
        for j in range(i,len(paths)):
            b=paths[j]
            if i==j:
                c=np.asarray(a.coords); segs=[LineString(c[k:k+2]) for k in range(len(c)-1)]; tr=STRtree(segs); m=len(segs)
                for k in range(m):
                    for l in tr.query(segs[k]):
                        if l>k+1 and not(k==0 and l==m-1):
                            q=segs[k].intersection(segs[l])
                            if q.geom_type=='Point' and not q.is_empty:
                                s1=sum0(a,k)+Point(c[k]).distance(q); s2=sum0(a,l)+Point(c[l]).distance(q); X.append((i,s1,i,s2))
            else:
                q=a.intersection(b)
                for p in (q.geoms if hasattr(q,'geoms') else [q]):
                    if p.is_empty: continue
                    p=Point(p.coords[0]); X.append((i,a.project(p),j,b.project(p)))
    U=[]
    for x in X:
        if not any(x[0]==y[0] and x[2]==y[2] and abs(x[1]-y[1])<1 and abs(x[3]-y[3])<1 for y in U): U.append(x)
    X=U; per={i:[] for i in range(len(paths))}
    for n,(i,s,j,t) in enumerate(X): per[i].append((s,n,0)); per[j].append((t,n,1))
    for i in per: per[i].sort()
    pos={(n,e):(i,k) for i in per for k,(s,n,e) in enumerate(per[i])}; over={}; bad=0
    for seed in range(len(X)):
        if (seed,0) in over: continue
        over[(seed,0)]=not flip; st=[(seed,0)]
        while st:
            k=st.pop(); v=over[k]; i,q=pos[k]; m=len(per[i]); nb=[((k[0],1-k[1]),not v)]
            for dq in (1,-1): s,n,e=per[i][(q+dq)%m]; nb.append(((n,e),not v))
            for kk,vv in nb:
                if kk not in over: over[kk]=vv; st.append(kk)
                elif over[kk]!=vv: bad+=1
    def cut(a,s,t):
        L=a.length
        if t-s>=L: return a
        s%=L; t%=L
        if s<t: return substring(a,s,t)
        x,y=substring(a,s,L),substring(a,0,t); return LineString(list(x.coords)+list(y.coords)[1:])
    out=[];area=[]
    for i,a in enumerate(paths):
        m=len(per[i]); L=a.length; area.append(a.buffer(width/2,join_style='mitre',mitre_limit=8))
        for q,(s,n,e) in enumerate(per[i]):
            s0=per[i][q-1][0]-(L if q==0 else 0); s1=per[i][(q+1)%m][0]+(L if q==m-1 else 0)
            piece=cut(a,s-(s-s0)*.36,s+(s1-s)*.64); ed=[]
            for side in (width/2,-width/2): ed+=lines(piece.offset_curve(side,join_style='mitre',mitre_limit=8))
            ed=[(x,lw) for x in ed]
            for off,cw in (core or []):
                for sd in ({off,-off}): ed+=[(x,cw) for x in (lines(piece.offset_curve(sd,join_style='mitre',mitre_limit=8)) if off else [piece])]
            if not over[(n,e)]:
                oi,oq=pos[(n,1-e)]; ot=per[oi][oq][0]; w=width*3.2
                near=cut(paths[oi],ot-w,ot+w).buffer(width/2+gap,cap_style='flat',join_style='mitre')
                ed=[(x.difference(near) if x.intersects(near) else x,c) for x,c in ed]
            out+=[(x,c,i) for x,c in ed]
    A=unary_union(area)
    if fig is not None: fig.knock(A,back)
    F=Fig()
    for c,i in sorted({(c,i) for _,c,i in out}):
        F.add(linemerge([l for x,k,j in out if k==c and i==j for l in lines(x)]),c,o,parts[i] if parts else '')
    if fig is not None: fig.put(F)
    return F,A,bad,len(X)
_c={}
def sum0(a,k):
    if id(a) not in _c: c=np.asarray(a.coords); _c[id(a)]=(a,np.concatenate([[0],np.cumsum(np.hypot(*np.diff(c,axis=0).T))]))
    return _c[id(a)][1][k]
def plait(r,amp,lobes,strands,n=1800):
    """a ring braid: `strands` sine strands, each closed on itself"""
    return [LineString([P(r+amp*math.sin(lobes*T*i/n+T*s/strands),T*i/n) for i in range(n)]+[P(r+amp*math.sin(T*s/strands),0)]) for s in range(strands)]
# ---- small sacred symbols, each in a circle of radius 1 (weights are absolute)
def solid(name,rx,ry,rz=0,s=.8,w=1.5):
    from scipy.spatial import ConvexHull
    f=(1+5**.5)/2; pm=(1,-1)
    V={'tetra':[(1,1,1),(1,-1,-1),(-1,1,-1),(-1,-1,1)],'cube':[(a,b,c) for a in pm for b in pm for c in pm],
       'octa':[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)],
       'icosa':[v for a in pm for b in pm for v in((0,a,b*f),(a,b*f,0),(b*f,0,a))],
       'dodeca':[(a,b,c) for a in pm for b in pm for c in pm]+[v for a in pm for b in pm for v in((0,a/f,b*f),(a/f,b*f,0),(b*f,0,a/f))]}[name]
    V=np.array(V,float); V/=np.linalg.norm(V[0]); a,b,c=map(D,(rx,ry,rz))
    R=np.array([[math.cos(c),-math.sin(c),0],[math.sin(c),math.cos(c),0],[0,0,1]])@np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]])@np.array([[math.cos(b),0,math.sin(b)],[0,1,0],[-math.sin(b),0,math.cos(b)]])
    V=V@R.T*s; H=ConvexHull(V); g=None; E=np.unique(H.equations.round(5),axis=0); d=min(np.linalg.norm(V[0]-v) for v in V[1:]); g=Fig(); g.part='solid'; edges=[]
    for i in range(len(V)):
        for j in range(i):
            if abs(np.linalg.norm(V[i]-V[j])-d)<1e-6:
                vis=any(e[2]>1e-6 and abs(e[:3]@V[i]+e[3])<1e-4 and abs(e[:3]@V[j]+e[3])<1e-4 for e in E)
                edges.append([i,j]+[q for q,e in enumerate(E) if abs(e[:3]@V[i]+e[3])<1e-4 and abs(e[:3]@V[j]+e[3])<1e-4])
                g.add(LineString([V[i][:2],V[j][:2]]),w if vis else w*.45,1 if vis else .6)
    g.solids=[dict(v=V.round(3).tolist(),n=E[:,:3].round(3).tolist(),e=edges,w=w)]; return g
def seed(w=1.1,petals=True):
    g=Fig(); a=.46; C=[(0,0)]+[P(a,T*i/6) for i in range(6)]
    for x,y in C: g.add(circ(x,y,a,90),w)
    g.add(circ(0,0,2*a,120),w); return g
def glyph(n,w=2.2):
    g=Fig(); l=lambda *p:LineString(p); arc=lambda x,y,r,a,b,k=60:LineString([(x+r*math.cos(D(a+(b-a)*i/k)),y+r*math.sin(D(a+(b-a)*i/k))) for i in range(k+1)])
    if n=='cross':
        t=.1; v=[(-t,-.7),(t,-.7),(t,-.3),(.46,-.3),(.46,-.1),(t,-.1),(t,.7),(-t,.7),(-t,-.1),(-.46,-.1),(-.46,-.3),(-t,-.3)]; g.add(poly(v),w*.8)
        for i in range(16):
            a=T*(i+.5)/16; g.add(LineString([(.36*math.sin(a),-.2-.36*math.cos(a)),((.5 if i%2 else .6)*math.sin(a),-.2-(.5 if i%2 else .6)*math.cos(a))]),w*.45)
    if n=='alpha': g.add([l((-.5,.55),(0,-.62)),l((0,-.62),(.5,.55)),l((-.33,.16),(0,.36)),l((0,.36),(.33,.16)),l((-.66,.55),(-.34,.55)),l((.34,.55),(.66,.55)),l((-.17,-.62),(.17,-.62))],w)
    if n=='omega': g.add([LineString(list(arc(0,-.08,.5,125,415).coords)),l((-.29,.33),(-.29,.55)),l((.29,.33),(.29,.55)),l((-.62,.55),(-.29,.55)),l((.29,.55),(.62,.55)),l((-.62,.55),(-.62,.42)),l((.62,.55),(.62,.42))],w)
    if n=='menorah':
        for r in(.2,.4,.6): g.add(arc(0,-.22,r,0,180),w*.8)
        g.add([l((0,-.22),(0,.62)),l((-.26,.62),(.26,.62)),l((-.17,.52),(.17,.52))],w*.8)
        for x in(-.6,-.4,-.2,0,.2,.4,.6): g.add(l((x-.055,-.22),(x+.055,-.22)),w*.7); g.fill(affinity.translate(Polygon([(0,-.22),(.05,-.08),(0,-.01),(-.05,-.08)]),x,-.26))
    if n=='ichthys':
        r=.78; h=.42; c=lens((-.62,0),(.42,0),r)
        for s in(1,-1):
            d=1.04; k=math.sqrt(r*r-d*d/4); a0=math.atan2(-s*k*1,-.52); L=[(-.1+r*math.cos(t),s*k+r*math.sin(t)) for t in np.linspace(math.atan2(-s*k,-.52),math.atan2(-s*k,.52)+(0),70)]
            e=math.atan2(-s*k,.52); L+=[(-.1+r*math.cos(t),s*k+r*math.sin(t)) for t in np.linspace(e,e+s*.36,20)]
            g.add(LineString(L),w)
        g.fill(disc(-.4,-.05,.05)); 
        for x in(-.18,-.02,.14): g.add(arc(x-.2,0,.24,-38,38),w*.5)
    if n=='chirho':
        g.add([l((0,-.68),(0,.68)),l((-.42,-.34),(.42,.52)),l((.42,-.34),(-.42,.52)),LineString([(0,-.68)]+[(.0+.24*math.cos(t),-.47+.21*math.sin(t)) for t in np.linspace(-math.pi/2,math.pi/2,40)]+[(0,-.26)])],w)
    if n=='triquetra':
        d=42; ro=d*3**.5; pt=[]
        for i in range(3):                                      # three half circles, one unbroken line
            t0=T*i/3; cx,cy=P(d,t0+math.pi); base=t0
            for q in range(60): u=base-math.pi/2+math.pi*q/60; x,y=P(ro,u); pt.append((i,cx+x,cy+y))
        A_=[[(x,y) for j,x,y in pt if j==i] for i in range(3)]; path=A_[0]; rest=[A_[1],A_[2]]
        while rest:
            e=path[-1]; rest.sort(key=lambda L:min(math.dist(L[0],e),math.dist(L[-1],e))); L=rest.pop(0); path=path+(L if math.dist(L[0],e)<math.dist(L[-1],e) else L[::-1])
        F,A,b,x=weave([LineString(path+[path[0]]),circ(0,0,52,120)],10,3.5,w*.6); g.put(F.moved(lambda q:affinity.scale(q,.01,.01,origin=(0,0)))); assert b==0 and x==9,(b,x)
    if n=='star':
        F,A,b,x=weave(star(6,2,76),11,3.5,w*.6); g.put(F.moved(lambda q:affinity.scale(q,.01,.01,origin=(0,0)))); assert b==0; g.add(circ(0,0,.2,50),w*.6); g.fill(disc(0,0,.07))
    if n=='crown':
        g.add(poly([(-.6,.4),(-.6,-.28),(-.3,.06),(0,-.5),(.3,.06),(.6,-.28),(.6,.4)]),w*.8); g.add(l((-.6,.22),(.6,.22)),w*.6)
        for x,y in((-.6,-.36),(0,-.58),(.6,-.36)): g.fill(disc(x,y,.07))
        for x in(-.4,-.2,0,.2,.4): g.fill(disc(x,.31,.035))
    if n=='flame':
        f=[(0,-.72),(.2,-.4),(.38,-.06),(.36,.3),(.16,.56),(0,.62),(-.16,.56),(-.36,.3),(-.34,.0),(-.16,-.22)]
        for k,q in((1,.8),(.66,.6),(.34,.5)): g.add(smooth([(x*k,.62+(y-.62)*k) for x,y in f]),w*q)
    return g
def smooth(p,k=14):
    n=len(p); o=[]
    for i in range(n):
        a,b,c,d=[np.array(p[(i+j)%n],float) for j in(-1,0,1,2)]
        for t in np.linspace(0,1,k,endpoint=False): o.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return LineString(o+[o[0]])
