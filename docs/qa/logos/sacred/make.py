# His five sacred seals (the artist, 2026-12-23: "add more extremely intricate sacred symbol designs around it"; the
# mockup approved: "Approve all five"): exact geometry round his own letters. geo.py is the tools (weaving, braids,
# solids, small symbols), designs.py the five. This writes the finished logos (archive/logos/BNN-Sacred-Seals, white,
# black and gold) and the line work the site draws (src/mark/seals/<n>.json, src/mark/Ornament.tsx).
#   pip install shapely numpy scipy;  python3 docs/qa/logos/sacred/make.py     (all five)  or  … make.py 3
import sys,json,time,os
from designs import *
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../../..'))
D_=json.load(open(ROOT+'/src/mark/drawings.json')); L=D_['letters']['Desktop']
V=664
def path(g):
    o=[]
    for l in lines(g) if not g.geom_type=='MultiPolygon' else lines(g):
        l=l.simplify(.035); c=list(l.coords); cl=c[0]==c[-1] and len(c)>3
        o.append('M'+'L'.join(f'{x:.2f} {y:.2f}' for x,y in (c[:-1] if cl else c))+('Z' if cl else ''))
    return ''.join(o)
def pathf(g): return path(g)
def ornament(f):
    G={}
    for g,w,o,_ in f.L: G.setdefault((round(w,2),round(o,2)),[]).append(g)
    s=''.join(f'<path d="{"".join(path(g) for g in gs)}" stroke-width="{w}"{"" if o==1 else f" stroke-opacity=\"{o}\""}/>' for (w,o),gs in sorted(G.items()))
    F={}
    for g,o,_ in f.F: F.setdefault(o,[]).append(g)
    return f'<g fill="none" stroke="url(#line)" stroke-linecap="round" stroke-linejoin="round">{s}</g>'+''.join(f'<path d="{"".join(pathf(g) for g in gs)}" fill="url(#line)" fill-rule="evenodd" fill-opacity="{o}"/>' for o,gs in F.items())
def letters(P):
    cut=lambda c:f' clip-path="url(#{c})"' if c else ''
    def lay(n): return f'<g stroke-width="{L[n]["w"]}" stroke="{P[n]}">'+''.join(f'<path d="{r[0]}"{cut(r[1] if len(r)>1 else None)}/>' for r in L[n]['rails'])+(f'<path d="{L["joins"][0]}" stroke-width="{L["joins"][1]}"/>' if n!='rail' else '')+'</g>'
    gems=''.join(f'<path d="{e}" fill="{P["edge"]}"/><path d="{g}" stroke-width="{L["rim"]}" fill="{P["gem"]}" stroke="{P["metal"]}"/>' for e,g in L['gems'])
    return f'<g transform="translate(-500 -500)"><defs>'+''.join(f'<clipPath id="{k}"><path d="{d}" clip-rule="evenodd"/></clipPath>' for k,d in L['cuts'].items())+f'</defs><g fill="none" stroke-miterlimit="6">{lay("edge")}{lay("metal")}{lay("rail")}{gems}<path d="{L["shine"]}" fill="{P["shine"]}" fill-opacity=".68"/></g></g>'
def defs(kind):
    st=lambda l:''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o,c in l); li=lambda l:''.join(f'<stop offset="{o}" stop-color="#fff" stop-opacity="{c}"/>' for o,c in l)
    x1,y1,x2,y2=L['light']; q=f'gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"'; gem='cx=".34" cy=".23" r=".82"'
    if kind=='black': 
        b=D_['black']; return f'<linearGradient id="line"><stop stop-color="#0d0d0d"/></linearGradient><linearGradient id="rail" {q}>{li(b["rail"])}</linearGradient><radialGradient id="gem" {gem}>{li(b["gem"])}</radialGradient>',dict(edge='#0d0d0d',metal='#0d0d0d',rail='url(#rail)',gem='url(#gem)',shine='rgb(255 255 255/.43)')
    m=D_[kind]; return f'<linearGradient id="line" gradientUnits="userSpaceOnUse" x1="{-V*.8}" y1="{-V*.8}" x2="{V*.8}" y2="{V*.8}">{st(m["frame"])}</linearGradient>'+''.join(f'<linearGradient id="{k}" {q}>{st(m[k])}</linearGradient>' for k in('edge','metal','rail'))+f'<radialGradient id="gem" {gem}>{st(m["gem"])}</radialGradient>',dict(edge='url(#edge)',metal='url(#metal)',rail='url(#rail)',gem='url(#gem)',shine='#fff' if kind=='white' else '#fff3d2')
def ints(c): return [int(round(v*10)) for v in c]
def round_(c):
    """a closed line that is a circle, as [x, y, r]"""
    if len(c)<20 or c[0]!=c[-1]: return None
    a=np.array(c[:-1]); m=(a.min(0)+a.max(0))/2; r=np.hypot(*(a-m).T)
    return ints([m[0],m[1],r.mean()]) if r.max()-r.min()<.04*max(1,r.mean()/40) else None
def line(l):
    c=list(l.coords); q=round_(c)
    if q: return q
    o=[];px=py=0
    for x,y in l.simplify(.07).coords:
        x,y=ints((x,y))
        if o and x==px and y==py: continue
        o+=[x-px,y-py]; px,py=x,y
    return o if len(o)>3 else None
def data(f):
    """tenths of a unit from the centre: a circle is three numbers, a line its first point and then its steps"""
    G={}
    for g,w,o,p in f.L:
        if w==3.4 and abs(g.length-T*286)<9: continue        # the ring round the letters is Mark.tsx's own
        m=linemerge(g) if g.geom_type=='MultiLineString' else g
        G.setdefault((round(w,2),round(o,2),p),[]).extend(q for q in map(line,lines(m)) if q)
    F={}
    for g,o,p in f.F: F.setdefault(p,[]).extend(q for q in map(line,lines(g)) if q)
    return dict(lines=[[w,o,p,v] for (w,o,p),v in sorted(G.items())],fills=[[p,v] for p,v in F.items()],solids=f.solids)
for i in ([int(v)-1 for v in sys.argv[1:]] or range(5)):
    n,fn=ALL[i]; t=time.time(); f,bad=fn(); O=ornament(f)
    assert not any(bad),(n,'a band does not weave')
    for k in('white','black','gold'):
        d,Pn=defs(k); open(f'{ROOT}/archive/logos/BNN-Sacred-Seals/BNN-Sacred-{i+1}-{n.replace(" ","-")}-{k.title()}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-V} {-V} {2*V} {2*V}"><title>BNN, {n}</title><defs>{d}</defs>{O}{letters(Pn)}</svg>')
    s=json.dumps(data(f),separators=(',',':')); open(f'{ROOT}/src/mark/seals/{i+1}.json','w').write(s)
    import gzip; print(n,len(s)//1024,'KB',len(gzip.compress(s.encode()))//1024,'KB gz',round(time.time()-t,1),'s')
