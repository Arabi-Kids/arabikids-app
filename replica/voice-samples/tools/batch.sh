# batch.sh <name> <lang> : record with Gemini Puck, transcribe, cut into <name>.out, print per-clip summary
B=$1; L=$2
timeout 420 python3 gem.py gemini-3.8-flash-tts Puck $B "" "$(cat $B.txt)" || { echo "GENFAIL $B"; exit 1; }
python3 asr.py $B.pcm $L $B.texts.json 2>&1 | tail -1
rm -rf $B.out; NOREPAIR=1 python3 align.py $B.pcm $B.ids $B.texts.json $B.out > $B.log || tail -2 $B.log
awk -F'\t' '{printf "%s %s %s\n", $1,$2,$3}' $B.log
