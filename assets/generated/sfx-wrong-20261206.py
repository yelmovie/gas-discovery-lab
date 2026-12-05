# 오답음 act-wrong.mp3를 만든 코드(2026-12-06). 녹음·샘플 없이 숫자로 합성한다.
# 220 Hz → 165 Hz 톱니파 두 음(두 번째 음은 0.7배로 미끄러져 내려감), 2차 저역 통과 700 Hz, 시작 20 ms, 끝 70 ms 페이드.
# 정답음(act-success)보다 1 LU 작게(-16.8 LUFS, 피크 -11.6 dBTP). 실행: python sfx-wrong-20261206.py → act-wrong.mp3 (ffmpeg 필요)
import numpy as np, soundfile as sf, subprocess
from scipy.signal import butter, lfilter
SR=48000
def tone(f0,f1,dur,att):
    t=np.arange(int(SR*dur))/SR
    ph=np.cumsum(f0+(f1-f0)*(t/dur)**1.2)/SR
    return (2*(ph%1)-1)*np.minimum(1,t/att)*np.clip((dur-t)/.07,0,1)*(1-.2*t/dur)
a,b,d1,d2,gap=220,165,.14,.28,.18
n1=tone(a,a*.97,d1,.02); n2=tone(b,b*.7,d2,.02)
out=np.zeros(int(SR*(gap+d2+.04))); out[:len(n1)]+=n1; s=int(SR*gap); out[s:s+len(n2)]+=n2
bb,aa=butter(2,700/(SR/2)); out=lfilter(bb,aa,out)
out=out/np.abs(out).max()*10**(-4/20)*10**(-7.2/20)
sf.write('act-wrong.wav',out.astype(np.float32),SR)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','act-wrong.wav','-ac','1','-ar','44100','-b:a','112k','act-wrong.mp3'],check=True)
