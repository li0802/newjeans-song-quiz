// 720 宽设计稿。所有字号由可用宽度等比缩放。
export const ink='#39224f', white='#fff', berry='#c32774', rose='#ff629d';
export function clamped(a,l,h){ return Math.max(l,Math.min(a,h)); }
export function rect(ctx,x,y,w,h,r,fill,stroke,width=3) {
  const d=Math.min(w/2,h/2,r);
  ctx.beginPath();
  ctx.moveTo(x+d,y);ctx.lineTo(x+w-d,y);
  ctx.quadraticCurveTo(x+w,y,x+w,y+d);ctx.lineTo(x+w,y+h-d);
  ctx.quadraticCurveTo(x+w,y+h,x+w-d,y+h);ctx.lineTo(x+d,y+h);
  ctx.quadraticCurveTo(x,y+h,x,y+h-d);ctx.lineTo(x,y+d);
  ctx.quadraticCurveTo(x,y,x+d,y);ctx.closePath();
  if(fill){ ctx.fillStyle=fill; ctx.fill(); }
  if(stroke){ ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(); }
}
export function circle(ctx,x,y,r,fill,stroke,width=3) {
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();}
}
export function line(ctx,points,stroke,width) {
  ctx.strokeStyle=stroke;ctx.lineWidth=width;
  ctx.beginPath();ctx.moveTo(points[0],points[1]);
  for(let j=2;j<points.length;j+=2)ctx.lineTo(points[j],points[j+1]);
  ctx.stroke();
}
export function text(ctx,app,s,x,y,size,color,max=700,stroke=null,lw=5) {
  const label=String(s);
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.font=size+'px '+app.font;
  const w=ctx.measureText(label).width;
  if(w>max) ctx.font=(Math.floor(10*size*max/w)/10)+'px '+app.font;
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.strokeText(label,x,y);}
  ctx.fillStyle=color;ctx.fillText(label,x,y);
}
export function star(ctx,x,y,r,fill='#ffdf58',theta=0,border=ink) {
  ctx.beginPath();
  for(let i=0;i<10;i++){
    const d=r*(i%2?.57:1),a=i*Math.PI/5-1.57+theta;
    const u=x+d*Math.cos(a),v=y+d*Math.sin(a);
    if(i===0)ctx.moveTo(u,v);else ctx.lineTo(u,v);
  }
  ctx.closePath();ctx.strokeStyle=white;ctx.lineWidth=r*.39;ctx.stroke();
  ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=border;ctx.lineWidth=r*.14;ctx.stroke();
}
export function glint(ctx,x,y,r,fill=white) {
  ctx.fillStyle=fill;
  ctx.beginPath();ctx.moveTo(x,y-r);
  ctx.quadraticCurveTo(x+r*.1,y-r*.08,x+r*.76,y);
  ctx.quadraticCurveTo(x+r*.1,y+r*.08,x,y+r);
  ctx.quadraticCurveTo(x-r*.1,y+r*.08,x-r*.76,y);
  ctx.quadraticCurveTo(x-r*.1,y-r*.08,x,y-r);ctx.fill();
}
export function heart(ctx,x,y,r,fill,stroke=ink,sw=2.8) {
  ctx.beginPath();ctx.moveTo(x,y+r*.93);
  ctx.bezierCurveTo(x-1.9*r,y-r*.28,x-.66*r,y-1.46*r,x,y-r*.6);
  ctx.bezierCurveTo(x+.66*r,y-1.46*r,x+1.9*r,y-r*.28,x,y+r*.93);
  ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=sw;ctx.strokeStyle=stroke;ctx.stroke();
}
export function mark(ctx,x,y,r,ok,col=ink) {
  if(ok)line(ctx,[x-r,y-.06*r,x-.32*r,y+r*.65,x+r,y-r*.72],col,.44*r);
  else {line(ctx,[x-r*.72,y-r*.72,x+r*.72,y+r*.72],col,r*.47);
        line(ctx,[x+r*.72,y-r*.72,x-r*.72,y+r*.72],col,r*.47);}
}
export function playIcon(ctx,x,y,r,c=white,paused=false) {
  if(paused){
    rect(ctx,x-r*.74,y-r,r*.51,2*r,r*.17,c);
    rect(ctx,x+r*.23,y-r,r*.51,2*r,r*.17,c);
  } else {
    ctx.beginPath();ctx.moveTo(x-r*.63,y-r*.93);
    ctx.lineTo(x+r*.96,y);ctx.lineTo(x-r*.63,y+r*.93);
    ctx.closePath();ctx.lineWidth=.28*r;ctx.strokeStyle=c;ctx.stroke();ctx.fillStyle=c;ctx.fill();
  }
}
export function note(ctx,x,y,zoom,a,color) {
  ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(zoom,zoom);
  for(const [c,w] of [[white,10],[ink,5],[color,0]]) {
    line(ctx,[0,1,0,-31,18,-25],c,w+7);
    ctx.save();ctx.translate(-6,4);ctx.rotate(-.4);ctx.scale(1.29,.89);
    circle(ctx,0,0,9,c,w?c:null,w);ctx.restore();
  }
  ctx.restore();
}
export function back(ctx,app) {
  const {canvas,art}=app;
  ctx.setTransform(1,0,0,1,0,0);
  if(art.paper)ctx.drawImage(art.paper,0,0,canvas.width,canvas.height);
  else {ctx.fillStyle='#ffdfef';ctx.fillRect(0,0,canvas.width,canvas.height);}
  app.applyDesignTransform(ctx);ctx.lineCap='round';ctx.lineJoin='round';
}
export function logo(ctx,app,b) {
  const width=Math.min(b.width,b.height*3);
  if(app.art.logo)ctx.drawImage(app.art.logo,b.cx-width/2,b.cy-width/6,width,width/3);
  else text(ctx,app,'NewJeans 听歌猜歌',b.cx,b.cy,55,berry,b.width,white,9);
}
export function button(ctx,app,b,label,pressed,small=false) {
  const x=b.x+3,y=b.y+(pressed?7:2),w=b.width-6,h=b.height-12;
  const r=h/2;
  rect(ctx,x,y+(pressed?2:7),w,h,r,small?'#cb9bdc':'#a5276b',ink,4);
  rect(ctx,x,y,w,h,r,small?'#fff7fc':'#ff609f',ink,4);
  rect(ctx,x+5,y+5,w-10,h-10,r-5,null,small?'#ebcfef':'#ffbddd',3);
  line(ctx,[x+r*.68,y+12,x+r*1.25,y+12],white,4);
  const mid=y+h/2;
  if(!small){
    glint(ctx,x+37,mid+3,16);
    glint(ctx,x+54,mid-10,7);
    line(ctx,[x+w-47,mid-11,x+w-36,mid,x+w-47,mid+11],white,6);
    line(ctx,[x+w-34,mid-11,x+w-23,mid,x+w-34,mid+11],white,6);
  }
  text(ctx,app,label,x+w/2,mid-1,small?36:40,small?ink:white,w-(small?35:120),small?null:'#bf356f',small?0:4);
}
