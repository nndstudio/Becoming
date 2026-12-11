"""Source vs settled-WebGL comparison. Run in the folder holding settle.cjs output
(fhd.json/fhd-N.png, mbp.json/mbp-N.png; one entry per chapter hanging a single work): python3 docs/qa/compare.py"""
import json, math, os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
ART=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','public','artwork')+os.sep
SRC={'color':('vibrant-magenta-cyan-yellow-portrait-flowing-niels-nielsen.jpg',(0,0,1,1)),'ink':('ink.webp',(0.228,0.255,0.772,0.728)),'ornament':('ornamental-heart-shaped-portrait-framed-flowers-niels-nielsen.webp',(0,0,1,1)),'king':('poster-style-portrait-jesus-crown-thorns-niels-nielsen.webp',(0,0,1,1))}
font=ImageFont.load_default()
rows=[]
for pre in ['fhd','mbp']:
    data=json.load(open(f'{pre}.json'))
    for d in data:
        k=d['k']; art=d['art']; dpr=d['dpr']
        shot=Image.open(f'{pre}-{k}.png').convert('RGB')
        c=[(x*dpr,y*dpr) for x,y in d['corners']]  # TL TR BR BL
        W=round(math.hypot(c[1][0]-c[0][0],c[1][1]-c[0][1])); H=round(math.hypot(c[3][0]-c[0][0],c[3][1]-c[0][1]))
        quad=(c[0][0],c[0][1],c[3][0],c[3][1],c[2][0],c[2][1],c[1][0],c[1][1])
        rend=shot.transform((W,H),Image.QUAD,quad,Image.BICUBIC)
        fn,(u0,v0,u1,v1)=SRC[art]; src=Image.open(ART+fn).convert('RGB')
        sw,sh=src.size; cropped=src.crop((round(u0*sw),round(v0*sh),round(u1*sw),round(v1*sh)))
        ref=cropped.resize((W,H),Image.LANCZOS)
        a=np.asarray(ref,float)[3:-3,3:-3]; b=np.asarray(rend,float)[3:-3,3:-3]
        diff=np.abs(a-b); mse=((a-b)**2).mean(); psnr=10*math.log10(255**2/mse)
        meanab=diff.mean(); dmean=(b-a).reshape(-1,3).mean(0)
        amp=Image.fromarray(np.clip(np.abs(np.asarray(ref,float)-np.asarray(rend,float))*8,0,255).astype('uint8'))
        pad=24; lab=40; T=Image.new('RGB',(W*3+pad*4,H+pad*2+lab),(245,243,238))
        for i,(im,t) in enumerate([(ref,f'SOURCE  {fn} crop {cropped.size[0]}x{cropped.size[1]} px, resized to {W}x{H}'),(rend,f'SETTLED WEBGL  {pre} dpr {dpr}  native-px magnification {d["magnification"]:.3f}'),(amp,f'|difference| x8   PSNR {psnr:.1f} dB   mean abs {meanab:.2f}/255')]):
            x=pad+i*(W+pad); T.paste(im,(x,pad+lab)); ImageDraw.Draw(T).text((x,pad+8),t,fill=(20,20,20),font=font)
        out=f'compare-{pre}-{d["key"]}.png'; T.save(out)
        rows.append((pre,d['key'],art,dpr,f'{cropped.size[0]}x{cropped.size[1]}',f'{W}x{H}',round(d['magnification'],3),round(psnr,1),round(meanab,2),[round(x,2) for x in dmean]))
for r in rows: print(r)
json.dump(rows,open('compare.json','w'),indent=1)

# Separate colour accuracy (flat regions) from resampling (edges)
from PIL import ImageFilter
print('\nflat-region vs edge error')
for pre in ['fhd','mbp']:
    data=json.load(open(f'{pre}.json'))
    for d in data:
        k=d['k']; art=d['art']; dpr=d['dpr']
        shot=Image.open(f'{pre}-{k}.png').convert('RGB')
        c=[(x*dpr,y*dpr) for x,y in d['corners']]
        W=round(math.hypot(c[1][0]-c[0][0],c[1][1]-c[0][1])); H=round(math.hypot(c[3][0]-c[0][0],c[3][1]-c[0][1]))
        rend=shot.transform((W,H),Image.QUAD,(c[0][0],c[0][1],c[3][0],c[3][1],c[2][0],c[2][1],c[1][0],c[1][1]),Image.BICUBIC)
        fn,(u0,v0,u1,v1)=SRC[art]; src=Image.open(ART+fn).convert('RGB'); sw,sh=src.size
        ref=src.crop((round(u0*sw),round(v0*sh),round(u1*sw),round(v1*sh))).resize((W,H),Image.LANCZOS)
        g=np.asarray(ref.convert('L').filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(7)),float)[3:-3,3:-3]
        a=np.asarray(ref,float)[3:-3,3:-3]; b=np.asarray(rend,float)[3:-3,3:-3]; e=np.abs(a-b).mean(2)
        flat=g<16
        print(pre,art,f'flat {flat.mean()*100:.0f}% of area: mean abs {e[flat].mean():.2f}, mean signed {(b-a)[flat].mean():+.2f} | edges: mean abs {e[~flat].mean():.2f}')
