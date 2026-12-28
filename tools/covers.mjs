// 使用 FLAC 内嵌封面。按实际播放录音匹配，不能只看歌名（Zero 的两个版本封面不同）。
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url));
const input=process.argv[2]||process.env.NJ_MUSIC_DIR||path.join(root,'music');
const mobile=path.join(root,'mobile');
const library=JSON.parse(fs.readFileSync(path.join(root,'qa','clips.json'),'utf8'));
const records=library.filter(r=>r.seconds===6).sort((a,b)=>a.take-b.take);
const cells=[], captions=[], images=new Map(), sources=new Map(), evidence=[];
const edge=320;
for (const {album,source,take,kind} of records) {
  const file=path.join(input,album,source);
  if(!sources.has(file)){
    const pic=execFileSync('ffmpeg',['-nostdin','-v','error','-i',file,'-map','0:v:0','-c:v','copy','-frames:v','1','-f','image2pipe','pipe:1'],{windowsHide:true,maxBuffer:8388608});
    const meta=await sharp(pic).metadata();
    if(meta.width!==meta.height || meta.width<edge) throw Error(file);
    const hash=createHash('sha256').update(pic).digest('hex');
    // NJWMX 人声版的 JPEG 和伴奏版的 PNG 是同一张绿兔子封面，保留无损原图。
    const key=album.startsWith('10.')?'NJWMX':hash;
    if(!images.has(key) || meta.format==='png') images.set(key,pic);
    sources.set(file,{key,hash});
  }
  const {key,hash}=sources.get(file);
  const year=album.match(/\((\d{4})\)$/)[1];
  const cell=[...images.keys()].indexOf(key);
  if (take!==cells.length+1) throw Error('Missing track');
  cells.push(cell);
  captions.push(year+' · '+kind);
  evidence.push({take,album,source,hash,cell});
}
const sprites=await Promise.all([...images.values()].map(async(pic,i)=>({
  input:await sharp(pic).resize(edge,edge).flatten({background:'#000'}).png().toBuffer(),
  left:i%4*edge,top:Math.floor(i/4)*edge
})));
const size=await sharp({create:{width:edge*4,height:edge*Math.ceil(images.size/4),channels:3,background:'#fff'}})
  .composite(sprites).jpeg({quality:89,chromaSubsampling:'4:4:4',mozjpeg:true}).toFile(path.join(mobile,'assets','albums.jpg'));
fs.writeFileSync(path.join(mobile,'covers.js'),'// 由 tools/covers.mjs 按音频编号生成。\nexport const edge = '+edge+';\nexport const cells = '+JSON.stringify(cells)+';\nexport const captions = '+JSON.stringify(captions)+';\n');
fs.writeFileSync(path.join(root,'qa','library','covers.json'),JSON.stringify(evidence,null,2));
console.log(sources.size,'recordings',images.size,'covers',cells.length,'groups',size.size,'bytes');
