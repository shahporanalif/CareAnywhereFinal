import urllib.request as u,hashlib,concurrent.futures as cf,time,json
from pathlib import Path
root=Path("work/rag")
root.mkdir(exist_ok=True,parents=True)
jobs=[]
for sub,repo,rev,names in [('tri','istiaqfuad/triBne-e5-small','53f0cfdcb02e61fdd581a436450ad5a33564745b',['README.md','config.json','modules.json','1_Pooling/config.json','sentence_bert_config.json','tokenizer_config.json','config_sentence_transformers.json','model.safetensors','tokenizer.json']),('base','Xenova/multilingual-e5-small','761b726dd34fb83930e26aab4e9ac3899aa1fa78',['config.json','tokenizer_config.json','tokenizer.json','onnx/model_quantized.onnx'])]:
 meta=json.load(u.urlopen(f'https://huggingface.co/api/models/{repo}/revision/{rev}?blobs=true',timeout=30))
 for name in names:
    spec=next(x for x in meta['siblings'] if x['rfilename']==name)
    dest=root/sub/name
    dest.parent.mkdir(exist_ok=True,parents=True)
    jobs.append((dest,f'https://huggingface.co/{repo}/resolve/{rev}/{name}?download=true',spec))
def valid(p,s):
 if not p.exists() or p.stat().st_size!=s['size']:return False
 data=p.read_bytes()
 return hashlib.sha256(data).hexdigest()==s['lfs']['sha256'] if 'lfs' in s else hashlib.sha1(b'blob '+str(len(data)).encode()+bytes([0])+data).hexdigest()==s['blobId']
def chunk(args):
 dest,url,n,i=args
 stop=min(i+999999,n-1)
 path=Path(str(dest)+f'.part{i}')
 if path.exists() and path.stat().st_size==stop-i+1:return path
 for retry in range(10):
    try:
        req=u.Request(url,headers={'Range':f'bytes={i}-{stop}'} if n>1000000 else {})
        with u.urlopen(req,timeout=25) as r:
            if n>1000000 and (r.status!=206 or not r.headers['Content-Range'].startswith(f'bytes {i}-')):raise Exception(r.status)
            data=r.read()
            assert len(data)==stop-i+1
            path.write_bytes(data)
            return path
    except Exception as e:
        if retry==3: print(dest,i,e,flush=True)
        time.sleep(min(5,1+retry))
 raise Exception(args)
with cf.ThreadPoolExecutor(14) as pool:
 for dest,url,s in jobs:
    if valid(dest,s):continue
    n=s['size']
    paths=list(pool.map(chunk,[(dest,url,n,i) for i in range(0,n,1000000)]))
    with dest.open('wb') as out:
        for p in paths:out.write(p.read_bytes())
    if not valid(dest,s): raise ValueError(dest)
    print(dest,'verified',flush=True)
    for p in paths:p.unlink()
