import numpy as np
from scipy import signal as S
x=np.fromfile('/tmp/claude-0/s/697196115206/scratchpad/film/a.f32',np.float32); sr=22050; H=441
f,t,Z=S.stft(x,sr,nperseg=1024,noverlap=1024-H); M=np.log1p(200*np.abs(Z)); fl=np.maximum(np.diff(M,axis=1),0).sum(0); fl=np.r_[0,fl]
r=np.sqrt(np.convolve(x**2,np.ones(H*5)/(H*5),'same'))[::H]; low=np.abs(Z[(f<140)]).sum(0)
db=20*np.log10(r+1e-5)
print('dB per 0.5s'); print(' '.join(f'{i/2:g}:{db[int(i*25)]:.0f}' for i in range(0,76)))
a=fl-S.medfilt(fl,51); 
for lo,hi in((0,28),(28,40)):
    s=a[int(lo*50):int(hi*50)]; s=s-s.mean(); c=np.correlate(s,s,'full')[len(s)-1:]; lags=np.arange(15,75); b=lags[np.argsort(-c[lags])[:6]]; print(lo,hi,'bpm',[(round(3000/k,1)) for k in b])
p,_=S.find_peaks(a,height=np.percentile(a,93),distance=9); print('onsets',' '.join(f'{i/50:.2f}({a[i]:.0f})' for i in p if i<50*34))
pl,_=S.find_peaks(low,height=np.percentile(low,90),distance=12); print('low',' '.join(f'{i/50:.2f}' for i in pl if i<50*36))
