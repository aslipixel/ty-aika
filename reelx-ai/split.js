// ReelX split screen: main video on top, an eye-catching loop below, captions on the seam.
// Wraps the shared frame painters, so the studio preview and the export use the same layout.
(function(){
 const KEY='reelx-split';
 const SOURCES=[...(window.rxPhysicsKinds||[]),['balls','Шарики'],['waves','Волны'],['spiral','Спираль'],['upload','Своё видео']];
 const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}};
 const st=Object.assign({on:false,source:window.rxPhysicsKinds?'trail':'balls',ratio:.5},read());
 let clip=null,clipUrl='';
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({on:st.on,source:st.source,ratio:st.ratio}))}catch(e){}};
 const active=()=>st.on&&typeof $==='function'&&$('rxMode')?.value!=='quiz'&&(st.source!=='upload'||Boolean(clip));
 window.rxSplitActive=active;
 window.rxSplitIsOn=()=>st.on;
 window.rxSplitSet=on=>{st.on=Boolean(on);save();document.getElementById('rxSplitBox')?._sync?.()};

 // Procedural loops: drawn in code, so they are always available and always exportable.
 function loop(ctx,w,h,t){
  if(window.rxPhysicsDraw?.(st.source,ctx,w,h,t))return;
  const u=Math.min(w,h);
  if(st.source==='waves'){
   const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0B1E5B');g.addColorStop(1,'#03223A');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   const colors=['#8B7BFF','#3DD6F5','#FF7AC8','#5BE3B0','#FFD166'];
   for(let k=0;k<colors.length;k++){ctx.beginPath();const base=h*(.2+k*.16),amp=u*.07;ctx.moveTo(0,h);for(let x=0;x<=w;x+=w/48){ctx.lineTo(x,base+Math.sin(x/w*Math.PI*3+t*(1.2+k*.35)+k)*amp)}ctx.lineTo(w,h);ctx.closePath();ctx.globalAlpha=.55;ctx.fillStyle=colors[k];ctx.fill()}
   ctx.globalAlpha=1;return;
  }
  if(st.source==='spiral'){
   ctx.fillStyle='#0A0D24';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);ctx.rotate(t*.9);
   const n=28;for(let i=n;i>0;i--){const r=u*.62*i/n;ctx.beginPath();for(let a=0;a<=6;a++){const ang=a/6*Math.PI*2+i*.18+Math.sin(t+i*.2)*.25;const px=Math.cos(ang)*r,py=Math.sin(ang)*r;a?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();ctx.fillStyle='hsl('+((i*13+t*60)%360)+' 85% '+(i%2?58:38)+'%)';ctx.fill()}
   ctx.restore();return;
  }
  // balls: bouncing marbles leaving soft trails
  ctx.fillStyle='#120F33';ctx.fillRect(0,0,w,h);
  const n=14;for(let i=0;i<n;i++){
   const sx=.37+i*.137,sy=.53+i*.211,r=u*(.035+(i%4)*.012);
   const px=r+Math.abs(((t*w*sx*.35+i*w*.31)%(2*(w-2*r)))-(w-2*r));
   const py=r+Math.abs(((t*h*sy*.35+i*h*.17)%(2*(h-2*r)))-(h-2*r));
   const g=ctx.createRadialGradient(px-r*.35,py-r*.35,r*.1,px,py,r);const hue=(i*29+t*40)%360;
   g.addColorStop(0,'hsl('+hue+' 100% 85%)');g.addColorStop(1,'hsl('+hue+' 85% 50%)');
   ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();
  }
 }
 function drawCover(ctx,e,w,h){
  const iw=e.videoWidth,ih=e.videoHeight;if(!iw||!ih){ctx.fillStyle='#120F33';ctx.fillRect(0,0,w,h);return}
  const s=Math.max(w/iw,h/ih);ctx.drawImage(e,(w-iw*s)/2,(h-ih*s)/2,iw*s,ih*s);
 }
 function bottom(ctx,w,h,t){
  if(st.source==='upload'&&clip){if(clip.paused)clip.play().catch(()=>{});drawCover(ctx,clip,w,h)}else loop(ctx,w,h,t);
 }

 const paintScene=rxGradeScene;
 rxGradeScene=function(ctx,w,h,time,video,media,zoom,framing,effect){
  if(!active())return paintScene.apply(this,arguments);
  const top=Math.round(h*st.ratio/2)*2;
  ctx.save();ctx.beginPath();ctx.rect(0,0,w,top);ctx.clip();paintScene.call(this,ctx,w,top,time,video,media,zoom,media?'cover':framing,effect);ctx.restore();
  ctx.save();ctx.beginPath();ctx.rect(0,top,w,h-top);ctx.clip();ctx.translate(0,top);bottom(ctx,w,h-top,time||0);ctx.restore();
  ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(0,top-1,w,2);
 };
 const paintCaption=rxCaption;
 rxCaption=function(ctx,text,w,h){
  if(!active()||h<=w)return paintCaption.apply(this,arguments);
  // The original draws the box ending at 79% of the height; move that edge just below the seam.
  ctx.save();ctx.translate(0,h*st.ratio+w*.09-h*.79);paintCaption.call(this,ctx,text,w,h);ctx.restore();
 };

 function setClip(file){
  if(clipUrl)URL.revokeObjectURL(clipUrl);clip=null;clipUrl='';
  if(!file)return;
  clipUrl=URL.createObjectURL(file);clip=document.createElement('video');clip.src=clipUrl;clip.muted=true;clip.loop=true;clip.playsInline=true;clip.preload='auto';
  clip.addEventListener('loadeddata',()=>window.edSchedule?.(),{once:true});clip.play().catch(()=>{});
 }
 const repaint=()=>{if(typeof edClearOutput==='function'&&!rxBusy)edClearOutput();window.edSchedule?.()};

 function panel(){
  const box=document.createElement('section');box.className='rxSplitBox';box.id='rxSplitBox';
  box.innerHTML='<h3>Формат кадра</h3><div class="rxSplitSeg" role="group" aria-label="Формат кадра"><button type="button" data-on="0">Обычное видео</button><button type="button" data-on="1">Сплит-скрин</button></div>'+
   '<div class="rxSplitMore"><p class="rxSplitNote">Сверху — основное видео из «Медиа», снизу — залипательное видео, титры посередине.</p><label for="rxSplitSource">Нижнее видео</label><select id="rxSplitSource">'+SOURCES.map(([k,l])=>'<option value="'+k+'">'+l+'</option>').join('')+'</select>'+
   '<label class="rxSplitFile" for="rxSplitFile">Файл для нижней половины</label><input id="rxSplitFile" type="file" accept="video/*"><small id="rxSplitStatus" role="status"></small>'+
   '<label for="rxSplitRatio">Высота верхнего видео: <output id="rxSplitRatioOut"></output></label><input id="rxSplitRatio" type="range" min="40" max="65" step="5"></div>';
  const sync=()=>{
   box.querySelectorAll('.rxSplitSeg button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.on==='1')===st.on)));
   box.querySelector('.rxSplitMore').hidden=!st.on;
   const up=st.source==='upload';box.querySelector('.rxSplitFile').hidden=!up;box.querySelector('#rxSplitFile').hidden=!up;
   box.querySelector('#rxSplitSource').value=st.source;box.querySelector('#rxSplitRatio').value=Math.round(st.ratio*100);box.querySelector('#rxSplitRatioOut').textContent=Math.round(st.ratio*100)+'%';
   box.querySelector('#rxSplitStatus').textContent=up?(clip?'Видео загружено.':'Выберите видео для нижней половины.'):'';
   const quick=document.getElementById('rxSplitQuick');if(quick)quick.setAttribute('aria-pressed',String(st.on));
  };
  box.querySelectorAll('.rxSplitSeg button').forEach(b=>b.onclick=()=>{st.on=b.dataset.on==='1';save();sync();repaint()});
  box.querySelector('#rxSplitSource').onchange=e=>{st.source=e.target.value;save();sync();repaint()};
  box.querySelector('#rxSplitFile').onchange=e=>{setClip(e.target.files[0]);sync();repaint()};
  box.querySelector('#rxSplitRatio').oninput=e=>{st.ratio=Number(e.target.value)/100;save();sync();repaint()};
  box._sync=sync;sync();return box;
 }
 function mount(){
  const media=document.getElementById('ed-media');if(!media||document.getElementById('rxSplitBox'))return;
  const box=panel();media.querySelector('.ed-window-head')?.after(box);
  const tools=document.querySelector('.ed-preview-tools'),guides=document.getElementById('edNewBg');
  if(tools&&!document.getElementById('rxSplitQuick')){
   const quick=document.createElement('button');quick.type='button';quick.id='rxSplitQuick';quick.textContent='Сплит-скрин';quick.setAttribute('aria-pressed',String(st.on));
   quick.onclick=()=>{st.on=!st.on;save();box._sync();repaint()};
   guides?guides.before(quick):tools.append(quick);
  }
 }
 if(typeof edLayout==='function'){const layout=edLayout;edLayout=function(){const r=layout.apply(this,arguments);mount();return r}}
 window.rxSplitMount=mount;
})();
