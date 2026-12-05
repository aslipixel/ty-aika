let edTime=0,edPlayback=0,edAudio=null,edAudioUrl='',edAudioLength=0,edCached=null,edScrubbing=false;
let edActive='',edTimer=0,edRevision=0,edGuides=false,edIntroTopic='';
let edPageEvents,edObserver;
const edPreviousRender=render;
const edNode=(tag,cls,label)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(label)e.textContent=label;return e};
function edBtn(label,cls,fn){const b=edNode('button',cls,label);b.type='button';b.onclick=fn;return b}
function edDetails(label,...children){const d=edNode('details');d.append(edNode('summary','',label),...children.filter(Boolean));return d}
function edShow(d){if(!d.open)d.showModal()}
function edWindowHead(title,onClose){
 const head=edNode('header','ed-window-head'),close=edBtn('×','ed-window-close',onClose);
 close.setAttribute('aria-label','Закрыть');head.append(edNode('h2','',title),close);return head;
}
function edChooseOption(select){
 if(select.disabled||select.multiple||select.size>1)return;
 const title=select.getAttribute('aria-label')||select.labels?.[0]?.firstChild?.textContent?.trim()||'Выбор';
 const picker=edNode('dialog','ed-window ed-option-window');picker.setAttribute('aria-label',title);
 const head=edWindowHead(title,()=>picker.close()),list=edNode('div','ed-option-list'),opened=performance.now();
 for(const option of select.options){
  if(option.hidden)continue;
  const row=edBtn(option.label,'ed-option',()=>{
   if(performance.now()-opened<350)return; // ignore the tail of the tap that opened the list
   if(!option.selected){select.selectedIndex=option.index;select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}))}
   picker.close();
  });
  row.disabled=option.disabled||Boolean(option.closest('optgroup')?.disabled);row.setAttribute('aria-pressed',String(option.selected));list.append(row);
 }
 picker.append(head,list);document.body.append(picker);picker.addEventListener('close',()=>{picker.remove();if(select.isConnected)select.focus()},{once:true});edShow(picker);
 list.querySelector('[aria-pressed="true"]')?.focus();
}
function edInstallPickers(root){
 const options={capture:true,signal:edPageEvents.signal};
 const choose=e=>{const el=e.target;if(!(el instanceof HTMLSelectElement)||el.multiple||el.size>1)return;
  if(e.type==='keydown'&&!['Enter',' ','ArrowDown','ArrowUp'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  // Touching a list only blocks the native picker; it opens on a real tap (click), never at the start of a scroll.
  if(e.type==='pointerdown')return;
  if(!document.querySelector('.ed-option-window[open]'))edChooseOption(el);
 };
 root.addEventListener('pointerdown',choose,options);root.addEventListener('click',choose,options);root.addEventListener('keydown',choose,options);
}
function edHeader(){
 const header=edNode('header','ed-head'),brand=edNode('div','ed-brand'),menu=edNode('dialog','ed-menu ed-window'),back=edBtn('←','ed-go',()=>go('Создать'));
 back.setAttribute('aria-label','Вернуться к монтажу');brand.append(edNode('span','','▶'),document.createTextNode('ReelX Studio'));
 menu.append(edWindowHead('Меню',()=>menu.close()),edBtn('Параметры файла','',()=>{menu.close();edShow($('edSettingsDialog'))}),edBtn('Мои проекты','',()=>{menu.close();go('Проекты')}),edBtn('Подключения','',()=>{menu.close();go('Настройки')}),edBtn('Главная','',()=>{menu.close();go('Главная')}));
 const more=edBtn('•••','ed-go',()=>edShow(menu));more.id='edMenuButton';more.setAttribute('aria-label','Меню');
 const exportBtn=edBtn('Экспорт','ed-export',edBuildVideo);exportBtn.id='edBuild';
 back.setAttribute('aria-label','На главную');back.onclick=()=>go('Главная');header.append(back,brand,more,menu);if(page==='Создать')header.append(exportBtn);
 document.querySelector('.ed-head')?.remove();document.querySelector('main').prepend(header);
}
function edLayout(){
 const v=$('view'),script=$('rxScriptTitle').parentElement,editor=$('rxEditor'),exp=$('rxExportTitle').parentElement,voice=$('rxVoiceSource').closest('details'),media=$('rxMaterialsStep'),format=$('rxFormat'),voicePane=$('rxSpeechText'),frame=$('rxFrameField'),draftField=$('draft');
 const shell=edNode('div','ed-shell'),stage=edNode('section','ed-stage'),meta=edNode('div','ed-meta'),viewport=edNode('div','ed-frame'),scene=edNode('div','ed-scene'),safe=edNode('div','ed-safe'),canvas=edNode('canvas'),foot=edNode('div','ed-preview-tools'),inspector=edNode('dialog','ed-inspect ed-window'),dialog=edNode('dialog','ed-dialog ed-window');
 meta.append(edNode('strong','','Просмотр'),edNode('span','ed-tag','9:16'));meta.lastChild.id='edRatio';
 canvas.id='edCanvas';canvas.setAttribute('aria-label','Предпросмотр кадра и титров');safe.id='edSafe';safe.hidden=!edGuides;safe.append(edNode('span','','Зона для титров'));
 scene.append(canvas,safe);viewport.append(scene);
 const msg=edNode('small','','');msg.id='edPreviewStatus';const guides=edBtn('Зона титров','',()=>{edGuides=!edGuides;safe.hidden=!edGuides;guides.setAttribute('aria-pressed',String(edGuides))});guides.setAttribute('aria-pressed',String(edGuides));const reroll=edBtn('Другой фон','',()=>{const parts=edFilmParts(edFilmAssets(),edDuration());edChooseBackground(edFilmSelected||parts.find(p=>edTime<p.start+p.span)?.asset,edAutoActive)});reroll.id='edNewBg';const stockStatus=edNode('small');stockStatus.id='edStockStatus';stockStatus.setAttribute('role','status');foot.append(msg,reroll,guides);stage.append(meta,viewport,foot);foot.append(stockStatus);
 const items=[['text','Текст'],['media','Медиа'],['voice','Звук'],['style','Автомонтаж']];
 const menu=document.querySelector('.ed-menu'),settingsAction=menu.querySelector(':scope > button');
 const panels={};for(const [id,title] of items){
  const pane=edNode('div','ed-pane');pane.id='ed-'+id;const head=edWindowHead(title,()=>inspector.close());
  pane.append(head);inspector.append(pane);panels[id]=pane;
  const tab=edBtn(title,'',()=>{if(menu.open)menu.close();activate(id)});tab.id='edTab-'+id;tab.setAttribute('aria-controls',pane.id);menu.insertBefore(tab,settingsAction);
 }
 function activate(id){if(id)edActive=id;else edActive='';for(const [k] of items){panels[k].hidden=k!==id;$('edTab-'+k)?.setAttribute('aria-expanded',String(k===id));$('edDock-'+k)?.setAttribute('aria-pressed',String(k===id))}if(id==='text'&&!draftField.value.trim()){const aiBox=[...panels.text.querySelectorAll('details')].find(d=>d.querySelector('summary')?.textContent==='Создать текст с ИИ');if(aiBox)aiBox.open=true}if(id){inspector.setAttribute('aria-label',items.find(([k])=>k===id)[1]);edShow(inspector)}else if(inspector.open)inspector.close();inspector.scrollTop=0;edSchedule()}
 inspector.addEventListener('close',()=>{edActive='';for(const [k] of items){$('edTab-'+k)?.setAttribute('aria-expanded','false');$('edDock-'+k)?.setAttribute('aria-pressed','false')}$('edMenuButton')?.focus()});
 const move=(host,...nodes)=>host.append(...nodes.filter(Boolean));
 const draftLabel=v.querySelector('label[for="draft"]');draftLabel.textContent='Мой текст';draftField.placeholder='Вставь или напиши свой текст для ролика';
 const scriptCopy=script.querySelector('.rxActions');const saveBtn=scriptCopy.firstElementChild;
 saveBtn.onclick=()=>{if(!draftField.value.trim()){$('status').textContent='Сначала напишите текст.';return}draft=draftField.value;projects.push({title:$('prompt').value||($('topic').value==='Выберите тему'?'Мой ролик':$('topic').value),text:draft});save();$('status').textContent='Текст сохранён в «Мои проекты».'};
 draftField.addEventListener('input',()=>{
  if(rxBusy)return;
  rxScriptRevision++;const t=draftField.value;
  if($('rxMode').value==='quiz'&&t.trim()){$('preset').value=presets.at(-1);$('preset').dispatchEvent(new Event('change'));draftField.value=t}
  const keep=$('topic').value;if(draft!==t){rxOwnNarration=false;if(rxIsTts($('rxVoiceSource').value))edSetAudio(null)}rxApplyOwnText(t);$('topic').value=keep;$('status').textContent='';edSchedule();
 });
 const ai=edDetails('Создать текст с ИИ');
 for(const id of ['topic','prompt','preset','rxLength'])move(ai,v.querySelector('label[for="'+id+'"]'),$(id));
 // Quiz format also uses the same controls and renders in the single workspace.
 $('rxScriptMake').textContent='✦ Написать текст по теме';move(ai,$('rxDifficulty'),$('rxScriptMake'),script.querySelector('.rxSecondary'),$('results'));
 $('rxQuizPlay').onclick=()=>edToggle(true);
 move(panels.text,draftLabel,draftField,scriptCopy,$('status'),ai,$('rxQuizSlot'));
 const file=$('rxUploadMedia');const fLabel=v.querySelector('label[for="rxUploadMedia"]');fLabel.textContent='Мой фон · фото или видео';
 $('rxAutoScenes').hidden=true;
 const sceneLabel=edNode('label','ed-music-toggle'),autoScenes=edNode('input');autoScenes.type='checkbox';autoScenes.id='edPlanScenes';sceneLabel.append(autoScenes,document.createTextNode('Подобрать кадры к тексту при создании'));
 panels.media.append(sceneLabel);

 const canvasFit=frame;frame.firstChild.textContent='Кадрирование';
 move(panels.media,$('rxMediaPanel'),edDetails('Готовые фоны и кадрирование',canvasFit,$('rxBackgroundField'),$('rxSceneBox')?.querySelector('#rxShot')?.previousElementSibling,$('rxShot'),$('rxStyleBg')?.previousElementSibling,$('rxStyleBg'),$('rxStyleFind'),$('rxStyleFile')), $('rxSceneBox'),$('rxList'),$('rxMediaHint'));
 // One frame selector and one asset list. The legacy second gallery only draws thumbnails.
 voice.querySelector('summary').remove();const voiceLabel=voicePane.previousElementSibling;
 const customVoice=edDetails('Отдельный текст для голоса',voicePane);
 if(voiceLabel?.id==='rxTtsLabel')voiceLabel.hidden=true;
 $('rxTtsBox').append(customVoice);move(panels.voice,...Array.from(voice.children));
 const music=$('rxMusic'),volume=$('rxVolume');const musicLabel=music.previousElementSibling,volumeLabel=volume.previousElementSibling;
 panels.voice.querySelector('#rxVoiceGenerate').hidden=true;move(panels.voice,edDetails('Фоновая музыка',musicLabel,music,volumeLabel,volume));
 const styleHost=$('rxStylePanel'),styleManual=styleHost.querySelector('details');
 const motion=$('rxMotion'),trans=$('rxTransition');const motionLabel=motion.previousElementSibling,transLabel=trans.previousElementSibling;
 move(panels.style,edDetails('Цвет и движение',$('rxGradePanel'),styleHost,motionLabel,motion,transLabel,trans));
 if(styleManual)styleManual.querySelector('summary').textContent='Цвет титров и другие настройки';
 // Essentials are shown in the modal; the preview remains in place on the main screen.
 const qLabel=$('rxQuality').previousElementSibling;qLabel.append($('rxQuality'));
 const dlgTitle=edWindowHead('Создание ролика',()=>{if(!rxBusy&&!$('edBuild').disabled)dialog.close()});
 const settings=edNode('dialog','ed-dialog ed-window');settings.id='edSettingsDialog';settings.append(edWindowHead('Параметры файла',()=>settings.close()),$('rxAspect').parentElement,$('rxQuality').parentElement,format.parentElement);dialog.id='edExportDialog';$('rxCreate').hidden=true;dialog.append(dlgTitle,$('rxCreate'),$('rxStop'),$('rxProgress'),$('rxStatus'),$('rxCanvas'),$('rxOutput'),$('rxDownload'),edDetails('Проверка производительности',$('rxBenchmark'),$('rxBenchmarkResult')));
 dialog.addEventListener('cancel',e=>{if(rxBusy||$('edBuild').disabled)e.preventDefault()});
 const stash=edNode('div');stash.hidden=true;move(stash,script,editor,exp);
 v.replaceChildren(shell,inspector,dialog,settings,stash);shell.append(stage);edInstallPickers(v);
 $('rxCreate').textContent='Создать файл';$('rxDownload').classList.add('ed-dl');
 $('rxCreate').addEventListener('click',()=>{if($('rxMode').value==='standard'&&!rxAssets.some(a=>a.selected&&rxAllowedKind(a.kind,$('background').value))&&rxStyle.bg==='none')activate('media');const s=$('rxVoiceSource').value;if(s==='upload'&&!$('rxVoice').files.length||rxIsTts(s)&&!rxSpeech)activate('voice')});
 // Existing editor functions still use their original elements and IDs.
 activate(edActive);
 if(!draftField.value.trim()&&!createState.prompt&&preset===presets[0]){$('preset').value=presets.at(-1);preset=$('preset').value;$('preset').dispatchEvent(new Event('change'))}
 if(rxStyle.bg==='none'&&!rxAssets.some(a=>a.selected)){$('rxStyleBg').value='animated';rxStyle.bg='animated';}
 const timeline=edTimeline();stage.after(timeline);
 const dockIcons={text:'<path d="M5 6h14M12 6v13M9 19h6"/>',media:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15l5-5 4 4 3-3 6 6"/>',voice:'<path d="M12 4a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',style:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>'};
 const dock=edNode('div','ed-dock');dock.setAttribute('role','toolbar');dock.id='edDock';dock.setAttribute('aria-label','Инструменты монтажа');
 for(const [id,title] of items){const b=edBtn('','',()=>activate(id));b.id='edDock-'+id;b.setAttribute('aria-controls','ed-'+id);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+dockIcons[id]+'</svg>';b.append(edNode('span','',title));dock.append(b)}
 shell.append(dock);
 const addFirst=edBtn('Добавить фото или видео','ed-empty-add',()=>$('edFilmRow').querySelector('input').click());addFirst.id='edFirst';viewport.append(addFirst);
 $('rxVoice').addEventListener('change',()=>edSetAudio($('rxVoice').files[0]));if($('rxVoice').files[0])edSetAudio($('rxVoice').files[0]);
 $('rxVoiceSource').addEventListener('change',()=>edSetAudio($('rxVoiceSource').value==='upload'?$('rxVoice').files[0]:null));
 $('rxSpeechPlayer').addEventListener('loadedmetadata',()=>{if(rxIsTts($('rxVoiceSource').value)&&rxSpeech)edSetAudio(rxSpeech)});
 $('rxCreate').addEventListener('click',()=>edPause(),{capture:true});
 const musicBox=edNode('label','ed-music-toggle');
 const themeMusic=edNode('input');themeMusic.type='checkbox';themeMusic.id='edThemeMusic';themeMusic.checked=true;
 musicBox.append(themeMusic,document.createTextNode('Музыка темы'));panels.voice.querySelector('.ed-window-head').after(musicBox);
 for(const id of ['edThemeMusic','rxMusic','rxVolume'])$(id).addEventListener('input',()=>{if(edPlayback)reelStartMonitor()});
 edThemePanel(panels.style);
 v.addEventListener('reelx-background',e=>{
  const {url,kind,name,origin}=e.detail;if(rxBusy||!url)return;
  const parts=edFilmParts(edFilmAssets(),edDuration());
  const part=parts.find(p=>p.asset===edFilmSelected)||parts.find(p=>edTime<p.start+p.span)||parts.at(-1);
  edStockRevision++;edStockPending=false;$('edBuild').disabled=false;
  if(part){Object.assign(part.asset,{src:url,kind,name,origin,sourceOffset:0,duration:0,page:'',author:''});edTime=part.start;const scene=rxScenes.find(z=>z.id===part.asset.sceneId);if(scene)scene.asset={url,kind};rxSceneList()}
  else{rxAssets.push({src:url,kind,name,origin,selected:true});edTime=0}
  $('background').value='Фото и видео';createState.background='Фото и видео';
  rxList();rxMediaPreview();edInvalidateFrame();edClockUpdate();
 },{signal:edPageEvents.signal});
 v.addEventListener('reelx-clip-replaced',e=>{
  edStockRevision++;edStockPending=false;$('edBuild').disabled=false;$('edStockStatus').textContent='';
  const part=edFilmParts(edFilmAssets(),edDuration()).find(p=>p.asset===e.detail);
  if(part){edFilmSelected=part.asset;edFilmJump(part.start+.01)}edInvalidateFrame();
 },{signal:edPageEvents.signal});
 const watched=new Set(['rxStylePick','rxStyleBg','rxStyleColor','rxStyleOpacity','rxStyleLayout','rxEffect','rxBrightness','rxContrast','rxSaturation','rxFraming','rxCaptions','rxAspect','rxMode','preset','background','rxUploadMedia','rxStyleFile','topic']);
 v.addEventListener('input',edInput,{signal:edPageEvents.signal});v.addEventListener('change',edInput,{signal:edPageEvents.signal});
 function edInput(e){if(e.target.id==='draft'&&e.target.value.trim())$('rxCaptions').checked=true;if(watched.has(e.target.id)||e.target.closest('#rxQuizFields,#rxList')){if(!rxBusy)edClearOutput();edSchedule()}}
 const observe=edObserver=new MutationObserver(edSchedule);
 for(const id of ['rxList','media','rxSceneList','rxStyleStatus','status','rxQuizFields'])if($(id))observe.observe($(id),{childList:true,subtree:true,characterData:true});
 // A topic typed on the home screen opens the text tool once, with AI writing ready.
 if(createState.prompt&&!draftField.value.trim()&&!edActive&&edIntroTopic!==createState.prompt){edIntroTopic=createState.prompt;activate('text')}
 edSchedule();
}
function edDuration(){return Math.max(.1,edAudioLength||Math.max(duration, $('rxMode')?.value==='quiz'?0:rxReadingSeconds(rxNarrationText()))||30)}
function edClock(t){let n=Math.floor(Math.max(t,0));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function edClockUpdate(){
 const slider=$('edScrub');if(!slider)return;
 const length=edDuration();slider.max=String(length);slider.value=String(Math.min(edTime,length));
 $('edClock').textContent=edClock(edTime)+' / '+edClock(length);
 edFilmUpdate(length);
}
function edTimeline(){
 const tl=edNode('section','ed-timeline');tl.setAttribute('aria-label','Монтажная шкала');
 const top=edNode('div','ed-timeline-top'),play=edBtn('▶','ed-play',()=>edToggle());play.id='edPlay';play.setAttribute('aria-label','Воспроизвести');
 const clock=edNode('output','ed-clock','00:00 / 00:30');clock.id='edClock';const scrub=edNode('input','ed-scrub');scrub.type='range';scrub.min='0';scrub.max='30';scrub.step='.05';scrub.value='0';scrub.id='edScrub';scrub.setAttribute('aria-label','Позиция на монтажной шкале');
 scrub.addEventListener('input',()=>{edPause();edTime=Number(scrub.value);if(edAudio&&Number.isFinite(edAudio.duration))edAudio.currentTime=Math.min(edTime,edAudio.duration);edClockUpdate();edSchedule()});
 top.append(play,clock,scrub);
 const tracks=edNode('div','ed-tracks'),clip=edNode('div','ed-clip','Видео');
 tracks.append(clip);tl.append(top,tracks);edFilmAttach(tracks,clip);return tl;
}
function edPause(){
 reelStopMonitor();if(edPlayback)cancelAnimationFrame(edPlayback);edPlayback=0;edAudio?.pause();
 if($('edPlay')){$('edPlay').textContent='▶';$('edPlay').setAttribute('aria-label','Воспроизвести')}
}
function edSetAudio(file){
 edPause();if(edAudioUrl)URL.revokeObjectURL(edAudioUrl);edAudioUrl='';edAudio=null;edAudioLength=0;
 if(file){edAudioUrl=URL.createObjectURL(file);const a=new Audio(edAudioUrl);edAudio=a;a.preload='metadata';a.onloadedmetadata=()=>{if(edAudio===a){edAudioLength=Number.isFinite(a.duration)?a.duration:0;edClockUpdate()}}}
 edClockUpdate();
}
function edToggle(restart=false){
 if(rxBusy||!$('edPlay'))return;
 if(edPlayback&&!restart){edPause();return}
 edPause();if(restart||edTime>=edDuration()-.08)edTime=0;
 reelStartMonitor();
 if(edAudio){if(Number.isFinite(edAudio.duration))edAudio.currentTime=Math.min(edTime,edAudio.duration);edAudio.play().catch(()=>{});}
 const start=performance.now()-edTime*1000;$('edPlay').textContent='Ⅱ';$('edPlay').setAttribute('aria-label','Пауза');
 let painted=0;function tick(now){
  if(!$('edPlay')||rxBusy){edPause();return}
  edTime=Math.min(edDuration(),Math.max(0,(now-start)/1000));
  if(now-painted>60){painted=now;edClockUpdate();if(!edScrubbing){edScrubbing=true;edPaint(edRevision).finally(()=>{edScrubbing=false})}}
  if(edTime>=edDuration()){edPause();edClockUpdate();edSchedule();return}
  edPlayback=requestAnimationFrame(tick);
 }
 edPlayback=requestAnimationFrame(tick);
}
function edMedia(src,loader){
 if(edCached?.src===src)return edCached.job;
 edDropMedia();const entry={src,job:null};edCached=entry;
 entry.job=loader().then(e=>{if(edCached===entry)entry.el=e;else if(e.tagName==='VIDEO'){e.pause();e.removeAttribute('src');e.load()}return e},e=>{if(edCached===entry)edCached=null;throw e});return entry.job;
}
let edBgEntry;
function edClearBg(){if(edBgEntry?.el){edBgEntry.el.pause();edBgEntry.el.removeAttribute('src');edBgEntry.el.load()}edBgEntry=null}
function edBgMedia(url){
 if(edBgEntry?.url===url)return edBgEntry.job;
 edClearBg();const entry={url};edBgEntry=entry;
 entry.job=rxStyleLoadVideo().then(el=>{if(edBgEntry===entry)entry.el=el;else{el.pause();el.removeAttribute('src');el.load()}return el},error=>{if(edBgEntry===entry)edBgEntry=null;throw error});return entry.job;
}
function edDropMedia(){edClearBg();const clip=edCached?.el;if(clip?.tagName==='VIDEO'){clip.pause();clip.removeAttribute('src');clip.load()}edCached=null}
function edSeek(video,t){
 if(video?.tagName!=='VIDEO'||!Number.isFinite(video.duration)||video.duration<=0)return;
 const when=Math.min(Math.max(0,video.duration-.045),t%video.duration);
 if(!video.seeking&&Math.abs(video.currentTime-when)>.08)video.currentTime=when;
 if(!edPlayback&&video.seeking)return new Promise(resolve=>{let done=false;const finish=()=>{if(done)return;done=true;video.removeEventListener('seeked',finish);resolve()};video.addEventListener('seeked',finish,{once:true});setTimeout(finish,260)});
}
function edSchedule(){clearTimeout(edTimer);edRevision++;edTimer=setTimeout(()=>edPaint(edRevision),105)}
async function edPaint(rev){
 const canvas=$('edCanvas'),status=$('edPreviewStatus');if(edStockPending)return;if(!canvas||!canvas.isConnected||rxBusy)return;
 let media,styleVideo;
 try{
  const wide=$('rxAspect').value==='horizontal',w=wide?640:360,h=wide?360:640,quiz=$('rxMode').value==='quiz';
  const all=quiz?[]:rxAssets.filter(a=>a.selected&&rxAllowedKind(a.kind,$('background').value));
  const length=edDuration(),t=Math.max(0,Math.min(edTime,length-.015)),parts=edFilmParts(all,length),part=parts.find(z=>t<z.start+z.span)||parts.at(-1),asset=part?.asset;
  const clipTime=Math.max(0,t-(part?.start||0));edClockUpdate();
  canvas.parentElement.dataset.wide=String(wide);$('edRatio').textContent=wide?'16:9':'9:16';
  if(asset){media=await edMedia(asset.src,()=>rxLoad(asset));edQualityPut(asset.src,{width:media.videoWidth||media.naturalWidth,height:media.videoHeight||media.naturalHeight,duration:rxClipSeconds(media.duration)});await edSeek(media,(asset.sourceOffset||0)+clipTime)}
  if(rxStyle.bg!=='none'&&rxStyle.bg!=='animated'){
   const url=rxStyle.bg==='own'?rxStyleURL:rxStyle.url;
   if(url){styleVideo=asset?await edBgMedia(url):await edMedia('style:'+url,rxStyleLoadVideo);await edSeek(styleVideo,t)}
  }
  if(rev!==edRevision||!canvas.isConnected||rxBusy)return;
  $('edFirst').hidden=Boolean(asset||styleVideo||edAutoActive||quiz||rxNarrationText().trim());
  edFilmUpdate(length);
  if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
  const ctx=canvas.getContext('2d',{alpha:false}),mode=asset?rxAssetFraming(asset,$('rxFraming').value,wide):'contain';
  $('edNewBg').hidden=quiz;
  const q=quiz?rxQuizRead():[];
  if(q.length&&q[0].options?.length)rxQuizFrame(ctx,w,h,q,t,edDuration(),null,styleVideo);
  else{
   const frac=part?Math.min(1,clipTime/Math.max(.01,part.span)):0;
   const motion=$('rxMotion').value,transition=$('rxTransition').value;
   rxGradeScene(ctx,w,h,t,styleVideo,media,motion==='in'?1+frac*.07:motion==='out'?1.07-frac*.07:1,mode,asset?.filter||$('rxEffect').value);
   if(part?.i>0&&transition!=='cut'&&clipTime<.35){ctx.save();ctx.globalAlpha=1-clipTime/.35;ctx.fillStyle=transition==='flash'?'white':'black';ctx.fillRect(0,0,w,h);ctx.restore()}
   if(!$('edFirst').hidden){ctx.fillStyle='#101317';ctx.fillRect(0,0,w,h)}
   const entered=rxNarrationText(),chunks=rxChunks(entered),shift=edAudio?Number($('rxCaptionDelay').value):0;
   if($('rxCaptions').checked&&!quiz&&t-shift>=0)rxCaption(ctx,chunks.length?rxCaptionAt(chunks,Math.max(0,t-shift),edDuration()):'',w,h);
  }
  status.textContent=asset?'Кадр · '+(mode==='cover'?'во весь экран':mode==='contain'?'целиком':'автокадр'):$('draft').value.trim()?'Предпросмотр ролика':'';
 }catch(e){if(rev===edRevision&&canvas.isConnected)status.textContent='Кадр не открылся. Попробуйте выбрать другой фон.'}

}
render=function(){
 edStockRevision++;edStockPending=false;edRevision++;clearTimeout(edTimer);edPause();edDropMedia();edSetAudio(null);edTime=0;edFilmSelected=null;const editing=page==='Создать';
 document.body.dataset.studio=String(editing);
 $('studioSkin').media=editing?'all':'not all';
 $('homeSkin').media=editing?'not all':'all';
 document.querySelector('.ed-head')?.remove();
 edPageEvents?.abort();edPageEvents=new AbortController();edObserver?.disconnect();
 reelStopMonitor();
 edPreviousRender();if(editing){edHeader();edLayout()}
};
const edClassicThemes=[
 {id:'noir',name:'Кино / нуар',note:'Тёплый свет, плавное приближение и мягкие переходы.',palette:'gold',filter:'cinema',motion:'in',transition:'fade',a:'#17141a',b:'#08090c',c:'#f4b65d'},
 {id:'archive',name:'Архив',note:'Бумажная фактура, тёплый цвет и плавный отъезд.',palette:'orange',filter:'retro',motion:'out',transition:'fade',a:'#ad7950',b:'#291a17',c:'#f9e3b1'},
 {id:'news',name:'Новости',note:'Красные акценты и быстрая прямая смена кадров.',palette:'orange',filter:'bold',motion:'none',transition:'cut',a:'#440d20',b:'#10172e',c:'#ff4367'},
 {id:'space',name:'Космос',note:'Орбиты и холодные цвета, плавное движение.',palette:'purple',filter:'cool',motion:'in',transition:'fade',a:'#110c35',b:'#030418',c:'#9e8cff'},
 {id:'nature',name:'Природа',note:'Изумрудный цвет, спокойные волны и мягкая смена кадров.',palette:'green',filter:'soft',motion:'out',transition:'fade',a:'#12534c',b:'#061c28',c:'#60f1c0'},
 {id:'neon',name:'Неон',note:'Яркие акценты и быстрые склейки.',palette:'purple',filter:'vivid',motion:'in',transition:'cut',a:'#280d45',b:'#09081c',c:'#f04fd2'},
 {id:'plain',name:'Без шаблона',note:'Исходные цвета, обычные склейки без эффектов.',palette:'blue',filter:'none',motion:'none',transition:'cut',a:'#18345a',b:'#101a28',c:'#a2c5ff'}
];
let edAutoActive=null;
const edAutoThemes=[...reelCatalog,...edClassicThemes];
const edOrdinaryStylePaint=rxStylePaint;
rxStylePaint=function(ctx,w,h,t,video){
 if(edAutoActive&&rxStyle.bg==='animated'&&!video){edAutoArt(ctx,w,h,edAutoActive,t);return}
 edOrdinaryStylePaint(ctx,w,h,t,video);
};
const edOrdinaryCaptionPalette=rxCaptionPalette;
rxCaptionPalette=function(){return edAutoActive?(rxPalettes[rxStyle.palette]||rxPalettes.blue):edOrdinaryCaptionPalette()};
function edAutoArt(ctx,w,h,p,t=0){
 ctx.save();ctx.scale(w/360,h/640);
 const g=ctx.createLinearGradient(0,0,290,640);g.addColorStop(0,p.a);g.addColorStop(1,p.b);ctx.fillStyle=g;ctx.fillRect(0,0,360,640);
 const drift=Math.sin(t*.8)*13;
 const path=(pts,close=false)=>{ctx.beginPath();for(let i=0;i<pts.length;i++)i?ctx.lineTo(...pts[i]):ctx.moveTo(...pts[i]);if(close)ctx.closePath()};
 const spot=(x,y,r)=>{const s=ctx.createRadialGradient(x,y,0,x,y,r);s.addColorStop(0,p.c+'90');s.addColorStop(1,p.c+'00');ctx.fillStyle=s;ctx.fillRect(0,0,360,640)};
 ctx.strokeStyle=p.c;
 const art=p.art||p.id;
 if(art==='noir'){
  spot(230+drift,232,210);ctx.globalAlpha=.13;ctx.fillStyle=p.c;
  path([[262,0],[354,0],[270,640],[22,640]],true);ctx.fill();ctx.globalAlpha=.1;
  for(let n=0;n<6;n++)ctx.fillRect(n*75+drift,0,1,640);
 }else if(art==='archive'){
  ctx.globalAlpha=.25;ctx.strokeStyle=p.c;ctx.strokeRect(22,29,316,582);
  for(let n=0;n<32;n++){const y=65+n*17;path([[35,y],[322,y+Math.sin(n)*2]]);ctx.stroke()}
  ctx.globalAlpha=.48;const s=ctx.createRadialGradient(170+drift,250,6,170,250,180);s.addColorStop(0,'#f9d396');s.addColorStop(1,'#583b24');ctx.fillStyle=s;ctx.fillRect(62,115,236,295);
  ctx.strokeStyle='#ffecc9';ctx.lineWidth=3;ctx.strokeRect(62,115,236,295);ctx.globalAlpha=.22;ctx.fillStyle='#ffddb7';for(let n=0;n<75;n++)ctx.fillRect((n*137)%359,(n*193)%640,1+(n%3),1);
 }else if(art==='news'){
  spot(177,237,192);ctx.globalAlpha=.65;ctx.fillStyle=p.c;path([[0,371],[360,289],[360,338],[0,420]],true);ctx.fill();
  ctx.globalAlpha=.38;ctx.strokeStyle='#92e5ff';ctx.lineWidth=2;
  for(let n=0;n<6;n++){ctx.beginPath();ctx.ellipse(177,216,25+n*17,89,0,0,Math.PI*2);ctx.stroke()}
  for(let n=0;n<5;n++){ctx.beginPath();ctx.ellipse(177,216,110-n*14,94-n*17,0,0,Math.PI*2);ctx.stroke()}
 }else if(art==='space'){
  ctx.fillStyle='#f8efff';for(let n=0;n<38;n++){ctx.globalAlpha=.25+(n%4)*.17;const u=(n*89)%357,v=(n*113)%637;ctx.fillRect(u,v,n%7===0?2:1,1)}
  ctx.globalAlpha=.8;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(180,240,153,43,-.35,0,Math.PI*2);ctx.stroke();
  const x=181+drift,s=ctx.createRadialGradient(x-23,187,13,x,230,89);s.addColorStop(0,'#d7c6ff');s.addColorStop(1,'#2c2178');ctx.fillStyle=s;ctx.beginPath();ctx.arc(x,230,69,0,Math.PI*2);ctx.fill();
 }else if(art==='nature'){
  spot(215,138,150);ctx.globalAlpha=.6;ctx.fillStyle='#b9eed1';ctx.beginPath();ctx.arc(218,172,39,0,Math.PI*2);ctx.fill();
  for(let n=0;n<6;n++){ctx.fillStyle=n%2?'#0c7776':'#0a384c';ctx.globalAlpha=.55;ctx.beginPath();ctx.moveTo(0,280+n*41);ctx.bezierCurveTo(150+drift,195+n*53,205-drift,356+n*38,360,245+n*48);ctx.lineTo(360,640);ctx.lineTo(0,640);ctx.fill()}
 }else if(art==='neon'){
  spot(192+drift,252,205);ctx.globalAlpha=.56;ctx.lineWidth=2;
  for(let n=0;n<5;n++){ctx.strokeStyle=n%2?'#55f9e3':p.c;ctx.beginPath();ctx.ellipse(180,229,38+n*24,61+n*21,-.26,0,Math.PI*2);ctx.stroke()}
  ctx.globalAlpha=.27;for(let n=0;n<8;n++){path([[180,340],[n*67-55,640]]);ctx.stroke();path([[0,355+n*n*5],[360,355+n*n*5]]);ctx.stroke()}
 }else{spot(180,190,170)}
 ctx.restore();
}
function edAutoOpen(){
 const tab=$('edTab-style');if(tab?.getAttribute('aria-expanded')==='false')tab.click();
}
function edThemePanel(host){
 let selected=edAutoActive||edAutoThemes[0];
 const rail=edNode('div','ed-auto-rail');rail.setAttribute('aria-label','Темы автомонтажа');
 const note=edNode('small','ed-theme-note'),status=edNode('small');status.setAttribute('role','status');
 const family=edNode('select');family.setAttribute('aria-label','Коллекция тем');
 for(const [key,label] of [...Object.entries(reelFamilies).map(([k,v])=>[k,v.name]),['user','Мои темы'],['classic','Классические']])family.add(new Option(label,key));
 const pack=edNode('input');pack.type='file';pack.accept='.json,application/json';pack.hidden=true;
 const library=edDetails('Мои темы');library.className='ed-pack';
 const download=edBtn('Скачать выбранную тему','',()=>{
   const base=selected.base||selected.id;
   const data={format:'reelx-theme-v1',themes:[{base,name:selected.name,bpm:selected.bpm,beats:selected.beats}]};
   const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
   a.href=url;a.download=base+'.reelx.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 });
 function makePersonalTheme(){
  const initial=reelCatalog.find(p=>p.id===(selected.base||selected.id))||reelCatalog[0];
  const windowEl=edNode('dialog','ed-window'),head=edWindowHead('Новая тема',()=>windowEl.close());
  const form=edNode('form'),message=edNode('small');message.setAttribute('role','status');
  const field=(title,control)=>{const label=edNode('label','',title);label.style.display='block';label.append(control);form.append(label)};
  const name=edNode('input');name.required=true;name.maxLength=70;name.placeholder='Название темы';field('Название',name);
  const base=edNode('select');for(const p of reelCatalog)base.add(new Option(p.name,p.id));base.value=initial.id;field('На основе',base);
  const tempo=edNode('input');tempo.type='number';tempo.min='45';tempo.max='200';tempo.required=true;tempo.value=selected.bpm||initial.bpm;field('Темп музыки, BPM',tempo);
  base.onchange=()=>{tempo.value=reelCatalog.find(p=>p.id===base.value).bpm};
  const save=edNode('button','','Сохранить тему');save.type='submit';form.append(message,save);
  form.onsubmit=e=>{e.preventDefault();try{
   const source=reelCatalog.find(p=>p.id===base.value),title=name.value.trim();
   const entries=reelUserThemes();
   if(entries.some(p=>p.name===title))throw Error('Тема с таким названием уже есть.');
   if(entries.length>=60)throw Error('В коллекции уже 60 своих тем.');
   const beats=source===initial&&selected.beats?selected.beats:source.beats;
   const data={format:'reelx-theme-v1',themes:[...entries,{base:source.id,name:title,bpm:Number(tempo.value),beats}]};
   const saved=reelThemeFile(data);localStorage.setItem('reelx-theme-pack',JSON.stringify(data));
   windowEl.close();family.value='user';showFamily();choose(reelImported(saved).at(-1));
  }catch(error){message.textContent=error.message}};
  windowEl.append(head,form);$('view').append(windowEl);
  windowEl.addEventListener('close',()=>windowEl.remove(),{once:true});edShow(windowEl);
 }
 library.append(edBtn('Добавить свою тему','',makePersonalTheme),edBtn('Загрузить файл тем','',()=>pack.click()),download,pack);
 pack.onchange=async()=>{
   try{const file=pack.files[0];if(!file)return;if(file.size>100000)throw Error('Файл тем слишком большой.');
    const incoming=reelThemeFile(JSON.parse(await file.text())),entries=reelUserThemes();
    for(const item of incoming){const i=entries.findIndex(x=>x.name===item.name);if(i<0)entries.push(item);else entries[i]=item}
    if(entries.length>60)throw Error('Можно хранить до 60 своих тем.');
    localStorage.setItem('reelx-theme-pack',JSON.stringify({format:'reelx-theme-v1',themes:entries}));
    family.value='user';showFamily();choose(reelImported(entries).find(t=>t.name===incoming[0].name));status.textContent='Темы загружены.';
   }catch(error){status.textContent='Ошибка загрузки. '+error.message}finally{pack.value=''}
 };
 function refresh(){
  download.disabled=!selected.beats;
  note.textContent=selected.note+(selected.bpm?' · '+selected.bpm+' BPM':'');
  for(const b of rail.children)b.setAttribute('aria-pressed',String(b.dataset.theme===edAutoActive?.id));
 }
 function choose(p){
  if(rxBusy||!p)return;
  selected=p;
  const previous=edAutoActive;
  edAutoActive=p;rxStyle.palette=p.palette;
  $('rxStyleColor').value=p.palette;$('rxMotion').value=p.motion;$('rxTransition').value=p.transition;
  $('edThemeMusic').checked=Boolean(p.beats);
  $('rxEffect').value=p.filter;$('rxEffect').dispatchEvent(new Event('input',{bubbles:true}));
  if(p!==previous)for(const a of rxAssets)delete a.cutWeight;
  rxBgRequest++;$('rxStyleFind').disabled=false;
  const autoFilms=edFilmAssets().filter(a=>a.origin!=='local');
  const useStock=Boolean(autoFilms.length||edStockPending||(!edFilmAssets().length&&($('rxStyleBg').value==='own'?false:localStorage.getItem('reelx-pixabay')||localStorage.getItem('reelx-owner'))));
  if(rxStyle.bg!=='own'){rxStyle.bg='animated';rxStyle.url='';$('rxStyleBg').value='animated'}
  edInvalidateFrame();refresh();edClockUpdate();
  if(useStock)edChooseBackground(autoFilms,p,true);
  host.closest('dialog')?.close();
 }
 function showFamily(){
  const themes=family.value==='user'?reelImported(reelUserThemes()):edAutoThemes.filter(t=>(t.family||'classic')===family.value);
  rail.replaceChildren();
  if(!themes.length){rail.append(edNode('small','','Загрузите файл темы ReelX.'));return}
  for(const p of themes){
   const b=edBtn('','',()=>choose(p));b.dataset.theme=p.id;
   const thumb=edNode('canvas');thumb.width=140;thumb.height=90;thumb.setAttribute('aria-hidden','true');
   const ctx=thumb.getContext('2d');edAutoArt(ctx,140,90,p,.7);
   if(p.beats){
    const cuts=p.beats,total=cuts.reduce((a,b)=>a+b,0);let x=9;
    ctx.fillStyle=p.c;
    for(const beat of cuts){const width=122*beat/total;ctx.fillRect(x,73,Math.max(1,width-2),4);x+=width}
    ctx.font=p.type==='serif'?'italic 22px Georgia':'bold 19px system-ui';ctx.textBaseline='middle';ctx.fillStyle='#fff';
    ctx.shadowColor='#080a0c';ctx.shadowBlur=6;ctx.fillText(p.name.split(' ').slice(0,2).join(' '),8,42,124);
   }
   b.append(thumb,edNode('span','',p.name));rail.append(b);
  }
  refresh();
 }
 family.value=selected.family||'classic';
 family.onchange=showFamily;showFamily();refresh();
 host.querySelector('.ed-window-head').after(family,rail,note,library,status);
}

let edStockRevision=0,edStockPending=false;
const edUsedBackgrounds=new Set();
function edClearOutput(){
 const result=$('rxOutput');if(!result)return;
 result.pause();result.removeAttribute('src');result.style.display='none';
 $('rxDownload').removeAttribute('href');$('rxDownload').style.display='none';$('rxDoneActions')?.remove();
 if(rxResult){URL.revokeObjectURL(rxResult);rxResult=null}
}
function edInvalidateFrame(){
 edPause();edDropMedia();edClearOutput();
 const canvas=$('edCanvas');if(canvas){const ctx=canvas.getContext('2d');ctx.fillStyle='#101317';ctx.fillRect(0,0,canvas.width,canvas.height)}
 edSchedule();
}
async function edChooseBackground(target,theme,themeChanged=false){
 const targets=Array.isArray(target)?target:target?[target]:[];
 if(rxBusy||$('rxMode').value==='quiz')return;
 $('edStockStatus').textContent='';
 const revision=++edStockRevision,screen=$('edCanvas'),button=$('edBuild'),status=$('edPreviewStatus');
 const active=()=>revision===edStockRevision&&screen?.isConnected;
 const queries={travel:'scenic travel landscape',report:'documentary street life',editorial:'design studio detail',action:'sports outdoor action',night:'city at night lights',craft:'construction workshop craftsmanship'};
 const query=theme?.stockQuery||queries[theme?.base?reelCatalog.find(t=>t.id===theme.base)?.family:theme?.family]||rxCurrentTopic();
 edStockPending=true;button.disabled=true;edInvalidateFrame();status.textContent='Подбираем другой видеофон…';
 try{
  const result=await rxApi({action:'media',topic:query&&query!=='Выберите тему'?query:'cinematic landscape',kind:'video'},true);
  if(!active())return;
  const used=new Set([...edUsedBackgrounds,...rxAssets.map(a=>a.src),rxStyle.url,rxStyleURL].filter(Boolean));
  const candidates=rxRankMedia((result.media||[]).filter(a=>a.kind==='video'&&a.url&&!used.has(a.url)),query,'video',used,'wide',edDuration());
  const accepted=[];
  for(const item of candidates){
   if(accepted.length>=Math.max(1,targets.length))break;
   try{const el=await rxLoad({kind:'video',src:item.url});el.pause();el.removeAttribute('src');el.load();if(!active())return;accepted.push(item)}catch{if(!active())return}
  }
  if(!accepted.length)throw Error('Других подходящих видео не найдено.');
  accepted.forEach((found,i)=>{
   const fields={src:found.url,kind:'video',name:found.author?'Видео · '+found.author:'Видеофон',origin:'theme',sourceOffset:0,page:found.page,author:found.author,duration:found.duration};
   edUsedBackgrounds.add(found.url);if(edUsedBackgrounds.size>96)edUsedBackgrounds.delete(edUsedBackgrounds.values().next().value);
   const asset=targets[i];
   if(asset&&rxAssets.includes(asset)){Object.assign(asset,fields);const scene=rxScenes.find(s=>s.id===asset.sceneId);if(scene)scene.asset={...found}}
   else rxAssets.push({...fields,selected:true});
  });
  for(const leftover of targets.slice(accepted.length))leftover.selected=false;
  $('background').value='Фото и видео';createState.background='Фото и видео';
  const part=edFilmParts(edFilmAssets(),edDuration()).find(s=>s.asset===targets[0]);
  edTime=part?part.start:0;rxList();rxSceneList();rxMediaPreview();
  edStockPending=false;edInvalidateFrame();edClockUpdate();
 }catch(error){if(active()){
   edStockPending=false;
   if(themeChanged){for(const a of targets)a.selected=false;rxList();rxMediaPreview()}
   edInvalidateFrame();edClockUpdate();
   $('edStockStatus').textContent=(themeChanged?'Показан фон темы. ':'Фон не заменён. ')+error.message;
 }}finally{if(active()){edStockPending=false;button.disabled=false}}
}
async function edBuildVideo(){
 const btn=$('edBuild'),dialog=$('edExportDialog');
 if(rxBusy||edStockPending||btn.disabled)return;
 edPause();edClearOutput();btn.disabled=true;edShow(dialog);
 const status=$('rxStatus'),quiz=$('rxMode').value==='quiz';
 try{
  const topic=rxCurrentTopic();
  if(quiz&&!rxQuizRead().length){status.textContent='Готовим вопросы…';if(!await rxQuizGenerate())throw Error($('rxQuizFields').textContent)}
  if(!quiz&&!$('draft').value.trim()&&topic&&!['Выберите тему','Своя тема'].includes(topic)){
   status.textContent='Готовим текст по выбранной теме…';
   const base={provider:localStorage.getItem('reelx-provider')||cfg.provider,preset:$('preset').value,duration,background:$('background').value,difficulty:$('difficulty').value};
   const text=await rxGenerateNarration(topic,rxDurationBrief(duration),base,rxWordRange(duration));
   $('draft').value=text;$('draft').dispatchEvent(new Event('input',{bubbles:true}));
  }
  if(!quiz&&$('edPlanScenes').checked){
   status.textContent='Подбираем кадры к тексту…';const previous=rxAssets;await rxPrepareScenes();
   if(previous===rxAssets)throw Error($('rxSceneStatus').textContent||'Подбор кадров не завершён.');
  }
  if(rxIsTts($('rxVoiceSource').value)&&!(quiz?rxQuizAudio:rxSpeech)){
   status.textContent='Готовим выбранную озвучку…';await rxGenerateVoice();
   if(!(quiz?rxQuizAudio:rxSpeech))throw Error($('rxSpeechStatus').textContent||'Озвучка не готова.');
  }
  if(!quiz&&!edFilmAssets().length&&!edAutoActive&&!rxNarrationText().trim()&&['animated','none'].includes(rxStyle.bg))throw Error('Добавьте клип, выберите тему монтажа или введите текст.');
  if(!quiz&&!rxNarrationText().trim())$('rxCaptions').checked=false;
  await rxRender();
 }catch(error){status.textContent=error.message}finally{btn.disabled=false}
}

/* Studio stock backgrounds: rank what actually survives the destination crop. */
const edQualityKnown=new Map(),edQualityPending=new Map();
const edStyleRefresh=rxStyleRefresh;rxStyleRefresh=function(){edStyleRefresh();if($('edCanvas')&&!rxBusy)edInvalidateFrame()};
const edStudioFitLabel=rxFitLabel,edStudioApi=rxApi,edStudioFraming=rxAssetFraming,edStudioDraw=rxStyleDraw,edStudioMediaPreview=rxMediaPreview;
const edQualityTokens=(text)=>{
 const skip=new Set(['wide','whole','shot','view','footage','photo','video','medium','the','and','full','close','macro','detail','with','from','cinematic','stock','slow','motion','для','вид','фото','видео','кадр','план','весь']);
 const stem=t=>t.length>5&&/^[a-z]+s$/.test(t)?t.slice(0,-1):t;
 return [...new Set(String(text||'').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(t=>t.length>2&&!skip.has(t)).map(stem))];
};
function edQualityFields(item){
 const w=Number(item.width??item.videoWidth??item.imageWidth),h=Number(item.height??item.videoHeight??item.imageHeight);
 const known=Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0;
 return {width:known?w:0,height:known?h:0,duration:rxClipSeconds(item.duration)};
}
function edQualityPut(key,value){
 if(!key)return value;
 if(edQualityKnown.size>=256&&!edQualityKnown.has(key))edQualityKnown.delete(edQualityKnown.keys().next().value);
 const old=edQualityKnown.get(key);
 const out={...old,...value,width:value.width||old?.width||0,height:value.height||old?.height||0,duration:value.duration||old?.duration||0,page:value.page||old?.page||''};
 edQualityKnown.set(key,out);return out;
}
function edQualityData(item){
 const key=item.url||item.src;
 return {...edQualityFields(item),...edQualityKnown.get(key)};
}
function edQualityGeometry(item,wide=$('rxAspect')?.value==='horizontal'){
 const {width:w,height:h}=edQualityData(item);
 if(!w||!h)return null;
 const shape=wide?16/9:9/16, ratio=w/h;
 const preserved=Math.min(ratio/shape,shape/ratio);
 return {width:w,height:h,preserved,short:Math.floor(wide?Math.min(h,w/shape):Math.min(w,h*shape)),native:preserved>=.69,wide:ratio>1.20};
}
function edQualityText(item,q){
 const tokens=edQualityTokens(q),desc=[item.tags,item.title,item.description].flat().filter(Boolean).join(' ').toLowerCase(),terms=new Set(edQualityTokens(desc));
 const hits=tokens.filter(t=>terms.has(t)).length;
 const keyHits=tokens.slice(0,2).filter(t=>terms.has(t)).length;
 const fit=tokens.length?hits/tokens.length:0;
 return {fit,hits,desc,rank:fit*25+Math.min(4,hits)*4+keyHits*6};
}
function edQualityKey(item){try{const u=new URL(item.page||item.url||item.src,location.href);return u.origin+u.pathname.replace(/\/$/,'')}catch{return item.page||item.url||item.src}}
function edQualityAllowed(items,kind,used){
 const keys=new Set([...used].map(url=>edQualityKey({url,page:edQualityKnown.get(url)?.page})));
 const versions=new Map();
 for(const a of items){
  if(!a.url||a.kind!==kind||used.has(a.url))continue;
  const key=edQualityKey(a);if(keys.has(key))continue;
  edQualityPut(a.url,{...edQualityFields(a),page:a.page});
  const old=versions.get(key),fit=edQualityGeometry(a),prior=old&&edQualityGeometry(old);
  if(!old||(fit?.short||0)>(prior?.short||0))versions.set(key,a);
 }
 return [...versions.values()];
}
function edQualityMeta(item){
 const key=item.url, fields=edQualityData(item);
 if(fields.width&&fields.height&&(item.kind==='image'||fields.duration))return Promise.resolve(fields);
 if(fields.checked)return Promise.resolve(fields);
 if(edQualityPending.has(key))return edQualityPending.get(key);
 const job=new Promise(resolve=>{
  const isVideo=item.kind==='video';const el=document.createElement(isVideo?'video':'img');let done=false,timer;
  const finish=(ok)=>{
   if(done)return;done=true;clearTimeout(timer);
   const width=ok?(isVideo?el.videoWidth:el.naturalWidth):0,height=ok?(isVideo?el.videoHeight:el.naturalHeight):0,duration=ok&&isVideo?rxClipSeconds(el.duration):0;
   el.onloadedmetadata=el.onload=el.onerror=null;el.removeAttribute('src');if(isVideo)el.load();
   resolve(edQualityPut(key,{width,height,duration,page:item.page,checked:true}));
  };
  if(isVideo){el.preload='metadata';el.playsInline=true;el.muted=true;el.onloadedmetadata=()=>finish(true)}
  else el.onload=()=>finish(true);
  el.onerror=()=>finish(false);timer=setTimeout(()=>finish(false),2300);el.src=key;
 }).finally(()=>edQualityPending.delete(key));
 edQualityPending.set(key,job);return job;
}
async function edQualityPrepare(items,query,kind,used=new Set()){
 const allowed=edQualityAllowed(items,kind,used);
 const order=allowed.map((a,i)=>({a,i,m:edQualityData(a)}))
  .filter(x=>!x.m.width||!x.m.height||(kind==='video'&&!x.m.duration))
  .sort((a,b)=>edQualityText(b.a,query).rank-edQualityText(a.a,query).rank||a.i-b.i).slice(0,6);
 await Promise.all(order.map(x=>edQualityMeta(x.a)));
 return allowed.map(a=>({...a,...edQualityData(a)}));
}
rxRankMedia=function(items,query,kind,used=new Set(),shot='wide',target=0){
 return edQualityAllowed(items,kind,used).map((a,i)=>{
  const d=edQualityData(a),g=edQualityGeometry(a),rel=edQualityText(a,query);
  const close=/\b(macro|close.up|extreme close|detail|texture)\b/i.test(rel.desc),wide=/\b(wide|full|whole|panorama|distant|full disk)\b/i.test(rel.desc),medium=/\bmedium\b/i.test(rel.desc);
  const filming=shot==='close'?(close?9:0)-(wide?2:0):shot==='medium'?(medium?5:0)-(close?3:0):(wide?8:0)-(close?8:0);
  const definition=g?(g.short>=1080?22:g.short>=720?13:g.short>=540?2:-22):0;
  const framing=g?(g.native?15:Math.round(-16*(1-g.preserved))):0;
  const timing=kind!=='video'||!target?0:!d.duration?-7:rxClipCovers(d.duration,target)?13:-Math.min(22,Math.max(3,24*(1-d.duration/target)));
  return {a,score:rel.rank+filming+definition+framing+timing-i*.055};
 }).sort((a,b)=>b.score-a.score).map(x=>x.a);
};
function edQualityUsable(item){
 const g=edQualityGeometry(item);
 // Keep SD results visible for manual choice, but never silently pick known SD.
 // A wide clip can still be crisp when shown whole over a soft background.
 return !g||g.short>=540||(g.wide&&g.height>=720);
}
rxBrowseCollect=async function(query,kinds,goal,active=()=>true){
 const results=[],errors=[];
 for(const kind of kinds){
  if(!active())break;
  try{
   const data=await rxApi({action:'media',topic:query,kind},true);
   const prepared=await edQualityPrepare(data.media||[],query,kind);
   if(active())results.push(...rxRankMedia(prepared,query,kind,new Set(),'wide',goal?.total||0));
  }catch(error){errors.push({kind,error});if(error.code===429)break}
 }
 return {results,errors};
};
rxSearchShot=async function(query,base,kind,used,shot,target=0){
 const search=async q=>{
  const data=await rxApi({action:'media',topic:q,kind},true);
  return edQualityPrepare(data.media||[],base,kind,used);
 };
 const rank=items=>rxRankMedia(items,base,kind,used,shot,target).filter(edQualityUsable);
 const first=await search(query),best=rank(first)[0],g=best&&edQualityGeometry(best);
 const confident=best&&(!g||g.short>=720||g.height>=1080)&&(kind!=='video'||!target||rxClipCovers(best.duration,target));
 if(query.trim()===base.trim()||confident)return best;
 try{return rank(first.concat(await search(base)))[0]||best}catch(err){if(!best)throw err;return best}
};
rxApi=function(body,media=false){
 if(!media&&body.preset==='JSON scenes'){
  return edStudioApi({...body,topic:body.topic+' Дополнение для монтажа: запрашивай конкретные зрительные детали, действия и места из фразы, а не случайные стоковые заставки. Не повторяй одинаковый объект и ракурс подряд без причины. Когда важна география или целый объект, предпочитай общий план.'},false);
 }
 return edStudioApi(body,media);
};
function edQualityLabel(item){
 const g=edQualityGeometry(item);
 if(!g)return '';
 const size=g.width+'×'+g.height;
 if($('rxAspect')?.value==='horizontal')return size;
 return size+(g.native?' · близко к 9:16':g.preserved<.58?' · широкий кадр':'');
}
rxFitLabel=function(item,goal){return [edStudioFitLabel(item,goal),edQualityLabel(item)].filter(Boolean).join(' · ')};
rxMediaPreview=function(){
 edStudioMediaPreview();
 if($('edCanvas')&&!rxBusy)edInvalidateFrame();
 const bg=$('background')?.value||'Фото и видео';
 const assets=rxAssets.filter(a=>rxAllowedKind(a.kind,bg));
 for(const [i,box] of [...($('media')?.children||[])].entries()){
  const a=assets[i];if(!a)continue;const line=box.querySelector('small'),label=edQualityLabel(a);
  if(line&&label)line.textContent+=' · '+label;
 }
};
rxAssetFraming=function(asset,fallback,horizontal){
 const fit=edStudioFraming(asset,fallback,horizontal);
 if(horizontal||fallback==='cover'||fallback==='contain'||asset.framing||fit==='contain')return fit;
 const dimensions=edQualityGeometry(asset,false);
 if(dimensions&&dimensions.wide&&(dimensions.preserved<.55||dimensions.short<720))return 'contain';
 return fit;
};
rxStyleDraw=function(ctx,e,w,h,zoom,mode,video){
 const iw=e.videoWidth||e.naturalWidth,ih=e.videoHeight||e.naturalHeight;
 if(h>w&&iw/ih>1.20&&(mode==='contain'||mode==='smart')&&rxStyle.bg!=='none'&&!video){
  const scale=Math.max(w/iw,h/ih)*1.13;
  ctx.save();
  if(typeof ctx.filter==='string')ctx.filter='blur('+Math.max(12,w*.05)+'px) brightness(.46)';
  ctx.drawImage(e,(w-iw*scale)/2,(h-ih*scale)/2,iw*scale,ih*scale);
  if(typeof ctx.filter!=='string'){ctx.fillStyle='#061322b8';ctx.fillRect(0,0,w,h)}
  ctx.restore();
 }
 return edStudioDraw(ctx,e,w,h,zoom,mode,video);
};

const edFilmThumbs=new Map(),edFilmTokens=new WeakMap();let edFilmNext=0,edFilmSelected=null,edFilmBusy=0;const edFilmQueue=[];
function edFilmId(a){if(!edFilmTokens.has(a))edFilmTokens.set(a,++edFilmNext);return edFilmTokens.get(a)}
function edFilmAssets(){return $('rxMode')?.value==='quiz'?[]:rxAssets.filter(a=>a.selected&&rxAllowedKind(a.kind,$('background')?.value))}
function edFilmParts(assets,length){
 const planned=assets.length&&rxSceneTopic===rxCurrentTopic()&&assets.length===rxScenes.length&&assets.every((a,i)=>a.sceneId===rxScenes[i].id);
 return reelSegments(assets,length,edAutoActive,planned?rxScenes:null);
}
function edFilmThumbnails(){
 while(edFilmQueue.length&&edFilmBusy<2){
  const job=edFilmQueue.shift();edFilmBusy++;
  edFilmBuildThumb(job.asset).then(job.resolve,()=>job.resolve('')).finally(()=>{edFilmBusy--;edFilmThumbnails()});
 }
}
function edFilmThumb(asset){
 const key=asset.src;if(edFilmThumbs.has(key))return edFilmThumbs.get(key);
 if(edFilmThumbs.size>=72)edFilmThumbs.delete(edFilmThumbs.keys().next().value);
 const p=new Promise(resolve=>edFilmQueue.push({asset:{kind:asset.kind,src:key},resolve}));
 edFilmThumbs.set(key,p);edFilmThumbnails();return p;
}
function edFilmBuildThumb(asset){
 return new Promise(resolve=>{
  const movie=asset.kind==='video',e=document.createElement(movie?'video':'img');let done=false,time;
  e.crossOrigin='anonymous';if(movie){e.preload='auto';e.playsInline=true;e.muted=true}
  const finish=(ok)=>{
   if(done)return;done=true;clearTimeout(time);let data='';
   if(ok)try{edQualityPut(asset.src,{width:movie?e.videoWidth:e.naturalWidth,height:movie?e.videoHeight:e.naturalHeight,duration:movie?rxClipSeconds(e.duration):0});const p=document.createElement('canvas');p.width=152;p.height=86;const ctx=p.getContext('2d',{alpha:false});rxDraw(ctx,e,152,86,1,'cover');data=p.toDataURL('image/jpeg',.72)}catch{}
   e.onerror=e.onload=e.onloadeddata=e.onseeked=null;if(movie)e.pause();e.removeAttribute('src');if(movie)e.load();resolve(data);
  };
  if(movie){e.onloadeddata=()=>{const t=Number.isFinite(e.duration)?Math.min(e.duration*.19,.8):0;
   if(t>.06){e.onseeked=()=>finish(true);try{e.currentTime=t;return}catch{}}
   finish(true)
  };}else e.onload=()=>finish(true);
  e.onerror=()=>finish(false);time=setTimeout(()=>finish(movie&&e.readyState>=2),2400);e.src=asset.src;if(movie)e.load()
 });
}
function edFilmJump(t){
 const s=$('edScrub');if(!s)return;
 s.value=String(Math.max(0,Math.min(edDuration(),t)));
 s.dispatchEvent(new Event('input',{bubbles:true}));
}
function edFilmMove(asset,dir){
 if(rxBusy)return;
 const items=edFilmAssets(),i=items.indexOf(asset),b=items[i+dir];
 if(i<0||!b)return;
 const ia=rxAssets.indexOf(asset),ib=rxAssets.indexOf(b),sa=asset.sceneId,sb=b.sceneId;
 [rxAssets[ia],rxAssets[ib]]=[b,asset];
 // Swap the displayed clips, not the text of the scenes.
 if(sa&&sb&&rxScenes.some(z=>z.id===sa)&&rxScenes.some(z=>z.id===sb)){
  asset.sceneId=sb;b.sceneId=sa;
  for(const [id,a] of [[sa,b],[sb,asset]]){const z=rxScenes.find(x=>x.id===id);z.asset={...z.asset,url:a.src,kind:a.kind,page:a.page,author:a.author,duration:a.duration}}
  rxSceneList();
 }
 rxList();rxMediaPreview();
 const part=edFilmParts(edFilmAssets(),edDuration()).find(x=>x.asset===asset);
 if(part)edFilmJump(part.start+.05);
}
function edFilmAttach(tracks,clip){
 const row=edNode('div','ed-video-row'),scroll=edNode('div','ed-clip-scroll'),strip=edNode('div','ed-filmstrip'),tools=edNode('div','ed-clip-tools'),x=edNode('i','ed-playhead');
 scroll.id='edClipScroll';strip.id='edFilmstrip';strip.setAttribute('aria-label','Видеодорожка');row.id='edFilmRow';tools.id='edClipTools';tools.hidden=true;
 const file=edNode('input');file.type='file';file.accept='image/*,video/*';file.multiple=true;file.hidden=true;
 file.onchange=()=>{
  if(rxBusy||!file.files.length)return;edStockRevision++;edStockPending=false;$('edBuild').disabled=false;$('edStockStatus').textContent='';
  if($('rxMode').value==='quiz'){$('preset').value=presets.at(-1);$('preset').dispatchEvent(new Event('change'))}
  $('background').value='Фото и видео';createState.background='Фото и видео';
  preview(file.files);file.value='';const last=edFilmAssets().at(-1);if(last){edFilmSelected=last;edFilmUpdate(edDuration());const p=edFilmParts(edFilmAssets(),edDuration()).at(-1);edFilmJump(p.start+.05);requestAnimationFrame(()=>$('edFilmstrip')?.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'}))}
 };
 const left=edBtn('←','',()=>edFilmMove(edFilmSelected,-1)),right=edBtn('→','',()=>edFilmMove(edFilmSelected,1));
 left.id='edClipLeft';right.id='edClipRight';left.setAttribute('aria-label','Переместить клип раньше');right.setAttribute('aria-label','Переместить клип позже');
 const framing=edBtn('Кадр целиком','ed-clip-action',()=>{
  if(!edFilmSelected||rxBusy)return;
  const a=edFilmSelected;const now=rxAssetFraming(a,$('rxFraming').value,$('rxAspect').value==='horizontal');
  $('rxFraming').value='auto';a.framing=now==='contain'?'cover':'contain';rxMediaPreview();edFilmUpdate(edDuration());edSchedule()
 });framing.id='edClipFit';
 const replace=edBtn('Заменить','ed-clip-action',()=>{if(edFilmSelected&&!rxBusy)rxReplaceLocal(edFilmSelected)});
 const hide=edBtn('Скрыть','',()=>{
  if(!edFilmSelected||rxBusy)return;
  edFilmSelected.selected=false;edFilmSelected=null;edTime=0;rxList();rxMediaPreview();edSchedule()
 });hide.title='Убрать из монтажа, не удаляя файл';
 const finish=edBtn('Готово','ed-clip-close',()=>{edFilmSelected=null;edFilmUpdate(edDuration())});
 const split=edBtn('Разделить','ed-clip-action',()=>{
  if(rxBusy||!edFilmSelected)return;
  const parts=edFilmParts(edFilmAssets(),edDuration()),part=parts.find(p=>p.asset===edFilmSelected);
  if(!part)return;
  const before=edTime-part.start,after=part.span-before;
  if(before<.1||after<.1)return;
  for(const p of parts)p.asset.cutWeight=p.span;
  const asset=part.asset,copy={...asset,cutWeight:after,sourceOffset:(asset.sourceOffset||0)+before};
  asset.cutWeight=before;
  rxAssets.splice(rxAssets.indexOf(asset)+1,0,copy);
  edFilmSelected=copy;rxList();rxMediaPreview();edFilmUpdate(edDuration());edSchedule();
 });split.id='edClipSplit';split.title='Разделить клип у курсора';
 tools.append(left,right,split,framing,replace,hide,finish);
 x.hidden=true;x.setAttribute('aria-hidden','true');strip.append(x);scroll.append(strip);row.append(scroll,file);clip.replaceWith(row);tracks.after(tools);
 return row;
}
function edFilmUpdate(length){
 const strip=$('edFilmstrip');if(!strip)return;
 const items=edFilmAssets(),parts=edFilmParts(items,length),signature=items.map(a=>edFilmId(a)+':'+a.src+':'+a.name).join('|');
 strip.closest('.ed-tracks').hidden=!items.length;
 if(edFilmSelected&&!items.includes(edFilmSelected))edFilmSelected=null;
 const x=strip.querySelector('.ed-playhead');
 if(strip.dataset.signature!==signature){
  strip.dataset.signature=signature;strip.replaceChildren(x);

  parts.forEach(({asset},i)=>{
   const b=edBtn('','',()=>{
    if(rxBusy)return;
    const part=edFilmParts(edFilmAssets(),edDuration()).find(z=>z.asset===asset);
    if(!part)return;edFilmSelected=asset;edFilmJump(part.start+.05);edFilmUpdate(edDuration());
   });
   b.dataset.clip=String(edFilmId(asset));b.setAttribute('aria-label','Клип '+(i+1)+': '+asset.name);b.append(edNode('span','',String(i+1)+' · '+asset.name));strip.append(b);
   const src=asset.src;edFilmThumb(asset).then(url=>{if(!url||!b.isConnected||asset.src!==src)return;const thumb=edNode('img');thumb.alt='';thumb.src=url;b.prepend(thumb)});
  });
 }
 x.hidden=!items.length;
 if(parts.length){
  const active=Math.max(0,parts.findIndex(z=>edTime<z.start+z.span));const idx=edTime>=length?parts.length-1:active;
  const buttons=Array.from(strip.querySelectorAll('button[data-clip]'));
  buttons.forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(parts[i].asset===edFilmSelected));
   const width=Math.max(82,Math.min(245,Math.ceil(parts[i].span/length*280)))+'px';
   if(b.style.getPropertyValue('--ed-width')!==width)b.style.setProperty('--ed-width',width)
  });
  const a=parts[idx],button=buttons[idx];
  if(a&&button){const f=Math.max(0,Math.min(1,(edTime-a.start)/a.span)),offset=Math.min(button.offsetLeft+button.offsetWidth-1,button.offsetLeft+f*button.offsetWidth);strip.style.setProperty('--ed-head',offset+'px');const scroll=$('edClipScroll');if(edPlayback&&(offset>scroll.scrollLeft+scroll.clientWidth-9||offset<scroll.scrollLeft))scroll.scrollLeft=Math.max(0,offset-18)}
 }
 const tools=$('edClipTools');tools.hidden=!edFilmSelected;
 const selectedId=edFilmSelected?String(edFilmId(edFilmSelected)):'';
 if(tools.dataset.selection!==selectedId){
  tools.dataset.selection=selectedId;
  if(selectedId&&matchMedia('(max-width:720px), (pointer:coarse) and (max-height:520px)').matches)requestAnimationFrame(()=>{
   const view=$('view');if(!view||tools.hidden||document.querySelector('dialog[open]'))return;
   const overlap=tools.getBoundingClientRect().bottom+parseFloat(getComputedStyle(tools).scrollMarginBottom)-view.getBoundingClientRect().bottom;
   if(overlap>0)view.scrollBy({top:overlap,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
 }
 if(edFilmSelected){
  const i=items.indexOf(edFilmSelected),part=parts[i];$('edClipSplit').disabled=edTime-part.start<.1||part.start+part.span-edTime<.1;$('edClipLeft').disabled=i<=0;$('edClipRight').disabled=i>=items.length-1;
  $('edClipFit').textContent=rxAssetFraming(edFilmSelected,$('rxFraming').value,$('rxAspect').value==='horizontal')==='contain'?'Заполнить кадр':'Кадр целиком';
 }
}


let reelAudioContext=null,reelMonitor=null,reelAudioRequest=0;
function reelStopMonitor(){
  reelAudioRequest++;
  if(reelMonitor){try{reelMonitor.stop()}catch{}reelMonitor.disconnect();reelMonitor=null}
}
async function reelStartMonitor(theme=edAutoActive,offset=edTime,audition=false){
  reelStopMonitor();
  const file=audition?null:$('rxMusic')?.files[0];
  if(!file&&(!theme?.score||(!audition&&!$('edThemeMusic')?.checked)))return;
  const request=reelAudioRequest;
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    reelAudioContext ||= new AC();
    await reelAudioContext.resume();
    const ctx=reelAudioContext;
    const buffer=file?await ctx.decodeAudioData(await file.arrayBuffer()):reelScore(ctx,theme);
    if(request!==reelAudioRequest)return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;source.loop=true;
    gain.gain.value=Number($('rxVolume').value)/100;
    source.connect(gain).connect(ctx.destination);source.onended=()=>gain.disconnect();
    source.start(0,offset%buffer.duration);reelMonitor=source;
  }catch{if(request===reelAudioRequest&&$('edPreviewStatus'))$('edPreviewStatus').textContent='Не удалось прослушать музыку.'}
}
const reelStandardCaption=rxCaption;
rxCaption=function(ctx,text,w,h){
  const theme=edAutoActive;
  if(!theme?.type||!text.trim())return reelStandardCaption(ctx,text,w,h);
  const u=Math.min(w,h),left=w*.085,limit=w*.83;
  const faces={serif:'500 SIZEpx Georgia, serif',report:'650 SIZEpx system-ui, sans-serif',sport:'italic 900 SIZEpx system-ui, sans-serif',mono:'600 SIZEpx monospace'};
  ctx.save();
  let size=u*(theme.type==='sport'?.081:.061);
  const words=text.trim().split(/\s+/);
  let lines=[];
  for(let attempt=0;attempt<5;attempt++){
    ctx.font=faces[theme.type].replace('SIZE',Math.round(size));lines=[''];
    for(const word of words){
      const last=lines.length-1,joined=lines[last]?lines[last]+' '+word:word;
      if(lines[last]&&ctx.measureText(joined).width>limit)lines.push(word);else lines[last]=joined;
    }
    if(lines.length<=4)break;
    size*=.88;
  }
  const lh=size*1.16,bottom=h*.81,top=bottom-lh*lines.length;
  const centered=theme.type==='serif',boxed=theme.type==='report'||theme.type==='mono';
  ctx.textAlign=centered?'center':'left';ctx.textBaseline='top';
  if(boxed){ctx.fillStyle='rgba(12,15,20,.86)';ctx.fillRect(left-u*.025,top-u*.02,Math.min(limit,Math.max(...lines.map(line=>ctx.measureText(line).width)))+u*.05,lh*lines.length+u*.04)}
  ctx.fillStyle=theme.c;
  if(theme.type==='report')ctx.fillRect(left-u*.025,top-u*.02,u*.008,lh*lines.length+u*.04);
  else if(centered)ctx.fillRect(w*.46,top-u*.035,w*.08,u*.005);
  ctx.fillStyle=theme.type==='sport'?theme.c:'#fff';
  ctx.shadowColor='#080a0c';ctx.shadowBlur=u*.016;
  lines.forEach((line,i)=>ctx.fillText(line,centered?w/2:left,top+i*lh,limit));
  ctx.restore();
};
