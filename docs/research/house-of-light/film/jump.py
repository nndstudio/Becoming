import subprocess,numpy as np,sys
f,w,h,fps,t0=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),float(sys.argv[5])
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-pix_fmt','gray','-f','rawvideo','-'],capture_output=True).stdout,np.uint8).reshape(-1,h,w).astype(np.float32)
d=np.abs(np.diff(a,axis=0)).mean((1,2)); 
for i in range(1,len(d)-1):
    if d[i]>2.2*max(d[i-1],d[i+1],.8): print('jump at',round(t0+(i+1)/fps,2),d[i-1:i+2].round(1))
print('mean',d.mean().round(2),'max',d.max().round(1),'at',round(t0+(d.argmax()+1)/fps,2)); m=a.mean((1,2)); print('brightness each s',m[::int(fps)].round(0))
