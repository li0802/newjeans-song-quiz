import {createRoundUI} from '../round.js';
import {frameLayout,resultLayout,band,hit} from '../layout.js';
import {drawQuestion,drawResult} from '../board.js';
import {ink,white,berry,star,text,rect,circle,line,mark,playIcon} from '../draw.js';
import {titleOf,format2,TOTAL} from '../quiz.js';

function reviewTarget(b,p) {
  if(p.x<b.x+88)return 'previous';
  if(p.x>b.x+b.width-88)return 'next';
  return 'play-clip';
}
function drawReview(ctx,app,b,m) {
  const {quiz:g,player:p}=app.store;
  const item=g.history[m.reviewIndex], mid=b.cy;
  const label='回听 '+format2(m.reviewIndex+1)+' / '+TOTAL;
  rect(ctx,b.x,mid-44,b.width,88,32,'#fff6fc',ink,3);
  for(const dir of [-1,1]){
    const x=b.cx+dir*(b.width/2-41);
    const held=m.held===(dir<0?'previous':'next');
    circle(ctx,x,mid,held?23:27,held?'#ffc0dc':'#efdfff',ink,2.5);
    line(ctx,[x-dir*4,mid-9,x+dir*5,mid,x-dir*4,mid+9],ink,5);
  }
  const w=b.width-176;
  text(ctx,app,p.status==='error'?'播放失败，点此重试':label,b.cx,mid-20,23,berry,w-36);
  if(item.song===21){
    text(ctx,app,'Our Night is more beautiful',b.cx,mid+5,21,ink,w-34);
    text(ctx,app,'than your Day',b.cx,mid+26,21,ink,w-34);
  }else text(ctx,app,titleOf(item.song),b.cx,mid+16,31,ink,w-28);
  const left=b.x+87,right=b.x+b.width-87;
  circle(ctx,left,mid,17,'#ff669f');playIcon(ctx,left,mid,8,white,p.live);
  mark(ctx,right,mid,10,item.hit,item.hit?'#249c77':'#db466b');
}
export function createScene(){
  return createRoundUI({
    enter(app){
      const {quiz:g,player:p}=app.store;
      // 从推荐流点入时开始试听。独立打开详情页时保留点击播放，避免自动播放拦截。
      if(app.store.fromFeed && g.phase==='guess' && p.status==='idle')p.play(g.current);
    },
    layout(app){
      const done=app.store.quiz.phase==='result';
      const foot=done?0:Math.min(110,(app.safe.bottom-app.safe.top)*.09);
      const b=frameLayout(app,foot,true);
      if(done)b.result=resultLayout(app,b,true);
      else b.info=band(app,b.end,foot,520);
      return b;
    },
    target(layout,p,g) {
      if(g.phase!=='result'||!hit(layout.result.review,p))return '';
      return reviewTarget(layout.result.review,p);
    },
    command(id,app,m){
      const {quiz:g,player:p}=app.store;
      if(id==='play-clip'){p.toggle(g.history[m.reviewIndex]);return;}
      if(id==='previous'||id==='next'){
        m.reviewIndex=(m.reviewIndex+(id==='next'?1:-1)+TOTAL)%TOTAL;
        p.play(g.history[m.reviewIndex]);
      }
    },
    render(ctx,app,b,m) {
      const {quiz:g,best}=app.store;
      if(g.phase==='result'){
        drawResult(ctx,app,b.result,m);
        drawReview(ctx,app,b.result.review,m);
      } else {
        drawQuestion(ctx,app,b,m);
        const f=b.info;
        const clue=g.streak>0?(g.phase==='reveal'?'连续答对 '+g.streak+' 题':'本题 '+(100+Math.min(5,g.streak)*10)+' 分'):'连对有加分';
        const value='最高分  '+best;
        star(ctx,f.cx,f.cy,13,'#fff382');
        text(ctx,app,clue,f.cx-f.width*.25,f.cy,29,ink,f.width*.415,white,5);
        text(ctx,app,value,f.cx+f.width*.25,f.cy,29,ink,f.width*.415,white,5);
      }
    }
  });
}
