// 双像素密度中图样一致的像素用于定位。抗锯齿有差异的边缘像素透明处理。
import sharp from "sharp";
const width=80,height=94;
async function region(dpr) {
  return sharp("qa/library/sleeves/dpr-"+dpr+"-feed-first-screen.png").extract({left:94,top:278,width,height}).ensureAlpha().raw().toBuffer();
}
const first=await region(1),second=await region(2);
let shared=0;
for(let i=0;i<first.length;i+=4){
  if([0,1,2].some(ch=>Math.abs(first[i+ch]-second[i+ch])>14)) first[i+3]=0;
  else shared++;
}
console.log("Shared pixels",shared,"of",width*height);
await sharp(first,{raw:{width,height,channels:4}}).png().toFile("qa/sleeve-shared.png");
