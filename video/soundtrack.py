"""Original, deterministic synth score. No samples or third-party music."""
from pathlib import Path
import numpy as np
import wave
SR=48000
D=36
rng=np.random.default_rng(20261024)
out=np.zeros((SR*D,2),dtype=np.float64)
def hz(m):return 440*2**((m-69)/12)
def add(start,signal,pan=0):
    i=int(start*SR);n=min(len(signal),len(out)-i)
    if n<=0:return
    out[i:i+n,0]+=signal[:n]*np.sqrt((1-pan)/2)
    out[i:i+n,1]+=signal[:n]*np.sqrt((1+pan)/2)
def note(start,m,dur=1.5,amp=.1,pan=0):
    t=np.arange(int(dur*SR))/SR
    f=hz(m)
    sig=(np.sin(2*np.pi*f*t)+.23*np.sin(2*np.pi*f*2*t)+.06*np.sin(2*np.pi*f*3*t))
    env=(1-np.exp(-t*100))*np.exp(-t*3.7)*np.minimum((dur-t)/.08,1)
    sig*=env*amp
    add(start,sig,pan)
    add(start+.225,sig*.15,-pan)
    add(start+.45,sig*.07,pan)
# Spacious suspended harmony; slowly moving pads, quiet four-note plucks.
chords=[(0,[50,57,64,69]),(7,[47,54,62,66]),(12,[43,50,57,62]),(16.5,[45,52,59,64]),(21,[48,55,62,67]),(25,[50,57,64,69])]
for j,(start,notes) in enumerate(chords):
    end=chords[j+1][0] if j+1<len(chords) else 30
    dur=end-start+.7;t=np.arange(int(dur*SR))/SR
    env=np.minimum(t/1.2,1)*np.minimum((dur-t)/1.1,1)
    for k,m in enumerate(notes):
        f=hz(m);pad=(np.sin(2*np.pi*f*t)+.22*np.sin(2*np.pi*f*1.0018*t))*.018*env
        add(start,pad,(k-1.5)*.32)
    for beat in np.arange(start+.3,end-.2,.75):
        k=int(round((beat-start-.3)/.75))%4
        note(beat,notes[k]+24,dur=1.5,amp=.065,pan=[-.45,.3,-.2,.45][k])
# Soft tactile clicks on the feature gestures and a rounded opening/closing signature.
for start in [3.5,7,9.3,12.7,17.2,21,22.25,23.5,25]:
    t=np.arange(int(.10*SR))/SR
    sig=(rng.normal(size=len(t))*.015+np.sin(2*np.pi*180*t)*.045)*np.exp(-t*55)
    add(start,sig)
for start in [0,25]:
    for k,m in enumerate([74,81,86]):note(start+k*.15,m,2,.10,pan=(k-1)*.25)
# Gentle rhythmic pulse, with no stock risers or impacts.
for start in np.arange(3.5,25,.75):
    t=np.arange(int(.25*SR))/SR
    phase=2*np.pi*(55*t+3*(1-np.exp(-t*25)))
    add(start,np.sin(phase)*np.exp(-t*22)*.045)
fades=np.minimum(np.arange(len(out))/SR/.12,1)*np.minimum((D-np.arange(len(out))/SR)/1.3,1)
out*=fades[:,None]
peak=np.max(np.abs(out));out*=.78/peak
pcm=(np.clip(out,-1,1)*32767).astype('<i2')
with wave.open(str(Path(__file__).with_name('soundtrack.wav')),'wb') as f:
    f.setnchannels(2);f.setsampwidth(2);f.setframerate(SR);f.writeframes(pcm.tobytes())
print(f'Original score: {D}s stereo, {SR}Hz; peak={np.max(np.abs(out)):.3f}; RMS={np.sqrt(np.mean(out*out)):.3f}')
