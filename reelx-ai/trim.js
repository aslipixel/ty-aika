// ReelX: choose which part of a long video goes into the reel.
// Sets asset.sourceOffset, which the studio preview and the export already use as the clip start.
(function(){
 const fmt=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
 const css='.rxTrim{width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:16px;border:1px solid rgba(255,255,255,.14);border-radius:22px;background:#141838;color:#F2F4FF;font-family:Manrope,system-ui,sans-serif}'+
  '.rxTrim::backdrop{background:rgba(5,6,15,.7)}.rxTrim header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}.rxTrim h2{margin:0;font-size:20px}'+
  '.rxTrim header button{width:44px;height:44px;margin:0;padding:0;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:#1E2350;color:#fff;font-size:22px}'+
  '.rxTrim video{display:block;width:100%;max-height:46dvh;object-fit:contain;background:#000;border-radius:14px}'+
  '.rxTrimBar{position:relative;height:34px;margin:14px 0 6px;border-radius:10px;background:#0E1230;overflow:hidden}.rxTrimWin{position:absolute;top:0;bottom:0;border-radius:10px;background:linear-gradient(90deg,#8B7BFF,#3DD6F5);opacity:.85}'+
  '.rxTrim input[type=range]{width:100%;margin:4px 0;accent-color:#8B7BFF;min-height:32px}.rxTrimInfo{display:flex;justify-content:space-between;gap:10px;font-size:15px;font-weight:700}.rxTrimInfo small{color:#A9B1D6;font-weight:500}'+
  '.rxTrimRow{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.rxTrimRow button{margin:0;min-height:48px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:#1E2350;color:#F2F4FF;font:700 15px Manrope,system-ui,sans-serif}'+
  '.rxTrimRow .rxTrimSave{grid-column:1/-1;border:0;background:linear-gradient(90deg,#8B7BFF,#3DD6F5);color:#0A0D24;font-size:17px}';
 function style(){if(document.getElementById('rxTrimCss'))return;const s=document.createElement('style');s.id='rxTrimCss';s.textContent=css;document.head.append(s)}

 window.rxTrimOpen=function(asset,span,onDone){
  if(!asset||asset.kind!=='video')return;style();
  span=Math.max(1,span||30);
  const d=document.createElement('dialog');d.className='rxTrim';d.setAttribute('aria-label','Выбрать отрезок');
  d.innerHTML='<header><h2>Выбрать отрезок</h2><button type="button" aria-label="Закрыть">×</button></header>'+
   '<video playsinline muted preload="auto"></video>'+
   '<div class="rxTrimBar" aria-hidden="true"><div class="rxTrimWin"></div></div>'+
   '<label class="rxTrimInfo" for="rxTrimStart"><span id="rxTrimRange">…</span><small id="rxTrimLen"></small></label>'+
   '<input id="rxTrimStart" type="range" min="0" max="0" step="0.1" value="0">'+
   '<div class="rxTrimRow"><button type="button" class="rxTrimPlay">▶ Просмотреть отрезок</button><button type="button" class="rxTrimReset">С начала</button><button type="button" class="rxTrimSave">Готово</button></div>';
  document.body.append(d);
  const v=d.querySelector('video'),range=d.querySelector('#rxTrimStart'),win=d.querySelector('.rxTrimWin'),label=d.querySelector('#rxTrimRange'),len=d.querySelector('#rxTrimLen');
  let total=0,stopAt=0;
  const update=()=>{
   const start=Number(range.value),used=total?Math.min(span,total):span;
   label.textContent=total?('С '+fmt(start)+' до '+fmt(Math.min(total,start+used))):'Загружаем видео…';
   len.textContent=total?(total<=span?'Видео короче ролика — будет повторяться':'Отрезок '+fmt(used)+' из '+fmt(total)):'';
   if(total){win.style.left=(start/total*100)+'%';win.style.width=(Math.min(1,used/total)*100)+'%'}
  };
  v.addEventListener('loadedmetadata',()=>{
   total=v.duration||0;const max=Math.max(0,total-span);range.max=String(max.toFixed(1));
   range.value=String(Math.min(max,asset.sourceOffset||0));range.disabled=max<=0;v.currentTime=Number(range.value);update();
  },{once:true});
  v.src=asset.src;
  range.oninput=()=>{v.pause();v.currentTime=Number(range.value);update()};
  v.addEventListener('timeupdate',()=>{if(stopAt&&v.currentTime>=stopAt){v.pause();stopAt=0}});
  d.querySelector('.rxTrimPlay').onclick=()=>{const start=Number(range.value);v.currentTime=start;stopAt=start+span;v.play().catch(()=>{})};
  d.querySelector('.rxTrimReset').onclick=()=>{range.value='0';range.oninput()};
  const close=()=>d.close();
  d.querySelector('header button').onclick=close;
  d.querySelector('.rxTrimSave').onclick=()=>{asset.sourceOffset=Number(range.value)||0;close();onDone?.(asset)};
  d.addEventListener('close',()=>{v.pause();v.removeAttribute('src');v.load();d.remove()},{once:true});
  d.showModal();
 };
 window.rxTrimLabel=a=>a&&a.kind==='video'&&a.sourceOffset>0?'с '+fmt(a.sourceOffset):'';

 // Studio: a "Отрезок" button in the clip tools for the selected clip.
 function mountStudio(){
  const tools=document.getElementById('edClipTools');if(!tools||document.getElementById('edClipTrim'))return;
  const b=document.createElement('button');b.type='button';b.id='edClipTrim';b.className='ed-clip-action';b.textContent='Отрезок';
  b.onclick=()=>{
   if(typeof rxBusy!=='undefined'&&rxBusy)return;
   const asset=typeof edFilmSelected!=='undefined'?edFilmSelected:null;
   if(!asset||asset.kind!=='video'){const s=document.getElementById('edPreviewStatus');if(s)s.textContent='Выберите видеоклип на дорожке.';return}
   const part=edFilmParts(edFilmAssets(),edDuration()).find(p=>p.asset===asset);
   rxTrimOpen(asset,part?part.span:edDuration(),()=>{if(typeof edInvalidateFrame==='function')edInvalidateFrame();if(part&&typeof edFilmJump==='function')edFilmJump(part.start+.05)});
  };
  tools.prepend(b);
 }
 if(typeof edLayout==='function'){const layout=edLayout;edLayout=function(){const r=layout.apply(this,arguments);mountStudio();return r}}
})();
