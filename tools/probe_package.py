"""解包后逐条验证实际交付的音频，不使用工程缓存代替。"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import sys, subprocess, zipfile, hashlib, json, tempfile
root=Path(__file__).resolve().parents[1]
qa=root/'qa'
(qa/'work').mkdir(parents=True,exist_ok=True)
folder=qa/(sys.argv[1] if len(sys.argv)>1 else 'library')
source=folder/'quiz.zip'
entries=json.loads((qa/'clips.json').read_text('utf-8'))

def probe(entry):
    name='assets/clips/'+entry['file']
    data=art.read(name)
    digest=hashlib.sha256(data).hexdigest()
    if digest!=entry['sha256']: raise ValueError('音频指纹不一致 '+name)
    localfile=Path(dst)/entry['file']
    localfile.write_bytes(data)
    stats=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_name,sample_rate,channels,duration:format_tags=title,artist,album','-of','json',str(localfile)]))
    if len(stats['streams'])!=1 or stats.get('format',{}).get('tags'): raise ValueError('含有多余声轨或标签 '+name)
    info=stats['streams'][0]
    if info['codec_name']!='mp3' or info['sample_rate']!='44100' or info['channels']!=2: raise ValueError('格式异常 '+name)
    if abs(float(info['duration'])-entry['seconds'])>.07: raise ValueError('长度异常 '+name)
    return {**info,'seconds':entry['seconds'],'name':name,'sha256':digest}
with tempfile.TemporaryDirectory(dir=qa/'work') as dst,zipfile.ZipFile(source,'r') as art:
    if art.testzip()!=None: raise ValueError('压缩包损坏')
    with ThreadPoolExecutor(5) as pool: tracks=list(pool.map(probe,entries))
if len(set(t['sha256'] for t in tracks))!=len(tracks): raise ValueError('重复片段')
summary=dict(sha256=hashlib.sha256(source.read_bytes()).hexdigest(),count=len(tracks),durations={s:sum(r['seconds']==s for r in tracks) for s in [2,4,6]})
print(summary)
(folder/'audio-probe.json').write_text(json.dumps({**summary,'tracks':tracks},indent=2),encoding='utf8')
