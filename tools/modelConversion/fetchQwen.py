from pathlib import Path
import concurrent.futures, urllib.request, hashlib, time
root=Path(__file__).resolve().parent/'work/qwen'
root.mkdir(parents=True,exist_ok=True)
url='https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/91cad51170dc346986eccefdc2dd33a9da36ead9/qwen2.5-1.5b-instruct-q4_k_m.gguf?download=true'
size=1117320736
sha='6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e'
target=root/'qwen.gguf'
def digest(file):
    with file.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
if target.exists() and digest(target)==sha:quit()
def get(start):
    stop=min(start+999999,size-1)
    file=root/str(start)
    if file.exists() and file.stat().st_size==stop-start+1:return file
    for i in range(9):
        try:
            req=urllib.request.Request(url,headers={'Range':f'bytes={start}-{stop}'})
            with urllib.request.urlopen(req,timeout=50) as r:
                if r.status!=206 or not r.headers.get('Content-Range','').startswith(f'bytes {start}-'):raise ValueError(str(r.status))
                data=r.read()
                if len(data)!=stop-start+1:raise ValueError('short')
                file.write_bytes(data)
                if start%50000000==0:print(start,flush=True)
                return file
        except Exception as e:
            if i==1: print(start,str(e)[:60],flush=True)
            time.sleep(i+1)
    raise RuntimeError(start)
with concurrent.futures.ThreadPoolExecutor(16) as pool:
    files=list(pool.map(get,range(0,size,1000000)))
tmp=root/'qwen.part'
with tmp.open('wb') as out:
    for f in files:out.write(f.read_bytes())
if digest(tmp)!=sha: raise ValueError('invalid Qwen')
tmp.replace(target)
print('Qwen verified',flush=True)
for file in files:file.unlink()
