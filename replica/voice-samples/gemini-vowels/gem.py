import json, sys, base64, subprocess, urllib.request
model, voice, out, style, text = sys.argv[1:6]
body = {"contents":[{"parts":[{"text": (f"{style}\n\n{text}" if style else text)}]}],
        "generationConfig":{"responseModalities":["AUDIO"],"speechConfig":{"voiceConfig":{"prebuiltVoiceConfig":{"voiceName":voice}}}}}
req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
    data=json.dumps(body).encode(), headers={"Content-Type":"application/json","x-goog-api-key":"dummy"})
try:
    d = json.load(urllib.request.urlopen(req, timeout=400))
except urllib.error.HTTPError as e:
    print(out, "ERROR", e.code, e.read()[:300]); sys.exit(1)
c = d["candidates"][0]
if "content" not in c: print(out, "NOAUDIO", json.dumps(c)[:300]); sys.exit(2)
p = c["content"]["parts"][0]["inlineData"]
raw = base64.b64decode(p["data"])
if raw[:4] == b"RIFF":
    open(out+".wav","wb").write(raw)
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",out+".wav","-f","s16le","-ar","24000","-ac","1",out+".pcm"],check=True)
    raw = open(out+".pcm","rb").read()
else:
    open(out+".pcm","wb").write(raw)
rate = 24000
if "rate=" in p.get("mimeType","") and not open(out+".pcm","rb").read(4)==b"RIFF": rate = int(p["mimeType"].split("rate=")[1].split(";")[0])
subprocess.run(["ffmpeg","-y","-loglevel","error","-f","s16le","-ar",str(rate),"-ac","1","-i",out+".pcm","-b:a","96k",out+".mp3"],check=True)
print(out, "ok", p.get("mimeType"), round(len(raw)/2/rate,1),"s")
