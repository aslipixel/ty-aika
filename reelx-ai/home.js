// ReelX home screen: keywords, duration and one AI idea at a time; plus the bottom menu.
(function(){
 const svg=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
 const ICONS={
  'Главная':svg('<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>'),
  'Проекты':svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  'Создать':svg('<path d="M12 5v14M5 12h14"/>'),
  'Тренды':svg('<path d="M3 17 9 11l4 4 8-8"/><path d="M15 7h6v6"/>'),
  'Настройки':svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>')
 };
 const LABEL={'Настройки':'Профиль'};
 window.rxNav=function(){
  return ['Главная','Проекты','Создать','Тренды','Настройки'].map(p=>{
   const plus=p==='Создать';
   return '<button type="button" onclick="go(\''+p+'\')" class="'+(plus?'rxNavPlus ':'')+(p===page?'active':'')+'"'+(plus?' aria-label="Создать ролик"':'')+(p===page?' aria-current="page"':'')+'>'+ICONS[p]+(plus?'':(LABEL[p]||p))+'</button>';
  }).join('');
 };
 const DURS=[10,30,60];
 const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let idea=null,busy=false,text='';const seen=[];
 const mine=()=>typeof rxAssets==='undefined'?[]:rxAssets.filter(a=>a.selected&&a.origin==='local');
 function videoList(){
  const list=mine();
  if(!list.length)return '<p class="rxHomeEmpty">Видео пока не выбрано.</p>';
  return '<ul class="rxHomeFiles">'+list.map(a=>{const i=rxAssets.indexOf(a),from=typeof rxTrimLabel==='function'?rxTrimLabel(a):'';return '<li><span>'+(a.kind==='image'?'Фото':'Видео')+'</span><b>'+h(a.name)+(from?' <small>'+h(from)+'</small>':'')+'</b>'+(a.kind==='video'?'<button type="button" class="rxHomeTrim" onclick="rxHomeTrim('+i+')">Отрезок</button>':'')+'<button type="button" class="rxHomeX" aria-label="Убрать '+h(a.name)+'" onclick="rxHomeDrop('+i+')">×</button></li>'}).join('')+'</ul>';
 }
 window.rxHome=function(){
  if(!DURS.includes(duration))duration=30;
  if(idea&&!text)text=idea.text;
  const split=typeof rxSplitIsOn==='function'&&rxSplitIsOn();
  return '<section class="rxHome">'+
   '<header class="rxHomeTop"><div class="rxLogo"><img src="icon.svg?v=2" alt="" width="44" height="44"><span>Reel<b>X</b></span></div><button type="button" class="rxBell" aria-label="Тренды дня" onclick="go(\'Тренды\')">'+svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>')+'</button></header>'+
   '<div><h1 class="rxHeadline">Новый ролик</h1><p class="rxHomeSub">Выберите видео, добавьте текст — и создайте ролик.</p></div>'+
   // 1. Video
   '<div class="rxCard"><span class="rxStepTitle"><em>1</em>Видео</span>'+videoList()+
   '<label class="primary rxHomeAdd" for="rxHomeFile">'+svg('<path d="M12 5v14M5 12h14"/>')+'Добавить видео</label><input id="rxHomeFile" type="file" accept="video/*,image/*" multiple hidden onchange="rxHomeAddFiles(this)">'+
   '<span class="rxDurLabel" id="rxFmtLabel">Формат</span><div class="rxDur rxFmt" role="group" aria-labelledby="rxFmtLabel"><button type="button" aria-pressed="'+!split+'" onclick="rxHomeSplit(false)">Обычное видео</button><button type="button" aria-pressed="'+split+'" onclick="rxHomeSplit(true)">Сплит-скрин</button></div></div>'+
   // 2. Text
   '<div class="rxCard"><span class="rxStepTitle"><em>2</em>Текст</span><label for="rxHomeTopic">Ключевые слова для идеи</label><input id="rxHomeTopic" autocomplete="off" value="'+h(createState.prompt)+'" placeholder="Например: космос, Луна, факты" onkeydown="if(event.key===\'Enter\')rxHomeIdea()">'+
   '<span class="rxDurLabel" id="rxDurLabel">Длительность ролика</span><div class="rxDur" role="group" aria-labelledby="rxDurLabel">'+DURS.map(d=>'<button type="button" aria-pressed="'+(d===duration)+'" onclick="rxHomeDur('+d+')">'+d+' сек</button>').join('')+'</div>'+
   '<div class="rxIdeaRow"><button type="button" class="primary rxIdeaBtn" id="rxIdeaBtn" onclick="rxHomeIdea()">'+svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>')+(idea?'Другая идея':'Идея')+'</button><button type="button" class="rxIdeaCopy" onclick="rxHomeCopy()">Скопировать</button></div>'+
   (idea?'<b class="rxIdeaTitle">'+h(idea.title)+'</b>':'')+
   '<label for="rxHomeText">Текст ролика</label><textarea id="rxHomeText" rows="6" placeholder="Напишите свой текст или нажмите «Идея»" oninput="rxHomeTyped(this)">'+h(text)+'</textarea>'+
   '<div class="rxIdeaRow"><button type="button" class="rxIdeaCopy" onclick="rxHomeClear()">Удалить текст</button></div><small id="rxIdeaStatus" role="status"></small></div>'+
   // 3. Create
   '<button type="button" class="primary rxHomeCreate" onclick="rxHomeUse()">Создать ролик'+svg('<path d="M5 12h14M13 6l6 6-6 6"/>')+'</button>'+
  '</section>';
 };
 let queue=[],queueKey='';
 const clean=t=>typeof rxCleanNarration==='function'?rxCleanNarration(String(t||'')):String(t||'').trim();
 // The service answers with plain text; read a JSON array if present, otherwise numbered blocks.
 function parseIdeas(data){
  if(Array.isArray(data?.ideas))return data.ideas.map(e=>typeof e==='string'?{title:e,text:''}:{title:String(e.title||'').trim(),text:clean(e.text)}).filter(e=>e.title);
  const raw=String(data?.text||'');let list=[];
  const m=raw.match(/\[[\s\S]*\]/);if(m){try{list=JSON.parse(m[0])}catch(e){list=[]}}
  if(Array.isArray(list)&&list.length)return list.map(e=>({title:String(e.title||e.name||'').replace(/^["«»*\s]+|["«»*\s]+$/g,'').trim(),text:clean(e.text||e.script||'')})).filter(e=>e.title);
  return raw.split(/\n(?=\s*(?:\d+[.)]|#{1,3}|\*\*)\s*)/).map(b=>{const lines=b.trim().split('\n').filter(Boolean);if(!lines.length)return null;
   const title=lines[0].replace(/^\s*(?:\d+[.)]|#{1,3})\s*/,'').replace(/^(?:Название|Идея)\s*[:—-]\s*/i,'').replace(/[*"«»]/g,'').trim();
   const text=clean(lines.slice(1).join('\n').replace(/^(?:Текст|Сценарий)\s*[:—-]\s*/gim,''));return title?{title,text}:null}).filter(Boolean);
 }
 window.rxHomeReady=function(){};
 const status=t=>{const el=document.getElementById('rxIdeaStatus');if(el)el.textContent=t};
 const keep=()=>{const k=document.getElementById('rxHomeTopic');if(k)createState.prompt=k.value.trim();const t=document.getElementById('rxHomeText');if(t)text=t.value};
 window.rxHomeTyped=el=>{text=el.value};
 window.rxHomeDur=function(d){duration=d;document.querySelectorAll('.rxDur:not(.rxFmt) button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===d+' сек')))};
 window.rxHomeSplit=function(on){if(typeof rxSplitSet==='function')rxSplitSet(on);document.querySelectorAll('.rxFmt button').forEach((b,i)=>b.setAttribute('aria-pressed',String(Boolean(i)===on)))};
 window.rxHomeAddFiles=function(input){
  keep();let added=0;
  for(const f of input.files){const kind=f.type.startsWith('video/')?'video':f.type.startsWith('image/')?'image':'';if(!kind)continue;const src=URL.createObjectURL(f);rxURLs.push(src);rxAssets.push({src,kind,name:f.name,origin:'local',selected:true});added++}
  if(added){createState.background='Фото и видео';render();
   // Open the timeline right away for the first new video.
   const first=rxAssets.slice(-added).find(x=>x.kind==='video');if(first)rxHomeTrim(rxAssets.indexOf(first));
  }else status('Выберите видео или фото.');
 };
 window.rxHomeTrim=function(i){keep();const a=rxAssets[i];if(!a||typeof rxTrimOpen!=='function')return;const n=Math.max(1,mine().filter(x=>x.kind==='video').length);rxTrimOpen(a,duration/n,()=>render())};
 window.rxHomeDrop=function(i){keep();const a=rxAssets[i];if(!a)return;rxAssets.splice(i,1);render()};
 window.rxHomeIdea=async function(){
  if(busy)return;keep();
  const kw=createState.prompt;
  if(!kw){status('Напишите ключевые слова.');document.getElementById('rxHomeTopic')?.focus();return}
  busy=true;const btn=document.getElementById('rxIdeaBtn');if(btn)btn.disabled=true;status('Придумываем идею…');
  try{
   const brief=typeof rxDurationBrief==='function'?rxDurationBrief(duration):'Ролик '+duration+' секунд.';
   const key=kw+'|'+duration;if(queueKey!==key){queue=[];queueKey=key}
   let list=queue.filter(e=>!seen.includes(e.title));
   if(!list.length){
    const instruction='Ключевые слова: '+JSON.stringify(kw)+'. '+brief+' Предложи 5 разных идей для коротких вертикальных роликов. Для каждой идеи: короткое цепляющее название и полный готовый текст для титров — только произносимые фразы, без описания кадров, без таймкодов и без нумерации.'+(seen.length?' Не повторяй эти идеи: '+seen.slice(-10).join('; ')+'.':'')+' Ответ дай строго JSON-массивом без пояснений: [{"title":"...","text":"..."}]';
    const data=await rxApi({provider:localStorage.getItem('reelx-provider')||cfg.provider||'deepseek',preset:presets.at(-1),duration,background:'Видео',difficulty:'',action:'ideas',topic:instruction});
    queue=parseIdeas(data);list=queue.filter(e=>!seen.includes(e.title));if(!list.length)list=queue;
   }
   if(!list.length)throw Error('Не удалось разобрать ответ. Нажмите ещё раз.');
   idea=list[0];seen.push(idea.title);text=idea.text;
   render();
  }catch(e){status('Ошибка: '+e.message)}
  finally{busy=false;const b=document.getElementById('rxIdeaBtn');if(b)b.disabled=false}
 };
 window.rxHomeCopy=async function(){
  keep();const body=(idea&&text===idea.text?idea.title+'\n\n':'')+text;
  if(!body.trim()){status('Сначала получите идею или напишите текст.');return}
  try{await navigator.clipboard.writeText(body);status('Скопировано.')}
  catch(e){const t=document.createElement('textarea');t.value=body;document.body.append(t);t.select();try{document.execCommand('copy');status('Скопировано.')}catch(_){status('Не удалось скопировать.')}t.remove()}
 };
 window.rxHomeClear=function(){keep();if(!text.trim())return;if(!confirm('Удалить текст ролика?'))return;text='';idea=null;render()};
 window.rxHomeUse=function(){
  keep();
  if(!mine().length&&!text.trim()){status('Добавьте видео или текст.');return}
  if(idea)createState.prompt=createState.prompt||idea.title;
  draft=text;if(preset===presets[0])preset=presets.at(-1);
  go('Создать');
 };
 window.rxHomeGo=window.rxHomeUse;
})();
