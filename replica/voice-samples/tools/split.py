# Split one long Gemini recording (pauses between items) into one mp3 per id.
#   python3 split.py b1.pcm batch1.ids outdir [rate]
import re, subprocess, sys, os
pcm, idsf, outdir = sys.argv[1:4]
rate = int(sys.argv[4]) if len(sys.argv) > 4 else 24000
ids = [l.strip() for l in open(idsf) if l.strip()]
os.makedirs(outdir, exist_ok=True)
dur = os.path.getsize(pcm) / 2 / rate

def segments(noise, mind):
    r = subprocess.run(["ffmpeg", "-f", "s16le", "-ar", str(rate), "-ac", "1", "-i", pcm, "-af",
                        f"silencedetect=noise={noise}dB:d={mind}", "-f", "null", "-"], capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r)]
    # speech = gaps between silences
    sil = list(zip(starts, ends + [dur] * (len(starts) - len(ends))))
    segs, t = [], 0.0
    for s, e in sil:
        if s - t > 0.08: segs.append((t, s))
        t = e
    if dur - t > 0.08: segs.append((t, dur))
    return segs

found = None
for noise in (-40, -35, -45, -30):
    for mind in (0.5, 0.4, 0.7, 0.3, 0.9):
        s = segments(noise, mind)
        if len(s) == len(ids):
            found = s; break
    if found: break
if not found:
    # Extra talk at the start (e.g. a lead-in): keep the last N short pieces.
    s = segments(-40, 0.5)
    # drop a long lead-in (the model reading the instruction), then take the first N
    s = [x for x in s if x[1] - x[0] < 2.5] if len(s) > len(ids) else s
    if len(s) >= len(ids): found = s[:len(ids)]; print("used", len(ids), "of", len(s), "pieces")
if not found:
    print("MISMATCH", len(ids), "ids; got", [len(segments(-40, m)) for m in (0.3, 0.5, 0.9)]); sys.exit(1)
for i, (a, b) in zip(ids, found):
    a, b = max(0, a - 0.15), min(dur, b + 0.25)
    ln = b - a
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(rate), "-ac", "1", "-i", pcm,
                    "-af", f"atrim=start={a:.3f}:end={b:.3f},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.02,afade=t=out:st={ln - 0.06:.3f}:d=0.06",
                    "-b:a", "96k", os.path.join(outdir, i + ".mp3")], check=True)
    print(i, f"{b - a:.2f}s")
