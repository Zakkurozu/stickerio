// Deterministic derivatives of the supplied logo. No redraw or generated replacement artwork.
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const source=await readFile(root+'landing/assets/brand/voicesticker-original.png');
let browser;
try {
 browser=await launchBrowser();
 const outputs=await browser.evaluate(`(async()=>{
  const img=new Image();img.src='data:image/png;base64,${source.toString('base64')}';await img.decode();
  const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(0,0,img.width,img.height),data=pixels.data;
  // Only the black matte connected to image edges becomes transparent. Interior shadows stay intact.
  const seen=new Uint8Array(img.width*img.height),queue=[];
  function visit(x,y){if(x<0||y<0||x>=img.width||y>=img.height)return;const i=y*img.width+x;if(seen[i])return;seen[i]=1;const a=i*4;if(data[a]<42&&data[a+1]<42&&data[a+2]<42){queue.push(i);data[a+3]=0;}}
  for(let x=0;x<img.width;x++){visit(x,0);visit(x,img.height-1)}
  for(let y=0;y<img.height;y++){visit(0,y);visit(img.width-1,y)}
  for(let at=0;at<queue.length;at++){const i=queue[at],x=i%img.width,y=Math.floor(i/img.width);visit(x-1,y);visit(x+1,y);visit(x,y-1);visit(x,y+1)}
  ctx.putImageData(pixels,0,0);
  const result={};for(const size of [48,72,96,144,192,512]){const out=document.createElement('canvas');out.width=out.height=size;const c=out.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(canvas,0,0,size,size);result[size]=out.toDataURL('image/png').split(',')[1]};return result;
 })()`);
 const files={'landing/assets/logo.png':512,'dashboard/public/logo.png':512,'aplikasi/app/src/main/res/drawable-nodpi/brand_logo.png':512};
 for(const [density,size]of Object.entries({mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192}))files[`aplikasi/app/src/main/res/mipmap-${density}/ic_launcher.png`]=size;
 for(const[file,size]of Object.entries(files)){await mkdir(new URL('.', 'file://'+root+file),{recursive:true});await writeFile(root+file,Buffer.from(outputs[size],'base64'));console.log(file)}
} finally {await browser?.close()}
