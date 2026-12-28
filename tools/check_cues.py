"""复查偏轻或起音太弱的片段，在附近寻找干净的切入点，保持同一音轨的所有切片互不重叠。"""
from prepare_audio import run, cut, ROOT, MUSIC_DIR, DST
from concurrent.futures import ThreadPoolExecutor
import json
import numpy as np

catalog=json.loads((ROOT/'qa'/'clips.json').read_text('utf-8'))
src=MUSIC_DIR
DST.mkdir(parents=True, exist_ok=True)
def clean(r):
    return r['lufs']>=-16 and r['lufs']<=-14 and r['peak_dbtp']<-1 and r['first_db']>=-27 and r['min_db']>=-34
def refine(k):
    tracks=[r for r in catalog if (r['album'],r['source'])==k]
    changes={}
    if all(clean(r) for r in tracks): return changes
    p=src/k[0]/k[1]
    raw=run('-loglevel','error','-i',p,'-map','0:a:0','-ar','16000','-ac',2,'-f','f32le','pipe:1').stdout
    x=np.frombuffer(raw,dtype='<f4').reshape(-1,2)
    window=800
    x=x[:len(x)//window*window].reshape(-1,window,2)
    energy=np.mean((x.mean(axis=2))**2,axis=1)
    peaks=(np.max(np.abs(x),axis=(1,2)))**2
    for r in tracks:
        if clean(r): continue
        length=r['seconds']; n=length*20
        others=[(o['start'],o['start']+o['seconds']) for o in tracks if o!=r]
        candidates=[]
        for i in range(20,len(x)-n-40,2):
            t=i/20
            if any(t<b+.05 and a<t+length+.05 for a,b in others): continue
            env=energy[i:i+n]; avg=env.mean()+1e-12
            low=10*np.log10((env.min()+1e-12)/avg)
            initial=10*np.log10((env[:2].mean()+1e-12)/avg)
            peak=10*np.log10((peaks[i:i+n].max()+1e-12)/avg)
            vol=10*np.log10(avg)
            score=abs(t-r['start'])*.27+max(0,-vol-18)*1.8+max(0,peak-14)*4+max(0,-low-10)*2+max(0,-initial-1.6)*3
            candidates.append((score,t))
        for score,t in sorted(candidates)[:20]:
            _,_,row=cut((p,r['take'],length,t,r['song'],r['kind']))
            if clean(row):
                changes[r['file']]=t
                r.update(row)
                break
        else: print('No candidate',r['file'])
    return changes
files=list(dict.fromkeys((r['album'],r['source']) for r in catalog))
changes={}
with ThreadPoolExecutor(4) as pool:
    for rows in pool.map(refine,files): changes.update(rows)
print(len(changes),changes)
(ROOT/'qa'/'library'/'cue-adjustments.json').write_text(json.dumps(changes,indent=2),encoding='utf8')
