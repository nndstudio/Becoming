from geo import *
R0=286
HAIR,FINE,MID,BOLD=.85,1.25,2.1,3.4
def heart(f,scal=0):
    """the clear field his letters stand in, with its rings"""
    f.part='heart'; f.knock(disc(0,0,R0+13)); f.add(circ(0,0,R0),BOLD); f.add(circ(0,0,R0+13),HAIR*1.2)
    f.fill([Point(P(R0+6.5,T*i/120)).buffer(1.55 if i%10 else 3) for i in range(120)])
def beads(f,r,n,b,every=0,big=0,a0=0): f.fill([Point(P(r,a0+T*i/n)).buffer(big if every and i%every==0 else b) for i in range(n)])
def ticks(f,r1,r2,n,w=HAIR,every=0,r3=0,o=1): f.add([LineString([P(r1,T*i/n),P(r3 if every and i%every==0 else r2,T*i/n)]) for i in range(n)],w,o)
def medal(f,x,y,r,g,rot=0,k=.78,ring=(2.2,.9),gap=5):
    f.knock(disc(x,y,r+gap)); f.add(circ(x,y,r),ring[0]); f.add(circ(x,y,r*.9),ring[1]); f.put(g.at(x,y,r*k,rot))

def hexagonal():
    f=Fig(); d=215; C=[(0,0)]+[P(d,T*i/6) for i in range(6)]+[P(2*d,T*i/6) for i in range(6)]
    hexa=Polygon(ngon(6,585).coords)
    # the flower's own lattice, faint, behind everything
    b=d/4; g=Fig()
    for i in range(-14,15):
        for j in range(-14,15):
            x,y=(i+j/2)*b*1,j*b*3**.5/2; x,y=(y,x)
            if math.hypot(x,y)<640: g.add(circ(x,y,b,72),.7,.42)
    two=hexa.union(Polygon(ngon(6,585,D(30)).coords)); g.clip(two.buffer(-6)); f.put(g)
    r=Fig(); r.add([LineString([P(500,T*i/360),P(606,T*i/360)]) for i in range(360)],.7,.6); r.knock(two.buffer(20)); f.put(r)
    for k,w in((3,FINE),(4,HAIR)): f.add(star(12,k,574),w,.95)
    # Metatron: every centre joined to every other (78 lines)
    f.add([LineString([C[i],C[j]]) for i in range(13) for j in range(i)],FINE,.95)
    for x,y in C[1:7]: f.add(circ(x,y,d/2),MID)
    for i in range(6): f.add(circ(*P(d*3**.5,T*(i+.5)/6),d/2-6),FINE,.8)
    F,A,b1,n=weave([ngon(6,592),ngon(6,592,D(30))],19,5,2.3,core=[(0,1)],fig=f,back=5,parts=['a','b'])
    f.add(circ(0,0,612),MID); f.add(circ(0,0,632),MID); ticks(f,614,620,360,.8,5,630); 
    # the thirteen: five solids and the sphere stand in the outer six
    S=[solid('icosa',0,0,0,.84,.0) ,]
    kinds=[solid('dodeca',31.7,0,0,.86,1.7),solid('cube',35.26,45,0,.86,1.9),solid('octa',18,28,0,.88,1.9),solid('icosa',20.9,0,0,.86,1.7),solid('tetra',-12,45,0,.92,1.9),seed(1.35)]
    for i in range(6): medal(f,*C[7+i],d/2-9,kinds[i],k=.8)
    for i in range(6):
        x,y=P(388,T*(i+.5)/6); f.knock(disc(x,y,33)); f.add(circ(x,y,29),MID); f.put(glyph('star',1.7).at(x,y,29))
    heart(f); return f,(b1,)

def merkaba():
    f=Fig(); a=600; tri=star(6,2,a); body=unary_union([Polygon(t.coords) for t in tri])
    # rays between the points
    g=Fig(); g.add([LineString([P(300,T*i/360),P(520,T*i/360)]) for i in range(360)],.7,.5); 
    g.add(star(48,17,520),.75,.6); f.put(g)
    f.part='lotus'
    for i in range(6):                                                 # lotus petals between the points
        t=T*(i+.5)/6
        for k,r in enumerate((556,534,512,490,468)):
            c=lens(P(200+k*12,t),P(r,t),(r-200-k*12)*.66); f.knock(c,0) if k==0 else None; f.add(LineString(c.exterior.coords),(MID,FINE,HAIR,HAIR,HAIR)[k])
        f.add(LineString([P(300,t),P(468,t)]),HAIR)
        x,y=P(395,t); 
        for q in range(-4,5): f.add(LineString([P(330,t),P(505-abs(q)*17,t+q*.028)]),.75,.9)
        f.fill(Point(P(572,t)).buffer(5)); f.add(circ(*P(572,t),11,40),1.2)
    f.part=''; f.add(circ(0,0,520),FINE); f.add(circ(0,0,528),MID)
    f.knock(body,7)
    # the twin tetrahedra: each point holds a woven trinity
    for i in range(6):
        f.part='ab'[i%2]; t=T*i/6; x,y=P(400,t); up=lambda r,rot=0:poly([(x+r*math.sin(t+rot+T*k/3),y-r*math.cos(t+rot+T*k/3)) for k in range(3)])
        for k in range(1,9): f.add(up(172-k*7.5),.7,.55)
        f.knock(disc(x,y,63)); f.add(circ(x,y,60),MID); f.add(circ(x,y,54),HAIR)
        for q in range(36): f.add(LineString([(x+54*math.sin(T*q/36),y-54*math.cos(T*q/36)),(x+47*math.sin(T*q/36),y-47*math.cos(T*q/36))]),.75)
        f.put(glyph('triquetra',2.4).at(x,y,46,math.degrees(t)))
        for s in(1,-1): f.fill(Point(P(380,t+s*.262)).buffer(3.4))
        f.fill(Point(P(516,t)).buffer(4.4))
        for q in range(3): f.fill(Point(P(488-q*0+0,t+(q-1)*.034)).buffer(1.9))
    F,A,b1,n=weave(tri,27,6,2.8,core=[(6.5,1.0)],fig=f,back=6,parts=['a','b'])
    for i in range(6): f.part='ab'[i%2]; x,y=P(628,T*i/6); f.knock(disc(x,y,14)); f.add(circ(x,y,12,50),MID); f.fill(disc(x,y,5))
    heart(f); return f,(b1,)

def flower():
    f=Fig(); f.part='flower'; a=106; pts=[]
    for i in range(-7,8):
        for j in range(-7,8):
            y,x=(i+j/2)*a,j*a*3**.5/2; pts.append((x,y))
    R=520; near=[p for p in pts if math.hypot(*p)<R+a*1.2]
    for p in near: f.add(circ(*p,a,120),1.7)
    for i,p in enumerate(near):                                         # every petal veined
        for q in near[:i]:
            if abs(math.dist(p,q)-a)<1:
                L=lens(p,q,a)
                for k,w in((5,.9),(10,.7)):
                    c=L.buffer(-k,join_style='mitre'); 
                    if not c.is_empty: f.add(MultiLineString(lines(c)),w,.95)
                u=np.array(q)-np.array(p); f.add(LineString([np.array(p)+u*.2,np.array(q)-u*.2]),.7,.9)
    for p in near: f.knock(disc(*p,9)); f.add(circ(*p,7,36),1.2); f.fill(disc(*p,2.6))
    f.clip(disc(0,0,R))
    f.add([circ(*P(2*a,T*i/6),2*a) for i in range(6)],3.0)
    f.part=''; f.add(circ(0,0,R),BOLD); f.add(circ(0,0,R+9),HAIR); f.part='braid'
    F,A,b1,n=weave(plait(R+38,21,16,3),9,3,1.6,fig=f,back=3)
    f.part=''; f.add(circ(0,0,R+67),HAIR); f.add(circ(0,0,R+76),MID); 
    f.part='crown'
    for i in range(72):                                                  # a crown of small petals
        t=T*i/72; c=lens(P(R+80,t),P(R+(104 if i%6 else 122),t),(15 if i%6 else 25)); f.add(LineString(c.exterior.coords),1.1)
        if i%6==0: f.fill(Point(P(R+100,t)).buffer(3))
    heart(f); return f,(b1,)

def vesica():
    f=Fig(); f.part='torus'; n=48
    for i in range(n): f.add(circ(*P(128,T*i/n),424,420),.8,.72)         # the torus
    f.clip(disc(0,0,556)); f.part=''; f.add(circ(0,0,556),MID); 
    torus=list(f.L); chain=[circ(*P(430,T*i/12),117,220) for i in range(12)]
    # almonds where the links cross
    for i in range(12):
        p,q=P(430,T*i/12),P(430,T*(i+1)/12); L=lens(*[(lambda m,h,u:(m[0]+u[0]*h*s,m[1]+u[1]*h*s))(((p[0]+q[0])/2,(p[1]+q[1])/2),math.sqrt(117**2-math.dist(p,q)**2/4),P(1,T*(i+.5)/12)) for s in(1,-1)],117)
        f.knock(L); 
        for k,w in((13,1.1),(18,.8),(23,.8)): 
            c=L.buffer(-k); 
            if not c.is_empty: f.add(MultiLineString(lines(c)),w)
    F,A,b1,m=weave(chain,11,4,1.9,core=[(0,.8)],fig=f,back=4)
    h=590; w=322; rad=(h*h+w*w)/(2*w); V=Polygon(LineString(lens((-1,0),(1,0),2).exterior.coords)); 
    def almond(rot,h,w): r=(h*h+w*w)/(2*w); return affinity.rotate(disc(r-w,0,r).intersection(disc(w-r,0,r)),rot,origin=(0,0))
    both=almond(0,h,w).union(almond(90,h,w)); f.knock(both); t=Fig(); t.L=torus; t.clip(almond(0,h,w).intersection(almond(90,h,w))); f.put(t)
    for r in (0,90):
        for s in (1,-1):
            tip=affinity.rotate(almond(0,h,w).intersection(Polygon([(-400,-650),(400,-650),(400,-200),(-400,-200)])).difference(almond(90,h,w).buffer(16)),r+(0 if s==1 else 180),origin=(0,0)); f.knock(tip)
            f.part='ab'[r//90]
            for k in range(1,9): 
                c=tip.buffer(-9*k-6,join_style='mitre'); 
                if not c.is_empty: f.add(MultiLineString(lines(c)),.75,.85)
    F,A,b2,m=weave([LineString(almond(r,h,w).exterior.coords) for r in(0,90)],22,6,2.8,core=[(5,.9)],fig=f,back=6,parts=['a','b'])
    for i,k in enumerate(('flame','omega','ichthys','alpha')):
        f.part='ab'[i%2]; x,y=P(452,T*i/4); medal(f,x,y,56,glyph(k,2.8),k=.92)
    f.part='moon'
    for i in range(28):                                                  # the moon's twenty-eight days
        t=T*i/28; x,y=P(590,t); 
        if i%7==0: continue
        r=10.5; ph=i/28; L=[]; c=math.cos(T*ph)
        for q in range(41): u=math.pi*q/40; L.append((r*math.sin(u)*(1 if ph<.5 else -1),-r*math.cos(u)))
        for q in range(41): u=math.pi*(1-q/40); L.append((r*c*math.sin(u)*(1 if ph<.5 else -1),-r*math.cos(u)))
        f.knock(disc(x,y,r+3)); f.add(circ(x,y,r,44),1.0); f.fill(affinity.translate(Polygon(L).buffer(0),x,y))
    for i in range(4): f.part='ab'[i%2]; x,y=P(622,T*i/4); f.knock(disc(x,y,11)); f.add(circ(x,y,9.5,40),1.6); f.fill(disc(x,y,4))
    f.part='moon'; f.add([LineString([P(570,T*i/336),P(575,T*i/336)]) for i in range(336) if min(i%84,84-i%84)>2],.7)
    heart(f); return f,(b1,b2)

def eightfold():
    f=Fig(); f.part='rose'
    f.add(star(32,13,520),.85,.85); f.add(star(32,11,520),.8,.7); f.clip(disc(0,0,520))
    for i in range(16):                                                  # sixteen lights of a rose window
        t=T*(i+.5)/16; c=lens(P(300,t),P(520,t),150); f.knock(c)
        for k,w in((0,MID),(6,HAIR),(12,HAIR)): 
            q=c.buffer(-k,join_style='mitre'); f.add(MultiLineString(lines(q)),w)
        f.add(circ(*P(412,t),17,50),1.2); f.add(circ(*P(412,t),11,40),.8); f.fill(Point(P(412,t)).buffer(4)); 
        for s in(1,-1): f.add(LineString([P(412+s*20,t),P(412+s*84,t)]),.9); f.add(circ(*P(412+s*34,t),8,30),.9)
    sq=star(8,2,478); F,A,b1,n=weave(sq,24,6,2.7,core=[(5.5,1.0)],fig=f,back=6,parts=['a','b']); f.part=''
    f.add(circ(0,0,520),MID); f.knock(disc(0,0,600).difference(disc(0,0,521)))
    f.part='braid'; F,A,b2,n=weave(plait(557,24,24,4),8,3,1.5,fig=f,back=3)
    f.part=''; f.add(circ(0,0,527),HAIR); f.add(circ(0,0,587),HAIR); f.add(circ(0,0,594),BOLD*.8); 
    for i in range(96): 
        if i%12: f.add(LineString([P(597,T*i/96),P(603 if i%3 else 609,T*i/96)]),1)
    for i,k in enumerate(('cross','alpha','menorah','star','chirho','triquetra','crown','omega')):
        f.part='sign'; x,y=P(548,T*i/8); medal(f,x,y,57,glyph(k,2.7),k=.76)
    f.part='point'
    for i in range(8):                                                   # the compass's points
        t=T*i/8; f.add(poly([P(609,t-.018),P(646 if i%2==0 else 632,t),P(609,t+.018)]),1.4); f.add(LineString([P(609,t),P(646 if i%2==0 else 632,t)]),.8)
    heart(f); return f,(b1,b2)
ALL=[('Hexagonal Seal',hexagonal),('Merkaba',merkaba),('Seed of Life',flower),('Vesica Piscis',vesica),('Eightfold Compass',eightfold)]
