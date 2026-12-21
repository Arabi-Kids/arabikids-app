# Ask a Gemini text model what each clip says, all clips in one request.
#   python3 check2.py dir id1 id2 ...   (files dir/<id>.mp3)
import base64, json, sys, urllib.request
import random
d, ids = sys.argv[1], sys.argv[2:]
random.seed(7); ids = random.sample(ids, len(ids))
parts = [{"text": "The audio clips below are unrelated and in random order. Each is a short English sentence naming an Arabic letter. "
          "For each clip, in order, reply with one line: '<n>. <exact words heard> = <which Arabic letter, in Arabic script>'. Write only what you actually hear. Number lines exactly by clip number; if a clip has several syllables, write them all on its line."}]
for n, i in enumerate(ids, 1):
    parts.append({"text": f"Clip {n}:"})
    parts.append({"inlineData": {"mimeType": "audio/mp3", "data": base64.b64encode(open(f"{d}/{i}.mp3", "rb").read()).decode()}})
body = {"contents": [{"parts": parts}]}
req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/models/"+__import__("os").environ.get("CM","gemini-3.5-flash")+":generateContent",
                             data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": "dummy"})
try:
    r = json.load(urllib.request.urlopen(req, timeout=300))
except urllib.error.HTTPError as e:
    print("ERROR", e.code, e.read()[:300]); sys.exit(1)
txt = r["candidates"][0]["content"]["parts"][-1]["text"]
import re
got = {int(m.group(1)): m.group(2) for m in re.finditer(r"^\s*(\d+)\.\s*(.+)$", txt, re.M)}
for n, i in enumerate(ids, 1):
    print(f"{i:16s} {got.get(n, '??')}")
