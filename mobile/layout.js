import {clamped} from './draw.js';

// 按每一段的高度独立查询宿主安全宽。两列共用居中矩形，绘制和命中完全一致。
export function band(app,y,h,requested=610,interactive=false) {
  const b=app.centeredBand(y,y+h);
  const width=Math.max(1,Math.min(b.width-14,requested));
  if(interactive){
    const placed=app.placeCenteredHitbox({preferredY:y+h*.5,width,height:h,hardMinWidth:88,avoidGap:10});
    if (!placed.collided) return placed;
  }
  return {x:b.cx-width*.5,y,width,height:h,cx:b.cx,cy:y+h*.5};
}
export function split(row,gap=18) {
  const w=(row.width-gap)*.5;
  return [0,1].map(i=>{const x=row.x+i*(gap+w);
    return { x,y:row.y,width:w,height:row.height,cx:x+w/2,cy:row.cy };
  });
}
export function frameLayout(app,foot,detail) {
  const safe=app.safe;
  const H=safe.bottom-safe.top, start=safe.top+Math.min(20,H*.012);
  const bottom=safe.bottom-(detail?Math.min(65,H*.042):36);
  const end=bottom-foot;
  const space=end-start;
  const gap=clamped(space*.023,13,31);
  const choiceH=clamped((space-3*gap)*.133,88,132);
  const gridEnd=end-gap;
  const gridTop=gridEnd-2*choiceH-15;
  const playerH=clamped(space*.1,88,106);
  const trackY=gridTop-gap*.68-playerH;
  const statusH=clamped(space*.079,48,81);
  const topH=clamped((trackY-start-statusH)*.354,70,188);
  const header=band(app,start,topH,568);
  const hud=band(app,start+topH+6,statusH-6,518);
  const artTop=start+topH+statusH+10;
  const artH=trackY-artTop;
  const album=band(app,artTop,Math.max(88,artH),584,true);
  const player=band(app,trackY,playerH,502,true);
  const group=band(app,gridTop,gridEnd-gridTop,572,true);
  const row= (y)=>({ x:group.x,y,width:group.width,height:choiceH,cx:group.cx,cy:y+choiceH/2 });
  const choices=split(row(gridTop),18).concat(split(row(gridEnd-choiceH),18));
  return {H,start,bottom,end,header,hud,album,player,choices,gridTop,gridEnd};
}
export function hit(b,p) {
  return b && p.x>=b.x && p.y>=b.y && p.x<=b.x+b.width && p.y<=b.y+b.height;
}
export function resultLayout(app,layout,withReview) {
  const {start,end}=layout;
  const h=end-start;
  const header=band(app,start,Math.min(h*.19,178),528);
  const replay=band(app,end-Math.max(90,Math.min(112,h*.137)),Math.max(90,Math.min(112,h*.137)),446,true);
  const space=replay.y-header.y-header.height;
  const reviewH=withReview?clamped(space*.21,105,150):0;
  const area=space-reviewH;
  const sticker=band(app,header.y+header.height+6,area*.415,445);
  const grade=band(app,header.y+header.height+area*.425,area*.115,528);
  const points=band(app,header.y+header.height+area*.54,area*.235,520);
  const stats=band(app,header.y+header.height+area*.775,area*.18,542);
  const review=withReview?band(app,replay.y-reviewH-3,reviewH-14,528,true):null;
  return {header,replay,sticker,grade,points,stats,review};
}

