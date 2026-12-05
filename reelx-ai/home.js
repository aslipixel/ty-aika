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
 let idea=null,busy=false;const seen=[];
 function ideaBox(){
  if(!idea)return '';
  return '<div class="rxIdeaBox" id="rxIdeaBox"><b>'+h(idea.title)+'</b><p>'+h(idea.text)+'</p><div class="rxIdeaActions"><button type="button" class="rxIdeaCopy" onclick="rxHomeCopy()">Скопировать</button><button type="button" class="primary rxGo" onclick="rxHomeUse()">Создать ролик'+svg('<path d="M5 12h14M13 6l6 6-6 6"/>')+'</button></div></div>';
 }
 window.rxHome=function(){
  const today=new Date().toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
  if(!DURS.includes(duration))duration=30;
  return '<section class="rxHome">'+
   '<header class="rxHomeTop"><div class="rxLogo"><i>'+svg('<path d="M7 5l12 7-12 7z"/>')+'</i>ReelX</div><button type="button" class="rxBell" aria-label="Тренды дня" onclick="go(\'Тренды\')">'+svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>')+'</button></header>'+
   '<div><h1 class="rxHeadline">Новый ролик</h1><p class="rxHomeSub">Напишите ключевые слова — ReelX предложит идею.</p></div>'+
   '<div class="rxCard"><label for="rxHomeTopic">Ключевые слова</label><input id="rxHomeTopic" autocomplete="off" value="'+h(createState.prompt)+'" placeholder="Например: космос, Луна, факты" onkeydown="if(event.key===\'Enter\')rxHomeIdea()">'+
   '<span class="rxDurLabel" id="rxDurLabel">Длительность ролика</span><div class="rxDur" role="group" aria-labelledby="rxDurLabel">'+DURS.map(d=>'<button type="button" aria-pressed="'+(d===duration)+'" onclick="rxHomeDur('+d+')">'+d+' сек</button>').join('')+'</div>'+
   '<button type="button" class="primary rxIdeaBtn" id="rxIdeaBtn" onclick="rxHomeIdea()">'+svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>')+(idea?'Другая идея':'Идея')+'</button><small id="rxIdeaStatus" role="status"></small></div>'+
   ideaBox()+
   '<button type="button" class="rxDaily" onclick="rxHomeDaily()"><i>'+svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>')+'</i><div><b>Серия дня</b><small>Этот день в истории · '+h(today)+'</small></div><em>'+svg('<path d="M7 5l12 7-12 7z"/>')+'</em></button>'+
  '</section>';
 };
 window.rxHomeReady=function(){};
 const status=t=>{const el=document.getElementById('rxIdeaStatus');if(el)el.textContent=t};
 window.rxHomeDur=function(d){duration=d;document.querySelectorAll('.rxDur button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===d+' сек')))};
 window.rxHomeIdea=async function(){
  if(busy)return;
  const input=document.getElementById('rxHomeTopic'),kw=(input?.value||'').trim();
  if(!kw){status('Напишите ключевые слова.');input?.focus();return}
  createState.prompt=kw;busy=true;const btn=document.getElementById('rxIdeaBtn');if(btn)btn.disabled=true;status('Придумываем идею…');
  try{
   const brief=typeof rxDurationBrief==='function'?rxDurationBrief(duration):'Ролик '+duration+' секунд.';
   const instruction='Придумай одну новую идею для короткого вертикального ролика по ключевым словам '+JSON.stringify(kw)+'. '+brief+' Дай короткое цепляющее название и полный готовый текст для титров, а не только описание.'+(seen.length?' Не повторяй эти идеи: '+seen.slice(-8).join('; ')+'.':'')+' Верни идеи в формате ответа API с title и text.';
   const data=await rxApi({provider:localStorage.getItem('reelx-provider')||cfg.provider||'deepseek',preset:presets.at(-1),duration,background:'Видео',difficulty:'',action:'ideas',topic:instruction});
   const list=(Array.isArray(data.ideas)?data.ideas:[]).map(e=>typeof e==='string'?{title:e,text:''}:{title:String(e.title||'').trim(),text:typeof rxCleanNarration==='function'?rxCleanNarration(e.text||''):String(e.text||'')}).filter(e=>e.title);
   if(!list.length)throw Error('Сервис не вернул идею. Нажмите ещё раз.');
   idea=list.find(e=>!seen.includes(e.title))||list[0];seen.push(idea.title);
   render();
  }catch(e){status('Ошибка: '+e.message)}
  finally{busy=false;const b=document.getElementById('rxIdeaBtn');if(b)b.disabled=false}
 };
 window.rxHomeCopy=async function(){
  if(!idea)return;const text=idea.title+'\n\n'+idea.text;
  try{await navigator.clipboard.writeText(text);status('Идея скопирована.')}
  catch(e){const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();try{document.execCommand('copy');status('Идея скопирована.')}catch(_){status('Не удалось скопировать.')}t.remove()}
 };
 window.rxHomeUse=function(){if(!idea)return;createState.prompt=idea.title;draft=idea.text;if(preset===presets[0])preset=presets.at(-1);go('Создать')};
 window.rxHomeGo=window.rxHomeUse;
 window.rxHomeDaily=function(){preset=presets[8];duration=30;go('Создать')};
})();
