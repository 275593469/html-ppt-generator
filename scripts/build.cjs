#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const [file,out,choice='cinema',...flags]=process.argv.slice(2);
const styles={magazine:'极简杂志风',tech:'科技发布会风',bento:'Bento Grid 卡片风',cinema:'极简发布会风'};
const keys=Object.keys(styles),selected=choice==='all'?keys:choice.split(',');
const types=['cover','case','points','focus'];
if(!file||!out||selected.some(s=>!keys.includes(s))||new Set(selected).size!==selected.length||flags.some(f=>f!=='--replace')){
 console.error('node build.cjs deck.json output/ [magazine|tech|bento|cinema|all|tech,bento] [--replace]');
 process.exit(2);
}
const asset=name=>path.resolve(__dirname,'../assets',name);
const read=name=>fs.readFileSync(asset(name),'utf8');
const spec=JSON.parse(fs.readFileSync(file,'utf8'));
if(!Array.isArray(spec.slides)||!spec.slides.length)throw Error('slides 必须是非空数组');
const pad=n=>String(n).padStart(2,'0');
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function image(src,fallback){
 const fn=src?path.resolve(path.dirname(file),src):asset(fallback+'.webp');
 const ext=path.extname(fn).slice(1).toLowerCase();
 if(!['jpg','jpeg','png','webp'].includes(ext))throw Error('请提供 PNG、JPEG 或 WebP 图片');
 return 'data:image/'+(ext==='jpg'?'jpeg':ext)+';base64,'+fs.readFileSync(fn).toString('base64');
}
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const shapes={
 rings:many(9,i=>'<ellipse cx="'+(78+i*25)+'" cy="96" rx="57" ry="84" transform="rotate(28 '+(78+i*25)+' 96)"/>'),
 bars:many(9,i=>'<rect x="'+(i*39)+'" y="'+(148-15*i)+'" height="'+(26+15*i)+'" width="29" rx="9"/>'),
 waves:many(17,i=>'<path d="M0 '+(105+i*4)+' C95 '+(-156+i*19)+' 232 '+(308-i*20)+' 348 '+(22+i*6)+'"/>'),
 flower:many(14,i=>'<ellipse cx="120" cy="58" rx="19" ry="54" transform="rotate('+i*360/14+' 120 120)"/>'),
 stack:many(5,i=>'<path d="M12 '+(150-i*23)+'l108 -47 108 47 -108 47Z" fill="hsl(259,75%,'+(34+i*9)+'%)" stroke="#e2d9ff" stroke-width="3"/>'),
 orbit:many(9,i=>'<ellipse cx="120" cy="120" rx="62" ry="113" transform="rotate('+i*20+' 120 120)"/>')
};
function buildStyle(style){
 const source=read(style+'.html');
 const css=source.match(/<style>([^]*?)<\/style>/)[1];
 const templates=source.match(/<section [^]*?<\/section>/g);
 const pages=spec.slides.map((raw,index)=>{
   const fail=msg=>{throw Error(style+' 第 '+(index+1)+' 页，'+msg)};
   const data={brand:spec.brand??'',label:'',...raw,...raw[style]};
   const {type,title}=data,kind=types.indexOf(type);
   if(kind<0)fail('未知 type '+type);
   if(!Array.isArray(title)||title.length!==2||title.some(v=>typeof v!=='string'||!v.trim()))fail('title 需为两段非空文字');
   if(type==='points'&&(!Array.isArray(data.items)||data.items.length!==3))fail('items 需为三行要点');
   const ms=Math.round((data.seconds??[6.1,7.7,9.6,6.4][kind])*1000);
   if(!Number.isFinite(ms)||ms<=0)fail('seconds 须大于零');
   data.index=index;
   data.counter=pad(index+1)+' / '+pad(spec.slides.length);
   let template=templates[kind];
   if(type==='focus'){
     template='<section class="focus '+style+(data.image?' with-image':'')+'">'+
       (data.image?'<img class="bg" src="{{image}}" alt="">':'')+
       '<div class="en">{{label}}</div><h2>{{title.0}}<br><b>{{title.1}}</b></h2><p>{{message}}</p></section>';
   }
   if(template.includes('{{image}}'))data.image=image(data.image,type==='points'?'horizon':style);
   return template.replace('<section ', '<section data-ms="'+ms+'" data-taps="'+(data.taps===2?2:1)+'" ')
    .replace(/@(rings|bars|waves|flower|stack|orbit)/g,(_,key)=>shapes[key])
    .replace(/\{\{([.\w]+)\}\}/g,(_,key)=>{
      const value=key.split('.').reduce((a,k)=>a?.[k],data);
      if(typeof value!=='string'&&typeof value!=='number')fail('缺失或格式错误 '+key);
      if(key==='image')return value;
      const text=esc(value);
      return text.replace(/\r?\n/g,style==='bento'||style==='tech'||type==='focus'?'<br>':'');
    });
 });
 return {style,css,body:pages.join('\n')};
}
const parts=selected.map(buildStyle);
const count=spec.slides.length;
const title=esc(spec.name||spec.slides[0].title.join(''));
function documentFor(group){
 const nav=group.length>1?group.map(({style},i)=>
   '<button title="'+styles[style]+'" data-go="'+(count*i)+'">'+pad(i+1)+'<span>'+styles[style].replace(' Grid','')+'</span></button>').join(''):'';
 return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title} · ${group.length>1?'连播':styles[group[0].style]}</title>
<style>${read('base.css')}${group.map(g=>g.css).join('\n')}</style>
</head>
<body>
<main id="screen" aria-label="${title}">${group.map(g=>g.body).join('\n')}</main>
<footer aria-label="演示控制">
  <div id="styles">${nav}</div>
  <button id="prev" title="上一页 (←)" aria-label="上一页"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
  <span id="counter" aria-live="polite"></span>
  <button id="next" title="下一页 (→)" aria-label="下一页"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
  <button id="play"></button>
  <button id="full" title="全屏 (F)" aria-label="切换全屏"><svg viewBox="0 0 24 24"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></svg></button>
</footer>
<div id="time"></div>
<script>${read('show.js')}</script>
</body>
</html>`;
}
const outputs=parts.map(part=>[pad(keys.indexOf(part.style)+1)+' '+styles[part.style]+'.html',[part]]);
if(parts.length>1)outputs.push(['连播.html',parts]);
fs.mkdirSync(out,{recursive:true});
for(const [name] of outputs){
 const dest=path.join(out,name);
 if(fs.existsSync(dest)&&!flags.includes('--replace'))throw Error('文件已存在，改用新目录或 --replace 重新生成 '+dest);
}
for(const [name,group] of outputs){
 const dest=path.join(out,name);
 fs.writeFileSync(dest,documentFor(group));
 console.log(group.length*count+' 页  '+path.resolve(dest));
}
