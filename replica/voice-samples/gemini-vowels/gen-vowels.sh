#!/bin/bash
# gen-vowels.sh <first letter no> <last letter no> <model> <voice>
cd "$(dirname "$0")"
A=$1; B=$2; M=${3:-gemini-3.8-flash-tts}; V=${4:-Kore}; N=v$(printf %02d $A)
python3 - "$A" "$B" "$N" <<'PY'
import json, sys
a, b, n = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
d = {x['id']: x['script_text'] for x in json.load(open('vowels.json'))}
ids = [f"L{k:02d}.{v}.ar" for k in range(a, b + 1) for v in ('fatha', 'kasra', 'damma')]
open(n + '.ids', 'w').write('\n'.join(ids))
open(n + '.txt', 'w').write(' ... '.join(d[i] for i in ids))
PY
python3 gem.py "$M" "$V" "$N" "" "$(cat $N.txt)" && python3 split.py $N.pcm $N.ids out
