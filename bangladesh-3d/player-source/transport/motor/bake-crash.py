# The sounds nobody can record on a road: sheet metal and glass giving way,
# wood breaking, and the whine of the motor of a battery rickshaw.
#   python3 bake-crash.py <folder for the sounds>
import numpy as np,subprocess,sys
R=32000;rng=np.random.default_rng(5);out=sys.argv[1]
def save(n,a):
    a=a/np.abs(a).max()*.85;subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-map_metadata','-1','-b:a','64k',f'{out}/{n}.mp3'],input=a.astype(np.float32).tobytes(),check=True)
def band(a,lo,hi):
    f=np.fft.rfft(a);k=np.fft.rfftfreq(len(a),1/R);f*=1/(1+(lo/np.maximum(k,1))**6)*1/(1+(k/hi)**6);return np.fft.irfft(f,len(a))
def ring(n,fs,ds,am):
    t=np.arange(n)/R;return sum(a*np.sin(2*np.pi*f*t+p)*np.exp(-t/d) for f,d,a,p in zip(fs,ds,am,rng.uniform(0,6,len(fs))))
# metal and glass
n=int(R*1.5);t=np.arange(n)/R;a=band(rng.normal(size=n),50,420)*np.exp(-t/.075)*9
a+=band(rng.normal(size=n),500,3800)*np.exp(-t/.11)*3.2*(1+.7*np.sin(2*np.pi*37*t+3*np.sin(60*t)))
a+=ring(n,rng.uniform(170,2300,26),rng.uniform(.04,.22,26),rng.uniform(.05,.28,26))
for _ in range(46):
    s=int(R*(.03+rng.exponential(.22)));m=int(R*.12)
    if s+m<n:a[s:s+m]+=ring(m,rng.uniform(2800,9500,4),rng.uniform(.006,.035,4),rng.uniform(.02,.16,4))*np.exp(-s/R/.5)
save('smash',a*np.minimum(1,(n-np.arange(n))/3000))
# wood
n=int(R*.8);t=np.arange(n)/R;a=np.zeros(n)
for s,k in [(0,1),(.028,.7),(.06,.85),(.11,.45),(.17,.35),(.26,.2)]:
    i=int(s*R);m=n-i;u=np.arange(m)/R;a[i:]+=k*(band(rng.normal(size=m),250,3600)*np.exp(-u/.022)*3+ring(m,rng.uniform(180,1500,9),rng.uniform(.012,.05,9),rng.uniform(.1,.5,9)))
save('crack',a*np.minimum(1,(n-np.arange(n))/3000))
# the electric motor, a loop of two seconds: every tone fits in it a whole number of times
n=R*2;t=np.arange(n)/R;a=sum(k*np.sin(2*np.pi*f*t+p) for f,k,p in [(73,.5,0),(146,.42,1),(293,.3,2),(440,.22,.4),(586,.26,3),(1172,.10,1.3),(1758,.05,2.2)])
a*=1+.08*np.sin(2*np.pi*9*t);x=rng.normal(size=n);f=np.fft.rfft(x);k=np.fft.rfftfreq(n,1/R);f*=np.exp(-((k-700)/420)**2);a+=np.fft.irfft(f,n)*1.1
save('ev0',np.tile(a,2)[:int(R*2.3)])
