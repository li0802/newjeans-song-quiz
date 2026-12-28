import {hit} from './layout.js';

// 只在按下、抬起均命中同一个目标时执行一次动作。滑动、长按均交还宿主。
export function createRoundUI(options) {
  let app=null, layout=null, pressed=null;
  const view={ held:'', angle:0, reviewIndex:0 };
  function place(){
    layout=app?.box ? options.layout(app) : null;
  }
  function clear(){
    pressed=null;view.held='';
  }
  function lookup(p) {
    if(!layout||!app.isPointInteractive(p))return '';
    const g=app.store.quiz;
    const extra=options.target(layout,p,g);
    if(extra)return extra;
    if(g.phase==='result') return hit(layout.result.replay,p)?'again':'';
    if(g.phase==='reveal')return '';
    if(hit(layout.album,p)||hit(layout.player,p))return 'listen';
    const n=layout.choices.findIndex(b=>hit(b,p));
    return n<0?'':'choice'+n;
  }
  function action(id) {
    const {quiz:g,player:p}=app.store;
    if(id==='again'){
      p.reset();g.reset();view.reviewIndex=0;view.angle=0;
      place();p.play(g.current);return;
    }
    if(id==='listen'){
      p.toggle(g.current);return;
    }
    if(id.startsWith('choice')){
      if(g.phase!=='guess')return;
      if (!p.heard) {
        if(!p.live)p.play(g.current);
        return;
      }
      if(g.choose(Number(id.slice(6)))){
        p.reset();
        if(g.last.hit)app.vibrate();
        app.store.answered();
      }
      return;
    }
    return options.command(id,app,view);
  }
  return {
    mount(host) {
      app=host;clear();place();
      view.reviewIndex=0;
      options.enter?.(app,view);
    },
    unmount() {
      clear();
      if(app.store.quiz.phase==='result') app.store.player.reset();
      app=null;layout=null;
    },
    onLayout() {clear();place();},
    cancelPress:clear,
    update(dt) {
      const {quiz:g,player:p}=app.store;
      p.tick(dt);
      if(p.live)view.angle=(view.angle+dt*1.48)%(Math.PI*2);
      const change=g.step(dt);
      if(change){
        clear();place();
        if(change==='guess')p.play(g.current);
        else view.reviewIndex=0;
      }
      return p.live||g.phase==='reveal';
    },
    onPointer(type,p,e) {
      if(!app||!layout)return;
      const now=Number.isFinite(e.timeStamp)?e.timeStamp:performance.now();
      if(type==='pointerdown'){
        if(pressed && now-pressed.time<700)return;
        clear();
        const id=lookup(p);
        if(!id)return;
        pressed={id, x:e.clientX,y:e.clientY,time:now,pointer:e.pointerId};
        view.held=id;
        return;
      }
      if(!pressed||pressed.pointer!==e.pointerId)return;
      if(type==='pointercancel'||Math.hypot(pressed.x-e.clientX,pressed.y-e.clientY)>18||now-pressed.time>680) {
        clear();app.invalidate();return;
      }
      if(type!=='pointerup')return;
      const first=pressed.id;
      clear();
      if(lookup(p)===first)return action(first);
    },
    render(ctx) {
      if(app&&layout)options.render(ctx,app,layout,view);
    }
  };
}
