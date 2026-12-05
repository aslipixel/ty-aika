/* ReelX local video editor: no AI or server rendering required. */
let rxScenes=[],rxSceneTopic="",rxMediaRevision=0,rxAssets=[],rxURLs=[],rxBusy=false,rxResult=null,rxSpeech=null,rxSpeechUrl=null,rxQuizAudio=null;
function rxRelease(){for(const u of rxURLs)URL.revokeObjectURL(u);rxURLs=[]}
function rxAdd(src,kind,name,origin='local'){rxAssets.push({src,kind,name,origin,selected:true});rxList();rxMediaPreview()}
function rxList(){const el=$('rxList');if(!el)return;el.replaceChildren();rxAssets.forEach((a,i)=>{const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:8px;margin:6px 0';const check=document.createElement('input');check.type='checkbox';check.checked=a.selected;check.style.width='auto';check.onchange=()=>{a.selected=check.checked;rxMediaPreview()};const label=document.createElement('small');label.textContent=(i+1)+'. '+a.name;label.style.flex='1';const up=document.createElement('button');up.textContent='↑';up.disabled=!i;up.onclick=()=>{[rxAssets[i-1],rxAssets[i]]=[rxAssets[i],rxAssets[i-1]];rxList()};const change=document.createElement('button');change.type='button';change.textContent='Заменить';change.onclick=()=>rxReplaceLocal(a);const del=document.createElement('button');del.type='button';del.textContent='×';del.setAttribute('aria-label','Удалить материал');del.onclick=()=>{rxAssets.splice(i,1);rxList();rxMediaPreview()};row.style.flexWrap='wrap';row.append(check,label,up,change,del);el.append(row)})}
function rxPanel(){if($('rxEditor'))return;const el=document.createElement('section');el.id='rxEditor';el.className='panel';el.innerHTML='<h2>2. Оформление</h2><div id="rxStylePanel"></div><small id="rxMediaHint">Выбранные материалы используются в видео в указанном порядке.</small><div id="rxList"></div><div id="rxSceneBox"><label>План съёмки для ролика</label><select id="rxShot"><option value="auto">Авто — по смыслу сцены</option><option value="wide">Дальний — объект целиком</option><option value="medium">Средний план</option><option value="close">Крупный — детали</option></select><small>Выбор влияет на поиск материалов. Флаги и логотипы всегда целиком. Для уже найденных кадров нажмите «Другой кадр».</small><button id="rxAutoScenes" class="primary">✦ Автоматический монтаж по сценам</button><small id="rxSceneStatus"></small><div id="rxSceneList"></div></div><select id="rxMode" hidden aria-label="Тип монтажа"><option value="standard">Обычный ролик</option><option value="quiz">Викторина — по выбранной теме</option></select><div id="rxQuizBox" hidden><label>Количество вопросов</label><select id="rxQuizCount"><option>3</option><option selected>5</option><option>6</option><option>7</option><option>10</option></select><button id="rxQuizReset">Обновить вопросы по теме</button><label>Вопросы (можно редактировать)</label><div id="rxQuizFields"></div><small>В видео правильный ответ появится после таймера. Вопросы соответствуют выбранной теме. Для флагов используются встроенные рисунки.</small><canvas id="rxQuizPreview" width="360" height="640" style="width:100%;max-height:420px;object-fit:contain;display:block;margin:10px 0"></canvas><button id="rxQuizPlay">Показать анимацию вопроса</button></div><label for="rxVoiceSource">Источник озвучки</label><select id="rxVoiceSource"><option value="none">Без голоса — только экранный текст</option><option value="upload">Своё аудио / голосовое сообщение</option><option value="gemini">Gemini TTS</option><option value="deepseek">DeepSeek TTS — эксперимент</option></select><div id="rxTtsBox" hidden><div id="rxGeminiFields" hidden><input id="rxGeminiKey" type="password" hidden><button type="button" class="rxSecondary" onclick="go(\'Настройки\')">Ключ Gemini: Настройки → Голос</button><label>Голос</label><select id="rxGeminiVoice"><option>Kore</option><option>Aoede</option><option>Puck</option><option>Charon</option><option>Orus</option></select></div><label id="rxTtsLabel">Озвучка</label><textarea id="rxSpeechText" rows="3" placeholder="Текст для озвучки. Если пусто — используется сценарий."></textarea><select id="rxVoiceId"><option value="stella">Stella — женский</option><option value="tide">Tide — мужской</option></select><button id="rxVoiceGenerate">Создать озвучку DeepSeek</button><audio id="rxSpeechPlayer" controls style="display:none;width:100%;margin:8px 0"></audio><small id="rxSpeechStatus"></small></div><div id="rxUploadBox" hidden><label>Загрузить своё аудио</label><input id="rxVoice" type="file" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none"><button class="primary" id="rxVoiceBrowse" type="button">📁 Выбрать аудио из файлов</button><small>MP3, WAV, M4A (Диктофон iPhone), AAC, OGG, OPUS и другие форматы, поддерживаемые устройством. Фильтр файлов отключён, чтобы голосовые сообщения не были скрыты. Сначала сохраните сообщение в «Файлы».</small><p id="rxVoiceInfo" aria-live="polite"></p><audio id="rxUploadedPreview" controls style="display:none;width:100%"></audio></div><fieldset class="rxSync" id="rxSyncPanel"><legend>Текст и голос</legend><label><input id="rxCaptions" type="checkbox" checked style="width:auto"> Титры из сценария</label><output id="rxCaptionDelayVal" for="rxCaptionDelay" aria-live="polite">Вместе · 0 сек.</output><input id="rxCaptionDelay" aria-label="Сдвиг титров относительно голоса" type="range" min="-1" max="1" step="0.1" value="0"><div class="rxActions"><button type="button" id="rxCaptionEarlier">Текст раньше</button><button type="button" id="rxCaptionZero">0 сек.</button><button type="button" id="rxCaptionLater">Текст позже</button></div><small>Если текст опаздывает, нажмите «Текст раньше». Шаг 0,1 сек., максимум 1 сек. Работает с озвучкой и титрами в обычных роликах.</small></fieldset><details id="rxVideoAdvanced" class="rxAdvanced"><summary>Дополнительно: музыка, картинка и титры</summary><label>Фоновая музыка</label><input id="rxMusic" type="file" accept="audio/*"><label>Громкость музыки</label><input id="rxVolume" type="range" min="0" max="100" value="15"><label for="rxAspect">Размер кадра<select id="rxAspect"><option value="vertical">9:16 — Reels / Shorts</option><option value="horizontal">16:9 — YouTube</option></select></label><label for="rxQuality">Качество</label><select id="rxQuality"><option value="auto" selected>Авто — по производительности</option><option value="720">HD 720p</option><option value="1080">Full HD 1080p</option></select><label for="rxFormat">Формат файла<select id="rxFormat"><option value="mp4">MP4 (H.264, если поддерживается)</option><option value="webm">WebM</option></select></label><button id="rxBenchmark">Проверить производительность</button><small id="rxBenchmarkResult"></small><label id="rxFrameField" for="rxFraming">Как показать клип<select id="rxFraming"><option value="auto" selected>Авто (заполняет 9:16)</option><option value="cover">На весь экран (обрезает края)</option><option value="contain">Целиком (с фоном по краям)</option><option value="smart">Бережная обрезка</option></select><small>«На весь экран» заполняет кадр для всех клипов. «Целиком» оставляет фон вокруг широкого видео.</small><button type="button" id="rxFramePreview">Проверить кадр и титры</button></label><label>Движение кадра</label><select id="rxMotion"><option value="none">Без движения</option><option value="in">Плавное приближение</option><option value="out">Плавное отдаление</option></select><label>Переход между сценами</label><select id="rxTransition"><option value="fade">Плавное затемнение</option><option value="cut">Обычная смена</option><option value="flash">Короткая светлая вспышка</option></select><textarea id="rxText" rows="3" placeholder="Чистый текст диктора или титров, без инструкций монтажа."></textarea><input id="rxFade" type="checkbox" checked hidden></details><button class="primary" id="rxCreate">▶ Создать видео</button><button id="rxStop" disabled>Остановить</button><progress id="rxProgress" max="100" value="0" style="width:100%;margin-top:12px"></progress><p id="rxStatus" aria-live="polite"></p><canvas id="rxCanvas" style="width:auto;height:auto;max-width:100%;max-height:420px;margin:0 auto;display:none;background:black;border-radius:12px"></canvas><video id="rxOutput" controls playsinline style="display:none;width:100%"></video><a id="rxDownload" style="display:none;color:#aabfff;padding:12px" download>Скачать видео</a><p><small>Монтаж происходит на устройстве в реальном времени. Не закрывайте экран. MP4 и WebM выбираются явно. При отсутствии поддержки MP4 приложение покажет ошибку. Звук исходных клипов пока отключён. Титры распределяются приблизительно, не распознаются по голосу.</small></p>'; $('view').append(el);$('rxCreate').onclick=rxRender;$('rxVoice').onchange=rxAudioInfo;$('rxVoiceBrowse').onclick=()=>$('rxVoice').click();$('rxAutoScenes').onclick=rxPrepareScenes;$('rxBenchmark').onclick=()=>rxBenchmark(true);rxSceneList();$('rxVoiceGenerate').onclick=rxGenerateVoice;$('rxStop').onclick=()=>rxBusy=false;rxList();rxQuizInit();$('rxShot').value=localStorage.getItem('reelx-shot')||'auto';$('rxShot').onchange=()=>{localStorage.setItem('reelx-shot',$('rxShot').value);$('rxSceneStatus').textContent='План изменён. Для нового поиска нажмите автоматический монтаж или замените отдельный кадр.'};rxGradeMount(el);rxLookInit();rxCaptionDelayInit();rxBrowseInit();rxStyleInit()}
function rxWait(el,event){return new Promise((resolve,reject)=>{let timer;const clean=()=>{clearTimeout(timer);el.removeEventListener(event,ok);el.removeEventListener('error',bad)};const ok=()=>{clean();resolve(el)};const bad=()=>{clean();reject(new Error('Не удалось загрузить материал: '+(el.currentSrc||el.src).slice(0,100)))};el.addEventListener(event,ok,{once:true});el.addEventListener('error',bad,{once:true});timer=setTimeout(bad,25000)})}
async function rxLoad(a){const e=document.createElement(a.kind==='video'?'video':'img');e.crossOrigin='anonymous';if(a.kind==='video'){e.muted=true;e.playsInline=true;e.loop=true;e.preload='auto'}const wait=rxWait(e,a.kind==='video'?'loadeddata':'load');e.src=a.src;await wait;return e}
function rxFrameScale(iw,ih,w,h,mode){const contain=Math.min(w/iw,h/ih),cover=Math.max(w/iw,h/ih);return mode==='contain'||(mode==='smart'&&cover/contain>1.25)?contain:cover}
function rxDraw(ctx,e,w,h,zoom=1,mode='contain'){const iw=e.videoWidth||e.naturalWidth,ih=e.videoHeight||e.naturalHeight;if(!iw||!ih)return;const scale=rxFrameScale(iw,ih,w,h,mode),cover=Math.max(w/iw,h/ih);ctx.save();if(scale<cover-.00001){const b=cover*1.12;ctx.save();ctx.filter='blur('+Math.round(w*.035)+'px) brightness(.46)';ctx.drawImage(e,(w-iw*b)/2,(h-ih*b)/2,iw*b,ih*b);ctx.restore();zoom=1}const z=scale*zoom;ctx.drawImage(e,(w-iw*z)/2,(h-ih*z)/2,iw*z,ih*z);ctx.restore()}
function rxChunks(s){const words=s.trim().split(/\s+/).filter(Boolean);let chunks=[],line=[];for(const word of words){line.push(word);if(line.length>=6||(line.length>=3&&/[.!?…]$/.test(word))){chunks.push(line.join(' '));line=[]}}if(line.length)chunks.push(line.join(' '));return chunks}
function rxCaptionPalette(){
 const p=rxStylePalette();if(rxStyle.palette!=='blue')return p;
 const topic=[$('topic')?.value,$('preset')?.value,rxCurrentTopic()].join(' ');
 if(/истор|хронолог|этот день/i.test(topic))return rxPalettes.gold;
 if(/природ|животн|хамелеон|растени/i.test(topic))return rxPalettes.green;
 if(/космос|планет|галактик/i.test(topic))return rxPalettes.purple;
 if(/океан|морск|море/i.test(topic))return rxPalettes.teal;
 return p;
}
function rxCaption(ctx,text,w,h){
 if(!text.trim())return;ctx.save();
 const portrait=h>w,u=Math.min(w,h),p=rxCaptionPalette(),limit=w*(portrait?.78:.72),words=text.trim().split(/\s+/);
 const wrap=()=>{const out=[];let line='';for(const word of words){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>limit){out.push(line);line=word}else line=next}if(line)out.push(line);return out};
 let size=Math.round(u*(portrait?.066:.072)),lines;
 do{ctx.font='800 '+size+'px system-ui, sans-serif';lines=wrap();if(lines.length<=3||size<=Math.round(u*.043))break;size--}while(true);
 const lh=size*1.14,padX=u*.032,padY=u*.024,boxW=Math.min(limit,Math.max(...lines.map(l=>ctx.measureText(l).width)))+2*padX,boxH=lines.length*lh+2*padY,x=(w-boxW)/2,y=h*(portrait?.79:.86)-boxH;
 ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,boxW,boxH,u*.022);else ctx.rect(x,y,boxW,boxH);
 const tint=ctx.createLinearGradient(x,y,x+boxW,y+boxH);tint.addColorStop(0,p.top+'ed');tint.addColorStop(1,p.bottom+'f2');ctx.fillStyle=tint;ctx.fill();ctx.strokeStyle=p.stroke;ctx.lineWidth=u*.0024;ctx.stroke();
 ctx.fillStyle=p.accent;ctx.fillRect(w/2-u*.04,y+u*.010,u*.08,u*.003);
 ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle';lines.forEach((line,i)=>ctx.fillText(line,w/2,y+padY+(i+.5)*lh,limit));ctx.restore();
}
async function rxPreviewFrame(){
 const button=$('rxFramePreview'),status=$('rxStatus'),canvas=$('rxCanvas');if(rxBusy||!button||button.disabled)return;
 button.disabled=true;status.textContent='Готовим кадр…';let media,styleVideo;
 try{
  const a=rxAssets.find(z=>z.selected&&rxAllowedKind(z.kind,$('background').value));
  if(!a&&rxStyle.bg==='none')throw Error('Сначала добавьте фото или видео в «Оформление».');
  if(rxStyle.bg!=='none'&&rxStyle.bg!=='animated')styleVideo=await rxStyleLoadVideo();
  if(a)media=await rxLoad(a);
  if(!button.isConnected||rxBusy)return;
  const horizontal=$('rxAspect').value==='horizontal',w=horizontal?640:360,h=horizontal?360:640,mode=a?rxAssetFraming(a,$('rxFraming').value,horizontal):'contain';
  canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{alpha:false});
  rxGradeScene(ctx,w,h,0,styleVideo,media,1,mode,a?.filter||$('rxEffect').value);
  if($('rxCaptions').checked){const line=rxChunks(rxNarrationText())[0];if(line)rxCaption(ctx,line,w,h)}
  canvas.style.display='block';status.textContent='Первый кадр · '+(horizontal?'16:9':'9:16')+' · '+(mode==='cover'?'на весь экран':mode==='contain'?'целиком':'бережная обрезка');canvas.scrollIntoView({block:'nearest'});
 }catch(e){if(button.isConnected&&!rxBusy)status.textContent=e.message}
 finally{for(const clip of [media,styleVideo])if(clip?.tagName==='VIDEO'){clip.pause();clip.removeAttribute('src');clip.load()}button.disabled=false}
}
async function rxRender(){
 if(rxBusy)return;
 const status=$('rxStatus'),btn=$('rxCreate'),stop=$('rxStop'),progress=$('rxProgress'),canvas=$('rxCanvas'),output=$('rxOutput'),download=$('rxDownload');
 const quiz=$('rxMode').value==='quiz'?rxQuizRead():null;const bg=$('background').value;const selected=quiz?[]:rxAssets.filter(a=>a.selected&&rxAllowedKind(a.kind,bg));const planned=!quiz&&rxSceneTopic===rxCurrentTopic()&&rxScenes.length>0&&selected.length===rxScenes.length&&selected.every((a,i)=>a.sceneId===rxScenes[i].id);
 if(quiz&&(!quiz.length||quiz.some(q=>!q.question||q.options.some(o=>!o)))){status.textContent='Заполните все вопросы и ответы.';return}
 if(!quiz&&!selected.length&&rxStyle.bg==='none'){status.textContent='Нет материалов выбранного типа. Найдите фон или загрузите свой файл.';return}
 if(!window.MediaRecorder||!canvas.captureStream){status.textContent='Этот браузер не поддерживает локальный экспорт. Попробуйте Chrome на компьютере или Android.';return}
 rxBusy=true;btn.disabled=true;stop.disabled=false;output.style.display='none';download.style.display='none';progress.value=0;let ac,stream,rec,frames=[],sources=[],tracks=[],media=[],completed=false,styleVideo=null;
 try{
 const voiceSource=$('rxVoiceSource').value,voice=voiceSource==='upload'?$('rxVoice').files[0]:rxIsTts(voiceSource)&&!quiz?rxSpeech:null,music=$('rxMusic').files[0],volume=Number($('rxVolume').value)/100,quality=$('rxQuality').value==='auto'?(await rxBenchmark(false)).quality:Number($('rxQuality').value),horizontal=$('rxAspect').value==='horizontal',effect=$('rxEffect').value,fade=$('rxFade').checked,caption=$('rxCaptions').checked;
 const cleanText=rxNarrationText();const chunks=rxChunks(cleanText);if(!quiz&&caption&&!chunks.length)throw Error('В тексте обнаружены команды монтажа. Нажмите «Автоматический монтаж по сценам» или введите только слова диктора.');
 const candidates=$('rxFormat').value==='mp4'?['video/mp4;codecs=avc1.420028,mp4a.40.2','video/mp4;codecs=avc1.420028','video/mp4']:['video/webm;codecs=vp8,opus','video/webm'];
 const framing=$('rxFraming').value;
 const mime=candidates.find(t=>MediaRecorder.isTypeSupported(t));if(!mime)throw Error('Выбранный формат не поддерживается браузером. Выберите другой формат экспорта.');
 if(voiceSource==='upload'&&!voice)throw Error('Загрузите файл озвучки.');if(rxIsTts(voiceSource)&&(!quiz&&!voice||quiz&&(!rxQuizAudio||rxQuizAudio.signature!==JSON.stringify(quiz))))throw Error('Сначала создайте озвучку для текущего сценария или вопросов.');
 const soundtrack=!quiz&&!music&&$('edThemeMusic')?.checked&&edAutoActive?.beats?edAutoActive:null;
 if(voice||music||soundtrack||quiz&&(rxIsTts(voiceSource)||rxStyle.layout==='viral'&&rxStyle.sounds!==false)){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Обработка аудио не поддерживается');ac=new AC();await ac.resume()}
 status.textContent='Подготовка материалов…';let voiceBuffer,musicBuffer;
 if(voice)voiceBuffer=await ac.decodeAudioData(await voice.arrayBuffer());
 if(soundtrack)musicBuffer=reelScore(ac,soundtrack);
 if(music)musicBuffer=await ac.decodeAudioData(await music.arrayBuffer());
 let quizSchedule=null;const sync=rxCaptionTiming(rxReadCaptionDelay(),!quiz&&caption&&Boolean(voiceBuffer));const baseLength=quiz?(voiceBuffer?Math.max(duration,voiceBuffer.duration+quiz.length*2):duration):voiceBuffer?voiceBuffer.duration:Math.max(duration,caption?rxReadingSeconds(cleanText):0,planned&&caption?rxScenes.reduce((sum,z)=>sum+rxReadingSeconds(z.narration),0):0);const length=baseLength+sync.extra;if(!quiz&&voiceBuffer&&caption&&rxReadingSeconds(cleanText)>length*1.35)throw Error('Голос короче текста. Запишите голос под весь текст или сократите текст.');if(!Number.isFinite(length)||length<=0||length>600)throw Error('В этой версии максимальная длительность 10 минут.');
 let quizBuffers=[];if(quiz&&rxIsTts(voiceSource)){for(const pair of rxQuizAudio.blobs){quizBuffers.push(await Promise.all(pair.map(async b=>ac.decodeAudioData(await b.arrayBuffer()))))}const span=length/quiz.length;if(quizBuffers.some(([q,a])=>q.duration>span*.70-.15||a.duration>span*.30-.15))throw Error('Озвучка не помещается в выбранную длительность. Увеличьте длительность или уменьшите число вопросов.');}if(quiz&&voiceBuffer){quizSchedule=rxQuizSchedule(quiz,voiceBuffer,length);}
 const captionLines=planned?rxScenes.flatMap((scene,i)=>rxChunks(scene.narration).map(text=>({text,scene:i}))):chunks.map(text=>({text,scene:-1}));const exactSceneText=planned&&rxNormalizeText(cleanText)===rxNormalizeText(rxScenes.map(z=>z.narration).join(' '));const cueLines=exactSceneText?captionLines:chunks.map(text=>({text,scene:-1}));const cues=!quiz&&voiceBuffer&&cueLines.length?rxVoiceCues(cueLines,voiceBuffer):null;
 if(rxStyle.bg!=='none'&&rxStyle.bg!=='animated'){try{styleVideo=await rxStyleLoadVideo();await styleVideo.play()}catch(e){if(styleVideo){styleVideo.pause();styleVideo.removeAttribute('src');styleVideo.load()}styleVideo=null;throw Error('Не удалось загрузить выбранный видеофон. Выберите анимированный фон или другой файл.')}}for(const a of selected){if(!rxBusy)throw Error('Остановлено');media.push(await rxLoad(a))}
 const cuts=reelSegments(selected,length,edAutoActive,planned?rxScenes:null);
 const w=horizontal?Math.round(quality*16/9/2)*2:quality,h=horizontal?quality:Math.round(quality*16/9/2)*2;
 canvas.width=w;canvas.height=h;canvas.style.display='block';const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='black';ctx.fillRect(0,0,w,h);if(quiz)rxQuizFrame(ctx,w,h,quiz,0,length,quizSchedule?.slots,styleVideo);else rxGradeScene(ctx,w,h,0,styleVideo,media[0],1,media[0]?rxAssetFraming(selected[0],framing,horizontal):'contain',selected[0]?.filter||effect)
 // Verify cross-origin media can actually be exported before recording.
 ctx.getImageData(0,0,1,1);
 stream=canvas.captureStream(30);tracks.push(...stream.getTracks());
 if(ac){const dest=ac.createMediaStreamDestination();for(const t of dest.stream.getAudioTracks()){stream.addTrack(t);tracks.push(t)}const add=(buffer,gain,loop)=>{const src=ac.createBufferSource(),g=ac.createGain();src.buffer=buffer;src.loop=loop;g.gain.value=gain;src.connect(g).connect(dest);sources.push(src)};if(voiceBuffer&&!quizSchedule){add(voiceBuffer,1,false);sources[sources.length-1]._delay=sync.voiceStart}if(quizSchedule){for(const clip of quizSchedule.clips){add(voiceBuffer,1,false);const src=sources[sources.length-1];src._delay=clip.at;src._offset=clip.from;src._duration=clip.to-clip.from}}if(musicBuffer)add(musicBuffer,volume,true);if(quiz&&rxStyle.layout==='viral'&&rxStyle.sounds!==false){const b=rxViralChime(ac);for(let i=0;i<quiz.length;i++){add(b,.22,false);sources[sources.length-1]._delay=quizSchedule?quizSchedule.slots[i].reveal:(i+.7)*length/quiz.length}}if(quizBuffers.length){const span=length/quiz.length;quizBuffers.forEach(([q,a],i)=>{add(q,1,false);sources[sources.length-1]._delay=i*span;add(a,1,false);sources[sources.length-1]._delay=i*span+span*.70})}}
 rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:quality===1080?6500000:3500000});const done=new Promise((resolve,reject)=>{rec.ondataavailable=e=>{if(e.data.size)frames.push(e.data)};rec.onstop=resolve;rec.onerror=()=>reject(Error('Ошибка записи видео'))});
 let current=-1,renderedFrames=0,lastReport=-1;const first=media[0];if(first&&first.tagName==='VIDEO'){const at=(selected[0].sourceOffset||0)%first.duration;if(window.rxVideoReady)await rxVideoReady(first,at);else{first.currentTime=at;await first.play()}}
 if(!rxBusy)throw Error('Остановлено');rec.start(1000);const audioStart=ac?ac.currentTime:0;sources.forEach(s=>{if(s._duration)s.start(audioStart+(s._delay||0),s._offset,s._duration);else s.start(audioStart+(s._delay||0))});const start=performance.now();
 await new Promise((resolve,reject)=>{
  const period=1000/30;
  let nextFrame=performance.now();
  function scheduleFrame(){
   nextFrame=Math.max(nextFrame+period,performance.now());
   setTimeout(()=>tick(performance.now()),Math.max(0,nextFrame-performance.now()));
  }
  function tick(now){try{if(!rxBusy){resolve();return}const t=ac?Math.max(0,ac.currentTime-audioStart):(now-start)/1000;if(t>=length){completed=true;resolve();return}if(document.hidden){reject(Error('Экран был скрыт. Для корректного экспорта оставьте приложение открытым.'));return}renderedFrames++;if(quiz){rxQuizFrame(ctx,w,h,quiz,t,length,quizSchedule?.slots,styleVideo);progress.value=t/length*100;status.textContent='Монтаж: '+Math.floor(t)+' / '+Math.ceil(length)+' сек.';scheduleFrame();return}const cue=cues?rxCueAt(cues,t):null;const timing=!media.length?{i:0,start:0,span:length}:planned&&exactSceneText&&cue&&cue.scene>=0?rxCueSceneTiming(cues,cue.scene,length):planned?rxSceneTiming(rxScenes,length,t):cuts.find(c=>t<c.start+c.span)||cuts.at(-1);const i=timing.i,span=timing.span,local=t-timing.start,e=media[i];if(e&&i!==current){if(current>=0&&media[current].tagName==='VIDEO')media[current].pause();current=i;if(e.tagName==='VIDEO'&&e.paused){e.currentTime=(selected[i].sourceOffset||0)%e.duration;e.play().catch(reject)}}const motion=$('rxMotion').value,frac=Math.max(0,Math.min(1,local/Math.max(.01,span)));rxGradeScene(ctx,w,h,t,styleVideo,e,motion==='in'?1+frac*.07:motion==='out'?1.07-frac*.07:1,e?rxAssetFraming(selected[i],framing,horizontal):'contain',selected[i]?.filter||effect);const transition=$('rxTransition').value;if(transition!=='cut'&&i>0&&local<.35){ctx.fillStyle=(transition==='flash'?'rgba(255,255,255,':'rgba(0,0,0,')+(1-local/.35)+')';ctx.fillRect(0,0,w,h)}if(caption&&chunks.length){const sceneChunks=planned&&(!$('rxText').value.trim()||$('rxText').value.trim()===rxScenes.map(s=>s.narration).join('\n'))?rxChunks(rxScenes[i].narration):null;const captionTime=t-sync.textStart,captionCue=cues?rxCueAt(cues,captionTime):null;const line=cues?(captionCue?.text||''):captionTime<0?'':sceneChunks?.length?rxCaptionAt(sceneChunks,Math.max(0,local-sync.textStart),span):rxCaptionAt(chunks,captionTime,baseLength);if(line)rxCaption(ctx,line,w,h);}progress.value=t/length*100;status.textContent='Монтаж: '+Math.floor(t)+' / '+Math.ceil(length)+' сек.';scheduleFrame()}catch(err){reject(err)}}tick(performance.now())});
 rec.stop();await done;if(!completed)throw Error('Монтаж остановлен.');
 const blob=new Blob(frames,{type:rec.mimeType||mime});if(!blob.size)throw Error('Запись пуста.');const check=await rxVerifyVideo(blob,length);if(rxResult)URL.revokeObjectURL(rxResult);rxResult=URL.createObjectURL(blob);output.src=rxResult;output.style.display='block';download.href=rxResult;download.download='ReelX-'+Date.now()+((rec.mimeType||mime).includes('mp4')?'.mp4':'.webm');download.textContent='⬇ Скачать '+download.download.split('.').pop().toUpperCase();download.style.display='block';progress.value=100;status.textContent='Видео готово. Сохраняем в проекты…';
 const record={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),title:($('prompt')?.value||$('topic')?.value||'ReelX видео').trim(),created:Date.now(),duration:check.duration,width:check.width,height:check.height,fpsEstimate:Math.round(renderedFrames/length),name:download.download,blob,script:$('draft')?.value||'',timeline:quiz?quiz.map((q,i)=>({start:quizSchedule?quizSchedule.slots[i].start:i*length/quiz.length,end:quizSchedule?quizSchedule.slots[i].end:(i+1)*length/quiz.length,label:q.question+' — '+q.options[q.correct]})):planned?rxScenes.map((a,i)=>{const total=rxScenes.reduce((sum,z)=>sum+z.weight,0),start=rxScenes.slice(0,i).reduce((sum,z)=>sum+z.weight,0)*length/total;return {start,end:start+a.weight*length/total,label:a.narration}}):cuts.map(c=>({start:c.start,end:c.start+c.span,label:c.asset.name}))};
 try{await rxVideoStore('put',record);status.textContent='Видео сохранено: '+check.width+'×'+check.height+' · '+check.duration.toFixed(1)+' сек. · '+Math.round(renderedFrames/length)+' отрисованных кадров/с. Проекты → Готовые видео.'}catch(e){status.textContent='Видео готово, но сохранить в проекты не удалось: '+e.message+'. Скачайте файл сейчас.'}
 const actions=document.createElement('div');actions.className='row';const library=document.createElement('button');library.textContent='Мои готовые видео';library.onclick=()=>go('Проекты');const share=document.createElement('button');share.textContent='Открыть / Поделиться';share.onclick=()=>rxShareVideo(record,share);actions.append(library,share);const prev=$('rxDoneActions');if(prev)prev.remove();actions.id='rxDoneActions';download.after(actions);
 }catch(e){status.textContent='Ошибка: '+e.message+(e.name==='SecurityError'?' — скачайте материал и добавьте его локально.':'')}
 finally{rxBusy=false;btn.disabled=false;stop.disabled=true;if(rec&&rec.state!=='inactive')try{rec.stop()}catch{};sources.forEach(s=>{try{s.stop()}catch{}});tracks.forEach(t=>t.stop());media.forEach(e=>{if(e.tagName==='VIDEO'){e.pause();e.removeAttribute('src');e.load()}});if(styleVideo){styleVideo.pause();styleVideo.removeAttribute('src');styleVideo.load()}if(ac)ac.close().catch(()=>{});canvas.style.display='none'}
}

async function rxGenerateVoice(){if($('rxVoiceSource').value==='gemini')return rxGeminiGenerate();
 const btn=$('rxVoiceGenerate'),status=$('rxSpeechStatus'),player=$('rxSpeechPlayer');
 if($('rxMode').value==='quiz'){await rxQuizGenerateVoice();return}const text=rxNarrationText(true);
 if(!text||text.length>10000){status.textContent='Введите от 1 до 10 000 символов.';return}
 if(rxBusy)return;
 if(!confirm('DeepSeek TTS — платный запрос. Русский и финский языки экспериментальные. Продолжить?'))return;
 btn.disabled=true;status.textContent='Создание озвучки…';
 try{
 const provider=localStorage.getItem('reelx-provider')||cfg.provider||'deepseek';
 const personal=provider==='deepseek'?localStorage.getItem('reelx-personal'):'';
 const owner=localStorage.getItem('reelx-owner');
 if(!personal&&!owner)throw Error('Для озвучки подключите DeepSeek или код владельца в настройках.');
 const r=await fetch('https://reelx-ai.asl-icopal.workers.dev/api',{method:'POST',headers:{'Content-Type':'application/json',...(personal?{'X-Provider-Key':personal}:{Authorization:'Bearer '+owner})},body:JSON.stringify({action:'tts',provider:'deepseek',text,voice_id:$('rxVoiceId').value,format:'wav'})});
 if(!r.ok||!(r.headers.get('content-type')||'').includes('audio/')){let err;try{err=(await r.json()).error}catch{}throw Error(err||'Сервер TTS ещё не подключён или вернул неподдерживаемый ответ (HTTP '+r.status+').')}
 const blob=await r.blob();if(!blob.size)throw Error('Пустой аудиофайл.');
 if(rxSpeechUrl)URL.revokeObjectURL(rxSpeechUrl);rxSpeech=blob;rxSpeechUrl=URL.createObjectURL(blob);player.src=rxSpeechUrl;player.style.display='block';$('rxVoice').value='';status.textContent='Озвучка готова и будет использована при монтаже.';
 }catch(e){status.textContent='Озвучка недоступна: '+e.message+' Можно загрузить готовый MP3/WAV.'}finally{btn.disabled=false}
}

/* Built-in accurate flag drawings and editable quiz cards. */
const rxCountries=[
 ['jp','Япония'],['fr','Франция'],['de','Германия'],['it','Италия'],['fi','Финляндия'],['se','Швеция'],['br','Бразилия'],['cn','Китай'],['us','США'],['ua','Украина'],['pl','Польша'],['id','Индонезия'],['at','Австрия'],['nl','Нидерланды']
];
function rxShuffle(a){return [...a].sort(()=>Math.random()-.5)}
function rxQuizDefaults(n){let groups=[rxCountries.slice(0,5),rxCountries.slice(5,9),rxCountries.slice(9)];let order=groups.flatMap(rxShuffle).slice(0,n);return order.map(([flag,name])=>{let options=rxShuffle([name,...rxShuffle(rxCountries.filter(c=>c[0]!==flag)).slice(0,2).map(c=>c[1])]);return {flag,question:'Чей это флаг?',options,correct:options.indexOf(name)}})}
let rxQuizData=[],rxPreviewRun=0,rxQuizTopic="",rxQuizRequest=0;
function rxCurrentTopic(){return ($('prompt')?.value.trim()||$('topic')?.value||'').trim()}
function rxFlagTopic(t){return /^(страны и флаги|флаги(?: стран| мира)?|угадай флаг|викторина (?:по|про) флагам?|flags(?: of the world)?)$/i.test(t.trim())||/^(?:викторина |угадай )?(?:флаг[и ]|flags?\b)/i.test(t.trim())}
function rxQuizInit(){const mode=$('rxMode'),source=$('rxVoiceSource'),p=$('preset');
const sync=()=>{const quiz=mode.value==='quiz';$('rxQuizBox').hidden=!quiz;$('rxFrameField').hidden=quiz;$('rxFramePreview').hidden=quiz;$('rxSyncPanel').hidden=quiz;$('rxSceneBox').hidden=quiz;$('rxList').hidden=quiz;if($('rxMaterialsStep'))$('rxMaterialsStep').hidden=quiz;$('rxMediaHint').textContent=quiz?'Викторина использует встроенное оформление. Фон из Pixabay пока не применяется.':'Выбранные материалы используются в видео в указанном порядке.';if($('rxMediaPanel'))$('rxMediaPanel').hidden=quiz;if($('rxDifficulty'))$('rxDifficulty').hidden=!quiz;if($('rxBackgroundField'))$('rxBackgroundField').hidden=quiz;$('rxTtsBox').hidden=!rxIsTts(source.value);$('rxGeminiFields').hidden=source.value!=='gemini';$('rxVoiceId').hidden=source.value!=='deepseek';$('rxUploadBox').hidden=source.value!=='upload';$('rxSpeechText').hidden=mode.value==='quiz';$('rxVoiceGenerate').textContent=(mode.value==='quiz'?'Озвучить вопросы и ответы ':'Создать озвучку ')+(source.value==='gemini'?'Gemini':'DeepSeek');if(mode.value==='quiz')rxQuizShow();rxGradeSyncSource()};
const topicChanged=()=>{const t=rxCurrentTopic();if(t!==rxQuizTopic){rxQuizRequest++;rxQuizTopic=t;rxQuizAudio=null;rxQuizData=[];if(mode.value==='quiz'){if($('draft'))$('draft').value='';draft='';rxQuizShow()}}};
if(p&&/викторина|вопрос|флаг/i.test(p.value))mode.value='quiz';if(p)p.addEventListener('change',()=>{mode.value=/викторина|вопрос|флаг/i.test(p.value)?'quiz':'standard';topicChanged();sync()});mode.onchange=()=>{topicChanged();sync()};source.onchange=()=>{rxSpeech=null;rxQuizAudio=null;sync()};$('rxGeminiKey').value=localStorage.getItem('reelx-gemini-tts')||(localStorage.getItem('reelx-provider')==='gemini'?localStorage.getItem('reelx-personal')||'':'');$('rxGeminiKey').onchange=()=>{localStorage.setItem('reelx-gemini-tts',$('rxGeminiKey').value.trim());rxSpeech=null;rxQuizAudio=null};$('rxGeminiVoice').onchange=()=>{rxSpeech=null;rxQuizAudio=null};
$('topic')?.addEventListener('change',topicChanged);$('prompt')?.addEventListener('input',topicChanged);
if(rxQuizData.length)$('rxQuizCount').value=String(rxQuizData.length);
$('rxQuizCount').onchange=$('rxQuizReset').onclick=()=>rxQuizGenerate();
$('rxQuizPlay').onclick=()=>{let q=rxQuizRead();if(!q.length)return;let id=++rxPreviewRun,start=performance.now(),len=duration,c=$('rxQuizPreview');function frame(now){if(id!==rxPreviewRun||!c.isConnected)return;let t=(now-start)/1000;rxQuizFrame(c.getContext('2d'),c.width,c.height,q,Math.min(t,len-.01),len);if(t<len)requestAnimationFrame(frame)}requestAnimationFrame(frame)};topicChanged();sync()}
async function rxQuizGenerate(){const topic=rxCurrentTopic(),n=Number($('rxQuizCount').value),id=++rxQuizRequest,box=$('rxQuizFields');rxQuizTopic=topic;rxQuizAudio=null;rxQuizData=[];rxQuizShow();if(!topic||topic==='Своя тема'||topic==='Выберите тему'){box.textContent='Выберите тему или напишите свой запрос.';return false}if(rxFlagTopic(topic)){rxQuizData=rxQuizDefaults(n);rxQuizShow();rxQuizPublish();return true}box.textContent='Создаём вопросы по теме: '+topic+'…';try{const key=localStorage.getItem('reelx-personal'),owner=localStorage.getItem('reelx-owner');const prompt='Создай ровно '+n+' вопросов викторины на русском языке по теме '+JSON.stringify(topic)+'. Сложность: '+$('difficulty').value+'. Для каждого вопроса три коротких варианта ответа, ровно один правильный. Вопросы должны быть самодостаточными, без ссылок на отсутствующее фото, без флагов, если тема не флаги. Верни только JSON массив объектов {"question":"...","options":["...","...","..."],"correct":0}, где correct индекс 0,1,2. Никакого Markdown и пояснений.';const r=await fetch('https://reelx-ai.asl-icopal.workers.dev/api',{method:'POST',headers:{'Content-Type':'application/json',...(key?{'X-Provider-Key':key}:{Authorization:'Bearer '+(owner||'')})},body:JSON.stringify({action:'script',provider:localStorage.getItem('reelx-provider')||'deepseek',topic:prompt,preset:'JSON викторина',duration,background:'Фото',difficulty:$('difficulty').value})});const data=await r.json();if(!r.ok)throw Error(data.error||'HTTP '+r.status);let raw=data.text;if(typeof raw==='string'){let a=raw.indexOf('['),b=raw.lastIndexOf(']');if(a<0||b<a)throw Error('ИИ не вернул JSON');raw=JSON.parse(raw.slice(a,b+1))}if(!Array.isArray(raw)||raw.length!==n||raw.some(q=>typeof q.question!=='string'||!q.question.trim()||!Array.isArray(q.options)||q.options.length!==3||q.options.some(o=>typeof o!=='string'||!o.trim())||!Number.isInteger(q.correct)||q.correct<0||q.correct>2))throw Error('Некорректный формат вопросов');if(id!==rxQuizRequest||!box.isConnected)return false;rxQuizData=raw.map(q=>({flag:'',question:q.question,options:q.options,correct:q.correct}));rxQuizShow();rxQuizPublish();return true}catch(e){if(id===rxQuizRequest&&box.isConnected)box.textContent='Не удалось создать вопросы: '+e.message+'. Нажмите «Обновить вопросы по теме» для повтора.';return false}}
function rxQuizRead(){return rxQuizData.map(q=>({flag:q.flag,question:q.question.trim(),options:q.options.map(o=>o.trim()),correct:q.correct}))}
function rxQuizShow(){const box=$('rxQuizFields');if(!box)return;box.replaceChildren();if(!rxQuizData.length){box.textContent='Нажмите «Создать сценарий» или «Обновить вопросы по теме». ';const c=$('rxQuizPreview');if(c)c.getContext('2d').clearRect(0,0,c.width,c.height);return}rxQuizData.forEach((q,i)=>{let item=document.createElement('details');item.open=false;let summary=document.createElement('summary');summary.textContent='Вопрос '+(i+1)+' · '+(rxCountries.find(c=>c[0]===q.flag)?.[1]||q.question);item.append(summary);let select=document.createElement('select');select.add(new Option('Без флага — свой вопрос',''));rxCountries.forEach(c=>select.add(new Option(c[1],c[0])));select.value=q.flag;select.onchange=()=>{q.flag=select.value;if(q.flag){let name=rxCountries.find(c=>c[0]===q.flag)[1];q.question='Чей это флаг?';q.options[q.correct]=name}rxQuizAudio=null;rxQuizShow();rxQuizPublish()};if(rxFlagTopic(rxQuizTopic)||q.flag)item.append(select);const field=(value,placeholder,change)=>{let el=document.createElement('input');el.value=value;el.placeholder=placeholder;el.oninput=()=>{change(el.value);rxQuizAudio=null;rxQuizPublish();rxQuizStill()};return el};item.append(field(q.question,'Вопрос',v=>q.question=v));q.options.forEach((o,j)=>item.append(field(o,'Ответ '+(j+1),v=>q.options[j]=v)));let answer=document.createElement('select');q.options.forEach((_,j)=>answer.add(new Option('Правильный ответ '+(j+1),String(j))));answer.value=String(q.correct);answer.onchange=()=>{q.correct=Number(answer.value);rxQuizAudio=null;rxQuizPublish();rxQuizStill()};item.append(answer);box.append(item)});rxQuizStill()}
function rxQuizStill(){const c=$('rxQuizPreview');if(c)rxQuizFrame(c.getContext('2d'),c.width,c.height,rxQuizRead(),0,duration)}
function rxFlag(ctx,code,x,y,w,h){ctx.save();ctx.translate(x,y);ctx.scale(w/300,h/200);const r=(a,b,c,d,color)=>{ctx.fillStyle=color;ctx.fillRect(a,b,c,d)},circle=(a,b,rad,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(a,b,rad,0,Math.PI*2);ctx.fill()},poly=(pts,color)=>{ctx.fillStyle=color;ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fill()},star=(a,b,rad,color,rot=-Math.PI/2)=>{let pts=[];for(let i=0;i<10;i++){let t=rot+i*Math.PI/5,z=i%2?rad*.382:rad;pts.push([a+Math.cos(t)*z,b+Math.sin(t)*z])}poly(pts,color)};
 r(0,0,300,200,'white');
 const stripes=(colors,vertical=false)=>colors.forEach((c,i)=>vertical?r(i*300/colors.length,0,300/colors.length,200,c):r(0,i*200/colors.length,300,200/colors.length,c));
 if(code==='jp')circle(150,100,60,'#bc002d');
 if(code==='fr')stripes(['#0055a4','#fff','#ef4135'],true);
 if(code==='de')stripes(['#000','#dd0000','#ffce00']);
 if(code==='it')stripes(['#009246','#fff','#ce2b37'],true);
 if(code==='fi'){r(82,0,55,200,'#003580');r(0,72,300,55,'#003580')}
 if(code==='se'){r(0,0,300,200,'#006aa7');r(90,0,38,200,'#fecc00');r(0,81,300,38,'#fecc00')}
 if(code==='br'){r(0,0,300,200,'#009b3a');poly([[150,17],[280,100],[150,183],[20,100]],'#ffdf00');circle(150,100,51,'#002776');ctx.save();ctx.beginPath();ctx.arc(150,100,51,0,Math.PI*2);ctx.clip();ctx.strokeStyle='white';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(98,86);ctx.quadraticCurveTo(150,82,204,120);ctx.stroke();for(let i=0;i<13;i++)star(117+(i*19)%65,104+(i*11)%34,2,'white');ctx.restore()}
 if(code==='cn'){r(0,0,300,200,'#de2910');star(50,50,30,'#ffde00');[[100,20],[120,40],[120,65],[100,85]].forEach(([a,b])=>star(a,b,10,'#ffde00',Math.atan2(50-b,50-a)))}
 if(code==='us'){stripes(Array.from({length:13},(_,i)=>i%2?'white':'#b31942'));r(0,0,121,200*7/13,'#0a3161');for(let i=0;i<9;i++)for(let j=0;j<(i%2?5:6);j++)star(10+(i%2?10:0)+j*20,7+i*11.6,4.2,'white')}
 if(code==='ua')stripes(['#0057b7','#ffd700']);if(code==='pl')stripes(['#fff','#dc143c']);if(code==='id')stripes(['#ce1126','#fff']);if(code==='at')stripes(['#ed2939','#fff','#ed2939']);if(code==='nl')stripes(['#ae1c28','#fff','#21468b']);ctx.restore()}
function rxQuizFrame(ctx,w,h,questions,t,length,slots,styleVideo=null){const n=questions.length;if(!n)return;if(rxStyle.layout==='viral')return rxViralFrame(ctx,w,h,questions,t,length,slots,styleVideo);const i=slots?Math.max(0,slots.findIndex((z,j)=>t<z.end||j===n-1)):Math.min(n-1,Math.floor(t/(length/n))),span=slots?slots[i].end-slots[i].start:length/n,local=t-(slots?slots[i].start:i*span),q=questions[i],revealAt=slots?slots[i].reveal-slots[i].start:span*.70,reveal=local>=revealAt;const scale=Math.min(w/360,h/640),ox=(w-360*scale)/2,oy=(h-640*scale)/2;const p=rxStylePalette();rxGradeScene(ctx,w,h,t,styleVideo,null,1,'contain',$('rxEffect')?.value);ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);const round=(x,y,a,b,r,fill,stroke)=>{ctx.beginPath();ctx.roundRect(x,y,a,b,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()}};const txt=(s,x,y,size,color='#fff',align='center',max=290)=>{ctx.font='700 '+size+'px system-ui';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(s,x,y,max)};
 txt('REELX QUIZ',180,49,12,p.light);txt('ВОПРОС '+(i+1)+' / '+n,180,77,16);
 for(let j=0;j<n;j++){let y=116+j*Math.min(35,320/n);round(11,y,26,26,9,j===i?p.accent:j<i?'#1e775d':p.card);txt(String(j+1),24,y+13,12)}
 if(q.flag)txt(q.question,195,114,23,'#fff','center',285);else txt('ВЫБЕРИ ОТВЕТ',195,114,16,p.light);
 if(q.flag){round(54,142,282,181,15,p.card,p.stroke);ctx.save();ctx.beginPath();ctx.roundRect(61,149,268,167,11);ctx.clip();rxFlag(ctx,q.flag,61,149,268,167);ctx.restore()}else{round(54,142,282,181,15,p.card,p.stroke);let words=q.question.split(/\s+/),lines=[],line='';ctx.font='700 21px system-ui';for(const word of words){let next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>250){lines.push(line);line=word}else line=next}if(line)lines.push(line);let fs=Math.min(21,145/Math.max(1,lines.length));lines.forEach((l,j)=>txt(l,195,232+(j-(lines.length-1)/2)*(fs+5),fs,'#fff','center',255))}
 let remain=Math.max(0,Math.ceil(revealAt-local));round(57,337,276,8,4,p.card);round(57,337,Math.max(1,276*Math.max(0,1-local/Math.max(.1,revealAt))),8,4,p.accent);txt(reveal?'ПРАВИЛЬНЫЙ ОТВЕТ':remain+' сек.',195,364,15,reveal?'#55e8a8':p.light);
 q.options.forEach((o,j)=>{let yes=reveal&&j===q.correct;round(54,386+j*57,282,48,13,yes?'#125a43':p.card,yes?'#54e6a1':p.stroke);round(65,394+j*57,32,32,10,yes?'#269e71':p.stroke);txt(yes?'✓':String.fromCharCode(65+j),81,410+j*57,17);txt(o,112,410+j*57,19,yes?'#c5ffe4':'white','left',211)});
 txt(reveal?'Следующий вопрос…':'Успей ответить!',195,584,16,p.light);ctx.restore()}
async function rxQuizGenerateVoice(){const q=rxQuizRead(),status=$('rxSpeechStatus'),btn=$('rxVoiceGenerate');if(!confirm('Создать '+q.length*2+' платных запросов DeepSeek TTS? Русский язык экспериментальный.'))return;btn.disabled=true;rxQuizAudio=null;try{const provider=localStorage.getItem('reelx-provider')||cfg.provider||'deepseek',personal=provider==='deepseek'?localStorage.getItem('reelx-personal'):'',owner=localStorage.getItem('reelx-owner');if(!personal&&!owner)throw Error('Подключите DeepSeek или код владельца.');const voice=$('rxVoiceId').value;async function speak(text){const r=await fetch('https://reelx-ai.asl-icopal.workers.dev/api',{method:'POST',headers:{'Content-Type':'application/json',...(personal?{'X-Provider-Key':personal}:{Authorization:'Bearer '+owner})},body:JSON.stringify({action:'tts',provider:'deepseek',text,voice_id:voice,format:'wav'})});if(!r.ok||!(r.headers.get('content-type')||'').includes('audio/'))throw Error('Сервер TTS пока недоступен (HTTP '+r.status+').');return r.blob()}let blobs=[];for(let i=0;i<q.length;i++){status.textContent='Озвучка вопроса '+(i+1)+' / '+q.length;blobs.push([await speak(q[i].question),await speak(q[i].options[q[i].correct])])}rxQuizAudio={signature:JSON.stringify(q),blobs};status.textContent='Озвучка готова: вопросы и ответы будут воспроизводиться при показе и раскрытии.';if(rxSpeechUrl)URL.revokeObjectURL(rxSpeechUrl);rxSpeechUrl=URL.createObjectURL(blobs[0][0]);$('rxSpeechPlayer').src=rxSpeechUrl;$('rxSpeechPlayer').style.display='block'}catch(e){status.textContent=e.message+' Выберите свой аудиофайл или без голоса.'}finally{btn.disabled=false}}

/* Persistent on-device completed videos. IndexedDB stores actual video bytes. */
function rxVideoStore(op,value){return new Promise((resolve,reject)=>{let req;try{req=indexedDB.open('reelx-video-library',1)}catch(e){reject(e);return}req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('videos'))db.createObjectStore('videos',{keyPath:'id'})};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Хранилище занято другой вкладкой'));req.onsuccess=()=>{const db=req.result;let tx;try{tx=db.transaction('videos',op==='list'?'readonly':'readwrite');const store=tx.objectStore('videos'),r=op==='list'?store.getAll():op==='put'?store.put(value):store.delete(value);tx.oncomplete=()=>{db.close();resolve(r.result)};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||r.error||Error('Не удалось сохранить файл'))}}catch(e){db.close();reject(e)}}})}
let rxLibraryURLs=[];
function rxLibraryClear(){for(const url of rxLibraryURLs)URL.revokeObjectURL(url);rxLibraryURLs=[]}
function rxTime(s){s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function rxShareVideo(record,button){const file=new File([record.blob],record.name,{type:record.blob.type||'video/mp4'});if(navigator.share&&navigator.canShare?.({files:[file]})){navigator.share({files:[file],title:record.title}).catch(e=>{if(e.name!=='AbortError')alert('Не удалось открыть меню отправки. Используйте Скачать.')});return}const url=URL.createObjectURL(record.blob);const a=document.createElement('a');a.href=url;a.download=record.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);if(button)button.textContent='Файл отправлен в загрузки'}
async function rxShowLibrary(){const host=$('rxLibrary');if(!host)return;rxLibraryClear();host.textContent='Загрузка видео…';try{const records=await rxVideoStore('list');if(!host.isConnected)return;host.replaceChildren();if(!records.length){host.textContent='Пока нет сохранённых видео. Новые ролики сохраняются автоматически после монтажа.';return}records.sort((a,b)=>b.created-a.created);for(const r of records){const panel=document.createElement('section');panel.className='panel';const title=document.createElement('h3');title.textContent=r.title;const info=document.createElement('small');info.textContent=new Date(r.created).toLocaleString('ru')+' · '+rxTime(r.duration)+' · '+(r.blob.size/1048576).toFixed(1)+' МБ';const v=document.createElement('video');v.controls=true;v.playsInline=true;v.preload='metadata';v.style.cssText='display:block;width:100%;max-height:380px;margin:12px 0;background:#080d20';const url=URL.createObjectURL(r.blob);rxLibraryURLs.push(url);v.src=url;const row=document.createElement('div');row.className='row';const download=document.createElement('a');download.href=url;download.download=r.name;download.textContent='↓ Скачать файл';download.style.cssText='padding:12px;color:#b8c5ff';const share=document.createElement('button');share.textContent='Открыть / Поделиться';share.onclick=()=>rxShareVideo(r,share);const del=document.createElement('button');del.textContent='Удалить';del.onclick=async()=>{if(!confirm('Удалить это видео с устройства?'))return;try{await rxVideoStore('delete',r.id);await rxShowLibrary()}catch(e){alert(e.message)}};row.append(download,share,del);const details=document.createElement('details');const sum=document.createElement('summary');sum.textContent='Монтажная дорожка';details.append(sum);for(const scene of r.timeline||[]){const line=document.createElement('p');line.textContent=rxTime(scene.start)+' – '+rxTime(scene.end)+' · '+scene.label;details.append(line)}if(r.script){const p=document.createElement('pre');p.textContent=r.script;details.append(p)}panel.append(title,info,v,row,details);host.append(panel)}}catch(e){if(host.isConnected)host.textContent='Не удалось открыть хранилище: '+e.message}}
async function rxImportVideo(input){const f=input.files[0];if(!f)return;try{await rxVideoStore('put',{id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),title:f.name,created:Date.now(),duration:0,name:f.name,blob:f,timeline:[],script:''});await rxShowLibrary()}catch(e){alert('Не удалось импортировать: '+e.message)}finally{input.value=''}}

/* Structured scenes, explicit narration and bounded automatic media search. */
function rxNarrationText(voice=false){
 const spoken=voice?$('rxSpeechText')?.value.trim():'',override=$('rxText')?.value.trim(),raw=$('draft')?.value||'';
 const input=spoken||override||raw;
 return rxOwnNarration?input.trim():rxCleanNarration(input);
}
function rxCleanNarration(raw){
 if(raw&&typeof raw==='object'){if(Array.isArray(raw))return raw.map(rxCleanNarration).filter(Boolean).join('\n');return rxCleanNarration(raw.narration||raw.text||raw.script||raw.facts||raw.content||'')}
 let str=String(raw||'').replace(/<br\s*\/?>/gi,'\n').replace(/\*\*/g,'').replace(/^\s*```(?:json|text|markdown)?\s*|\s*```\s*$/gi,'').trim();
 if(/^[{\[]/.test(str)){try{return rxCleanNarration(JSON.parse(str))}catch{}}
 const label=/^(?:текст диктора|текст за кадром|голос за кадром|закадровый голос|озвучка|диктор|voiceover|narration|текст)\s*(?:\([^)]{0,70}\))?\s*:\s*/i;
 const tech=/^(?:кадр|сцена|монтаж|музыка|визуал(?:ьный ряд)?|эффекты?|тайминг|название|текст на экране|переход|видеоряд|фон|звук)\s*(?:[:№#]|\d|$)/i;
 const lines=str.split(/\n+/).map(l=>l.trim().replace(/^[#*]+\s*/,'').replace(/^\s*(?:\[?\d{1,2}:\d{2}(?:\s*[-–—]\s*\d{1,2}:\d{2})?\]?\s*[-–—:]?\s*)/,'').trim());const speech=[],ordinary=[];
 for(let line of lines){if(!line||/^[-|:\s]+$/.test(line))continue;const marked=label.test(line);if(marked)line=line.replace(label,'').replace(/^[«“"]|[»”"]$/g,'');else if(tech.test(line)||/^\[.*\]$/.test(line)||/^\(.*\)$/.test(line))continue;else if(line.includes('|')){const cells=line.split('|').map(x=>x.trim()).filter(Boolean);const spoken=cells.find(x=>label.test(x));if(spoken)line=spoken.replace(label,'');else continue}line=line.replace(/^(?:факт\s*)?\d{1,2}[.)]\s*/i,'').replace(/^[-•]\s+/,'').replace(/^\s*(?:факт\s+\d+)\s*:\s*/i,'').trim();if(!line||tech.test(line))continue;if(marked)speech.push(line);ordinary.push(line)}
 return (speech.length?speech:ordinary).join('\n').trim()
}
function rxReadingSeconds(text){return rxChunks(text).reduce((sum,c)=>sum+Math.max(1.8,c.split(/\s+/).length/2.1),0)}
function rxCaptionAt(chunks,t,duration){const weights=chunks.map(c=>Math.max(1.8,c.split(/\s+/).length/2.1)),total=weights.reduce((a,b)=>a+b,0);let elapsed=0;for(let i=0;i<chunks.length;i++){elapsed+=weights[i]*duration/total;if(t<elapsed||i===chunks.length-1)return chunks[i]}return ''}
function rxParseScenes(raw){let x=raw;if(typeof x==='string'){let a=x.indexOf('['),b=x.lastIndexOf(']');if(a<0||b<a)throw Error('ИИ не вернул список сцен');x=JSON.parse(x.slice(a,b+1))}if(!Array.isArray(x)||!x.length||x.length>24)throw Error('Неверное количество сцен');return x.map((s,i)=>{if(typeof s.narration!=='string'||!s.narration.trim()||typeof s.query!=='string'||!s.query.trim())throw Error('Сцена '+(i+1)+' без текста или поискового запроса');let narration=rxCleanNarration(s.narration);if(!narration)throw Error('Сцена '+(i+1)+' содержит технические команды');return {id:'scene-'+i,narration,query:s.query.trim().slice(0,100),kind:s.kind==='video'?'video':'image',shot:['wide','medium','close'].includes(s.shot)?s.shot:'auto',weight:Math.max(1,rxReadingSeconds(narration))}})}
function rxSceneTiming(scenes,length,t){const total=scenes.reduce((n,s)=>n+s.weight,0);let start=0;for(let i=0;i<scenes.length;i++){let span=length*scenes[i].weight/total;if(t<start+span||i===scenes.length-1)return {i,start,span};start+=span}}

const rxPixabayCacheKey='reelx-pixabay-search-v1',rxPixabayCooldownKey='reelx-pixabay-cooldown-v1',rxPixabayInflight=new Map();
const rxPixabayCache=(()=>{try{const rows=JSON.parse(sessionStorage.getItem(rxPixabayCacheKey)||'[]');return new Map(Array.isArray(rows)?rows:[])}catch{return new Map()}})();
let rxPixabayUntil=(()=>{try{return Number(sessionStorage.getItem(rxPixabayCooldownKey))||0}catch{return 0}})();
function rxPixabayLimited(now=Date.now()){
 const seconds=Math.max(1,Math.ceil((rxPixabayUntil-now)/1000));
 const err=new Error('Лимит запросов Pixabay. Попробуйте через '+seconds+' сек. или загрузите свой файл.');
 err.code=429;return err;
}
function rxPixabayRetryMs(response,now=Date.now()){
 const retry=response.headers.get('Retry-After'),reset=Number(response.headers.get('X-RateLimit-Reset'));
 if(retry&&Number(retry)>0)return Number(retry)*1000;
 if(retry){const until=Date.parse(retry);if(until>now)return until-now}
 return reset>0?reset*1000:60000;
}
async function rxFetchApi(body,media,key,owner){
 const r=await fetch('https://reelx-ai.asl-icopal.workers.dev/api',{method:'POST',headers:{'Content-Type':'application/json',...(key?{'X-Provider-Key':key}:{Authorization:'Bearer '+(owner||'')})},body:JSON.stringify(body)});
 let d;try{d=await r.json()}catch{if(r.ok)throw Error('Сервис вернул некорректный ответ. Попробуйте позже.')}
 if(!r.ok){
  if(media&&(r.status===429||/\bHTTP 429\b/.test(d?.error||''))){
   rxPixabayUntil=Date.now()+rxPixabayRetryMs(r);
   try{sessionStorage.setItem(rxPixabayCooldownKey,String(rxPixabayUntil))}catch{}
   throw rxPixabayLimited();
  }
  const err=new Error(d?.error||'HTTP '+r.status);err.code=r.status;throw err;
 }
 return d;
}
async function rxApi(body,media=false){
 const key=localStorage.getItem(media?'reelx-pixabay':'reelx-personal'),owner=localStorage.getItem('reelx-owner');
 if(!media)return rxFetchApi(body,false,key,owner);
 const topic=String(body.topic||'').trim().replace(/\s+/g,' ').slice(0,100),kind=body.kind;
 const cacheKey=JSON.stringify([kind,topic.toLowerCase()]),cached=rxPixabayCache.get(cacheKey);
 if(cached?.expires>Date.now())return cached.data;
 if(Date.now()<rxPixabayUntil)throw rxPixabayLimited();
 if(rxPixabayInflight.has(cacheKey))return rxPixabayInflight.get(cacheKey);
 const pending=rxFetchApi({...body,topic},true,key,owner).then(d=>{
  if(Array.isArray(d?.media)){
   for(const [k,v] of rxPixabayCache)if(!(v?.expires>Date.now()))rxPixabayCache.delete(k);
   rxPixabayCache.delete(cacheKey);rxPixabayCache.set(cacheKey,{expires:Date.now()+86400000,data:d});
   while(rxPixabayCache.size>30)rxPixabayCache.delete(rxPixabayCache.keys().next().value);
   try{sessionStorage.setItem(rxPixabayCacheKey,JSON.stringify([...rxPixabayCache]))}catch{}
  }
  return d;
 }).finally(()=>rxPixabayInflight.delete(cacheKey));
 rxPixabayInflight.set(cacheKey,pending);return pending;
}
async function rxBrowseCollect(query,kinds,goal,active=()=>true){
 const results=[],errors=[];
 for(const kind of kinds){
  if(!active())break;
  try {
   const d=await rxApi({action:'media',topic:query,kind},true),items=(d.media||[]).filter(a=>a.url&&a.kind===kind);
   results.push(...(kind==='video'?rxRankMedia(await rxMediaWithLengths(items,goal.total),query,kind,new Set(),'wide',goal.total):items));
  }catch(e){errors.push({kind,error:e});if(e.code===429)break}
 }
 return {results,errors};
}
function rxSceneList(){const el=$('rxSceneList');if(!el)return;el.replaceChildren();rxScenes.forEach((s,i)=>{let item=document.createElement('details'),head=document.createElement('summary');head.textContent=(i+1)+'. '+s.query+(s.seconds?' · '+rxSecsLabel(s.seconds):'')+' · '+(s.asset?(s.asset.kind==='video'?rxFitLabel(s.asset,s.seconds):'фото найдено'):'нет материала');item.append(head);let p=document.createElement('p');p.textContent=s.narration;item.append(p);if(s.asset){let a=document.createElement('a');a.textContent='Источник: Pixabay · '+s.asset.author;a.href=s.asset.page;a.target='_blank';a.rel='noopener';item.append(a)}el.append(item)})}
async function rxPrepareScenes(){if(rxBusy||$('rxMode').value==='quiz')return;const btn=$('rxAutoScenes'),status=$('rxSceneStatus'),topic=rxCurrentTopic(),raw=$('draft').value;btn.disabled=true;try{const revision=++rxMediaRevision,background=$('background').value,durationChoice=duration,goal=await rxBackgroundGoal(),targetDuration=goal.total,range=rxWordRange(targetDuration),n=Math.min(24,Math.max(1,Math.round(targetDuration/5)));status.textContent='Подготовка '+n+' сцен на '+rxSecsLabel(targetDuration)+'…';const shotMode=$('rxShot').value;const lockedText=rxNarrationText();const instruction='Создай '+n+' последовательных сцен для ролика длительностью '+Math.round(targetDuration)+' секунд по теме '+JSON.stringify(topic)+'. Исходный сценарий: '+(lockedText||raw).slice(0,18000)+'. Верни только JSON массив объектов {"narration":"только произносимый текст на русском, без технических указаний","query":"конкретный английский поисковый запрос для Pixabay: точный объект из произносимой фразы, 2–5 ключевых слов, подходящий объект и ракурс по смыслу сцены","kind":"image или video","shot":"wide, medium или close"}. Общий текст строго от '+range.min+' до '+range.max+' слов, цель '+range.target+'. Сохрани содержательность рассказа и естественные фразы. Не добавляй Markdown. План съёмки: '+rxShotInstruction(shotMode)+'. Флаги и логотипы только целиком, планеты целиком если речь не о конкретной детали.'+(lockedText?' ВАЖНО: раздели исходный чистый текст дословно, ничего не добавляй, не удаляй и не переставляй.':'');const d=await rxApi({action:'script',provider:localStorage.getItem('reelx-provider')||'deepseek',topic:instruction,preset:'JSON scenes',duration:targetDuration,background:$('background').value,difficulty:$('difficulty').value});let scenes=rxParseScenes(d.text);let wc=rxWordCount(scenes.map(s=>s.narration).join(' '));if(!lockedText&&(wc<range.min||wc>range.max)){status.textContent='Уточняем длину рассказа…';const fix=await rxApi({action:'script',provider:localStorage.getItem('reelx-provider')||'deepseek',topic:instruction+' Предыдущий текст содержал '+wc+' слов. Исправь объём до заданного диапазона, сохрани тему. Предыдущие сцены: '+JSON.stringify(scenes.map(({narration,query,kind})=>({narration,query,kind}))),preset:'JSON scenes',duration:targetDuration,background:$('background').value,difficulty:$('difficulty').value});try{scenes=rxParseScenes(fix.text)}catch(e){/* keep previously valid scenes */}wc=rxWordCount(scenes.map(s=>s.narration).join(' '));}if(duration!==durationChoice)throw Error('Длительность изменилась. Повторите монтаж.');if(!lockedText&&wc>range.max){scenes=rxFitScenes(scenes,range.max);wc=rxWordCount(scenes.map(s=>s.narration).join(' '));}if(lockedText&&rxNormalizeText(scenes.map(z=>z.narration).join(' '))!==rxNormalizeText(lockedText)){scenes=rxKeepNarration(scenes,lockedText);wc=rxWordCount(lockedText)}if(!scenes.length)throw Error('Не получен текст сцен.');const used=new Set();let assets=[],short=0,unknown=0;const actualGoal=lockedText||goal.source==='по озвучке'?targetDuration:Math.min(600,Math.max(targetDuration,scenes.reduce((sum,z)=>sum+rxReadingSeconds(z.narration),0)));const lengths=rxSceneLengths(scenes,actualGoal);for(let i=0;i<scenes.length;i++){if(!btn.isConnected||topic!==rxCurrentTopic()||duration!==durationChoice||revision!==rxMediaRevision||background!==$('background').value)throw Error('Тема или длительность изменилась');let s=scenes[i];const shot=rxResolveShot(s.narration,s.query,shotMode,s.shot),query=rxShotQuery(s.query,shot);s.shot=shot;s.seconds=lengths[i];status.textContent='Поиск сцены '+(i+1)+' / '+scenes.length+' · '+rxSecsLabel(s.seconds);let found;for(const kind of rxSearchKinds(background,s.kind)){found=await rxSearchShot(query,s.query,kind,used,shot,s.seconds);if(found)break}if(found){used.add(found.url);s.asset=found;if(found.kind==='video'){if(!found.duration)unknown++;else if(!rxClipCovers(found.duration,s.seconds))short++}assets.push({src:found.url,kind:found.kind,name:s.query,selected:true,sceneId:s.id,origin:'auto',shot:'auto',resolvedShot:shot,page:found.page,author:found.author,duration:found.duration||0})}}
 if(!btn.isConnected||topic!==rxCurrentTopic()||duration!==durationChoice||revision!==rxMediaRevision||background!==$('background').value)return;if(assets.length!==scenes.length)throw Error('Для '+(scenes.length-assets.length)+' сцен не найдено материалов. Прежние кадры не изменены. Уточните тему или добавьте свои файлы.');rxScenes=scenes;rxSceneTopic=topic;rxSceneList();rxAssets=assets;rxList();rxMediaPreview();const narration=scenes.map(s=>s.narration).join('\n');if(!rxOwnNarration){$('rxText').value=narration;$('rxSpeechText').value=narration;}if(!lockedText){$('draft').value=narration;draft=narration}if(!lockedText&&goal.source!=='по озвучке')rxSpeech=null;status.textContent='Сцены готовы: '+wc+' слов / '+rxSecsLabel(actualGoal)+' '+goal.source+'.'+(short?' Короткие фоны будут повторяться: '+short+'.':'')+(unknown?' Длина не определена у '+unknown+' видео.':'');
 }catch(e){if(status.isConnected)status.textContent=e.message}finally{btn.disabled=false}}
async function rxBenchmark(show){const c=document.createElement('canvas');c.width=1080;c.height=1920;const g=c.getContext('2d',{alpha:false});const t=performance.now();for(let i=0;i<24;i++){g.fillStyle=i%2?'#152743':'#394176';g.fillRect(0,0,c.width,c.height);g.font='bold 54px system-ui';g.fillStyle='white';g.fillText('ReelX performance test',70,600+i*5);g.getImageData(0,0,1,1)}const ms=(performance.now()-t)/24,quality=ms>12?720:1080;c.width=c.height=1;const out={quality,ms};if(show&&$('rxBenchmarkResult'))$('rxBenchmarkResult').textContent='Тест Canvas: '+ms.toFixed(1)+' мс/кадр. Рекомендуется '+quality+'p. Реальная скорость кодирования измеряется при экспорте.';return out}
async function rxVerifyVideo(blob,expected){const url=URL.createObjectURL(blob),v=document.createElement('video');v.preload='metadata';try{const wait=rxWait(v,'loadedmetadata');v.src=url;await wait;if(!v.videoWidth||!v.videoHeight)throw Error('Экспорт не содержит видеодорожки');const actual=Number.isFinite(v.duration)?v.duration:expected;if(Math.abs(actual-expected)>Math.max(1.5,expected*.12))throw Error('Длительность файла отличается от проекта. Повторите экспорт с открытым экраном.');return {width:v.videoWidth,height:v.videoHeight,duration:actual}}finally{v.removeAttribute('src');v.load();URL.revokeObjectURL(url)}}

function rxWordRange(seconds){return {min:Math.ceil(seconds*1.83),max:Math.floor(seconds*2.16),target:Math.round(seconds*2)}}
function rxWordCount(text){return String(text||'').trim().split(/\s+/).filter(Boolean).length}
function rxDurationBrief(seconds){const r=rxWordRange(seconds);return 'Длительность '+seconds+' секунд. Полный произносимый рассказ '+r.min+'–'+r.max+' слов (цель '+r.target+'). Не выдавай только название, краткий план или технический сценарий. Начни с интересного вступления, развивай мысль, заверши содержательным выводом. Только естественный текст диктора, без таймкодов, Markdown и указаний монтажа.'}

/* Prefer complete sentences over hard word limits. Never invent filler. */
function rxFitNarration(text,max){text=String(text||'').trim();if(rxWordCount(text)<=max)return text;const sentences=text.match(/[^.!?…]+(?:[.!?…]+[»”"]*|$)/g)||[text];let kept=[];for(const sentence of sentences){const candidate=[...kept,sentence.trim()].join(' ');if(rxWordCount(candidate)<=max)kept.push(sentence.trim());else break}if(kept.length&&rxWordCount(kept.join(' '))>=max*.60)return kept.join(' ');const words=text.split(/\s+/);return words.slice(0,max).join(' ').replace(/[,;:\s]+$/,'')+'…'}
function rxFitScenes(scenes,max){const out=[];let left=max;for(const scene of scenes){if(left<=0)break;const narration=rxFitNarration(scene.narration,left);if(!narration)continue;out.push({...scene,narration,weight:Math.max(1,rxReadingSeconds(narration))});left-=rxWordCount(narration)}return out}

function rxIsTts(source){return source==='gemini'||source==='deepseek'}
function rxWavHeader(size,rate){const h=new ArrayBuffer(44),v=new DataView(h),str=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};str(0,'RIFF');v.setUint32(4,36+size,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,size,true);return h}
async function rxGeminiSpeak(text,key,voice){const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:[{text:'Прочитай естественно на языке оригинала, без добавления слов:\n'+text}]}],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:voice}}}}})});const d=await r.json();if(!r.ok)throw Error('Gemini HTTP '+r.status+': '+String(d.error?.message||'Ошибка API').replace(/AIza[\w-]+/g,'[ключ]'));const p=d.candidates?.[0]?.content?.parts?.find(p=>p.inlineData?.data||p.inline_data?.data),a=p?.inlineData||p?.inline_data;if(!a?.data)throw Error('Gemini не вернул аудио');const bytes=Uint8Array.from(atob(a.data),c=>c.charCodeAt(0)),mime=a.mimeType||a.mime_type||'';if(String.fromCharCode(...bytes.slice(0,4))==='RIFF')return new Blob([bytes],{type:'audio/wav'});if(!/pcm|l16/i.test(mime)||bytes.length%2)throw Error('Неподдерживаемый формат аудио: '+mime);return new Blob([rxWavHeader(bytes.length,Number(mime.match(/rate=(\d+)/i)?.[1]||24000)),bytes],{type:'audio/wav'})}
async function rxGeminiGenerate(){if(rxBusy)return;const btn=$('rxVoiceGenerate'),status=$('rxSpeechStatus'),key=$('rxGeminiKey').value.trim(),voice=$('rxGeminiVoice').value,quiz=$('rxMode').value==='quiz',q=quiz?rxQuizRead():null;if(!key){status.textContent='Введите личный ключ Gemini. Секрет Cloudflare напрямую недоступен.';return}const txt=quiz?'':rxNarrationText(true);if(quiz?!q.length:!txt){status.textContent='Сначала создайте сценарий или вопросы.';return}if(!confirm('Создать озвучку Gemini? '+(quiz?q.length*2:1)+' запросов к вашему API.'))return;localStorage.setItem('reelx-gemini-tts',key);btn.disabled=true;rxSpeech=null;rxQuizAudio=null;try{let blob;if(quiz){let blobs=[];for(let i=0;i<q.length;i++){if(!btn.isConnected||$('rxVoiceSource').value!=='gemini')return;status.textContent='Озвучка '+(i+1)+' / '+q.length;blobs.push([await rxGeminiSpeak(q[i].question,key,voice),await rxGeminiSpeak(q[i].options[q[i].correct],key,voice)])}if(JSON.stringify(q)!==JSON.stringify(rxQuizRead()))throw Error('Вопросы изменились');rxQuizAudio={signature:JSON.stringify(q),blobs};blob=blobs[0][0]}else{status.textContent='Создание озвучки Gemini…';blob=await rxGeminiSpeak(txt,key,voice);if(!btn.isConnected||$('rxVoiceSource').value!=='gemini')return;rxSpeech=blob}if(rxSpeechUrl)URL.revokeObjectURL(rxSpeechUrl);rxSpeechUrl=URL.createObjectURL(blob);$('rxSpeechPlayer').src=rxSpeechUrl;$('rxSpeechPlayer').style.display='block';status.textContent='Озвучка готова и будет добавлена в видео.'}catch(e){status.textContent=e.message}finally{btn.disabled=false}}

function rxQuizSpeechParts(q){return q.flatMap(z=>[z.question+' '+z.options.map(o=>o.replace(/[.!?…]+$/,'')).join('. ')+'.','Правильный ответ: '+z.options[z.correct]+'.'])}
function rxQuizPublish(){const d=$('draft');if(!d||!rxQuizData.length)return;d.value=rxQuizSpeechParts(rxQuizRead()).join('\n\n');draft=d.value}

let rxUploadedPreviewURL=null;
async function rxAudioInfo(){const input=$('rxVoice'),file=input.files[0],info=$('rxVoiceInfo'),preview=$('rxUploadedPreview');if(!file)return;if(rxUploadedPreviewURL){URL.revokeObjectURL(rxUploadedPreviewURL);rxUploadedPreviewURL=null}preview.pause();preview.removeAttribute('src');preview.style.display='none';
if(/^video\//i.test(file.type)||/\.(mp4|mov|avi|mkv|webm|jpe?g|png|pdf|zip)$/i.test(file.name)&&!/^audio\//i.test(file.type)){input.value='';info.textContent='Это не аудиофайл. Выберите голосовое сообщение или звуковую дорожку.';return}
info.textContent='Выбран файл: '+file.name+' · '+(file.size/1048576).toFixed(2)+' МБ. Проверяем аудио…';const url=URL.createObjectURL(file),audio=new Audio();try{const wait=rxWait(audio,'loadedmetadata');audio.src=url;await wait;if(!Number.isFinite(audio.duration)||audio.duration<=0)throw Error('Неизвестная длительность');if(!info.isConnected||input.files[0]!==file)return;rxUploadedPreviewURL=URL.createObjectURL(file);preview.src=rxUploadedPreviewURL;preview.style.display='block';info.textContent=file.name+' · '+audio.duration.toFixed(1)+' сек. '+($('rxMode').value==='quiz'?'Будут добавлены паузы для ответов.':'Длительность видео будет равна аудио.')}catch(e){if(info.isConnected&&input.files[0]===file)info.textContent='Выбран '+file.name+'. Предпросмотр недоступен. Если монтаж не сможет декодировать файл, сохраните его как M4A, MP3 или WAV.'}finally{audio.removeAttribute('src');URL.revokeObjectURL(url)}}
// Approximate forced segmentation: expected text lengths, adjusted to nearby quiet intervals.
function rxQuizSchedule(quiz,buffer,length){const parts=rxQuizSpeechParts(quiz),weights=parts.map(p=>Math.max(2,p.trim().split(/\s+/).length)),total=weights.reduce((a,b)=>a+b,0),D=buffer.duration,rate=buffer.sampleRate,data=buffer.getChannelData(0),cuts=[0];let cumulative=0;for(let i=0;i<weights.length-1;i++){cumulative+=weights[i];const target=D*cumulative/total,min=cuts[i]+.12,max=D-(weights.length-i-1)*.12;let best=Math.max(min,Math.min(max,target)),score=Infinity;const radius=Math.min(.65,D/weights.length*.30);for(let t=Math.max(min,target-radius);t<=Math.min(max,target+radius);t+=.025){let sum=0,n=0;const start=Math.max(0,Math.floor((t-.025)*rate)),end=Math.min(data.length,Math.floor((t+.025)*rate));for(let k=start;k<end;k+=8){sum+=data[k]*data[k];n++}const v=Math.sqrt(sum/Math.max(1,n))+.055*Math.abs(t-target)/Math.max(.05,radius);if(v<score){score=v;best=t}}cuts.push(best)}cuts.push(D);const extra=Math.max(0,length-D)/quiz.length,slots=[],clips=[];let cursor=0;for(let i=0;i<quiz.length;i++){const a=cuts[2*i],b=cuts[2*i+1],c=cuts[2*i+2],reveal=cursor+(b-a)+extra*.8,end=reveal+(c-b)+extra*.2;slots.push({start:cursor,reveal,end});clips.push({from:a,to:b,at:cursor},{from:b,to:c,at:reveal});cursor=end}return {slots,clips}}

/* Keep the copied narration intact and align captions to measured audio activity. */
function rxNormalizeText(t){return String(t||'').trim().replace(/\s+/g,' ')}
function rxKeepNarration(scenes,text){const words=rxNormalizeText(text).split(' '),out=[];let cursor=0;const count=Math.min(scenes.length,words.length),total=scenes.slice(0,count).reduce((a,z)=>a+Math.max(1,rxWordCount(z.narration)),0);let accum=0;for(let i=0;i<count;i++){accum+=Math.max(1,rxWordCount(scenes[i].narration));let end=i===count-1?words.length:Math.max(cursor+1,Math.min(words.length-(count-i-1),Math.round(words.length*accum/total)));const narration=words.slice(cursor,end).join(' ');out.push({...scenes[i],narration,weight:rxReadingSeconds(narration)});cursor=end}return out}
function rxVoiceCues(lines,buffer){const duration=buffer.duration,rate=buffer.sampleRate,data=buffer.getChannelData(0),step=.02,size=Math.max(1,Math.round(rate*step)),rms=[];for(let i=0;i<data.length;i+=size){let sum=0,n=0;for(let j=i;j<Math.min(i+size,data.length);j+=4){sum+=data[j]*data[j];n++}rms.push(Math.sqrt(sum/Math.max(1,n)))}const sorted=[...rms].sort((a,b)=>a-b),peak=sorted[Math.floor((sorted.length-1)*.95)]||0,noise=sorted[Math.floor((sorted.length-1)*.15)]||0,threshold=Math.max(.0015,Math.min(peak*.20,Math.max(noise*2.5,peak*.055)));const active=rms.map((v,i)=>Math.max(v,rms[i-1]||0,rms[i+1]||0)>threshold);let first=active.indexOf(true),last=active.lastIndexOf(true);if(first<0){first=0;last=active.length-1}const start=Math.max(0,first*step-.06),end=Math.min(duration,(last+1)*step+.12);const prefix=[0];for(let i=0;i<rms.length;i++)prefix.push(prefix[i]+(active[i]?1:.10));const lo=Math.max(0,Math.floor(start/step)),hi=Math.min(rms.length,Math.ceil(end/step)),mass=prefix[hi]-prefix[lo],weights=lines.map(z=>Math.max(2,z.text.replace(/\s+/g,'').length)),total=weights.reduce((a,b)=>a+b,0),cuts=[start];let cum=0;for(let i=0;i<lines.length-1;i++){cum+=weights[i];const target=prefix[lo]+mass*cum/total;let k=lo;while(k<hi&&prefix[k]<target)k++;let center=k*step,min=cuts[i]+Math.min(.45,(end-start)/lines.length*.5),max=end-(lines.length-i-1)*Math.min(.45,(end-start)/lines.length*.5);center=Math.max(min,Math.min(max,center));let best=center,score=Infinity;for(let j=Math.max(lo,Math.ceil((center-.30)/step),Math.ceil(min/step));j<=Math.min(hi-1,Math.floor((center+.30)/step),Math.floor(max/step));j++){const cost=(rms[j]||0)/Math.max(.001,peak)+.35*Math.abs(j*step-center)/.30;if(cost<score){score=cost;best=j*step}}cuts.push(best)}cuts.push(end);return lines.map((z,i)=>({...z,start:cuts[i],end:cuts[i+1]}))}
function rxCueAt(cues,t){return cues.find(c=>t>=c.start&&t<c.end)||null}
function rxCueSceneTiming(cues,i,length){const group=cues.filter(c=>c.scene===i),start=group[0]?.start||0,end=group[group.length-1]?.end||length;return {i,start,span:Math.max(.01,end-start)}}

function rxAllowedKind(kind,bg){return bg==='Фото и видео'||(bg==='Видео'?kind==='video':bg==='Фото'?kind==='image':false)}
function rxSearchKinds(bg,preferred){return bg==='Видео'?['video']:bg==='Фото'?['image']:[preferred==='video'?'video':'image',preferred==='video'?'image':'video']}
function rxMediaPreview(){const host=$('media');if(!host)return;host.replaceChildren();const bg=$('background')?.value||'Фото и видео';for(const asset of rxAssets){if(!rxAllowedKind(asset.kind,bg))continue;const box=document.createElement('div'),m=document.createElement(asset.kind==='video'?'video':'img');m.src=asset.src;m.dataset.rxGradeMedia='';if(asset.kind==='video'){m.controls=true;m.playsInline=true;m.muted=true;m.preload='metadata'}else{m.loading='lazy';m.alt=asset.name}box.append(m);const label=document.createElement('small');label.textContent=(asset.selected?'✓ ':'')+asset.name+(asset.duration?' · '+rxSecsLabel(asset.duration):'');box.append(label);const controls=document.createElement('div');controls.style.cssText='display:flex;flex-direction:column;gap:4px';const swap=document.createElement('button');swap.type='button';swap.textContent='Другой кадр';swap.onclick=()=>rxFindReplacement(asset,swap);const own=document.createElement('button');own.type='button';own.textContent='Свой файл';own.onclick=()=>rxReplaceLocal(asset);const fit=document.createElement('select');fit.setAttribute('aria-label','Масштаб этого кадра');for(const [v,t] of [['','Общий масштаб'],['contain','Целиком'],['cover','На весь экран'],['smart','Авто']])fit.add(new Option(t,v));fit.value=asset.framing||'';fit.onchange=()=>asset.framing=fit.value;const shotSelect=document.createElement('select');shotSelect.setAttribute('aria-label','План съёмки этого кадра');for(const [v,t] of [['auto','План по общим настройкам'],['wide','Дальний план'],['medium','Средний план'],['close','Крупный план']])shotSelect.add(new Option(t,v));shotSelect.value=asset.shot||'auto';shotSelect.onchange=()=>{asset.shot=shotSelect.value;swap.textContent='Найти кадр с этим планом'};const filter=document.createElement('select');filter.setAttribute('aria-label','Фильтр кадра');filter.add(new Option('Общий фильтр',''));for(const [v,t] of rxFilterOptions)filter.add(new Option(t,v));filter.value=asset.filter||'';m.dataset.rxGradeOverride=filter.value;filter.onchange=()=>{asset.filter=filter.value;m.dataset.rxGradeOverride=filter.value;rxGradeUpdate()};m.style.filter=rxLookFilter(asset.filter||$('rxEffect')?.value||'none',rxLookValues());controls.append(shotSelect,swap,own,fit,filter);box.append(controls);if(asset.page){const link=document.createElement('a');link.href=asset.page;link.target='_blank';link.rel='noopener';link.textContent='Pixabay';box.append(link)}host.append(box)}if(!host.children.length){const p=document.createElement('small');p.textContent='Материалы ещё не выбраны.';host.append(p)}rxGradeSyncSource()}
function rxBackgroundChanged(){rxMediaRevision++;rxScenes=[];rxSceneTopic='';rxAssets=rxAssets.filter(a=>a.origin==='local'&&rxAllowedKind(a.kind,$('background').value));rxSceneList();rxList();rxMediaPreview();if($('rxSceneStatus'))$('rxSceneStatus').textContent='Тип фона изменён. Подберите новые материалы.'}


function rxShotInstruction(mode){return ({wide:'Дальний или общий план, весь объект в кадре',medium:'Средний план, основной объект хорошо читается',close:'Крупный план конкретной детали, без бессмысленного увеличения',auto:'Выбирай wide для целого объекта и общего вида, medium для действия, close только когда речь о конкретной детали, кратере, поверхности, механизме или текстуре'})[mode]||'По смыслу сцены'}
function rxWholeObject(n,q){return /флаг|логотип|\bflag\b|\bflags\b|\blogo\b/i.test(n+' '+q)}
function rxResolveShot(n,q,mode='auto',suggested='auto'){if(rxWholeObject(n,q))return 'wide';if(['wide','medium','close'].includes(mode))return mode;const t=n+' '+q;if(/кратер|текстур|поверхност|двигател|детал[ьи]|структур|механизм|\bcrater\b|\btexture\b|\bsurface\b|\bengine\b|\bmacro\b|\bclose.up\b/i.test(t))return 'close';if(/планет|лун[аыуеой]|космос|галактик|\bplanet\b|\bmoon\b|\bgalaxy\b|\bfull disk\b/i.test(t))return 'wide';return ['wide','medium','close'].includes(suggested)?suggested:'wide'}
function rxShotQuery(query,shot){const clean=query.replace(/\b(?:extreme close.up|close.up|macro|wide shot|wide view|medium shot|distant shot|full view|full disk|whole object|detail view)\b/gi,' ').replace(/\s+/g,' ').trim();return (clean||query)+' '+({wide:'full view',medium:'medium shot',close:'close up'}[shot]||'')}

const rxMediaLengths=new Map();
function rxClipSeconds(value){const n=Number(value);return Number.isFinite(n)&&n>0?n:0}
function rxSecsLabel(seconds){return (Math.round(seconds*10)/10).toLocaleString('ru-RU')+' сек.'}
function rxMetadataSeconds(tag,src,timeout=4200){
 return new Promise(resolve=>{
  if(!src){resolve(0);return}
  const el=document.createElement(tag);let done=false,timer;
  const finish=value=>{if(done)return;done=true;clearTimeout(timer);el.onloadedmetadata=el.onerror=null;el.removeAttribute('src');el.load();resolve(rxClipSeconds(value))};
  el.preload='metadata';if(tag==='video'){el.muted=true;el.playsInline=true}
  el.onloadedmetadata=()=>finish(el.duration);el.onerror=()=>finish(0);
  timer=setTimeout(()=>finish(0),timeout);el.src=src;el.load();
 });
}
async function rxMediaWithLengths(items,target){
 if(!target)return items;
 return Promise.all(items.map(async item=>{
  if(item.kind!=='video'||!item.url)return item;
  let length=rxClipSeconds(item.duration);
  if(!length){
   let pending=rxMediaLengths.get(item.url);
   if(!pending){
    if(rxMediaLengths.size>=128)rxMediaLengths.delete(rxMediaLengths.keys().next().value);
    pending=rxMetadataSeconds('video',item.url,2800);rxMediaLengths.set(item.url,pending);
   }
   length=await pending;
  }
  return {...item,duration:length};
 }));
}
function rxLengthScore(seconds,goal){
 if(!goal)return 0;
 if(!seconds)return -17;
 const ratio=seconds/goal;
 if(rxClipCovers(seconds,goal))return 38-9*Math.min(2,Math.max(0,Math.log2(ratio)));
 return -21+28*ratio;
}
function rxClipCovers(seconds,target){return seconds>0&&seconds+.05>=target}
async function rxBackgroundGoal(){
 const quiz=$('rxMode')?.value==='quiz';
 const text=rxNarrationText();
 const source=$('rxVoiceSource')?.value;
 const file=source==='upload'?$('rxVoice')?.files?.[0]:rxIsTts(source)&&!quiz?rxSpeech:null;
 let audio=0;
 if(file){
  const player=source==='upload'?$('rxUploadedPreview'):$('rxSpeechPlayer');
  audio=player?.getAttribute('src')?rxClipSeconds(player.duration):0;
  if(!audio){const url=URL.createObjectURL(file);try{audio=await rxMetadataSeconds('audio',url)}finally{URL.revokeObjectURL(url)}}
 }
 const captions=Boolean($('rxCaptions')?.checked);
 const reading=text&&(captions||!audio)?rxReadingSeconds(text):0;
 const base=quiz?(audio?Math.max(duration,audio+Number($('rxQuizCount')?.value||0)*2):duration):audio||Math.max(duration,reading||0);
 const total=Math.min(600,base+rxCaptionTiming(rxReadCaptionDelay(),!quiz&&captions&&Boolean(audio)).extra);
 return {total,source:audio?'по озвучке':reading>duration?'по тексту':'по настройке длительности'};
}
function rxFitLabel(item,goal){
 const seconds=rxClipSeconds(item.duration);
 if(!seconds)return 'Длина не определена';
 return rxSecsLabel(seconds)+(goal?(rxClipCovers(seconds,goal)?' · подходит':' · короче фрагмента'):'');
}
function rxSceneLengths(scenes,total){
 const weights=scenes.map(s=>Math.max(1,s.weight||1)),sum=weights.reduce((a,b)=>a+b,0);
 return weights.map(w=>w*total/sum);
}
function rxRankMedia(items,query,kind,used=new Set(),shot='wide',target=0){const tokens=query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(t=>t.length>2&&!['wide','shot','view','footage','photo','video','medium','the','and','full','close','macro','detail'].includes(t));return items.filter(a=>a.url&&a.kind===kind&&!used.has(a.url)).map((a,i)=>{const desc=[a.tags,a.title,a.description].flat().filter(Boolean).join(' ').toLowerCase(),hits=tokens.filter(t=>desc.includes(t)).length,close=/\b(macro|close.up|extreme close|detail|texture)\b/i.test(desc),wide=/\b(wide|full|whole|panorama|distant|full disk)\b/i.test(desc),medium=/\bmedium\b/i.test(desc);const score=hits*5+(shot==='close'?(close?9:0)-(wide?2:0):shot==='medium'?(medium?6:0)-(close?4:0):(wide?8:0)-(close?10:0))+(kind==='video'?rxLengthScore(rxClipSeconds(a.duration),target):0)-i*.03;return {a,score,covers:kind==='video'&&target>0&&rxClipCovers(rxClipSeconds(a.duration),target)}}).sort((a,b)=>Number(b.covers)-Number(a.covers)||b.score-a.score).map(x=>x.a)}
async function rxSearchShot(query,base,kind,used,shot,target=0){
 const search=async phrase=>{
  const data=await rxApi({action:'media',topic:phrase,kind},true);
  const items=(data.media||[]).filter(a=>a.url&&a.kind===kind&&!used.has(a.url));
  return rxMediaWithLengths(items,kind==='video'?target:0);
 };
 const first=await search(query),ranked=rxRankMedia(first,base,kind,used,shot,target),best=ranked[0];
 if(query.trim()===base.trim()||best&&(kind!=='video'||!target||rxClipCovers(best.duration,target)))return best;
 try {
  const second=await search(base),seen=new Set(first.map(a=>a.url));
  return rxRankMedia(first.concat(second.filter(a=>!seen.has(a.url))),base,kind,used,shot,target)[0];
 }catch(err){if(!best)throw err;return best}
}
function rxAssetFraming(asset,fallback,horizontal){
 const scene=rxScenes.find(z=>z.id===asset.sceneId),n=scene?.narration||'',q=scene?.query||asset.name;
 if(fallback==='cover')return 'cover';
 if(rxWholeObject(n,q))return 'contain';
 if(asset.framing)return asset.framing;
 if(fallback==='contain'||fallback==='smart')return fallback;
 if(!horizontal)return 'cover';
 const shot=rxResolveShot(n,q,asset.shot==='auto'||!asset.shot?$('rxShot')?.value||'auto':asset.shot,asset.resolvedShot||scene?.shot);
 return shot==='wide'?'contain':'smart';
}
function rxReplaceLocal(asset){if(rxBusy)return;const input=document.createElement('input');input.type='file';input.accept='image/*,video/*';input.onchange=()=>{const f=input.files[0];if(!f||!rxAssets.includes(asset))return;const kind=f.type.startsWith('video/')?'video':f.type.startsWith('image/')?'image':'';if(!kind||!rxAllowedKind(kind,$('background').value)){alert('Выберите файл подходящего типа фона.');return}const src=URL.createObjectURL(f);rxURLs.push(src);Object.assign(asset,{src,kind,name:f.name,origin:'local',page:'',author:'',sourceOffset:0,duration:0});const scene=rxScenes.find(z=>z.id===asset.sceneId);if(scene)scene.asset={url:src,kind,author:'Свой файл'};rxList();rxMediaPreview();rxSceneList();$('view').dispatchEvent(new CustomEvent('reelx-clip-replaced',{detail:asset}))};input.click()}
async function rxFindReplacement(asset,button){if(rxBusy)return;const scene=rxScenes.find(z=>z.id===asset.sceneId),query=prompt('Что должно быть на этом кадре? Например: Venus planet wide view',scene?.query||rxCurrentTopic());if(!query?.trim())return;const oldSrc=asset.src;button.disabled=true;button.textContent='Поиск…';try{const used=new Set(rxAssets.map(a=>a.src));const shot=rxResolveShot(scene?.narration||'',query,asset.shot&&asset.shot!=='auto'?asset.shot:$('rxShot').value,scene?.shot);const target=scene?.seconds||(await rxBackgroundGoal()).total/Math.max(1,rxAssets.filter(a=>a.selected).length);const found=await rxSearchShot(rxShotQuery(query,shot),query,asset.kind,used,shot,target);if(!found)throw Error('Других подходящих материалов не найдено. Измените запрос или загрузите свой файл.');if(!rxAssets.includes(asset)||asset.src!==oldSrc||!button.isConnected)return;Object.assign(asset,{src:found.url,sourceOffset:0,kind:found.kind,name:query.trim(),resolvedShot:shot,origin:'search',page:found.page,author:found.author,duration:found.duration||0});if(scene){scene.query=query.trim();scene.asset=found}rxList();rxMediaPreview();rxSceneList();$('view').dispatchEvent(new CustomEvent('reelx-clip-replaced',{detail:asset}))}catch(e){alert(e.message)}finally{button.disabled=false;button.textContent='Другой кадр'}}

const rxGradePresets={
 none:['Оригинал',''],
 cinema:['Кино','contrast(1.18) saturate(.84)'],
 mono:['Ч/Б','grayscale(1)'],
 retro:['Ретро','sepia(.65) contrast(1.1)'],
 warm:['Тёплый','sepia(.24) saturate(1.2)'],
 cool:['Холодный','sepia(.16) hue-rotate(165deg) saturate(.85)'],
 vivid:['Сочно','saturate(1.35) contrast(1.07)'],
 soft:['Мягкий','contrast(.88) brightness(1.06) saturate(.85)'],
 sun:['Закат','sepia(.28) hue-rotate(-18deg) saturate(1.38) contrast(1.08)'],
 coast:['Лазурь','hue-rotate(17deg) saturate(1.38) brightness(1.08)'],
 fade:['Плёнка','contrast(.77) saturate(.72) sepia(.24) brightness(1.05)'],
 night:['Ночной','brightness(.76) contrast(1.26) saturate(.79)'],
 candy:['Пастель','brightness(1.19) contrast(.86) saturate(.78) hue-rotate(-11deg)'],
 bold:['Драма','contrast(1.32) brightness(.91) saturate(1.13)'],
 ink:['Нуар','grayscale(1) contrast(1.38) brightness(.83)']
};
const rxFilterOptions=['none','cinema','vivid','sun','coast','fade','candy','warm','cool','night','bold','soft','retro','mono','ink'].map(key=>[key,rxGradePresets[key][0]]);
function rxLookValues(){return ['rxBrightness','rxContrast','rxSaturation'].map(id=>Number($(id)?.value??100)/100)}
function rxLookFilter(effect,values=[1,1,1]){
 const base=rxGradePresets[effect]?.[1]||'',mods=values.map((v,i)=>v===1?'':['brightness','contrast','saturate'][i]+'('+v+')');
 return [base,...mods].filter(Boolean).join(' ')||'none';
}
const rxGradeLayers=new WeakMap(),rxGradeMatrices=new Map();
function rxGradeMatrix(filter){
 if(rxGradeMatrices.has(filter))return rxGradeMatrices.get(filter);
 let a=[1,0,0,0,0,1,0,0,0,0,1,0];
 for(const [,name,value] of filter.matchAll(/([a-z-]+)\((-?[\d.]+)(?:deg)?\)/g)){
  const s=Number(value),q=.5*(1-s),z=1-s;let b;
  if(name==='brightness'||name==='contrast'){const k=name==='contrast'?q:0;b=[s,0,0,k,0,s,0,k,0,0,s,k]}
  else if(name==='grayscale'){b=[z+.2126*s,.7152*s,.0722*s,0,.2126*s,z+.7152*s,.0722*s,0,.2126*s,.7152*s,z+.0722*s,0]}
  else if(name==='sepia'){b=[z+.393*s,.769*s,.189*s,0,.349*s,z+.686*s,.168*s,0,.272*s,.534*s,z+.131*s,0]}
  else if(name==='saturate'){b=[.213+.787*s,.715-.715*s,.072-.072*s,0,.213-.213*s,.715+.285*s,.072-.072*s,0,.213-.213*s,.715-.715*s,.072+.928*s,0]}
  else if(name==='hue-rotate'){const c=Math.cos(s*Math.PI/180),u=Math.sin(s*Math.PI/180);b=[.213+c*.787-u*.213,.715-c*.715-u*.715,.072-c*.072+u*.928,0,.213-c*.213+u*.143,.715+c*.285+u*.140,.072-c*.072-u*.283,0,.213-c*.213-u*.787,.715-c*.715+u*.715,.072+c*.928+u*.072,0]}
  else continue;
  const next=[];for(let i=0;i<12;i+=4){for(let j=0;j<4;j++)next.push(b[i]*a[j]+b[i+1]*a[j+4]+b[i+2]*a[j+8]+(j===3?b[i+3]:0))}a=next;
 }
 for(const i of [3,7,11])a[i]*=255;if(rxGradeMatrices.size>=48)rxGradeMatrices.clear();rxGradeMatrices.set(filter,a);return a;
}
function rxGradePaint(ctx,w,h,filter,paint){
 if(filter==='none'){paint(ctx);return}
 let layer=rxGradeLayers.get(ctx);
 if(!layer){
  const c=document.createElement('canvas'),native=typeof ctx.filter==='string';
  layer={canvas:c,ctx:c.getContext('2d',{alpha:false,willReadFrequently:!native}),native};rxGradeLayers.set(ctx,layer);
 }
 const c=layer.canvas;if(c.width!==w)c.width=w;if(c.height!==h)c.height=h;
 paint(layer.ctx);
 if(layer.native){ctx.save();ctx.filter=filter;ctx.drawImage(c,0,0);ctx.restore();return}
 const pixels=layer.ctx.getImageData(0,0,w,h),d=pixels.data,[a,b,k,l,m,n,o,p,q,r,s,t]=rxGradeMatrix(filter);
 for(let i=0;i<d.length;i+=4){const x=d[i],y=d[i+1],z=d[i+2];d[i]=a*x+b*y+k*z+l;d[i+1]=m*x+n*y+o*z+p;d[i+2]=q*x+r*y+s*z+t}
 ctx.putImageData(pixels,0,0);
}
function rxGradeScene(ctx,w,h,time,video,media,zoom,framing,effect){
 rxGradePaint(ctx,w,h,rxLookFilter(effect,rxLookValues()),layer=>{rxStylePaint(layer,w,h,time,video);if(media)rxStyleDraw(layer,media,w,h,zoom,framing,video)});
}

const rxGradeSample='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 370"><defs><linearGradient id="sky" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#2984bc"/><stop offset="1" stop-color="#ffb28e"/></linearGradient><linearGradient id="water" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#44d4c5"/><stop offset="1" stop-color="#184e83"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h600v370H0z"/><circle cx="451" cy="104" r="44" fill="#ffda87"/><path fill="#675787" d="M0 228 104 118l89 74 83-92 150 139Z"/><path fill="#fae8d1" d="m244 134 32-34 46 43-34-12-17 10-10-14Z"/><path fill="#385d74" d="m0 235 167-64 70 48 138-62 225 83Z"/><path fill="url(#water)" d="M0 226Q185 213 268 230T600 224v146H0Z"/><path d="M44 277h179m77 17h120m-62-35h155m-325 65h279" stroke="#a9edd5" stroke-width="3" stroke-linecap="round" opacity=".66"/><path d="M0 322q49-16 94 0l100 48H0Z" fill="#ee846a"/><path d="M474 370q59-40 126-50v50Z" fill="#1b433d"/></svg>');
function rxGradeMount(editor){
 const host=document.createElement('section');host.id='rxGradePanel';host.className='rxGrade';host.setAttribute('aria-labelledby','rxGradeTitle');
 host.innerHTML='<h3 id="rxGradeTitle">Цветовые фильтры</h3><figure><div class="rxGradeScreen"><img id="rxGradeImage" alt="Предпросмотр цветового фильтра"><video id="rxGradeVideo" muted playsinline controls preload="metadata" hidden aria-label="Предпросмотр цветового фильтра на видео"></video></div><figcaption id="rxGradeSource">Образец</figcaption></figure><small id="rxGradeChoice" role="status"></small><div class="rxGradeStrip" id="rxGradeStrip" aria-label="Готовые цветовые фильтры"></div><select id="rxEffect" hidden aria-label="Цветовой фильтр"></select><details class="rxAdvanced rxGradeAdjust"><summary>Яркость, контраст и насыщенность</summary><label for="rxBrightness">Яркость <output id="rxBrightnessVal">100%</output></label><input id="rxBrightness" type="range" min="60" max="140" value="100"><label for="rxContrast">Контраст <output id="rxContrastVal">100%</output></label><input id="rxContrast" type="range" min="60" max="150" value="100"><label for="rxSaturation">Насыщенность <output id="rxSaturationVal">100%</output></label><input id="rxSaturation" type="range" min="0" max="180" value="100"><button type="button" id="rxResetLook">Сбросить цвет</button></details>';
 editor.querySelector('#rxStylePanel').after(host);
 const strip=$('rxGradeStrip'),select=$('rxEffect');
 for(const [key,name] of rxFilterOptions){
  select.add(new Option(name,key));const button=document.createElement('button');button.type='button';button.dataset.filter=key;button.setAttribute('aria-pressed','false');
  const img=document.createElement('img');img.alt='';img.src=rxGradeSample;img.style.filter=rxLookFilter(key);const label=document.createElement('span');label.textContent=name;button.append(img,label);
  button.onclick=()=>{select.value=key;select.dispatchEvent(new Event('input'))};strip.append(button);
 }
 const video=$('rxGradeVideo'),photo=$('rxGradeImage');
 video.addEventListener('loadeddata',()=>{
  try{if(!video.videoWidth)return;const c=document.createElement('canvas');c.width=128;c.height=Math.max(1,Math.round(c.width*video.videoHeight/video.videoWidth));c.getContext('2d').drawImage(video,0,0,c.width,c.height);rxGradeThumbs(c.toDataURL('image/jpeg',.72))}catch{}
 });
 video.addEventListener('error',()=>{if(!video.hidden){video.hidden=true;photo.hidden=false;photo.src=rxGradeSample;$('rxGradeSource').textContent='Образец · видео недоступно для предпросмотра';rxGradeThumbs(rxGradeSample)}});
 photo.addEventListener('error',()=>{if(photo.src!==rxGradeSample){photo.src=rxGradeSample;$('rxGradeSource').textContent='Образец · фото недоступно для предпросмотра';rxGradeThumbs(rxGradeSample)}});
}
function rxGradeThumbs(src){$('rxGradeStrip')?.querySelectorAll('img').forEach(img=>{if(img.getAttribute('src')!==src)img.src=src})}
function rxGradeSyncSource(){
 const photo=$('rxGradeImage'),video=$('rxGradeVideo');if(!photo||!video)return;
 const quiz=$('rxMode')?.value==='quiz',bg=$('background')?.value||'Фото и видео';
 const asset=quiz?null:rxAssets.find(a=>a.selected&&rxAllowedKind(a.kind,bg));
 const styleUrl=['none','animated'].includes(rxStyle.bg)?'':(rxStyle.bg==='own'?rxStyleURL:rxStyle.url);
 const src=asset?.src||styleUrl||rxGradeSample,kind=asset?.kind||(styleUrl?'video':'image');
 const key=kind+'|'+src;if(photo.dataset.sourceKey!==key){
  photo.dataset.sourceKey=key;$('rxGradeSource').textContent=src===rxGradeSample?'Образец · добавьте фото или видео для своего предпросмотра':'Предпросмотр на вашем кадре';
  video.hidden=kind!=='video';photo.hidden=kind==='video';
  if(kind==='video'){rxGradeThumbs(rxGradeSample);video.src=src}else{if(video.hasAttribute('src')){video.pause();video.removeAttribute('src');video.load()}photo.src=src;rxGradeThumbs(src)}
 }
 rxGradeUpdate();
}
function rxGradeUpdate(){
 const select=$('rxEffect');if(!select)return;const key=select.value||'none',values=rxLookValues();
 const filter=rxLookFilter(key,values);for(const id of ['rxGradeImage','rxGradeVideo'])$(id).style.filter=filter;
 for(const item of $('rxGradeStrip').querySelectorAll('button'))item.setAttribute('aria-pressed',String(item.dataset.filter===key));
 $('rxGradeChoice').textContent='Фильтр: '+(rxGradePresets[key]?.[0]||'Оригинал');
 $('media')?.querySelectorAll('[data-rx-grade-media]').forEach(item=>{item.style.filter=rxLookFilter(item.dataset.rxGradeOverride||key,values)});
}
const rxLookIds=['rxEffect','rxBrightness','rxContrast','rxSaturation','rxMotion','rxTransition','rxFraming'];
function rxLookInit(){
 let saved={};try{saved=JSON.parse(localStorage.getItem('reelx-look')||'{}')||{}}catch{}
 const update=()=>{rxLookSave();rxLookLabels();rxGradeUpdate()};
 for(const id of rxLookIds){const el=$(id),v=id==='rxFraming'?rxRestoreFraming(saved):saved[id];if(v!=null&&(el.type==='range'?Number(v)>=Number(el.min)&&Number(v)<=Number(el.max):[...el.options].some(o=>o.value===v)))el.value=v;el.oninput=update}
 $('rxResetLook').onclick=()=>{for(const [id,v] of Object.entries({rxEffect:'none',rxBrightness:'100',rxContrast:'100',rxSaturation:'100'}))$(id).value=v;update()};
 rxLookLabels();rxMediaPreview();rxGradeSyncSource();
}
function rxRestoreFraming(look){return !look?.framingRev&&look?.rxFraming==='contain'?'auto':look?.rxFraming}
function rxLookSave(){localStorage.setItem('reelx-look',JSON.stringify({...Object.fromEntries(rxLookIds.map(id=>[id,$(id).value])),framingRev:1}))}
function rxLookLabels(){for(const id of ['rxBrightness','rxContrast','rxSaturation'])$(id+'Val').textContent=$(id).value+'%'}

function rxClampCaptionDelay(value){const n=Number(value);return Number.isFinite(n)?Math.max(-1,Math.min(1,Math.round(n*10)/10))||0:0}
function rxReadCaptionDelay(){return rxClampCaptionDelay($('rxCaptionDelay')?.value)}
function rxCaptionTiming(offset,enabled){
 const delay=enabled?rxClampCaptionDelay(offset):0;
 return {textStart:Math.max(0,delay),voiceStart:Math.max(0,-delay),extra:Math.abs(delay)};
}
function rxCaptionDelayInit(){
 const el=$('rxCaptionDelay');el.value=String(rxClampCaptionDelay(localStorage.getItem('reelx-caption-delay')));
 const update=()=>{
  const v=rxReadCaptionDelay(),seconds=Math.abs(v).toFixed(1).replace('.',',');
  $('rxCaptionDelayVal').textContent=v===0?'Вместе · 0 сек.':v<0?'Текст раньше на '+seconds+' сек.':'Текст позже на '+seconds+' сек.';
  $('rxCaptionEarlier').disabled=v<=-1;$('rxCaptionLater').disabled=v>=1;
  localStorage.setItem('reelx-caption-delay',String(v));
 };
 el.oninput=update;
 for(const [id,delta] of [['rxCaptionEarlier',-.1],['rxCaptionZero',0],['rxCaptionLater',.1]])$(id).onclick=()=>{el.value=String(delta?rxClampCaptionDelay(rxReadCaptionDelay()+delta):0);update()};
 update();
}

let rxBrowseRequest=0;
function rxBrowseInit(){const q=$('rxBrowseQuery');if(!q)return;q.value=rxCurrentTopic()==='Выберите тему'?'':rxCurrentTopic();$('rxBrowseSearch').onclick=rxBrowseMedia;q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();rxBrowseMedia()}}}
async function rxBrowseMedia(){if(rxBusy)return;const q=$('rxBrowseQuery').value.trim(),kind=$('rxBrowseKind').value,host=$('rxBrowseResults'),status=$('rxBrowseStatus'),button=$('rxBrowseSearch');if(button.disabled)return;const id=++rxBrowseRequest;if(!q){status.textContent='Введите поисковый запрос.';return}button.disabled=true;status.textContent='Проверяем длину фона…';try{const goal=kind==='image'?null:await rxBackgroundGoal();if(goal)status.textContent='Поиск Pixabay · '+rxSecsLabel(goal.total)+' '+goal.source+'…';const active=()=>id===rxBrowseRequest&&host.isConnected;const {results,errors}=await rxBrowseCollect(q,kind==='all'?['video','image']:[kind],goal,active);if(!active())return;if(errors.length&&!results.length){status.textContent=errors[0].error.message;return}host.replaceChildren();for(const a of results){const card=document.createElement('div'),media=document.createElement(a.kind==='video'?'video':'img');media.src=a.url;media.style.cssText='width:100%;height:100px;object-fit:contain;background:#080d20';if(a.kind==='video'){media.controls=true;media.muted=true;media.playsInline=true;media.preload='metadata'}else{media.loading='lazy';media.alt=a.tags||q}const b=document.createElement('button');b.type='button';b.style.width='100%';const sync=()=>{const exists=rxAssets.some(z=>z.src===a.url);b.textContent=exists?'✓ Добавлено':'+ Добавить';b.disabled=exists};sync();b.onclick=()=>{if(rxBusy)return;const bg=$('background');if(!rxAllowedKind(a.kind,bg.value)){bg.value='Фото и видео';}rxAssets.push({src:a.url,kind:a.kind,name:q+' · '+(a.author||'Pixabay'),author:a.author,page:a.page,origin:'manual',selected:true,duration:a.duration||0});rxList();rxMediaPreview();sync()};card.append(media);if(a.kind==='video'){const length=document.createElement('small');length.textContent=rxFitLabel(a,goal.total);card.append(length)}card.append(b);host.append(card)}const hasVideo=results.some(x=>x.kind==='video');status.textContent=results.length?'Найдено: '+results.length+'.'+(goal?' Цель: '+rxSecsLabel(goal.total)+' '+goal.source+'.':'')+(hasVideo&&!results.some(x=>x.kind==='video'&&rxClipCovers(x.duration,goal.total))?' Нет видео с подтверждённой длиной на весь ролик. Для нескольких кадров используйте «Автоматический монтаж по сценам».':''):'Ничего не найдено. Попробуйте английский запрос.';if(errors.length){const failure=errors[0];status.textContent+=' '+(failure.kind==='image'?'Фото':'Видео')+' сейчас недоступны. '+failure.error.message}}catch(e){if(id===rxBrowseRequest&&host.isConnected)status.textContent=e.message}finally{button.disabled=false}}

const rxPalettes={blue:{name:'Синий',top:'#172b51',bottom:'#071221',accent:'#638bff',card:'#203659dd',stroke:'#607daa',light:'#d7e5ff'},orange:{name:'Оранжевый закат',top:'#6b3020',bottom:'#221018',accent:'#ff9c45',card:'#542e22df',stroke:'#d17a4b',light:'#ffe2c3'},green:{name:'Изумрудный',top:'#164d40',bottom:'#081c18',accent:'#45d4a0',card:'#174a40df',stroke:'#549d83',light:'#d5ffed'},purple:{name:'Фиолетовый',top:'#4a285e',bottom:'#160e26',accent:'#bb86fc',card:'#422d56df',stroke:'#9974bd',light:'#eadbff'},gold:{name:'Графит и золото',top:'#3c3830',bottom:'#101112',accent:'#eac36b',card:'#36332bdf',stroke:'#9a855a',light:'#fff0cd'},teal:{name:'Океан',top:'#18566a',bottom:'#071f30',accent:'#55e1dc',card:'#164454df',stroke:'#4e9eac',light:'#d5fffc'}};
const rxStyleDefault={layout:'cards',sounds:true,palette:'blue',bg:'none',opacity:55,query:'',url:'',label:'',name:'',look:{}};
let rxStyle=rxStyleRead('reelx-style',rxStyleDefault),rxStyles=rxStyleRead('reelx-styles',[]),rxStyleURL=null;
function rxStyleRead(key,fallback){try{const x=JSON.parse(localStorage.getItem(key)||'null');return x??fallback}catch{return fallback}}
function rxStylePalette(){return rxPalettes[rxStyle.palette]||rxPalettes.blue}
function rxStylePaint(ctx,w,h,t,video){const p=rxStylePalette(),g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,p.top);g.addColorStop(1,p.bottom);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);if(video&&video.videoWidth){const z=Math.max(w/video.videoWidth,h/video.videoHeight);ctx.drawImage(video,(w-video.videoWidth*z)/2,(h-video.videoHeight*z)/2,video.videoWidth*z,video.videoHeight*z);ctx.fillStyle='rgba(0,0,0,'+rxStyle.opacity/100+')';ctx.fillRect(0,0,w,h)}else if(rxStyle.bg==='animated'){const r=ctx.createRadialGradient(w*(.5+.25*Math.sin(t*.23)),h*(.25+.12*Math.cos(t*.17)),0,w*.5,h*.4,h*.75);r.addColorStop(0,p.accent+'77');r.addColorStop(1,p.bottom+'00');ctx.fillStyle=r;ctx.fillRect(0,0,w,h)}}
function rxStyleDraw(ctx,e,w,h,zoom,mode,video){if(rxStyle.bg==='none'){rxDraw(ctx,e,w,h,zoom,mode);return}const iw=e.videoWidth||e.naturalWidth,ih=e.videoHeight||e.naturalHeight;if(!iw||!ih)return;const scale=rxFrameScale(iw,ih,w,h,mode);const z=scale*(scale<Math.max(w/iw,h/ih)-.00001?1:zoom);ctx.drawImage(e,(w-iw*z)/2,(h-ih*z)/2,iw*z,ih*z)}
function rxStyleSave(){localStorage.setItem('reelx-style',JSON.stringify(rxStyle))}
function rxStyleCapture(){const ids=['rxEffect','rxBrightness','rxContrast','rxSaturation','rxMotion','rxTransition','rxFraming','rxShot','rxCaptionDelay','rxAspect','rxQuality','rxVolume'];return {...Object.fromEntries(ids.filter(id=>$(id)).map(id=>[id,$(id).value])),framingRev:1}}
function rxStyleApplyLook(look){for(const [id,v] of Object.entries(look||{})){const el=$(id);if(!el)continue;el.value=id==='rxFraming'?rxRestoreFraming(look):v;el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'))}}
function rxStyleInit(){const host=$('rxStylePanel');host.innerHTML='<label for="rxStylePick">Готовый стиль</label><select id="rxStylePick"></select><details class="rxAdvanced"><summary>Настроить стиль вручную</summary><label>Дизайн викторины</label><select id="rxStyleLayout"><option value="cards">Карточки</option><option value="viral">История / Viral — список ответов</option></select><label><input id="rxStyleSounds" type="checkbox" checked style="width:auto"> Звуки раскрытия ответов</label><label>Цветовая схема</label><select id="rxStyleColor"></select><label>Готовый фон</label><select id="rxStyleBg"><option value="none">Обычный фон / материалы</option><option value="animated">Анимированное свечение</option><option value="ocean">Океан — вид сверху</option><option value="ships">Корабли издалека</option><option value="sky">Небо и облака</option><option value="sunset">Закат</option><option value="forest">Зелёный лес</option><option value="space">Космос</option><option value="own">Свой видеофон</option></select><button id="rxStyleFind" type="button">Загрузить готовый видеофон</button><input id="rxStyleFile" type="file" accept="video/*" hidden><label>Затемнение фона</label><input id="rxStyleOpacity" type="range" min="0" max="85" value="55"><canvas id="rxStylePreview" width="270" height="480" style="width:100%;max-height:250px;object-fit:contain;border-radius:12px"></canvas><video id="rxStyleMovie" muted loop playsinline controls style="display:none;width:100%;max-height:180px"></video><input id="rxStyleName" placeholder="Название своего пресета"><div class="row"><button id="rxStyleSaveBtn" type="button">Сохранить пресет</button><button id="rxStyleDelete" type="button">Удалить</button></div></details><small id="rxStyleStatus" role="status"></small>';for(const [key,p] of Object.entries(rxPalettes))$('rxStyleColor').add(new Option(p.name,key));const sync=()=>{const pick=$('rxStylePick');pick.replaceChildren(new Option('Текущие настройки',''),new Option('История / Viral — океан','viral'));for(const [key,p] of Object.entries(rxPalettes))pick.add(new Option(p.name,'built:'+key));rxStyles.forEach((p,i)=>pick.add(new Option(p.name,'own:'+i)));$('rxStyleLayout').value=rxStyle.layout||'cards';$('rxStyleSounds').checked=rxStyle.sounds!==false;$('rxStyleColor').value=rxStyle.palette;$('rxStyleBg').value=rxStyle.bg;$('rxStyleOpacity').value=rxStyle.opacity;$('rxStyleName').value=rxStyle.name||'';rxStyleRefresh()};$('rxStylePick').onchange=()=>{const v=$('rxStylePick').value;if(v==='viral')rxStyle={...rxStyleDefault,layout:'viral',palette:'teal',bg:'ocean',opacity:18,look:{...rxStyleCapture(),rxQuality:'720',rxAspect:'vertical'}};else if(v.startsWith('built:'))rxStyle={...rxStyleDefault,palette:v.slice(6),bg:'animated',look:rxStyleCapture()};else if(v.startsWith('own:'))rxStyle={...rxStyleDefault,...rxStyles[Number(v.slice(4))]};else return;rxStyleApplyLook(rxStyle.look);rxStyleSave();sync();$('rxStylePick').value=v;if(v==='viral')rxStyleFind()};$('rxStyleLayout').onchange=()=>{rxStyle.layout=$('rxStyleLayout').value;rxStyleSave();rxStyleRefresh()};$('rxStyleSounds').onchange=()=>{rxStyle.sounds=$('rxStyleSounds').checked;rxStyleSave()};$('rxStyleColor').onchange=()=>{rxStyle.palette=$('rxStyleColor').value;rxStyleSave();rxStyleRefresh()};$('rxStyleBg').onchange=()=>{rxBgRequest++;rxStyle.bg=$('rxStyleBg').value;rxStyle.url='';rxStyle.label='';rxStyleSave();rxStyleRefresh();if(!['none','animated','own'].includes(rxStyle.bg))rxStyleFind()};$('rxStyleOpacity').oninput=()=>{rxStyle.opacity=Number($('rxStyleOpacity').value);rxStyleSave();rxStyleRefresh()};$('rxStyleFind').onclick=rxStyleFind;$('rxStyleFile').onchange=()=>{const f=$('rxStyleFile').files[0];if(!f)return;if(rxStyleURL&&!rxAssets.some(a=>a.src===rxStyleURL))URL.revokeObjectURL(rxStyleURL);rxStyleURL=URL.createObjectURL(f);rxStyle.url='';rxStyle.label=f.name;rxStyleSave();rxStyleRefresh();$('view').dispatchEvent(new CustomEvent('reelx-background',{detail:{url:rxStyleURL,kind:'video',name:f.name,origin:'local'}}))};$('rxStyleSaveBtn').onclick=()=>{const name=$('rxStyleName').value.trim();if(!name){$('rxStyleStatus').textContent='Введите название пресета.';return}const entry={...rxStyle,name,look:rxStyleCapture()};const i=rxStyles.findIndex(p=>p.name===name);if(i<0)rxStyles.push(entry);else rxStyles[i]=entry;rxStyle=entry;localStorage.setItem('reelx-styles',JSON.stringify(rxStyles));rxStyleSave();sync();$('rxStyleStatus').textContent='Пресет сохранён.'};$('rxStyleDelete').onclick=()=>{const name=$('rxStyleName').value.trim();rxStyles=rxStyles.filter(p=>p.name!==name);localStorage.setItem('reelx-styles',JSON.stringify(rxStyles));rxStyle.name='';rxStyleSave();sync()};sync()}
function rxStyleRefresh(){const canvas=$('rxStylePreview');if(!canvas)return;const q=[{question:'Какой ответ правильный?',options:['Вариант A','Вариант B','Вариант C'],correct:1,flag:''}];rxQuizFrame(canvas.getContext('2d'),canvas.width,canvas.height,q,0,10);const movie=$('rxStyleMovie'),url=rxStyle.bg==='own'?rxStyleURL:rxStyle.url;if(url&&rxStyle.bg!=='none'&&rxStyle.bg!=='animated'){if(movie.getAttribute('src')!==url)movie.src=url;movie.style.display='block';movie.play().catch(()=>{})}else{movie.pause();movie.removeAttribute('src');movie.style.display='none'}$('rxStyleFind').hidden=['none','animated'].includes(rxStyle.bg);$('rxStyleStatus').textContent=rxStyle.label||(['none','animated'].includes(rxStyle.bg)?'':'Нажмите загрузку видеофона.');$('rxStyleFile').hidden=true;if($('rxMode').value==='quiz')rxQuizStill();rxViralPreviewLoop();rxGradeSyncSource()}
let rxBgRequest=0;
const rxSeenStyleUrls=new Set();
async function rxStyleFind(){const request=++rxBgRequest;if(rxBusy)return;if(rxStyle.bg==='own'){$('rxStyleFile').click();return}const queries={ocean:'ocean aerial waves',ships:'ship ocean distant aerial',sky:'sky clouds timelapse',sunset:'sunset sea',forest:'green forest aerial',space:'space stars galaxy'};const mode=rxStyle.bg,query=queries[mode];if(!query)return;const status=$('rxStyleStatus'),btn=$('rxStyleFind');btn.disabled=true;status.textContent='Поиск видеофона Pixabay…';try{const goal=await rxBackgroundGoal(),d=await rxApi({action:'media',topic:query,kind:'video'},true),found=rxRankMedia(await rxMediaWithLengths(d.media||[],goal.total),query,'video',new Set([...rxSeenStyleUrls,rxStyle.url].filter(Boolean)),'wide',goal.total).find(a=>a.url!==rxStyle.url&&!rxSeenStyleUrls.has(a.url));if(!found)throw Error('Видеофон не найден. Попробуйте другой.');if(request!==rxBgRequest||rxStyle.bg!==mode||!status.isConnected)return;rxSeenStyleUrls.add(found.url);if(rxSeenStyleUrls.size>96)rxSeenStyleUrls.delete(rxSeenStyleUrls.values().next().value);rxStyle.url=found.url;rxStyle.label=query+' · '+(found.author||'Pixabay')+' · '+rxFitLabel(found,goal.total)+(found.duration&&!rxClipCovers(found.duration,goal.total)?'. Фон будет повторяться.':'');rxStyleSave();rxStyleRefresh();$('view').dispatchEvent(new CustomEvent('reelx-background',{detail:{url:found.url,kind:'video',name:query,origin:'theme'}}))}catch(e){if(request===rxBgRequest&&status.isConnected)status.textContent=e.message}finally{if(request===rxBgRequest||rxStyle.bg!==mode)btn.disabled=false}}
async function rxStyleLoadVideo(){const url=rxStyle.bg==='own'?rxStyleURL:rxStyle.url;if(!url)throw Error('Сначала загрузите видеофон');return rxLoad({kind:'video',src:url})}

let rxViralPreviewId=0;
function rxViralPreviewLoop(){const id=++rxViralPreviewId,canvas=$('rxStylePreview'),movie=$('rxStyleMovie');if(!canvas||rxStyle.layout!=='viral')return;const start=performance.now(),q=[{question:'В каком году человек впервые ступил на Луну?',options:['1967','1969','1972'],correct:1,flag:''},{question:'Какой город был столицей Византии?',options:['Рим','Константинополь','Афины'],correct:1,flag:''},{question:'Кто изобрёл книгопечатание в Европе?',options:['Гутенберг','Ньютон','Галилей'],correct:0,flag:''}];function frame(now){if(id!==rxViralPreviewId||!canvas.isConnected||rxStyle.layout!=='viral')return;rxViralFrame(canvas.getContext('2d'),canvas.width,canvas.height,q,((now-start)/1000)%18,18,null,movie?.readyState>=2?movie:null);requestAnimationFrame(frame)}requestAnimationFrame(frame)}
function rxViralFrame(ctx,w,h,questions,t,length,slots,video){const n=questions.length;if(!n)return;const i=slots?Math.max(0,slots.findIndex((z,j)=>t<z.end||j===n-1)):Math.min(n-1,Math.floor(t/(length/n))),start=slots?slots[i].start:i*length/n,end=slots?slots[i].end:(i+1)*length/n,reveal=slots?slots[i].reveal:start+(end-start)*.7,local=Math.max(0,t-start),q=questions[i],answer=t>=reveal;rxGradeScene(ctx,w,h,t,video,null,1,'contain',$('rxEffect')?.value);const scale=Math.min(w/360,h/640);ctx.save();ctx.translate((w-360*scale)/2,(h-640*scale)/2);ctx.scale(scale,scale);
const text=(str,x,y,size,color='#fff',align='left',max=320)=>{ctx.font='900 '+size+'px system-ui';ctx.textAlign=align;ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=Math.max(2,size*.13);ctx.strokeStyle='#101010';ctx.strokeText(str,x,y,max);ctx.fillStyle=color;ctx.fillText(str,x,y,max)};
const wrap=(str,size,max)=>{ctx.font='900 '+size+'px system-ui';let lines=[],line='';for(const word of str.split(/\s+/)){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>max){lines.push(line);line=word}else line=next}if(line)lines.push(line);return lines};
const colors=['#68ff46','#ffae26','#ffe43c','#ff4646'],levels=['ЛЁГКИЙ','СРЕДНИЙ','СЛОЖНЫЙ','ЭКСПЕРТ'];const level=j=>Math.min(3,Math.floor(j*4/n));
const words=(answer?q.options[q.correct]:q.question).split(/\s+/).filter(Boolean),part=answer?Math.max(.15,end-reveal):Math.max(.15,reveal-start),elapsed=answer?t-reveal:local,wordIndex=Math.min(words.length-1,Math.floor(Math.max(0,elapsed-.15)/part*words.length));text((words[wordIndex]||'').toUpperCase(),180,58,32,'#fff','center',326);
if(q.flag){rxFlag(ctx,q.flag,101,93,158,99)}else{const lines=wrap(q.question,23,310);lines.slice(0,4).forEach((line,j)=>text(line,180,112+j*26,23,'#fff','center',320))}
const rowsTop=q.flag?218:220,step=Math.min(36,Math.max(17,320/(n+Math.min(n,4))));let y=rowsTop,last=-1;for(let j=0;j<n;j++){const l=level(j);if(l!==last){text(levels[l],22,y,Math.min(21,step*.82),colors[l]);y+=step;last=l}const shown=j<i||j===i&&answer,active=j===i;const label=shown?questions[j].options[questions[j].correct]:'________________';text(String(j+1)+'.',22,y,Math.min(22,step*.85),active?colors[l]:'#fff');text(label,55,y,Math.min(21,step*.8),shown?'#fff':active?'#ffe43c':'#d6e5ec','left',270);y+=step}
if(!answer){const remain=Math.max(0,reveal-t);text(String(Math.ceil(remain)),180,585,34,'#ffe43c','center');ctx.fillStyle='#141414aa';ctx.fillRect(70,611,220,6);ctx.fillStyle=colors[level(i)];ctx.fillRect(70,611,220*Math.max(0,Math.min(1,remain/Math.max(.1,reveal-start))),6)}else{text('✓',180,585,38,'#74ff5e','center')}ctx.restore()}
function rxViralChime(ac){const rate=ac.sampleRate,n=Math.round(rate*.26),b=ac.createBuffer(1,n,rate),d=b.getChannelData(0);for(let i=0;i<n;i++){const t=i/rate,env=Math.min(1,t/.008)*Math.exp(-t*14);d[i]=env*(Math.sin(2*Math.PI*880*t)*.55+Math.sin(2*Math.PI*1320*t)*.35)}return b}

function rxSimplifyLayout(){
 const editor=$('rxEditor');
 editor.classList.replace('panel','rxStep');
 $('rxQuizSlot').append($('rxQuizBox'));
 const details=title=>{const el=document.createElement('details');el.className='rxAdvanced';const summary=document.createElement('summary');summary.textContent=title;el.append(summary);return el};
 const materials=details('Фото и видео');materials.id='rxMaterialsStep';
 materials.append($('rxBackgroundField'),$('rxSceneBox'),$('rxMediaPanel'),$('rxMediaHint'),$('rxList'));
 materials.hidden=$('rxMode').value==='quiz';$('rxGradePanel').after(materials);
 const voice=details('Озвучка');
 voice.append($('rxVoiceSource').previousElementSibling,$('rxVoiceSource'),$('rxTtsBox'),$('rxUploadBox'),$('rxSyncPanel'));
 materials.after(voice);
 const exportSection=document.createElement('section');exportSection.className='rxStep';
 const title=document.createElement('h2');title.id='rxExportTitle';title.textContent='3. Экспорт';
 exportSection.setAttribute('aria-labelledby',title.id);
 const options=document.createElement('div');options.className='rxExport';
 options.append($('rxAspect').parentElement,$('rxFormat').parentElement);
 const framePreview=$('rxFramePreview');
 $('rxFrameField').after(framePreview);exportSection.append(title,options,$('rxFrameField'),framePreview);framePreview.onclick=rxPreviewFrame;
 for(const id of ['rxCreate','rxStop','rxProgress','rxStatus','rxCanvas','rxOutput','rxDownload','rxVideoAdvanced'])exportSection.append($(id));
 const note=editor.lastElementChild;if(note?.tagName==='P'){note.querySelector('small').textContent='Не закрывайте экран во время экспорта. Доступность MP4 зависит от браузера.';exportSection.append(note);}
 editor.after(exportSection);
 $('rxCreate').addEventListener('click',()=>{
  if($('rxMode').value!=='quiz'&&rxStyle.bg==='none'&&!rxAssets.some(a=>a.selected&&rxAllowedKind(a.kind,$('background').value)))materials.open=true;
  const source=$('rxVoiceSource').value;
  if((source==='upload'&&!$('rxVoice').files.length)||rxIsTts(source))voice.open=true;
 });
}

