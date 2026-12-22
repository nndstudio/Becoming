import sys,json,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
E='/tmp/claude-0/s/697196115206/scratchpad/entrance/'
IT=json.load(open(E+'items.json'))
def flower(w,h,R,ox,oy,seed):
    """glass pieces of the Flower of Life: a piece is the set of circles a point lies in"""
    r=np.random.default_rng(seed); yy,xx=np.mgrid[0:h,0:w].astype(np.float32); H=np.zeros((h,w),np.uint64)
    dy=R*math.sqrt(3)/2; oy=oy%(2*dy)-2*dy; ox=ox%R-R; n=int(h/dy)+6
    for j in range(-2,n):
        for i in range(-2,int(w/R)+4):
            cx=ox+(i+(j%2)*.5)*R-R; cy=oy+j*dy-R
            if cx<-R or cx>w+R or cy<-R or cy>h+R: continue
            x0,x1=max(0,int(cx-R)-1),min(w,int(cx+R)+2); y0,y1=max(0,int(cy-R)-1),min(h,int(cy+R)+2)
            if x0>=x1 or y0>=y1: continue
            m=(xx[y0:y1,x0:x1]-cx)**2+(yy[y0:y1,x0:x1]-cy)**2<R*R
            H[y0:y1,x0:x1]^=m*np.uint64(r.integers(1,2**63))
    _,lab=np.unique(H,return_inverse=True); lab=lab.reshape(h,w)
    # the same set can hold separate pieces only at the rim: fine
    e=np.zeros((h,w),bool); e[:,1:]|=lab[:,1:]!=lab[:,:-1]; e[1:]|=lab[1:]!=lab[:-1]
    return lab,nd.distance_transform_edt(~e)
def cellmean(lab,a): 
    n=lab.max()+1; c=np.bincount(lab.ravel(),minlength=n); return np.stack([np.bincount(lab.ravel(),a[...,k].ravel(),n)/c for k in range(a.shape[-1])],-1)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def window(k,art,crop=None,focus=.5,bottom=1.0,sat=1.25,gain=1.0,scale=1780,lift=0):
    W,H=1024,2048
    im=Image.open(IT[art]).convert('RGBA'); 
    if crop: w,h=im.size; im=im.crop((int(crop[0]*w),int(crop[1]*h),int(crop[2]*w),int(crop[3]*h)))
    bg=Image.new('RGBA',im.size,(255,226,170,255)); im=Image.alpha_composite(bg,im).convert('RGB')
    s=scale/im.height; im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
    a=np.asarray(im).astype(np.float32)/255
    if a.shape[1]<W: q=W-a.shape[1]; a=np.pad(a,((0,0),(q//2,q-q//2),(0,0)),mode='reflect')
    if lift: a=np.pad(a,((0,lift),(0,0),(0,0)),mode='reflect')
    x0=int((a.shape[1]-W)*focus); a=a[:,x0:x0+W]
    top=H-a.shape[0]; full=np.zeros((H,W,3),np.float32)
    if top>0: full[top:]=a; full[:top]=a[:top][::-1] if top<=a.shape[0] else a[0]
    else: full=a[:H]
    top=max(top,0)
    g=full.mean(-1,keepdims=True); full=np.clip(g+(full-g)*sat,0,1)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); sp=W*math.sqrt(3)/2
    inside=np.where(yy>=sp,True,(np.hypot(xx,yy-sp)<W)&(np.hypot(xx-W,yy-sp)<W))
    pad=np.pad(inside,1); d=nd.distance_transform_edt(pad)[1:-1,1:-1]
    lab,ed=flower(W,H,150,W/2,sp,k)
    r=np.random.default_rng(k+9); n=lab.max()+1
    mc=cellmean(lab,full); md=cellmean(lab,d[...,None])[:,0]; my=cellmean(lab,yy[...,None])[:,0]
    # brighten the pieces so dark borders still glow
    lum=mc.max(-1,keepdims=True); jewel=mc/np.maximum(lum,.08)*(.5+.5*np.clip(lum,0,1)); jewel=np.clip(jewel*(.8+.5*r.random((n,1))),0,1)
    t=ss(10,190,md+r.uniform(-70,70,n))*(.55+.45*r.random(n))
    whole=ss(120,260,md+r.uniform(-30,30,n))*ss(top-60,top+190,my+r.uniform(-60,60,n))   # where the painting itself is whole
    tt=np.maximum(t,whole)[lab]; wh=whole[lab][...,None]; wh=nd.gaussian_filter(wh,(6,6,0))
    lead=ss(1.6,4.2,ed); lead=np.maximum(lead,wh[...,0]*1.0)
    col=jewel[lab]*(1-wh)+full*wh
    # glass: a slow unevenness of light behind it
    nz=nd.gaussian_filter(r.random((H//16,W//16)),5); nz=(nz-nz.min())/np.ptp(nz); nz=np.asarray(Image.fromarray(nz.astype(np.float32)).resize((W,H),Image.BICUBIC))
    m=tt*lead*ss(0,8,d)*(.8+.35*nz)*gain
    rim=np.exp(-((ed)/2.0)**2)*(1-wh[...,0])*ss(0,60,d)*.0
    out=np.dstack([col,np.clip(m,0,1)]); Image.fromarray((np.clip(out,0,1)*255+.5).astype(np.uint8),'RGBA').save(E+f'tex/w{k}.png')
WIN=[dict(art='nirvana',focus=.95),dict(art='ornament',crop=(.12,0,.88,1),scale=1330,lift=260),dict(art='n18'),dict(art='n29'),dict(art='king',scale=1130,lift=330),dict(art='color',focus=.12),dict(art='n59',crop=(.03,.03,.97,.98),scale=1500,lift=150),dict(art='n02',scale=1560,lift=100),dict(art='n22',crop=(.26,0,.74,1)),dict(art='n31',crop=(.055,.045,.94,.96),focus=.45)]
if __name__=='__main__':
    for k in map(int,sys.argv[1:]): window(k,**WIN[k])
