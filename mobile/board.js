import {titleOf, TOTAL, format2, clipKey} from './quiz.js';
import {waves} from './songs.js';
import {cells, edge, captions} from './covers.js';
import {ink,white,berry,rose,text,rect,circle,heart,star,glint,mark,line,note,playIcon,back,logo,button,clamped} from './draw.js';

const letters='ABCD';
const colors=['#ff9fc9','#96deff','#ffe684','#b5f3ca'];

function drawHud(c,app,b,g) {
  const y=b.cy,w=b.width,left=b.x,right=b.x+w;
  const small=w<448;
  const w1=small?88:112, w2=small?100:116;
  const size=Math.min(46,b.height*.83);
  rect(c,left,y-size/2,w1,size,size/2,white,ink,3);
  text(c,app,format2(g.index+1)+' / '+TOTAL,left+w1/2,y,28,ink,w1-14);
  rect(c,right-w2,y-size/2,w2,size,size/2,'#fffafb',ink,3);
  star(c,right-w2+18,y-1,17,'#ffdc53',-.14);
  text(c,app,g.score,right-w2/2+13,y,29,ink,w2-41);
  const span=w-w1-w2-24,step=span/TOTAL;
  for(let i=0;i<TOTAL;i++){
    const x=left+w1+12+step*(i+.5);
    const active=i===g.index;
    const fill=g.history[i]?(g.history[i].hit?'#47cb9c':'#ee5684'):(active?'#ff4d95':'#ffffff');
    if(active) heart(c,x,y,step*.52,fill,ink,2.3);
    else circle(c,x,y,step*.31,fill,g.history[i]?ink:'#9b72a2',2.4);
  }
}

function sleeve(c,app) {
  const g=app.store.quiz;
  const cell=cells[g.current.take-1];
  const revealed=g.phase==='reveal' && app.art.albums && Number.isInteger(cell);
  const lift=revealed?Math.sin(Math.PI*Math.min(1,g.elapsed/.32)):0;
  c.save();c.translate(-114,-3-lift*5);c.rotate(-.095+.045*lift);
  rect(c,-113,-141+7,225,282,17,'#9972ac',ink,4);
  rect(c,-113,-141,225,282,17,'#fff',ink,4);
  rect(c,-106,-134,211,268,12,'#e2d7ff','#90729d',1.8);
  if(revealed) {
    // 正方形专辑图完整放进拍立得相框，下面保留年份和版本。下一题仍用原先的封套。
    rect(c,-105,-134,210,268,10,'#fff9fd');
    c.drawImage(app.art.albums,cell%4*edge,Math.floor(cell/4)*edge,edge,edge,-101,-130,202,202);
    rect(c,-101,-130,202,202,2,null,ink,2);
    star(c,-81,102,12,'#ffde53',-.18);
    star(c,81,102,12,'#ff98c7',.18);
    text(c,app,captions[g.current.take-1],0,102,26,ink,136);
  } else {
    if(app.art.sleeve)c.drawImage(app.art.sleeve,0,18,900,1164,-101,-130,201,260);
    else {heart(c,0,0,68,rose);star(c,-7,-10,26);}
    rect(c,-101,-130,201,260,2,null,ink,2);
  }
  line(c,[-108,-99,-108,94],'#d7c5e5',3);
  c.restore();
}

function drawAlbum(c,app,b,m,pressed) {
  const {quiz:g,player:p}=app.store;
  const reveal=g.phase==='reveal';
  const k=Math.max(.18,Math.min(b.width/504,b.height/317))*(pressed?.973:1);
  c.save();c.translate(b.cx,b.cy);c.scale(k,k);
  c.save();c.translate(104,0);c.rotate(m.angle);
  if(app.art.cd)c.drawImage(app.art.cd,-144,-144,288,288);
  else {circle(c,0,0,142,'#cce7ff',ink,5);circle(c,0,0,130,null,white,3);}
  c.restore();
  sleeve(c,app);
  const busy=p.status==='loading';
  const ok=g.last?.hit;
  const fill=reveal?(ok?'#32c69b':'#f14e77'):'#ff579e';
  circle(c,104,5,59,ink,ink,4);
  circle(c,104,0,59,white,ink,4);
  circle(c,104,0,49,fill,ink,3);
  c.beginPath();c.arc(104,0,41,3.72,4.67);c.strokeStyle='#ffffffa0';c.lineWidth=4;c.stroke();
  if(reveal)mark(c,104,0,23,ok,white);
  else if(busy){
    c.beginPath();c.arc(104,0,21,m.angle*5,m.angle*5+4.5);c.strokeStyle=white;c.lineWidth=6;c.stroke();
  } else if(p.status==='ended'||p.status==='error'){
    c.beginPath();c.arc(104,0,20,-1.7,Math.PI*1.1);c.strokeStyle=white;c.lineWidth=7;c.stroke();
    line(c,[75,-13,83,-3,94,-11],white,6);
  } else playIcon(c,104,0,21,white,p.status==='playing');
  if(p.live||p.status==='paused'){
    c.beginPath();c.arc(104,0,129,-Math.PI/2,p.progress*Math.PI*2-Math.PI/2);
    c.strokeStyle='#ed368c';c.lineWidth=7;c.stroke();
  }
  const d=Math.sin(m.angle*2.7);
  note(c,177,-104+6*d,1,-.24,'#ff83bc');
  note(c,46,-115-4*d,.72,.2,'#7ccafe');
  star(c,211,86,27,'#ffea63',.25+d*.09);
  glint(c,229,-46,21+5*d);glint(c,34,82,19-4*d);
  star(c,-219,-111,25,'#ffec78',-.26);
  if(reveal && ok){
    const t=g.elapsed/g.wait;
    c.globalAlpha=1-t;
    for(let i=0;i<10;i++){
      const a=i*Math.PI*.2;
      const x=100+Math.cos(a)*(58+t*110),y=Math.sin(a)*(54+t*94)-t*15;
      star(c,x,y,10*(1-t)+4,colors[i%4],a+t*2);
    }
  }
  c.restore();
}

function drawPlayer(c,app,b) {
  const {quiz:g,player:p}=app.store;
  const q=g.current;
  const x=b.x+6,w=b.width-12,y=b.cy,h=Math.min(70,b.height-15);
  const revealed=g.phase==='reveal';
  if(revealed){
    const last=g.last;
    const label=last.hit?(g.streak>1?g.streak+' 连对  +'+last.points:'答对啦  +'+last.points):'答案是 '+titleOf(q.song);
    rect(c,x,y-h/2,w,h,h*.5,last.hit?'#c8ffdd':'#fff3fa',ink,3);
    if(last.hit){star(c,x+35,y,17);star(c,x+w-35,y,17);}
    if (q.song===21) {
      const col=last.hit?'#136751':'#ac235e', sw=w-(last.hit?104:28);
      text(c,app,'Our Night is more beautiful',b.cx,y-h*.212,Math.min(h*.4,26),col,sw);
      text(c,app,'than your Day  '+(last.hit?'+'+last.points:''),b.cx,y+h*.196,Math.min(h*.4,26),col,sw);
    } else text(c,app,label,b.cx,y,34,last.hit?'#136751':'#ac235e',w-(last.hit?116:38));
    return;
  }
  const live=p.status==='playing';
  const s=p.status==='error'?'点此重试':p.status==='loading'?'准备中':live?'播放中':p.status==='paused'?'继续听':p.status==='ended'?'再听一次':'点唱片试听';
  rect(c,x,y-h/2,w,h,h/2,'#fff9fd',ink,3.2);
  const r=18,xx=x+32;
  circle(c,xx,y,r,'#ff64a7');
  playIcon(c,xx,y,8.5,white,live);
  const tw=Math.min(154,w*.365);
  text(c,app,s,x+57+tw/2,y,29,ink,tw);
  const data=waves[clipKey(q)];
  const l=x+tw+71, ww=w-tw-148;
  const bars=ww>166?33:25;
  const inc=ww/bars;
  for(let i=0;i<bars;i++){
    const height=(data[Math.round(i*40/(bars-1))]||9)*1.03;
    const t=(i+.5)/bars;
    const color=live||p.status==='paused'?(t<p.progress?'#e93387':'#b8acd6'):(i%7<4?'#e769ab':'#927bcf');
    rect(c,l+inc*i,y-height/2,Math.max(2.5,inc*.62),height,2.4,color);
  }
  text(c,app, (live||p.status==='paused'?Math.max(0,Math.ceil(q.seconds-p.position)):q.seconds)+' 秒',x+w-42,y,28,berry,57);
}

function drawChoice(c,app,b,index,m) {
  const g=app.store.quiz, song=g.current.choices[index];
  const pressed=m.held==='choice'+index;
  const reveal=g.phase==='reveal';
  const win=reveal&&song===g.current.song, wrong=reveal&&!win&&g.last.pick===song;
  const accent=win?'#64e5b0':wrong?'#ff7993':colors[index];
  const fill=win?'#c2ffdd':wrong?'#ffd2df':pressed?'#fff1ff':'#fffdfc';
  const x=b.x+3, y=b.y+(pressed?9:3);
  const w=b.width-6,h=b.height-13, r=clamped(h*.32,18,32);
  rect(c,x,y+(pressed?2:7),w,h,r,win?'#30b99c':wrong?'#dd5b77':'#d4ace9',ink,3.5);
  rect(c,x,y,w,h,r,fill,ink,3.5);
  rect(c,x+6,y+6,w-12,h-12,r-5,null,win?'#8be7b3':wrong?'#f99ab2':'#f0e1f1',2);
  const tagX=x+22,tagY=y+17;
  circle(c,tagX,tagY,18,accent,ink,3);
  if (win||wrong) mark(c,tagX,tagY,9,win);
  else text(c,app,letters[index],tagX,tagY-1,22,ink,25);
  const label=song===21?'Our Night':titleOf(song);
  const parts=song===19?['Be Who You Are','(Real Magic)']:song===20?['Beautiful','Restriction']:
    label==='Cool With You'&&w<243?['Cool','With You']:null;
  const size=Math.min(38,Math.max(32,w*.155));
  const color=win?'#085e4a':wrong?'#a52656':ink;
  if(parts){
    const lineSize=Math.min(31,h*.35);
    text(c,app,parts[0],b.cx+12,y+h*.322,lineSize,color,w-66);
    text(c,app,parts[1],b.cx,y+h*.712,lineSize,color,w-24);
  } else text(c,app,label,b.cx,y+h*.575,size,color,w-26);
}
export function drawQuestion(c,app,layout,m) {
  back(c,app);
  const g=app.store.quiz;
  logo(c,app,layout.header);
  drawHud(c,app,layout.hud,g);
  drawAlbum(c,app,layout.album,m,m.held==='listen');
  drawPlayer(c,app,layout.player);
  for(let i=0;i<4;i++) drawChoice(c,app,layout.choices[i],i,m);
}

export function drawResult(c,app,b,m,secondary=false) {
  back(c,app);logo(c,app,b.header);
  const g=app.store.quiz, k=Math.min(b.sticker.width/315,b.sticker.height/245);
  c.save();c.translate(b.sticker.cx,b.sticker.cy);c.scale(k,k);
  c.rotate(-.053);
  rect(c,-136,-109+6,272,218,17,'#ae82d1',ink,4);
  rect(c,-136,-109,272,218,17,white,ink,4);
  c.save();
  if(app.art.love)c.drawImage(app.art.love,0,60,828,652,-127,-100,254,200);
  else if(app.art.sleeve)c.drawImage(app.art.sleeve,0,230,900,709,-127,-100,254,200);
  c.restore();
  star(c,-135,-78,27);heart(c,133,64,26,'#ff94c1');
  glint(c,-170,28,17);glint(c,178,-44,21);
  c.restore();
  const grade=g.correct===TOTAL?'全对！满分耳朵':g.correct>=8?'听歌达人':g.correct>=5?'旋律收藏家':'再听一遍就会啦';
  text(c,app,grade,b.grade.cx,b.grade.cy,clamped(b.grade.height*.76,29,48),ink,b.grade.width-12,white,9);
  const size=clamped(b.points.height*.89,50,110);
  text(c,app,g.score+' 分',b.points.cx,b.points.cy,size,berry,b.points.width-40,white,12);
  const s=b.stats;
  const label=g.newBest&&g.score>=app.store.best?'新纪录':'最高分';
  const rows=[['答对',g.correct+' / '+TOTAL],['最长连对',g.longest],[label,app.store.best]];
  const sh=Math.min(98,s.height);
  rect(c,s.x,s.cy-sh/2,s.width,sh,24,'#fff9fc',ink,3);
  rows.forEach(([k,v],i)=>{
    const x=s.x+s.width*(i+.5)/3;
    if(i>0)line(c,[s.x+s.width*i/3,s.cy-sh*.26,s.x+s.width*i/3,s.cy+sh*.26],'#dfc7e4',2.5);
    text(c,app,k,x,s.cy-sh*.21,Math.min(28,sh*.33),'#795785',s.width/3-10);
    text(c,app,v,x,s.cy+sh*.2,Math.min(35,sh*.4),ink,s.width/3-8);
  });
  button(c,app,b.replay,'再来一局',m.held==='again',secondary);
}
