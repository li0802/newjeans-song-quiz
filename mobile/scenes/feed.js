import {createRoundUI} from '../round.js';
import {frameLayout, resultLayout, band, hit} from '../layout.js';
import {drawQuestion, drawResult} from '../board.js';
import {button} from '../draw.js';

export function createScene() {
  return createRoundUI({
    layout(app){
      const foot=app.safe.bottom-app.safe.top>960?108:96;
      const layout=frameLayout(app,foot,false);
      layout.entry=band(app,layout.end,foot,430,true);
      if(app.store.quiz.phase==='result'){
        layout.result=resultLayout(app,{...layout,end:layout.end-18},false);
        const back=layout.result.replay;
        layout.result.replay=band(app,back.y,back.height,312,true);
      }
      return layout;
    },
    target(layout,p){
      return hit(layout.entry,p)?'open':'';
    },
    command(id){
      if(id==='open')return 'enter-detail';
    },
    render(ctx,app,b,m){
      const done=app.store.quiz.phase==='result';
      if(done)drawResult(ctx,app,b.result,m,true);
      else drawQuestion(ctx,app,b,m);
      const label=done?'回听本局歌单':'全屏猜歌';
      button(ctx,app,b.entry,label,m.held==='open');
    }
  });
}
