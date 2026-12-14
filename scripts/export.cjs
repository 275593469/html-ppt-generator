#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{spawnSync}=require('node:child_process');
const [file,dir,...options]=process.argv.slice(2);
const has=k=>options.includes('--'+k);
const formats=['png','pdf','pptx','gif'].filter(has);
if(!file||!dir||!formats.length||options.some(f=>!['--png','--pdf','--pptx','--gif','--replace'].includes(f))){
 console.error('node export.cjs input.html output/ [--png] [--gif] [--pdf] [--pptx] [--replace]');
 process.exit(2);
}
const cache=path.join(os.homedir(),'.cache','html-ppt-generator');
function dependency(name){
 try{return require(require.resolve(name,{paths:[cache,__dirname]}))}
 catch(e){throw Error('缺少导出依赖 '+name+'，请查看 references/export.md。'+e.message)}
}
function binary(name){
 const local=path.join(cache,'bin',name);
 return process.env[name.toUpperCase()]||(fs.existsSync(local)?local:name);
}
function run(cmd,args){
 const r=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:8*1024*1024});
 if(r.error)throw r.error;
 if(r.status!==0)throw Error(cmd+' '+(r.stderr||r.stdout||r.signal));
 return r.stdout;
}
const base=path.parse(file).name;
const dest=k=>path.join(dir,base+(k==='png'?'-frames':'.'+k));
async function seek(p,i,ms,enter=true){
 await p.evaluate(({i,ms,enter})=>{
   if(enter){
     go(i);cancelAnimationFrame(raf);clearTimeout(removeTimer);
     window.animations=slides[i].getAnimations({subtree:true});
     window.animations.forEach(a=>a.pause());
   }
   window.animations.forEach(a=>a.currentTime=ms);
   if(paint)paint(ms/1000);
   if(ms>=1200)document.querySelectorAll('.old').forEach(discard);
 },{i,ms,enter});
}
async function gif(p,n,tmp){
 const ff=binary('ffmpeg'),opt=binary('gifsicle');
 run(ff,['-version']);
 const canOptimize=spawnSync(opt,['--version']).status===0;
 const fps=10,w=Number(process.env.GIF_WIDTH||720);
 if(!Number.isInteger(w)||w<320||w>1920||w%16)throw Error('GIF_WIDTH 应为 320–1920 的 16 倍数');
 await p.setViewportSize({width:w,height:w*9/16});
 await p.evaluate(()=>size());
 const times=await p.evaluate(()=>slides.map(s=>+s.dataset.ms));
 // Split the cover around the loop boundary. The poster is always fully readable.
 const timeline=[[0,20,20]];
 for(let i=1;i<n;i++)timeline.push([i,1,Math.max(40,Math.round(times[i]/144))]);
 timeline.push([0,0,20]);
 let frame=0;
 for(const [index,start,count] of timeline){
   for(let j=0;j<count;j++){
     await seek(p,index,(start+j)*100,j===0);
     await p.screenshot({path:path.join(tmp,String(frame++).padStart(6,'0')+'.png')});
   }
 }
 const raw=path.join(tmp,'raw.gif'),compressed=path.join(tmp,'final.gif');
 const palette=path.join(tmp,'palette.png'),seq=['-v','error','-framerate',String(fps),'-i',path.join(tmp,'%06d.png')];
 run(ff,[...seq,'-vf','palettegen=stats_mode=full:reserve_transparent=1','-frames:v','1',palette]);
 run(ff,[...seq,'-i',palette,'-lavfi','paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle','-loop','0',raw]);
 let result=raw;
 if(canOptimize){
   const r=spawnSync(opt,['-O3','--lossy=55',raw,'-o',compressed]);
   if(r.status===0&&fs.statSync(compressed).size<fs.statSync(raw).size)result=compressed;
 }
 run(ff,['-v','error','-xerror','-i',result,'-f','null','-']);
 fs.copyFileSync(result,dest('gif'));
 console.log(frame/fps+' 秒，'+(fs.statSync(result).size/1e6).toFixed(2)+' MB');
}
async function main(){
 const {chromium}=dependency('playwright-core');
 fs.mkdirSync(dir,{recursive:true});
 for(const f of formats)if(fs.existsSync(dest(f))&&!has('replace'))throw Error('已存在 '+dest(f)+'，请更换输出目录或指定 --replace');
 let deck;
 if(has('pptx')){
   const Pptx=dependency('pptxgenjs');deck=new Pptx();deck.layout='LAYOUT_WIDE';deck.author='HTML PPT';deck.title=base;
 }
 const opts=process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'};
 const b=await chromium.launch({headless:true,...opts});
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'html-ppt-'));
 try{
   const p=await b.newPage({viewport:{width:1920,height:1080},offline:true,reducedMotion:'no-preference'});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(file)).href);
   await p.addStyleTag({content:'footer,#time{display:none!important}'});
   const n=await p.evaluate(async()=>{
     await document.fonts.ready;await Promise.all([...document.images].map(x=>x.decode()));
     if(typeof go!=='function'||typeof slides==='undefined')throw Error('需要本技能生成的 HTML');
     return slides.length;
   });
   if(has('png'))fs.mkdirSync(dest('png'),{recursive:true});
   if(has('png')||deck||has('pdf')){
     for(let i=0;i<n;i++){
       await seek(p,i,5000);
       const issues=await p.evaluate(()=>{
         const s=slides[page];
         return [...s.querySelectorAll('h1,h2,h3,p,.tile,.value,.gate,.node,.en,.ticket,.reveal,.label')].filter(el=>{
           const r=el.getBoundingClientRect();
           return r.left<-.5||r.top<-.5||r.right>1920.5||r.bottom>1080.5||
             (el.matches(".tile,.reveal")&&el.scrollHeight>el.clientHeight+2)||el.scrollWidth>el.clientWidth+(el.querySelector('.reveal')?12:2);
         }).map(el=>el.innerText.slice(0,22));
       });
       if(issues.length)console.warn('请检查第 '+(i+1)+' 页边界',issues);
       if(has('png')||deck){
         const pic=await p.screenshot();
         if(has('png'))fs.writeFileSync(path.join(dest('png'),String(i+1).padStart(3,'0')+'.png'),pic);
         if(deck)deck.addSlide().addImage({data:'data:image/png;base64,'+pic.toString('base64'),x:0,y:0,w:40/3,h:7.5});
       }
     }
     if(deck)await deck.writeFile({fileName:dest('pptx')});
     if(has('pdf'))await p.pdf({path:dest('pdf'),preferCSSPageSize:true,printBackground:true});
   }
   if(has('gif'))await gif(p,n,tmp);
   if(errors.length)throw Error(errors.join('\n'));
   for(const f of formats)console.log(n+' 页  '+path.resolve(dest(f)));
 } finally {
   await b.close();
   fs.rmSync(tmp,{recursive:true,force:true});
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
