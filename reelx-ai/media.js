// ReelX media loading: accept every gallery video/photo the browser can open, and make sure
// a video is really playing from its chosen start before the export records it.
(function(){
 const VIDEO_EXT=/\.(mp4|m4v|mov|qt|3gp|3g2|webm|mkv|avi|hevc)$/i,IMAGE_EXT=/\.(jpe?g|png|gif|webp|heic|heif|avif|bmp)$/i;
 // iPhone sometimes hands over files with an empty or unusual type; fall back to the extension.
 window.rxFileKind=function(f){
  const t=(f.type||'').toLowerCase();
  if(t.startsWith('video/'))return 'video';if(t.startsWith('image/'))return 'image';
  if(VIDEO_EXT.test(f.name||''))return 'video';if(IMAGE_EXT.test(f.name||''))return 'image';
  return '';
 };
 // Check that the browser can actually decode the file before adding it.
 window.rxProbeFile=function(f,kind){
  return new Promise(resolve=>{
   const url=URL.createObjectURL(f),el=document.createElement(kind==='video'?'video':'img');let done=false;
   const end=ok=>{if(done)return;done=true;clearTimeout(timer);if(kind==='video'){el.removeAttribute('src');el.load()}resolve(ok?url:(URL.revokeObjectURL(url),null))};
   const timer=setTimeout(()=>end(true),12000); // very large files: let them through, export will report a real failure
   if(kind==='video'){el.muted=true;el.playsInline=true;el.preload='metadata';el.onloadedmetadata=()=>end(el.videoWidth>0||el.duration>0);el.onerror=()=>end(false)}
   else{el.onload=()=>end(el.naturalWidth>0);el.onerror=()=>end(false)}
   el.src=url;
  });
 };
 // Add files to the project; returns {added, failed:[names]}.
 window.rxAddFiles=async function(files){
  let added=0;const failed=[],skipped=[];
  for(const f of files){
   const kind=rxFileKind(f);if(!kind){skipped.push(f.name);continue}
   const url=await rxProbeFile(f,kind);if(!url){failed.push(f.name);continue}
   rxURLs.push(url);rxAssets.push({src:url,kind,name:f.name||(kind==='video'?'Видео':'Фото'),origin:'local',selected:true});added++;
  }
  if(added){const bg=document.getElementById('background');if(bg)bg.value='Фото и видео';createState.background='Фото и видео'}
  return {added,failed:[...failed,...skipped]};
 };
 window.rxFilesMessage=r=>r.failed.length?('Не открылось в браузере: '+r.failed.slice(0,3).join(', ')+(r.failed.length>3?' и ещё '+(r.failed.length-3):'')+'. Попробуйте сохранить видео в формате «Наиболее совместимый» (Настройки → Камера → Форматы) или выбрать другой файл.'):'';
 // Studio uploads go through the same path (no "wrong background type" rejections).
 if(typeof preview==='function'){
  preview=async function(files){
   files=[...files]; // copy now: callers clear the input right after this call
   const r=await rxAddFiles(files);
   if(typeof rxList==='function')rxList();if(typeof rxMediaPreview==='function')rxMediaPreview();
   const s=document.getElementById('status');if(s)s.textContent=r.added?rxFilesMessage(r):(rxFilesMessage(r)||'Выберите видео или фото.');
   if(typeof edFilmUpdate==='function'&&typeof edDuration==='function'){try{edFilmUpdate(edDuration())}catch(e){}}
   window.edSchedule?.();
   document.dispatchEvent(new CustomEvent('reelx-files-added',{detail:r}));
  };
 }

 // Export: keep videos in the page (iOS decodes reliably then) and pre-seek them to their start.
 let holder=null;
 const hold=el=>{if(!holder){holder=document.createElement('div');holder.setAttribute('aria-hidden','true');holder.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;overflow:hidden;opacity:0;pointer-events:none;z-index:-1'}if(!holder.isConnected)document.body.append(holder);el.style.cssText='width:2px;height:2px';holder.append(el)};
 const wait=(el,ev,ms)=>new Promise(res=>{const t=setTimeout(res,ms);el.addEventListener(ev,()=>{clearTimeout(t);res()},{once:true})});
 window.rxVideoReady=async function(el,at){
  if(!el||el.tagName!=='VIDEO')return;
  if(at!=null&&Math.abs(el.currentTime-at)>.25){el.currentTime=at;await wait(el,'seeked',8000)}
  const from=el.currentTime;try{await el.play()}catch(e){}
  const t0=performance.now();while(el.currentTime<=from+.04&&performance.now()-t0<6000)await new Promise(r=>setTimeout(r,50));
 };
 if(typeof rxLoad==='function'){
  const load=rxLoad;
  rxLoad=async function(a){
   const el=await load.apply(this,arguments);
   if(el&&el.tagName==='VIDEO'){
    hold(el);const at=el.duration?(a.sourceOffset||0)%el.duration:0;
    await rxVideoReady(el,at);el.pause();if(Math.abs(el.currentTime-at)>.25){el.currentTime=at;await wait(el,'seeked',4000)}
   }
   return el;
  };
 }
})();
