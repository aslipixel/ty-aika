// ReelX timeline picker: a CapCut-style strip of frames with a draggable window as long as the reel.
// The chosen start becomes asset.sourceOffset, which the studio preview and the export already use.
(function(){
 const fmt=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
 const css='.rxTrim{width:min(600px,calc(100vw - 20px));max-height:calc(100dvh - 20px);overflow:auto;padding:16px;border:1px solid rgba(255,255,255,.14);border-radius:22px;background:#141838;color:#F2F4FF;font-family:Manrope,system-ui,sans-serif}'+
  '.rxTrim::backdrop{background:rgba(5,6,15,.75)}.rxTrim header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}.rxTrim h2{margin:0;font-size:20px}'+
  '.rxTrim header button{width:44px;height:44px;margin:0;padding:0;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:#1E2350;color:#fff;font-size:22px}'+
  '.rxTrim video{display:block;width:100%;max-height:34dvh;object-fit:contain;background:#000;border-radius:14px}'+
  '.rxTrimTimes{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:12px 0 8px;font-size:16px;font-weight:800}.rxTrimTimes small{color:#A9B1D6;font-weight:500;font-size:13px}'+
  '.rxTrimStrip{position:relative;height:72px;border-radius:12px;overflow:hidden;background:linear-gradient(90deg,#1E2350,#0E1230);touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer}'+
  '.rxTrimFrames{position:absolute;inset:0;display:flex}.rxTrimFrames img{flex:1;min-width:0;height:100%;object-fit:cover;pointer-events:none}'+
  '.rxTrimShade{position:absolute;top:0;bottom:0;background:rgba(5,6,15,.72);pointer-events:none}'+
  '.rxTrimWin{position:absolute;top:0;bottom:0;border:3px solid #3DD6F5;border-radius:10px;box-shadow:0 0 0 1px rgba(0,0,0,.4) inset;cursor:grab;touch-action:none}'+
  '.rxTrimWin:focus-visible{outline:3px solid #fff;outline-offset:2px}.rxTrimWin::before,.rxTrimWin::after{content:"";position:absolute;top:50%;width:6px;height:28px;margin-top:-14px;border-radius:3px;background:#3DD6F5}.rxTrimWin::before{left:-5px}.rxTrimWin::after{right:-5px}'+
  '.rxTrimHead{position:absolute;top:-4px;bottom:-4px;width:2px;background:#fff;box-shadow:0 0 6px #000;pointer-events:none}'+
  '.rxTrimScale{display:flex;justify-content:space-between;margin-top:6px;font-size:12px;color:#A9B1D6}'+
  '.rxTrimHint{margin:6px 0 0;font-size:13px;color:#A9B1D6;line-height:1.4}'+
  '.rxTrimRow{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.rxTrimRow button{margin:0;min-height:48px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:#1E2350;color:#F2F4FF;font:700 15px Manrope,system-ui,sans-serif}'+
  '.rxTrimRow .rxTrimSave{grid-column:1/-1;border:0;background:linear-gradient(90deg,#8B7BFF,#3DD6F5);color:#0A0D24;font-size:17px}';
 function style(){if(document.getElementById('rxTrimCss'))return;const s=document.createElement('style');s.id='rxTrimCss';s.textContent=css;document.head.append(s)}

 // Frames for the strip: seek a hidden copy of the video and snapshot it.
 async function frames(src,total,count,host){
  const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=src;
  const c=document.createElement('canvas');c.width=96;c.height=170;const ctx=c.getContext('2d');
  const seek=t=>new Promise(res=>{const done=()=>{v.removeEventListener('seeked',done);res()};v.addEventListener('seeked',done);v.currentTime=t;setTimeout(done,1500)});
  try{
   await new Promise((res,rej)=>{v.addEventListener('loadeddata',res,{once:true});v.addEventListener('error',rej,{once:true});setTimeout(res,3000)});
   for(let i=0;i<count;i++){
    if(!host.isConnected)break;
    await seek(Math.min(total-.05,(i+.5)*total/count));
    const iw=v.videoWidth,ih=v.videoHeight;if(!iw||!ih)break;
    const s=Math.max(c.width/iw,c.height/ih);ctx.drawImage(v,(c.width-iw*s)/2,(c.height-ih*s)/2,iw*s,ih*s);
    const img=host.children[i];if(img)img.src=c.toDataURL('image/jpeg',.6);
   }
  }catch(e){}
  v.removeAttribute('src');v.load();
 }

 window.rxTrimOpen=function(asset,span,onDone){
  if(!asset||asset.kind!=='video')return;style();
  span=Math.max(1,span||30);
  const d=document.createElement('dialog');d.className='rxTrim';d.setAttribute('aria-label','Таймлайн видео');
  d.innerHTML='<header><h2>Выберите отрезок</h2><button type="button" aria-label="Закрыть">×</button></header>'+
   '<video playsinline muted preload="auto"></video>'+
   '<div class="rxTrimTimes"><span id="rxTrimRange">Загружаем видео…</span><small id="rxTrimLen"></small></div>'+
   '<div class="rxTrimStrip"><div class="rxTrimFrames"></div><div class="rxTrimShade rxTrimL"></div><div class="rxTrimShade rxTrimR"></div>'+
   '<div class="rxTrimWin" role="slider" tabindex="0" aria-label="Начало отрезка"></div><div class="rxTrimHead" hidden></div></div>'+
   '<div class="rxTrimScale"><span>0:00</span><span id="rxTrimMid"></span><span id="rxTrimEnd"></span></div>'+
   '<p class="rxTrimHint">Перетащите рамку по ленте кадров или нажмите на нужное место.</p>'+
   '<div class="rxTrimRow"><button type="button" class="rxTrimPlay">▶ Смотреть отрезок</button><button type="button" class="rxTrimReset">С начала</button><button type="button" class="rxTrimSave">Готово</button></div>';
  document.body.append(d);
  const $q=s=>d.querySelector(s),v=$q('video'),strip=$q('.rxTrimStrip'),film=$q('.rxTrimFrames'),win=$q('.rxTrimWin'),shadeL=$q('.rxTrimL'),shadeR=$q('.rxTrimR'),head=$q('.rxTrimHead');
  const COUNT=10;for(let i=0;i<COUNT;i++)film.append(Object.assign(document.createElement('img'),{alt:''}));
  let total=0,start=Math.max(0,asset.sourceOffset||0),stopAt=0;
  const used=()=>total?Math.min(span,total):span,maxStart=()=>Math.max(0,total-span);
  function draw(seekPreview){
   if(!total)return;
   start=Math.min(maxStart(),Math.max(0,start));
   const l=start/total*100,w=Math.min(1,used()/total)*100;
   win.style.left=l+'%';win.style.width=w+'%';shadeL.style.left='0';shadeL.style.width=l+'%';shadeR.style.left=(l+w)+'%';shadeR.style.right='0';
   $q('#rxTrimRange').textContent='С '+fmt(start)+' до '+fmt(Math.min(total,start+used()));
   $q('#rxTrimLen').textContent=total<=span?'Видео короче ролика — будет повторяться':'Отрезок '+fmt(used())+' из '+fmt(total);
   win.setAttribute('aria-valuemin','0');win.setAttribute('aria-valuemax',String(Math.round(maxStart())));win.setAttribute('aria-valuenow',String(Math.round(start)));win.setAttribute('aria-valuetext','С '+fmt(start));
   if(seekPreview){v.pause();stopAt=0;head.hidden=true;v.currentTime=start}
  }
  v.addEventListener('loadedmetadata',()=>{
   total=v.duration||0;$q('#rxTrimEnd').textContent=fmt(total);$q('#rxTrimMid').textContent=fmt(total/2);
   draw(true);frames(asset.src,total,COUNT,film);
  },{once:true});
  v.src=asset.src;
  // Drag the window, or tap the strip to centre the window there.
  const timeAt=x=>{const r=strip.getBoundingClientRect();return Math.max(0,Math.min(1,(x-r.left)/r.width))*total};
  let drag=null;
  strip.addEventListener('pointerdown',e=>{
   if(!total)return;e.preventDefault();strip.setPointerCapture(e.pointerId);
   const t=timeAt(e.clientX);
   if(e.target===win||win.contains(e.target))drag={offset:t-start};else{start=t-used()/2;drag={offset:used()/2};draw(true)}
   win.style.cursor='grabbing';
  });
  strip.addEventListener('pointermove',e=>{if(!drag)return;start=timeAt(e.clientX)-drag.offset;draw(true)});
  const end=()=>{drag=null;win.style.cursor=''};strip.addEventListener('pointerup',end);strip.addEventListener('pointercancel',end);
  win.addEventListener('keydown',e=>{const step=e.shiftKey?5:1;if(e.key==='ArrowLeft'){start-=step;draw(true);e.preventDefault()}else if(e.key==='ArrowRight'){start+=step;draw(true);e.preventDefault()}});
  // Preview just the chosen part, with a playhead on the strip.
  v.addEventListener('timeupdate',()=>{if(!total)return;head.style.left=(v.currentTime/total*100)+'%';if(stopAt&&v.currentTime>=stopAt){v.pause();stopAt=0}});
  $q('.rxTrimPlay').onclick=()=>{v.currentTime=start;stopAt=start+used();head.hidden=false;v.play().catch(()=>{})};
  $q('.rxTrimReset').onclick=()=>{start=0;draw(true)};
  const close=()=>d.close();
  $q('header button').onclick=close;
  $q('.rxTrimSave').onclick=()=>{asset.sourceOffset=Math.round(start*10)/10;close();onDone?.(asset)};
  d.addEventListener('close',()=>{v.pause();v.removeAttribute('src');v.load();d.remove()},{once:true});
  d.showModal();
 };
 window.rxTrimLabel=a=>a&&a.kind==='video'&&a.sourceOffset>0?'с '+fmt(a.sourceOffset):'';

 // Studio: "Отрезок" in the clip tools, and the timeline opens right after adding a video.
 function studioSpan(asset){const part=edFilmParts(edFilmAssets(),edDuration()).find(p=>p.asset===asset);return {part,span:part?part.span:edDuration()}}
 function openStudio(asset){
  const {part,span}=studioSpan(asset);
  rxTrimOpen(asset,span,()=>{if(typeof edInvalidateFrame==='function')edInvalidateFrame();if(part&&typeof edFilmJump==='function')edFilmJump(part.start+.05)});
 }
 function mountStudio(){
  const tools=document.getElementById('edClipTools');if(!tools||document.getElementById('edClipTrim'))return;
  const b=document.createElement('button');b.type='button';b.id='edClipTrim';b.className='ed-clip-action';b.textContent='Отрезок';
  b.onclick=()=>{
   if(typeof rxBusy!=='undefined'&&rxBusy)return;
   const asset=typeof edFilmSelected!=='undefined'?edFilmSelected:null;
   if(!asset||asset.kind!=='video'){const s=document.getElementById('edPreviewStatus');if(s)s.textContent='Выберите видеоклип на дорожке.';return}
   openStudio(asset);
  };
  tools.prepend(b);
 }
 if(typeof edLayout==='function'){const layout=edLayout;edLayout=function(){const r=layout.apply(this,arguments);mountStudio();return r}}
 document.addEventListener('change',e=>{
  if(typeof page==='undefined'||page!=='Создать'||!(e.target instanceof HTMLInputElement)||e.target.type!=='file'||!/video/.test(e.target.accept||''))return;
  const before=new Set(rxAssets);
  setTimeout(()=>{const added=rxAssets.filter(a=>!before.has(a)&&a.kind==='video');if(added.length===1&&typeof edFilmParts==='function')openStudio(added[0])},400);
 },true);
})();
