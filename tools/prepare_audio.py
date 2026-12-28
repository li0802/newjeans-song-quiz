"""按曲目截取三个不同时段。只使用本地音乐包，保留母带。"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import argparse
import os
import subprocess
import array
import json
import math
import shutil
import hashlib

ROOT = Path(__file__).resolve().parents[1]
MOBILE = ROOT / "mobile"
DST = ROOT / "qa" / "work" / "full-clips"
MUSIC_DIR = Path(os.environ.get("NJ_MUSIC_DIR") or ROOT / "music")
# 同一行的两个有人声版本共用歌名。没有混音的曲目选另外三个不重叠的段落。
# 各段起点依次对应 6、4、2 秒。数字前缀是本地专辑目录编号。
TRACKS = [
    ("Cookie", 1, (41.5,23.9,99.8), (10,"Cookie (FRNK Remix)",(57.3,31.0,113.4))),
    ("Ditto", 2, (40.0,77.1,7.1), (10,"Ditto (250 Remix)",(46.3,85.1,16.3))),
    ("Hype Boy", 1, (61.0,20.8,95.4), (10,"Hype Boy (250 Remix)",(72.9,33.6,119.5))),
    ("Super Shy", 6, (13.2,47.5,84.7), (6,"Super Shy",(36.5,67.0,106.2))),
    ("ETA", 6, (52.8,17.4,9.2), (6,"ETA",(27.0,74.0,111.5))),
    ("Attention", 1, (53.5,37.9,12.5), (10,"Attention (250 Remix)",(62.5,24.3,98.4))),
    ("Supernatural", 12, (60.0,25.2,10.0), (12,"Supernatural",(94.0,45.1,118.4))),
    ("How Sweet", 11, (66.0,33.9,11.0), (11,"How Sweet",(100.6,26.4,137.1))),
    ("GODS", 8, (53.6,26.5,91.7), (8,"GODS",(75.4,116.2,35.0))),
    ("New Jeans", 6, (32.8,14.2,64.3), (6,"New Jeans",(48.8,78.4,24.2))),
    ("Bubble Gum", 11, (59.5,37.5,12.9), (11,"Bubble Gum",(91.8,24.1,73.3))),
    ("Hurt", 1, (57.0,27.1,85.7), (10,"Hurt (250 Remix)",(73.5,37.4,102.8))),
    ("OMG", 3, (53.4,31.6,98.5), (10,"OMG (FRNK Remix)",(68.7,37.5,118.7))),
    ("Get Up", 6, (16.3,6.0,26.7), (6,"Get Up",(10.1,22.5,3.8))),
    ("Cool With You", 6, (50.3,13.6,81.2), (6,"Cool With You",(26.8,61.0,103.6))),
    ("ASAP", 6, (34.6,40.7,68.8), (6,"ASAP",(49.7,44.8,107.1))),
    ("Zero", 4, (45.4,19.9,80.1), (4,"Zero (J.I.D Remix)",(61.4,33.0,99.9))),
    ("Right Now", 12, (54.8,18.4,82.0), (12,"Right Now",(35.6,71.5,110.7))),
    ("Be Who You Are (Real Magic)", 5, (59.5,35.6,86.5), (5,"Be Who You Are (Real Magic)",(100.3,70.8,18.7))),
    ("Beautiful Restriction", 7, (73.5,34.2,119.8), (7,"Beautiful Restriction",(98.6,55.0,143.3))),
    ("Our Night is more beautiful than your Day", 9, (63.4,36.2,94.4), (9,"Our Night is more beautiful than your Day",(74,48.0,131.5))),
]
# 另附各张专辑的伴奏，用于多次挑战。猜同一个歌名，不让玩家猜版本。
INSTRUMENTALS = [
    (1,10,"Cookie (FRNK Remix) (Instrumental)",(131.3,39.5,123.1)),
    (2,10,"Ditto (250 Remix) (Instrumental)",(91.5,86.1,129)),
    (3,10,"Hype Boy (250 Remix) (Instrumental)",(48.9,94.5,130.6)),
    (6,10,"Attention (250 Remix) (Instrumental)",(61.6,78.4,19.5)),
    (7,12,"Supernatural (Instrumental)",(78.6,31.6,130.3)),
    (8,11,"How Sweet (Instrumental)",(53.2,73.7,18.1)),
    (11,11,"Bubble Gum (Instrumental)",(70.6,63.2,16.6)),
    (12,10,"Hurt (250 Remix) (Instrumental)",(44.5,86.4,26.3)),
    (13,10,"OMG (FRNK Remix) (Instrumental)",(55.6,44.9,91.7)),
    (18,12,"Right Now (Instrumental)",(65.9,19.4,10)),
    (21,9,"Our Night is more beautiful than your Day (Inst.)",(55.5,26.4,127.7)),
]

def run(*args):
    return subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-nostats", *map(str, args)],
                          check=True, capture_output=True)

def meter(clip):
    log = run("-i", clip, "-af", "loudnorm=I=-15:TP=-1.6:LRA=9:print_format=json",
              "-f", "null", "-").stderr.decode("utf-8", "replace")
    return json.loads(log[log.rindex("{"):log.rindex("}")+1])

def cut(params):
    source, ident, seconds, start, song, kind = params
    name = f"{ident:02d}-{seconds}"
    path = DST / (name + ".mp3")
    read = ["-ss", start, "-t", seconds, "-i", source, "-map", "0:a:0", "-vn"]
    trim = f"atrim=duration={seconds},asetpts=PTS-STARTPTS,afade=t=in:d=0.018,afade=t=out:st={seconds-.12}:d=0.12"
    first = run(*read, "-af", trim+",loudnorm=I=-15:TP=-1.6:LRA=9:print_format=json",
                "-f", "null", "-").stderr.decode("utf-8", "replace")
    observed = json.loads(first[first.rindex("{"):first.rindex("}")+1])
    gain = min(-15 - float(observed["input_i"]), -1.75 - float(observed["input_tp"]))
    if not math.isfinite(gain):
        raise ValueError(f"{name} 静音")
    run("-y", *read, "-af", f"{trim},volume={gain:.3f}dB,aresample=44100",
        "-ac",2, "-ar",44100, "-c:a","libmp3lame","-b:a","112k",
        "-map_metadata","-1","-id3v2_version",0, path)
    pcm = array.array("h",run("-v","error","-i",path,"-ac",1,"-ar",8000,
                              "-f","s16le","pipe:1").stdout)
    if abs(len(pcm)/8000-seconds) > 0.05:
        raise ValueError(f"{name} 时长异常")
    samples=[]
    for i in range(41):
        part = pcm[len(pcm)*i//41:len(pcm)*(i+1)//41]
        samples.append(math.sqrt(sum(v*v for v in part)/len(part)))
    wave = [max(3,round(32*((v/max(samples))**0.72))) for v in samples]
    measure = meter(path)
    report = dict(file=path.name, source=source.name, start=start, seconds=seconds,
                  song=song, take=ident, kind=kind, album=source.parent.name, sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                  samples=len(pcm), bytes=path.stat().st_size,
                  lufs=float(measure["input_i"]), peak_dbtp=float(measure["input_tp"]),
                  first_db=round(20*math.log10(max(1,samples[0])/32768),1),
                  min_db=round(20*math.log10(max(1,min(samples))/32768),1))
    return name,wave,report

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("folder",type=Path,nargs="?", default=MUSIC_DIR)
    args=parser.parse_args()
    if not args.folder.is_dir():
        parser.error("找不到本地母带目录。请将 NJ_MUSIC_DIR 设为专辑目录所在的文件夹。使用已打包的片段试玩时不需要此步骤。")
    files = {(int(p.parent.name.split(".")[0]),p.stem.split(". ",1)[1]):p
             for p in args.folder.rglob("*.flac")}
    names=[s[0] for s in TRACKS]
    takes=[[] for _ in names]
    sources = [(i,a,s,start) for i,(s,a,start,_) in enumerate(TRACKS,1)]
    sources.extend((i,*track[3]) for i,track in enumerate(TRACKS,1))
    sources.extend(INSTRUMENTALS)
    jobs=[]
    intervals={}
    for ident,(song,album,stem,starts) in enumerate(sources,1):
        path=files[(album,stem)]
        kind="伴奏" if ident>len(TRACKS)*2 else "混音" if stem!=names[song-1] else "原版"
        takes[song-1].append(ident)
        for dur,t in zip([6,4,2],starts):
            prev=intervals.setdefault(path,[])
            if any(t<b-.001 and a<t+dur-.001 for a,b in prev): raise ValueError(f"重叠片段 {path.name} {t}")
            prev.append((t,t+dur))
            jobs.append((path,ident,dur,t,song,kind))
    if len(intervals)!=39 or len(jobs)!=159: raise ValueError("曲目表不完整")
    DST.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(5) as executor:
        rows=list(executor.map(cut,jobs))
    data={key:wave for key,wave,_ in rows}
    report=[stats for _,_,stats in rows]
    if len(set(r["sha256"] for r in report))!=len(report): raise ValueError("检测到重复音频")
    clips=MOBILE/"assets"/"clips"
    clips.mkdir(parents=True,exist_ok=True)
    for r in report: shutil.copyfile(DST/r["file"],clips/r["file"])
    (MOBILE/"songs.js").write_text("// 由 tools/prepare_audio.py 导出。每条波形来自解码后的题目音频。\n"
        + "export const names = "+json.dumps(names, ensure_ascii=False)+";\n"
        + "export const takes = "+json.dumps(takes)+";\n"
        + "export const waves = "+json.dumps(data, separators=(",",":"))+";\n",encoding="utf8")
    (ROOT/"qa"/"clips.json").write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding="utf8")
    print(f"{len(rows)} clips, {len(names)} songs, {len(intervals)} recordings / {sum(r['bytes'] for r in report)} bytes")
    for k in ("lufs","peak_dbtp","first_db","min_db"):
        print(k,min(r[k] for r in report),max(r[k] for r in report))
    for r in report:
        if r["min_db"]<-34 or r["peak_dbtp"]>-1 or r["lufs"]<-16: print(r)
if __name__=="__main__": main()
