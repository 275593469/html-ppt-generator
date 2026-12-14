'use strict';
const $=s=>document.querySelector(s),slides=[...document.querySelectorAll('section')];
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const ui=$('footer'),screenEl=$('#screen'),timeBar=$('#time');
const size=()=>screenEl.style.setProperty('--fit',Math.min(innerWidth/1920,innerHeight/1080));
size();addEventListener('resize',size);
// Fit each heading before its entrance animation and before the first print.
function fitTitles(){
 const budget={m1:746,m2:860,m3:665,t1:735,t2:1690,t3:1690,b1:885,b2:734,b3:1180,c1:1000,c2:1650,c3:1090};
 for(const s of slides){
   const h=s.querySelector('h1,h2');
   const width=s.matches('.focus')?(s.matches('.with-image')?1010:1610):budget[s.classList[1]];
   if(!h||!width)continue;
   s.style.display='block';
   const probe=h.cloneNode(true);
   probe.style.cssText='position:absolute;width:max-content;max-width:none;white-space:nowrap;visibility:hidden';
   h.parentNode.appendChild(probe);
   if(probe.offsetWidth>width){
     h.style.fontSize=Math.max(46,Math.floor(parseFloat(getComputedStyle(h).fontSize)*width/probe.offsetWidth))+'px';
   }
   probe.remove();s.style.removeProperty('display');
 }
}
fitTitles();
let page=-1,playing=false,elapsed=0,ambient=0,last=0,ended=false,hideTimer,removeTimer,raf,paint,freeze=false;
const duration=()=>Number(slides[page].dataset.ms);
const pad=n=>String(n).padStart(2,'0');
function showUI(){
 document.body.classList.remove('idle');
 clearTimeout(hideTimer);
 hideTimer=setTimeout(()=>document.body.classList.add('idle'),playing?1700:3900);
}
function controls(){
 $('#counter').textContent=pad(page+1)+' / '+pad(slides.length);
 $('#prev').disabled=page===0;
 $('#next').disabled=page===slides.length-1;
 const name=ended?'重播':playing?'暂停':elapsed?'继续':'自动播放';
 const icon=playing?'M8 5v14m8-14v14':ended?'M4 10a8 8 0 1 1 1 7M4 4v6h6':'M6 4l13 8-13 8Z';
 $('#play').innerHTML='<svg viewBox="0 0 24 24"><path d="'+icon+'"/></svg><span>'+name+'</span>';
 $('#play').title=name+' (空格)';$('#play').setAttribute('aria-label',name);
 for(const b of $('#styles').children)b.setAttribute('aria-current',page>=+b.dataset.go && (!b.nextElementSibling||page<+b.nextElementSibling.dataset.go));
 timeBar.style.transform='scaleX('+elapsed/duration()+')';
}
const smooth='cubic-bezier(.19,.85,.22,1)';
function enter(s){
 if(reduce)return;
 const batch=(selector,frames,delay=0,duration=900,gap=105,easing=smooth,opts={})=>{
   for(const [i,el] of [...s.querySelectorAll(selector)].entries())
    el.animate(frames,{duration,delay:delay+i*gap,easing,fill:'backwards',...opts});
 };
 const rise=[{opacity:0,transform:'translateY(48px)'},{opacity:1,transform:'none'}];
 const focus=[{opacity:0,filter:'blur(20px)',transform:'translateY(18px)'},{opacity:1,filter:'blur(0)',transform:'none'}];
 const fade=[{opacity:0},{opacity:1}];
 if(s.matches('.focus')){
   s.animate(fade,{duration:700});batch('.en,h2,p',focus,230,1170,235);
 }else if(s.matches('.m')){
   s.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],{duration:750,easing:smooth});
   batch('.bg',[{clipPath:'circle(0% at 72% 42%)'},{clipPath:'circle(100% at 72% 42%)'}],90,1250);
   batch('.top,.foot',fade,320,800);
   batch('.rule',[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],430,1200);
   batch('.reveal>span',[{transform:'translateY(115%) skewY(5deg)'},{transform:'none'}],210,960,145);
   batch('.ticket',[{translate:'-220px 870px',rotate:'-22deg'},{translate:'0 0',rotate:'0deg'}],350,1050,380);
   batch('article',[{opacity:0,transform:'translateX(140px)'},{opacity:1,transform:'none'}],610,900,255);
   batch('.sub,.sub2',rise,870,1050);
 }else if(s.matches('.t')){
   s.animate(fade,{duration:500});
   batch('.bg',[{opacity:.2,transform:'scale(1.28)',filter:'brightness(2.8)'},{opacity:1,transform:'scale(1)',filter:'brightness(1)'}],0,1700);
   batch('.label,.stamp',fade,270);
   batch('h1 span,h2',focus,310,1100,170);
   batch('.t1 p',rise,1000);
   batch('.node:not(.right)',rise,650,880,240);
   batch('.gate',focus,1150);
   batch('.right',rise,1780);
   batch('.caps article',rise,570,1050,260);
   batch('svg',[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],800,1400,0,'ease-in-out');
 }else if(s.matches('.b')){
   s.animate(fade,{duration:410});
   batch('.tile',[{opacity:0,transform:'perspective(1500px) translateY(135px) rotateX(-22deg) scale(.87)'},{opacity:1,transform:'none'}],70,970,115,'cubic-bezier(.22,1.14,.32,1)');
   batch('h1,h2,.tile p',rise,420,850);
   batch('.photo img',[{transform:'scale(1.23)'},{transform:'scale(1)'}],240,1800);
   batch('svg rect',[{transform:'translateY(210px)'},{transform:'none'}],610,760,60);
   batch('svg ellipse,svg path:not(.cursor path)',[{opacity:0,translate:'35px 0'},{opacity:1,translate:'0 0'}],500,700,22);
   batch('.shape svg',[{transform:'rotate(-125deg) scale(.3)'},{transform:'none'}],490,1450,140);
   batch('.cursor',[{transform:'translate(260px,210px)'},{transform:'none'}],680,770);
   for(const delay of (s.dataset.taps==="2"?[1470,1920]:[1470])){
     batch('.cursor,.button',[{translate:'0 0'},{translate:'0 15px'},{translate:'0 0'}],delay,275,0,'ease-in-out');
   }
   batch('.metric .value',rise,1930,720,460);
   batch('.explain p',fade,2450);
 }else{
   s.animate([{opacity:0},{opacity:1}],{duration:1150,easing:'ease-in-out'});
   batch('img',[{transform:'scale(1.003)'},{transform:'scale(1.085)'}],0,15500,0,'linear',{fill:'both'});
   batch('.en',fade,500,1650);
   batch('h1,.c3 h2',focus,650,1900);
   batch('.c1 p',fade,1590,1700);
   batch('.c2 p',focus,450,1400);
   batch('.c2 h2',focus,1670,1750);
   batch('.list p',rise,1460,1330,690);
 }
}
// The two pulses share a request ID. Only one pulse leaves the constraint.
function canvasScene(s){
 const cv=s.querySelector('canvas');if(!cv)return null;
 cv.width=1920;cv.height=1080;
 const ctx=cv.getContext('2d'),tau=2*Math.PI;
 const routes=[...s.querySelectorAll('svg path')].map(path=>({path,length:path.getTotalLength()}));
 const dust=Array.from({length:190},()=>[Math.random(),Math.random(),Math.random()]);
 function glow(x,y,r,color,strength){
   const grad=ctx.createRadialGradient(x,y,0,x,y,r);
   grad.addColorStop(0,'rgba('+color+','+strength+')');grad.addColorStop(1,'rgba('+color+',0)');
   ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);
 }
 function ripple(x,y,age){
   const radius=1000*age;
   ctx.save();ctx.translate(x,y);ctx.scale(1,.235);
   for(let j=0;j<13;j++){
     const r=radius-j*9;if(r<1)break;
     const g=ctx.createLinearGradient(-r,0,r,0);
     g.addColorStop(0,'#694b2d');g.addColorStop(.32,'#ffd492');g.addColorStop(.49,'#735034');g.addColorStop(.77,'#ffebc0');g.addColorStop(1,'#462b0c');
     ctx.globalAlpha=(1-age)**1.7*(1-j/13)*.92;
     ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.lineWidth=j%3?2:6;ctx.strokeStyle=g;ctx.stroke();
   }
   ctx.restore();
 }
 const scene=s.classList[1];
 return t=>{
   ctx.clearRect(0,0,1920,1080);
   if(scene==='m1'){
     if(t<.7)return;
     for(const [a,b,c] of dust){
       const x=(a+t*.106)%1;
       const y=180+b*508;
       const r=2+10*c*c;
       ctx.fillStyle=b<.22?'#ed3915':'#161412';
       ctx.globalAlpha=Math.min(1,(t-.7)*2)*Math.sin(x*Math.PI)*.84;
       ctx.fillRect(1610+x*354,y,r*(c>.92?3:1),r);
     }
     ctx.globalAlpha=1;return;
   }
   ctx.globalCompositeOperation='lighter';
   if(scene==='t2'){
     const tick=(t+2.35)%3.4;
     routes.forEach(({path,length},i)=>{
       let k=(tick-[0,.32,1.64][i])/1.08;
       if(k<0||k>1)return;
       const pt=path.getPointAtLength(length*k);
       glow(pt.x,pt.y,44,'44,154,255',.85);
       ctx.beginPath();ctx.arc(pt.x,pt.y,7,0,tau);ctx.fillStyle='#c9ffff';ctx.fill();
     });
     glow(960,636,211,'32,121,255',.1+.32*Math.exp(-((tick-1.52)**2)*15));return;
   }
   if(scene==='t3'){
     for(let j=0;j<30;j++){
       ctx.strokeStyle='rgba(37,157,255,'+(.09+.24*(1-j/30))+')';
       ctx.lineWidth=j%5===0?1.9:1;ctx.beginPath();
       for(let x=0;x<=1920;x+=8){
         const y=926+2*j+55*Math.sin(x*.004+t*.84+j*.075)+44*Math.cos(x*.006-t*.6-j*.04);
         ctx.lineTo(x,y);
       }ctx.stroke();
     }return;
   }
   if(scene==='c2'){
     for(let n=0;n<3;n++){
       ripple(825,732,(t/5.8+n/3)%1);ripple(1095,732,((t+5.24)/5.8+n/3)%1);
     }
     glow(825,732,45,'247,186,98',.45);glow(1095,732,45,'247,186,98',.45);return;
   }
   const blue=scene==='t1';
   if(blue)glow(1360,460,255,'34,145,255',.25+.2*Math.sin(t*2.1));
   if(scene==='c1')glow(1420,687,370,'255,180,95',.08+.05*Math.cos(t*1.15));
   for(const [a,b,c] of dust){
     const x=812+a*1108+30*Math.sin(c*20+t*.48);
     const y=(b*930+930-(20+c*23)*t%930)%930;
     ctx.fillStyle=blue?'#90dbff':'#ffe3ac';ctx.globalAlpha=(.5+.5*Math.sin(20*b+t*1.1))*c*.78;
     const r=1+2*c;ctx.fillRect(x,y,r,r);
   }ctx.globalAlpha=1;
 };
}
function run(){
 cancelAnimationFrame(raf);
 last=performance.now();
 if(!freeze&&!document.hidden&&(playing||(paint&&!reduce)))raf=requestAnimationFrame(frame);
}
function frame(now){
 const dt=Math.max(0,now-last);last=now;
 if(playing){
   elapsed+=dt;
   if(elapsed>=duration()){
     if(page<slides.length-1){go(page+1,true);return}
     elapsed=duration();playing=false;ended=true;freeze=true;
     controls();showUI();return;
   }
   timeBar.style.transform='scaleX('+elapsed/duration()+')';
 }
 ambient+=dt;
 if(paint&&!reduce)paint(ambient/1000);
 raf=requestAnimationFrame(frame);
}
function discard(s){
 s.classList.remove('on','old');
 for(const a of s.getAnimations({subtree:true}))a.cancel();
}
function go(index,auto=false){
 if(index<0||index>=slides.length)return;
 clearTimeout(removeTimer);
 document.querySelectorAll('.old').forEach(discard);
 if(page>=0){
   const old=slides[page];old.setAttribute('aria-hidden','true');
   if(index===page||reduce)discard(old);
   else{
     old.classList.replace('on','old');

     removeTimer=setTimeout(()=>discard(old),1200);
   }
 }
 playing=auto;ended=freeze=false;page=index;elapsed=ambient=0;
 const s=slides[page];s.classList.add('on');s.removeAttribute('aria-hidden');
 paint=canvasScene(s);if(paint)paint(reduce?2.15:0);
 enter(s);controls();run();
 if(location.hash!=='#'+(page+1))history.replaceState(null,'','#'+(page+1));
 if(!auto)showUI();
}
function pause(){
 playing=false;freeze=true;
 slides[page].getAnimations({subtree:true}).forEach(a=>a.pause());
 controls();run();showUI();
}
function toggle(){
 if(playing){pause();return}
 if(ended){go(0,true);showUI();return}
 freeze=false;playing=true;
 slides[page].getAnimations({subtree:true}).forEach(a=>{if(a.playState==='paused')a.play()});
 controls();run();showUI();
}
async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{ $('#full').title='当前浏览器不支持全屏，请横屏观看' }
}
function step(n){
 if(page+n<0||page+n>=slides.length){if(playing)pause();showUI();return}
 go(page+n);
}
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
$('#play').onclick=toggle;$('#full').onclick=full;
if(!document.fullscreenEnabled)$('#full').hidden=true;
for(const btn of $('#styles').children)btn.onclick=()=>go(+btn.dataset.go);
ui.addEventListener('click',e=>{if(e.detail)document.activeElement.blur();showUI()});
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 const k=e.key.toLowerCase();
 if(['arrowright','pagedown','arrowdown'].includes(k))step(1);
 else if(['arrowleft','pageup','arrowup'].includes(k))step(-1);
 else if(k===' '&&!e.repeat)toggle();
 else if(k==='f'&&!e.repeat)full();
 else if(k==='home')go(0);
 else if(k==='end')go(slides.length-1);
 else if(/^[1-9]$/.test(k)){const nav=$('#styles').children; if(!nav.length)go(+k-1);else if(nav[+k-1])go(+nav[+k-1].dataset.go)}
 else return;
 e.preventDefault();
});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')showUI()});
let finger;
screenEl.addEventListener('pointerdown',e=>{finger=[e.clientX,e.clientY]});
screenEl.addEventListener('pointerup',e=>{
 if(!finger)return;
 const dx=e.clientX-finger[0],dy=e.clientY-finger[1];finger=null;
 if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))step(dx>0?-1:1);
 else if(e.pointerType==='touch')showUI();
 else if(playing)pause();else if(e.clientX<innerWidth*.24)step(-1);else if(page===slides.length-1)go(0);else step(1);
});
screenEl.addEventListener('pointercancel',()=>finger=null);
addEventListener('pointerdown',e=>{if(e.pointerType==='touch')showUI()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause();else run()});
addEventListener('beforeprint',()=>{if(playing)pause();slides.forEach(s=>s.getAnimations({subtree:true}).forEach(a=>a.finish()))});
function start(){go(Math.max(0,Math.min(slides.length-1,parseInt(location.hash.slice(1),10)-1||0)))}
addEventListener('hashchange',start);
start();
