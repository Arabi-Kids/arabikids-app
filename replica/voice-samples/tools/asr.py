# python3 asr.py file.pcm lang -> file.words.json  (word timestamps; transcribes ~12s chunks cut at silences)
import sys, json, re, subprocess, numpy as np, scipy.signal as ss
from faster_whisper import WhisperModel
pcm, lang = sys.argv[1:3]; rate = 24000
prompt = " ".join(json.load(open(sys.argv[3]))[:3]) if len(sys.argv) > 3 else None
a = np.frombuffer(open(pcm,'rb').read(), dtype=np.int16).astype(np.float32) / 32768
dur = len(a) / rate
r = subprocess.run(["ffmpeg","-f","s16le","-ar",str(rate),"-ac","1","-i",pcm,"-af","silencedetect=noise=-40dB:d=0.25","-f","null","-"],capture_output=True,text=True).stderr
mids = [(float(s)+float(e))/2 for s, e in zip(re.findall(r"silence_start: ([\d.]+)", r), re.findall(r"silence_end: ([\d.]+)", r))]
cuts, t = [0.0], 0.0
while dur - t > 15:
    c = [x for x in mids if t + 8 < x < t + 15]
    t = max(c) if c else t + 12; cuts.append(t)
cuts.append(dur)
m = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
W = []
for s, e in zip(cuts, cuts[1:]):
    seg = ss.resample_poly(a[int(s*rate):int(e*rate)], 2, 3).astype(np.float32)
    out, _ = m.transcribe(seg, language=lang, word_timestamps=True, condition_on_previous_text=False, initial_prompt=prompt)
    W += [(x.start + s, x.end + s, x.word) for q in out for x in q.words]
# fill holes: any >2.5s stretch with no words gets transcribed again on its own
for p, q in list(zip([(0, 0, "")] + W, W + [(dur, dur, "")])):
    if q[0] - p[0] > 2.5:
        s, e = p[0] + 0.3, q[0]
        seg = ss.resample_poly(a[int(s*rate):int(e*rate)], 2, 3).astype(np.float32)
        out, _ = m.transcribe(seg, language=lang, word_timestamps=True, condition_on_previous_text=False, initial_prompt=prompt)
        W += [(x.start + s, x.end + s, x.word) for o in out for x in o.words]; print("filled", round(s, 1), round(e, 1))
W.sort()
json.dump(W, open(pcm.rsplit('.',1)[0] + ".words.json", "w"), ensure_ascii=False)
print(len(W), "words,", len(cuts)-1, "chunks")
