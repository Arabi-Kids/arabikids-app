#!/bin/bash
# gen-list.sh <batch name> <texts.json> <first idx> <last idx> [model] [voice]
cd "$(dirname "$0")"
N=$1; J=$2; A=$3; B=$4; M=${5:-gemini-3.8-flash-tts}; V=${6:-Kore}
python3 - "$J" "$A" "$B" "$N" <<'PY'
import json, sys
j, a, b, n = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
r = json.load(open(j))[a:b + 1]
open(n + '.ids', 'w').write('\n'.join(x['id'] for x in r))
open(n + '.txt', 'w').write(' ... '.join(x['script_text'] for x in r))
PY
python3 gem.py "$M" "$V" "$N" "" "$(cat $N.txt)" && python3 split.py $N.pcm $N.ids out2
