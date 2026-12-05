// ReelX manual mode: no auto-montage. The studio keeps text, media, sound (with a voice recorder),
// caption style and colour filters. Everything is chosen by hand; Export renders text + voice in one tap.
(function(){
 const hide=el=>{if(el){el.hidden=true;el.classList.add('rxGone')}};
 function stylePane(){
  const pane=document.getElementById('ed-style');if(!pane||pane.dataset.manual)return;pane.dataset.manual='1';
  if(typeof edAutoActive!=='undefined')edAutoActive=null;
  const head=pane.querySelector('.ed-window-head');
  let keep=null;
  for(const child of [...pane.children]){
   if(child===head)continue;
   if(child.tagName==='DETAILS'&&child.querySelector('#rxGradePanel,#rxStylePanel')){keep=child;continue}
   hide(child); // theme family, theme cards, "my themes", notes
  }
  if(head?.querySelector('h2'))head.querySelector('h2').textContent='Стиль';
  if(keep){
   keep.open=true;const sum=keep.querySelector('summary');if(sum)sum.textContent='Фильтры и стиль текста';
   for(const id of ['rxMotion','rxTransition']){const s=document.getElementById(id);if(!s)continue;s.value=id==='rxMotion'?'none':'cut';s.dispatchEvent(new Event('change',{bubbles:true}));hide(s);if(s.previousElementSibling?.tagName==='LABEL')hide(s.previousElementSibling)}
  }
  for(const sel of ['#edDock-style span','#edTab-style']){const el=document.querySelector(sel);if(el)el.textContent='Стиль'}
  document.getElementById('edDock-style')?.setAttribute('aria-label','Стиль');
 }
 function soundPane(){
  const pane=document.getElementById('ed-voice');if(!pane||pane.dataset.manual)return;pane.dataset.manual='1';
  const music=document.getElementById('edThemeMusic');if(music){music.checked=false;music.dispatchEvent(new Event('input',{bubbles:true}));hide(music.closest('label'))}
  const box=document.createElement('section');box.className='rxRec';box.id='rxRec';
  box.innerHTML='<h3>Голос за кадром</h3><p class="rxRecNote">Запишите голос под свой текст — он попадёт в ролик вместе с титрами.</p><div class="rxRecRow"><button type="button" class="primary" id="rxRecBtn">● Записать голос</button><button type="button" id="rxRecClear" hidden>Удалить запись</button></div><small id="rxRecStatus" role="status"></small>';
  pane.querySelector('.ed-window-head')?.after(box);
  let rec=null,chunks=[],stream=null,started=0,timer=0;
  const btn=box.querySelector('#rxRecBtn'),clear=box.querySelector('#rxRecClear'),status=box.querySelector('#rxRecStatus');
  const setVoice=file=>{
   const input=document.getElementById('rxVoice'),source=document.getElementById('rxVoiceSource');if(!input||!source)return;
   const dt=new DataTransfer();if(file)dt.items.add(file);input.files=dt.files;
   source.value=file?'upload':'none';source.dispatchEvent(new Event('change',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
   clear.hidden=!file;
  };
  btn.onclick=async()=>{
   if(rec&&rec.state==='recording'){rec.stop();return}
   if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status.textContent='Этот браузер не умеет записывать звук. Загрузите готовый аудиофайл ниже.';return}
   try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){status.textContent='Нет доступа к микрофону. Разрешите его в настройках браузера.';return}
   const type=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'';
   chunks=[];rec=new MediaRecorder(stream,type?{mimeType:type}:undefined);
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   rec.onstop=()=>{clearInterval(timer);stream.getTracks().forEach(t=>t.stop());btn.textContent='● Записать заново';btn.classList.remove('rxRecOn');
    const mime=rec.mimeType||type||'audio/webm',ext=mime.includes('mp4')?'m4a':'webm';
    const file=new File(chunks,'Голос '+new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})+'.'+ext,{type:mime});
    if(!file.size){status.textContent='Запись пустая. Попробуйте ещё раз.';return}
    setVoice(file);status.textContent='Голос записан: '+Math.round((Date.now()-started)/1000)+' сек.';
   };
   rec.start();started=Date.now();btn.textContent='■ Остановить';btn.classList.add('rxRecOn');
   timer=setInterval(()=>{status.textContent='Идёт запись… '+Math.round((Date.now()-started)/1000)+' сек.'},500);status.textContent='Идёт запись… 0 сек.';
  };
  clear.onclick=()=>{setVoice(null);status.textContent='Запись удалена.';btn.textContent='● Записать голос'};
  if(document.getElementById('rxVoice')?.files?.length)clear.hidden=false;
 }
 function textPane(){
  const pane=document.getElementById('ed-text');if(!pane||pane.dataset.manual)return;pane.dataset.manual='1';
  const actions=pane.querySelector('.rxActions');
  if(actions&&!document.getElementById('rxTextClear')){
   const del=document.createElement('button');del.type='button';del.id='rxTextClear';del.textContent='Удалить текст';
   del.onclick=()=>{const d=document.getElementById('draft');if(!d||!d.value.trim())return;if(!confirm('Удалить текст ролика?'))return;d.value='';d.dispatchEvent(new Event('input',{bubbles:true}))};
   actions.append(del);
  }
  const make=document.getElementById('rxScriptMake');if(make)make.textContent='✦ Написать текст по теме';
 }

 // Quiz-only style controls show up only for a quiz.
 function quizControls(){
  const quiz=document.getElementById('rxMode')?.value==='quiz';
  const layout=document.getElementById('rxStyleLayout'),sounds=document.getElementById('rxStyleSounds');
  for(const el of [layout,layout?.previousElementSibling?.tagName==='LABEL'?layout.previousElementSibling:null,sounds?.closest('label')])if(el){el.hidden=!quiz;el.classList.toggle('rxGone',!quiz)}
 }
 document.addEventListener('change',e=>{if(e.target.id==='rxMode'||e.target.id==='preset')setTimeout(quizControls,0)},true);
 function apply(){stylePane();soundPane();textPane();quizControls()}
 window.rxManualApply=apply;
 if(typeof edLayout==='function'){const layout=edLayout;edLayout=function(){const r=layout.apply(this,arguments);apply();return r}}

 // One-time cleanup: auto-montage themes used to switch on colour filters that stayed saved.
 try{if(!localStorage.getItem('reelx-look-reset-v1')){const look=JSON.parse(localStorage.getItem('reelx-look')||'{}')||{};Object.assign(look,{rxEffect:'none',rxBrightness:'100',rxContrast:'100',rxSaturation:'100',rxMotion:'none',rxTransition:'cut'});localStorage.setItem('reelx-look',JSON.stringify(look));localStorage.setItem('reelx-look-reset-v1','1');
  for(const [id,v] of Object.entries({rxEffect:'none',rxBrightness:'100',rxContrast:'100',rxSaturation:'100'})){const el=document.getElementById(id);if(el){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}}}}catch(e){}
 // Theme music and theme cuts never run.
 if(typeof edAutoActive!=='undefined')edAutoActive=null;
})();
