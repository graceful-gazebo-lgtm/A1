import json, re, sys, os, subprocess, soundfile as sf, numpy as np
from kokoro_onnx import Kokoro
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
items = json.load(open('x/static.json'))
for a in range(1,5):
  for b in range(1,5):
    for c in range(1,5):
      items.append({'who':'ba','text':f'Inside the lock: a set of copper deben weights! Keep them. And remember that number, {a*100+b*10+c}. I wrote it in your journal.'})
def norm(t): return re.sub(r'\s+',' ',re.sub(r'<[^>]+>','',t)).strip()
def djb2(s):
  h=5381
  for ch in s.encode('utf-16-le')[::2] if False else [ord(c) for c in s]: h=((h*33) ^ ch) & 0xffffffff
  return format(h,'08x')
SAY = [(r"\bBa\b",'Bah'),(r"Ma'at",'Mah-aht'),(r"\bAmmit\b",'Ahmit'),(r'Sopdet','Sop-det'),(r'Akhet','Ah-ket'),(r'Champollion',"Shom-pol-yon"),(r'\bdeben\b','debben'),(r'\bSenu\b','Seh-noo'),(r'\bThoth\b','Toth'),(r'\bAmun\b','Ah-moon'),(r'\bSah\b','Sahh'),(r'\bi-m-n\b','i, m, n'),(r'\bA-V-I\b','A, V, I'),(r'\bAVI\b','Avi'),(r'Avi\b','Ahvee')]
V = {'ba':('bm_fable',1.0,'en-gb'),'narrator':('bf_emma',0.95,'en-gb'),'avi':('am_puck',1.05,'en-us'),'guardian':('am_onyx',0.9,'en-us')}
k = Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin')
man = {}
for it in items:
  who, text = it['who'], norm(it['text'])
  key = djb2(who+'|'+text)
  spoken, voice = text, who
  if who=='ba' and spoken.startswith('Guardian:'): voice='guardian'; spoken=spoken[len('Guardian:'):].strip().strip('"')
  for a,b in SAY: spoken=re.sub(a,b,spoken)
  v,sp,lang = V[voice]
  f = f'{OUT}/{key}.mp3'
  if not os.path.exists(f):
    s, sr = k.create(spoken, voice=v, speed=sp, lang=lang)
    sf.write('/tmp/t.wav', s, sr)
    af = 'asetrate=24000*1.16,aresample=24000,atempo=0.88,' if voice=='avi' else ''
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i','/tmp/t.wav','-af',af+'loudnorm=I=-16:TP=-1.5','-ac','1','-ar','24000','-b:a','40k',f],check=True)
  man[key]=1
json.dump(sorted(man), open(f'{OUT}/index.json','w'))
print(len(man))
