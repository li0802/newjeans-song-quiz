// 运行 npm run art，以游戏同款矢量组件输出唱片、纸张和封面版式。
import sharp from 'sharp';
import {readFile} from 'node:fs/promises';

const image = (width,height,body) => Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'">'+body+'</svg>');
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const png = {palette:true,colors:256,effort:9,dither:.28};

await sharp('design/title-original.png').resize({width:820}).png(png).toFile('mobile/assets/logo.png');

function buildDisc() {
  const xy = (t,r) => [300+Math.cos(t)*r,300+Math.sin(t)*r].map(v=>v.toFixed(2)).join(',');
  const palette = [
    [143,157,233],[224,252,254],[164,234,249],[183,194,249],
    [250,206,241],[255,229,206],[255,255,207],[181,255,229],
    [177,203,253],[236,224,255],[255,251,255],[230,224,253],
    [167,155,238],[203,210,252],[229,246,251],[237,232,255]
  ];
  const ring=(r,color,sw,alpha=1) => '<circle fill="none" cx="300" cy="300" r="'+r+'" stroke="'+color+'" stroke-width="'+sw+'" opacity="'+alpha+'"/>';
  const circle=(r,c) => '<circle cx="300" cy="300" r="'+r+'" fill="'+c+'"/>';
  const bands=repeat(720,i=>{
    const n=(i/360*palette.length+.3)%palette.length;
    const p=Math.floor(n);
    const rgb=palette[p].map((v,j)=>Math.round(v+(palette[(p+1)%palette.length][j]-v)*(n-p)));
    const a=i*Math.PI/360;
    return '<path fill="rgb('+rgb+')" d="M300 300 L'+xy(a,283)+' L'+xy(a+.014,283)+'Z"/>';
  });
  const grooves=repeat(40,i=>ring(114+i*4.15,i%2?'#7761b5':'#fff',i%4===0?1.7:.8,i%2?.14:.47));
  return image(600,600,
    circle(299,'#fff')+circle(293,'#463466')+circle(286,'#c9b4fa')+bands+grooves+
    ring(282,'#fff',5)+ring(275,'#745898',1.8)+ring(265,'#fff',2)+ring(131,'white',2)+
    '<g transform="rotate(22 300 300)">'+
      '<path fill="#fff" opacity=".42" d="M70 150 Q93 114 124 92 L459 508 Q437 534 418 542Z"/>'+
      '<path fill="white" opacity=".56" d="M134 79 L149 69 L487 492 L467 502Z"/>'+
      '<path fill="#fff" opacity=".30" d="M552 204 Q565 228 569 257 L70 445 Q58 422 47 397Z"/>'+
    '</g>'+circle(125,'#fff')+circle(119,'#483765')+circle(113,'#feb7db')+ring(105,'#fff',2)+
    repeat(20,i=>'<circle fill="#fff" cx="300" cy="201" r="3.2" transform="rotate('+18*i+' 300 300)"/>')+
    circle(89,'#f3ecfa')+circle(83,'#5c497f')+circle(75,'#fff'));
}
await sharp(buildDisc()).png(png).toFile('mobile/assets/cd.png');

const spark = (x,y,s,c='#fff')=>'<path fill="'+c+'" transform="translate('+x+' '+y+') scale('+s+')" d="M0 -31 Q2 -3 24 0 Q2 3 0 31 Q-2 3 -24 0 Q-2 -3 0 -31Z"/>';
const pointStar=(x,y,s,a,c='#ffdf66')=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')" stroke-linejoin="round"><path stroke="white" stroke-width="11" d="M0 -28L9 -10L29 -8L14 7L18 26L0 17L-18 26L-14 7L-29 -8L-9 -10Z"/><path stroke="#523766" stroke-width="3" fill="'+c+'" d="M0 -28L9 -10L29 -8L14 7L18 26L0 17L-18 26L-14 7L-29 -8L-9 -10Z"/><path fill="#fff" d="M0 -21L3 -11L-11 -6L-5 -9Z"/></g>';
function heart(x,y,s,angle,c,stroke,sw){
 return '<path d="M0 -104 C-99 -246 -312 -183 -286 -10 C-271 81 -107 171 0 251 C107 171 271 81 286 -10 C312 -183 99 -246 0 -104Z" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+sw+'" transform="translate('+x+' '+y+') rotate('+angle+') scale('+s+')" />';
}
function paper(w,h) {
 let svg='<defs><linearGradient id="paper" x1="0" x2="0.12" y1="0" y2="1"><stop stop-color="#84b6f0"/><stop offset=".19" stop-color="#b2e8ff"/><stop offset=".36" stop-color="#e4d9ff"/><stop offset=".58" stop-color="#ffdaef"/><stop offset=".84" stop-color="#ffaacc"/><stop offset="1" stop-color="#ef7fbb"/></linearGradient>'+
 '<pattern id="polka" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="2.5" fill="#ffffff" opacity=".46"/><circle cx="23" cy="23" r="2.5" fill="#ffffff" opacity=".46"/></pattern>'+
 '<pattern id="squares" width="64" height="64" patternUnits="userSpaceOnUse" patternTransform="rotate(-10)"><path fill="none" stroke="white" opacity=".27" stroke-width="2" d="M0 65V0H65"/></pattern></defs>';
 svg+='<rect width="100%" height="100%" fill="url(#paper)"/>';
 svg+='<g transform="translate('+w/2+' '+h*.365+') scale('+w/720+')">';
 for (const [i,c] of ['#ffffff50','#f9c7e5','#ffeffb','#fbb2d7','#ffe1f2','#ffeec1','#fff9df','#b6e8fc','#a2cdfd','#dcc5ff'].entries()){
   svg+=heart(0,0,1.73-.155*i,0,c,i%2?'#ffffff':'none',2.5);
 }
 svg+='</g><rect width="100%" height="100%" fill="url(#squares)"/><rect width="100%" height="100%" fill="url(#polka)"/>';
 svg+='<g transform="scale('+w/720+' '+h/1560+')">';
 const specs=[[50,200,.5],[669,258,.63],[107,388,.86],[651,483,1.0],[37,645,1.1],[66,811,.55],[641,844,.62],[190,1133,.7],[638,1276,1.23],[38,1072,.93],[221,1382,.6],[445,1429,1.06],[590,1524,.75],[473,81,.8],[242,69,.7],[506,1009,.6]];
 for (const p of specs) svg+=spark(...p);
 svg+=pointStar(52,328,.76,-15)+pointStar(662,359,.62,14)+pointStar(47,742,.66,-7)+pointStar(663,934,.52,17)+pointStar(106,1247,.82,-13)+pointStar(533,1375,.64,10);
 svg+='<g opacity=".38">'+heart(623,1100,.17,18,'#ffffff','white',11)+heart(60,973,.125,-22,'#fff','white',11)+heart(90,540,.17,-10,'#fff','white',11)+heart(630,153,.15,21,'#fff','white',11)+'</g>';
 svg+='</g>';
 return svg;
}
await sharp(image(900,1950,paper(900,1950))).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toFile('mobile/assets/paper.jpg');


// 9:16 封面。原始五人图完整置入相框，关键标题和人物落在居中 3:4 展示区域内。
const coverFile='release/NewJeans-cover.png';
// 可选地提供拍立得原图。普通构建复用仓库里的发布封面。
if (process.argv[2]) {
  const src=await readFile(process.argv[2]);
  const photo=await sharp(src).resize(744).png().toBuffer();
  const frame='<rect x="141" y="276" width="798" height="1206" rx="53" fill="#9e528e" stroke="#452751" stroke-width="8"/>'+
    '<rect x="141" y="259" width="798" height="1206" rx="53" fill="#fffdfd" stroke="#452751" stroke-width="8"/>'+
    '<rect x="161" y="278" width="758" height="1173" rx="14" fill="#fff0fa" stroke="#67517d" stroke-width="4"/>';
  const leftNote='<g transform="translate(125 1136) rotate(-13)"><path d="M0 0V-91l54 20" fill="none" stroke="#442a57" stroke-width="31" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-23" cy="0" rx="39" ry="32" fill="#442a57"/><path d="M0 0V-91l54 20" fill="none" stroke="#ff91ca" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-23" cy="0" rx="32" ry="25" fill="#ff91ca"/></g>';
  const coverDeco=pointStar(156,342,2.25,-18)+pointStar(942,500,1.35,18)+pointStar(942,1270,2.18,-9)+leftNote+
    heart(910,329,.24,16,'#ff99ca','#43224d',27)+heart(128,681,.15,-20,'#ff91b6','#452751',38)+spark(115,471,1.33)+spark(970,593,1.6)+spark(931,902,2.6)+spark(105,1327,1.9)+spark(132,825,1.6);
  const plate='<g transform="translate(540 1562)" stroke="#452751" stroke-width="8">'+
    '<rect x="-287" y="-48" width="574" height="137" rx="68.5" fill="#b52f79"/>'+
    '<rect x="-287" y="-66" width="574" height="137" rx="68.5" fill="#ff619e"/>'+
    '<rect x="-275" y="-54" width="550" height="113" rx="57" fill="none" stroke="#ffbddd" stroke-width="5"/>'+
    '<text x="4" y="32" fill="white" paint-order="stroke" stroke="#bd3274" stroke-width="9" font-family="Microsoft YaHei" font-weight="900" text-anchor="middle" font-size="84">听歌猜歌</text>'+
    '<path d="M-224,-18 L-224,22 L-191,2Z" fill="white" stroke-linejoin="round" stroke="white" stroke-width="7"/>'+
    spark(218,0,1.18)+spark(192,-23,.48)+'</g>';
  await sharp(image(1080,1920,paper(1080,1920)+frame)).composite([
    {input:photo, left:168,top:286},
    {input:image(1080,1920,coverDeco+plate)}
  ]).png({compressionLevel:9}).toFile(coverFile);
}
await sharp(coverFile).extract({left:0,top:240,width:1080,height:1440}).resize(540).png().toFile('qa/cover-3x4.png');
