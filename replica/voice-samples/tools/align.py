# Cut a long recording into one clip per line, using word timestamps (asr.py) + silences.
#   python3 align.py file.pcm ids.txt texts.json outdir     (texts.json = list of script texts, same order as ids)
import sys, json, re, os, subprocess, difflib
pcm, idsf, txf, outdir = sys.argv[1:5]; rate = 24000
ids = [l.strip() for l in open(idsf) if l.strip()]; texts = json.load(open(txf))
assert len(ids) == len(texts)
W = json.load(open(pcm.rsplit('.',1)[0] + '.words.json'))
norm = lambda s: re.sub(r"[^\w]", "", s.lower())
sw, owner = [], []
for k, t in enumerate(texts):
    for x in t.split(): sw.append(norm(x)); owner.append(k)
rw = [norm(w[2]) for w in W]
# global alignment (Needleman-Wunsch) of script words to heard words, fuzzy word match
n, m = len(sw), len(rw)
sim = lambda x, y: 2 if x == y else (1 if difflib.SequenceMatcher(None, x, y).ratio() >= 0.5 else -1)
S = [[0]*(m+1) for _ in range(n+1)]; P = [[0]*(m+1) for _ in range(n+1)]
for i in range(1, n+1): S[i][0] = -i; P[i][0] = 1
for j in range(1, m+1): S[0][j] = -j; P[0][j] = 2
for i in range(1, n+1):
    for j in range(1, m+1):
        o = [(S[i-1][j-1] + sim(sw[i-1], rw[j-1]), 0), (S[i-1][j] - 1, 1), (S[i][j-1] - 1, 2)]
        S[i][j], P[i][j] = max(o)
first, last = [None]*len(ids), [None]*len(ids)
i, j = n, m
while i > 0 and j > 0:
    p = P[i][j]
    if p == 0:
        if sim(sw[i-1], rw[j-1]) > 0:
            k = owner[i-1]; r = j-1
            first[k] = r if first[k] is None else min(first[k], r)
            last[k] = r if last[k] is None else max(last[k], r)
        i -= 1; j -= 1
    elif p == 1: i -= 1
    else: j -= 1
bad = [ids[k] for k in range(len(ids)) if first[k] is None]
if bad and os.environ.get("ALLOWMISS"):
    for k in range(len(ids)):
        if first[k] is None:
            p = last[k-1] if k else 0; n = next(first[q] for q in range(k+1, len(ids)) if first[q] is not None)
            first[k] = last[k] = (p + n) // 2
    print("FILLED:", bad, file=sys.stderr); bad = []
if bad: print("NO MATCH:", bad); sys.exit(1)
for k in range(1, len(ids)):
    if first[k] <= last[k-1]: print("OVERLAP", ids[k-1], ids[k]); sys.exit(1)
dur = os.path.getsize(pcm)/2/rate
r = subprocess.run(["ffmpeg","-f","s16le","-ar",str(rate),"-ac","1","-i",pcm,"-af","silencedetect=noise=-40dB:d=0.08","-f","null","-"],capture_output=True,text=True).stderr
sil = list(zip([float(x) for x in re.findall(r"silence_start: ([\d.]+)", r)], [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r)]))
cuts = [0.0]
for k in range(1, len(ids)):
    # gap = between last recognised word of k-1 and first of k; but whisper also drops words, so take
    # the window from end of k-1's last word to start of k's first word
    lo, hi = W[first[k]-1][1] - 0.05, W[first[k]][0] + 0.05
    cand = [(min(e,hi)-max(s,lo), s, e) for s, e in sil if e > lo and s < hi]
    if cand:
        big = max(cand)[0]; _, s, e = max([x for x in cand if x[0] >= 0.6*big], key=lambda x: x[1]); c = (max(s,lo)+min(e,hi))/2
    else: c = (W[last[k-1]][1] + W[first[k]][0]) / 2; print("no silence at", ids[k])
    cuts.append(c)
cuts.append(dur)
# repair: runs of clips whose length doesn't fit their text get re-cut at the best silences
L = [len(t) for t in texts]
rate_ = sorted((cuts[k+1]-cuts[k])/L[k] for k in range(len(ids)))[len(ids)//2]
badk = [] if __import__("os").environ.get("NOREPAIR") else [k for k in range(len(ids)) if not 0.7 < (cuts[k+1]-cuts[k])/L[k]/rate_ < 1.45]
k = 0
while k < len(ids):
    if k not in badk: k += 1; continue
    j = k
    while j + 1 < len(ids) and j + 1 in badk: j += 1
    k0, j0 = max(0, k-1), min(len(ids)-1, j+1)   # include good neighbours; their outer cuts are trusted
    A, B = cuts[k0], cuts[j0+1]; tot = sum(L[k0:j0+1]); acc = 0
    for q in range(k0, j0):
        acc += L[q]; exp = A + (B-A)*acc/tot; win = (B-A)*L[q]/tot*0.4
        cand = [(e-s, (s+e)/2) for s, e in sil if abs((s+e)/2-exp) < win and e-s > 0.15]
        if cand: cuts[q+1] = max(cand)[1]
    print("re-cut", ids[k0], "..", ids[j0]); k = j0 + 1
for kv in filter(None, os.environ.get("CUTFIX","").split(",")):
    kk, tt = kv.split("="); cuts[int(kk)] = float(tt)
os.makedirs(outdir, exist_ok=True)
for k, i in enumerate(ids):
    a, b = cuts[k], cuts[k+1]
    subprocess.run(["ffmpeg","-y","-loglevel","error","-f","s16le","-ar",str(rate),"-ac","1","-i",pcm,"-af",
      f"atrim=start={a:.3f}:end={b:.3f},asetpts=PTS-STARTPTS,silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.08,areverse,silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.15,areverse,afade=t=in:d=0.02",
      "-b:a","96k",os.path.join(outdir,i+".mp3")],check=True)
    heard = " ".join(w[2].strip() for w in W if a <= (w[0]+w[1])/2 < b)
    print(f"{i}\t{b-a:.1f}s\t{heard}")
