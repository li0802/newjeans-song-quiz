import assert from 'node:assert/strict';
import test from 'node:test';
import {frameLayout, resultLayout,band} from '../mobile/layout.js';
import {resolveSafeRegions,placeCenteredHitbox,centeredBand} from '../mobile/safe-layout.js';

const sizes=[[320,568],[360,640],[360,780],[375,667],[375,812],[390,844],[393,873],[414,896],[428,926],[430,932],[480,900],[768,1024]];
const measured=[];
for(const [w,h] of sizes){
  for(const detail of [false,true]){
    const height=detail?h:h-83;
    const k=Math.min(w/720,height/1560),x=(w-720*k)/2,y=(height-1560*k)/2;
    function rect(l,t,r,b){return {left:(l-x)/k,top:(t-y)/k,right:(r-x)/k,bottom:(b-y)/k}}
    const viewport=rect(0,0,w,height);
    const safe=detail?rect(20,108,w-44,height-30):rect(12,116,w-12,height-93);
    const avoids=detail?[]:[rect(w-61,Math.max(170,height-405),w,height-103)];
    const r=resolveSafeRegions(viewport,{safeArea:safe,avoidAreas:avoids},detail?'detail':'feed');
    const app={safe:r.safe,centeredBand:(a,b)=>centeredBand(a,b,r),placeCenteredHitbox:s=>placeCenteredHitbox({minHeight:88,...s},r)};
    const H=r.safe.bottom-r.safe.top;
    const foot=detail?Math.min(110,H*.09):H>960?108:96;
    const q=frameLayout(app,foot,detail);
    const result=resultLayout(app,detail?frameLayout(app,0,true):{...q,end:q.end-18},detail);
    const primary=detail?[]:[band(app,q.end,foot,430,true)];
    const sets=[[q.album,q.player,...q.choices,...primary],[result.replay,...(detail?[result.review]:[]),...primary]];
    test(w+'x'+h+(detail?' 全屏':' 推荐流')+' · 命中区尺寸、安全边界及重叠检查',()=>{
      for(const boxes of sets)for(let i=0;i<boxes.length;i++){
        const b=boxes[i];
        assert.ok(b.height>=87.99&&b.width>=87.99,'控件太小');
        assert.ok(b.x>=safe.left-.1 && (b.x+b.width)<=safe.right+.1 && b.y>=safe.top-.1 && b.y+b.height<=safe.bottom+.1,'超出安全区');
        for(const a of avoids){
          assert.ok(b.x>=a.right||b.y>=a.bottom||b.x+b.width<=a.left||b.y+b.height<=a.top,'与宿主交叠');
        }
        for(const a of boxes.slice(i+1)){
          assert.ok(b.x+.1>=a.x+a.width||b.y+.1>=a.y+a.height||b.x+b.width<=a.x+.1||b.y+b.height<=a.y+.1,'触控区域交叠');
        }
      }
      assert.ok(result.stats.cy+Math.min(98,result.stats.height)*.5<(detail?result.review.y:result.replay.y),'结算行重叠');
    });
    measured.push({w,h,detail,H,album:q.album.height,minHit:Math.min(...sets.flat().map(t=>t.height))});
  }
}

