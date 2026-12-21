# run.sh <name> <lang> : cut <name>.pcm into hout using whisper + alignment, print doubtful clips
N=$1; L=$2
python3 asr.py $N.pcm $L $N.texts.json 2>&1 | grep -v Warn | tail -1
python3 align.py $N.pcm $N.ids $N.texts.json hout > $N.log || { tail -2 $N.log; exit 1; }
grep re-cut $N.log
python3 - $N <<'PY'
import json,difflib,re,sys
n=sys.argv[1]; t=json.load(open(n+'.texts.json'))
nz=lambda s:re.sub(r'[^\w ]','',s.lower())
lines=[l for l in open(n+'.log').read().splitlines() if '\t' in l]
bad=0
for line,tt in zip(lines,t):
  i,d,h=line.split('\t'); r=difflib.SequenceMatcher(None,nz(h),nz(tt)).ratio()
  if r<0.85: print(round(r,2),i,d,h); bad+=1
print(n, len(lines), "clips,", bad, "doubtful")
PY
