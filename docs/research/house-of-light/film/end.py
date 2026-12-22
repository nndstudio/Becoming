# python3 -I end.py black|white w h bg.png cx cy ring rot out.mp4 [at s1 s2 ..]   (centre and ring in picture pixels after scaling)
import sys,numpy as np,subprocess
from PIL import Image
from scipy import ndimage as nd
kind,w,h,bg,cx,cy,ring,rot,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],*map(float,sys.argv[5:9]),sys.argv[9]; at=list(map(float,sys.argv[11:])); fps=24
E='/tmp/claude-0/s/697196115206/scratchpad/entrance/'
B=(np.asarray(Image.open(bg).convert('RGB').resize((w,h),Image.LANCZOS),np.float32)/255)**2.2
big=1.45; f=2; ww,hh=int(w*big/f),int(h*big/f); c0=(cx*big/f if 0 else cx/f+(ww-w/f)/2, cy/f+(hh-h/f)/2)
# the rose's glass and its rays, once, on a canvas larger than the frame
R=int(ring/.66/f); r=Image.open(E+'tex/rose.png').convert('RGB').rotate(rot,Image.BICUBIC).resize((2*R,2*R),Image.LANCZOS); yy,xx=np.mgrid[0:2*R,0:2*R]; q=np.hypot(xx-R,yy-R)/R
im=Image.new('RGB',(ww,hh)); im.paste(r,(int(c0[0])-R,int(c0[1])-R),Image.fromarray((np.clip((.95-q)/.02,0,1)*255).astype(np.uint8))); a=(np.asarray(im,np.float32)/255)**2.2
o=np.zeros_like(a); W=0
for i in range(56):
    z=1/(1+1.5*i/55); k=(1-i/55)**1.3+.03; o+=k*np.stack([nd.affine_transform(a[...,c],[z,z],[c0[1]*(1-z),c0[0]*(1-z)],order=1) for c in range(3)],-1); W+=k
o=nd.gaussian_filter(o/W,(3,3,0)); g=nd.gaussian_filter(a,(4,4,0) if kind=='black' else (8,8,0))
if kind=='white': o=nd.gaussian_filter(o,(5,5,0))
Y,X=np.mgrid[0:h,0:w].astype(np.float32); Q=(np.hypot(X-cx,Y-cy)/ring)[...,None]; Yf,Xf=np.mgrid[0:h//f,0:w//f].astype(np.float32)
def warp(s,z):  # zoom about the wheel's centre
    yy=(Yf-cy/f)/z+c0[1]; xx=(Xf-cx/f)/z+c0[0]; return np.stack([np.asarray(Image.fromarray(nd.map_coordinates(s[...,c],[yy,xx],order=1)).resize((w,h),Image.BICUBIC)) for c in range(3)],-1)
def tint(x,k): m=x.max(-1,keepdims=True); a=np.clip(m*k,0,1); return 1-a*(1-x/np.maximum(m,1e-4))*.9
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def frame(e):
    beat=np.exp(-max(0,e-.80)*3.5)*(e>.80)*.55   # his snare at 29.24
    z=1+.38*np.exp(-e*2.6)+.03*beat; k=np.exp(-e*.62)*1.9+beat; k*=1-ss(3.4,4.6,e); fl=np.exp(-e*8.5)*3.0
    if kind=='black':
        L=(warp(g,z)*.30*np.exp(-((Q/z-1)/.42)**2)+warp(o,z)*1.5*np.clip((Q/z-.45)/.6,0,1)*np.exp(-np.maximum(Q-1,0)*.75))*k
        rev=ss(0,1,(e*2.6+.25-Q*.62)/.5); c=1-(1-B*rev)*(1-np.clip(L,0,.93)); c=c+fl*np.array([1,.86,.62])*np.exp(-Q*Q*.25); c=1-np.exp(-c*1.15) if 0 else np.where(c>.8,.8+.2*(1-np.exp(-(c-.8)/.2)),c)
    else:
        T=tint(warp(o,z),3.4*k)**(np.clip((Q/z-.98)/.25,0,1)*np.exp(-np.maximum(Q-1.2,0)*.8)); T0=tint(warp(g,z)*1.2,2.6)  # the glass itself, for a breath
        m=np.exp(-e*2.6); inner=np.clip((1.45-Q/z)/.05,0,1); T=T*(1-inner*m)+T0*inner*m; pap=np.array([.913,.904,.862],np.float32); rev=ss(0,1,(e*1.5-.10-Q*.36)/.55); c=(pap*(1-rev)+B*rev)*T; c=c+(1-c)*np.clip(fl*.5,0,1)*np.array([1,.985,.94])
    return (np.clip(c,0,1)**(1/2.2)*255+.5).astype(np.uint8)
if at:
    for e in at: Image.fromarray(frame(e)).save(f'{out}{e}.png')
else:
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r','24','-i','-','-c:v','libx264','-threads','1','-crf','12','-preset','veryfast','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
    for i in range(int(6.0*fps)): p.stdin.write(frame(i/fps).tobytes())
    p.stdin.close(); p.wait()
print('DONE',out)
