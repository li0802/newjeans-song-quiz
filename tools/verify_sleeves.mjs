// 比对模拟器实际触摸截图、媒体日志和 ZIP 对应专辑图。不读取或修改游戏运行时状态。
import sharp from 'sharp';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {cells,edge} from '../mobile/covers.js';

const root='qa/library/sleeves/';
const files=fs.readdirSync(root);
const log=fs.readFileSync(root+'console.jsonl','utf8');
const audio=[...log.matchAll(/audio\.src .*?clips\/(\d{2})-(\d)\.mp3/g)].map(m=>Number(m[1]));
assert.equal(audio.length,12);
const atlas=await sharp('mobile/assets/albums.jpg').removeAlpha().raw().toBuffer();
const region=async (dpr,id)=>{
  const key='dpr-'+dpr+'-action-'+String(id).padStart(2,'0')+'-';
  const file=files.find(f=>f.startsWith(key));
  return sharp(root+file).extract({left:405*dpr,top:54*dpr,width:390*dpr,height:761*dpr}).resize(390,761).removeAlpha().raw().toBuffer();
};
function compare(pic,id) {
  const total=[0,0,0];
  const x0=(id%4)*edge,y0=Math.floor(id/4)*edge;
  for (let u=-35;u<=35;u+=10)for(let v=-35;v<=35;v+=10){
    const x=Math.round(137+.996*u+.088*v),y=Math.round(313+.996*v-.088*u);
    for(let ch=0;ch<3;ch++){
      let a=0,b=0;
      for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
        a+=pic[((y+i)*390+x+j)*3+ch];
        const tx=x0+Math.round((u+j+49)*edge/98);
        const ty=y0+Math.round((v+i+49)*edge/98);
        b+=atlas[(ty*edge*4+tx)*3+ch];
      }
      total[ch]+=Math.abs(a-b)/(81*64);
    }
  }
  return total.reduce((sum,v)=>sum+v,0)/3;
}
const evidence=[];
for(let dpi=1;dpi<=2;dpi++){
  const first=await region(dpi,1);
  for(let n=0;n<5;n++){
    const take=audio[(dpi-1)*6+n];
    const revealed=await region(dpi,n*2+2),next=await region(dpi,n*2+3);
    const photo=[...new Set(cells)].map(cell=>({cell,delta:compare(revealed,cell)})).sort((a,b)=>a.delta-b.delta);
    let diff=0;
    for(let y=277;y<376;y++)for(let x=99;x<176;x++)for(let ch=0;ch<3;ch++){
      const p=(y*390+x)*3+ch;
      diff+=Math.abs(first[p]-next[p]);
    }
    const resetError=diff/(99*77*3);
    const check={dpi,question:n+1,take,want:cells[take-1],observed:photo[0].cell,error:Math.round(photo[0].delta),resetError};
    console.log(check.dpi,check.question,check.take,check.want,check.observed,check.error,check.resetError.toFixed(3));
    evidence.push(check);
  }
}
assert.ok(evidence.every(v=>v.want===v.observed && v.resetError<2));
fs.writeFileSync('qa/library/sleeves-confirmed.json',JSON.stringify(evidence,null,2));
