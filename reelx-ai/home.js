// ReelX home screen and bottom menu (Acid Creator design).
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
  return ['Главная','Тренды','Создать','Проекты','Настройки'].map(p=>{
   const plus=p==='Создать';
   return '<button type="button" onclick="go(\''+p+'\')" class="'+(plus?'rxNavPlus ':'')+(p===page?'active':'')+'" aria-label="'+(plus?'Создать ролик':(LABEL[p]||p))+'"'+(p===page?' aria-current="page"':'')+'>'+ICONS[p]+'</button>';
  }).join('');
 };
 // Templates row: [preset index, duration in seconds, title]
 const TPLS=[[2,30,'10 фактов за 30 сек'],[4,30,'Угадай за 3 секунды'],[5,60,'Миф или правда'],[3,60,'ТОП-5 за минуту'],[6,30,'А вы знали?'],[7,60,'История за минуту']];
 const CHIPS=[[1,'5 фактов'],[4,'Викторина'],[7,'История'],[5,'Миф или правда'],[3,'ТОП-5']];
 const DURS=[10,30,60];
 const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmtDur=d=>d>=60?(d/60)+':00':'0:'+String(d).padStart(2,'0');
 let trendTopic='';
 let topItems=null;
 const TOP_META=it=>[it.template,it.metric].filter(Boolean).join(' · ');
 function topRows(){
  if(topItems===null)return '<p class="rxTopEmpty">Загружаем тренды недели…</p>';
  if(!topItems.length)return '<p class="rxTopEmpty">Тренды ещё не собраны. Загляните после 06:00.</p>';
  return topItems.slice(0,3).map((it,i)=>'<button type="button" class="rxTopRow c'+i+'" onclick="rxTrendUse('+i+')"><span>'+(i+1)+'</span><div><b>'+h(it.title)+'</b><small>'+h(TOP_META(it))+'</small></div></button>').join('');
 }
 window.rxHome=function(){
  const today=new Date().toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
  const chips='<button type="button" aria-pressed="true" onclick="rxHomeDur(this)" aria-label="Длительность, нажмите чтобы сменить">'+duration+' сек</button>'+CHIPS.map(([i,l])=>'<button type="button" aria-pressed="'+(preset===presets[i])+'" onclick="rxHomeFormat('+i+')">'+h(l)+'</button>').join('');
  return '<section class="rxHome">'+
   '<header class="rxHomeTop"><div class="rxLogo"><i>'+svg('<path d="M6 4l14 8-14 8z"/>')+'</i>ReelX</div><button type="button" class="rxBell" aria-label="Тренды дня" onclick="go(\'Тренды\')">'+svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>')+'</button></header>'+
   '<h1 class="rxHeadline">Что залетит<br>сегодня?</h1>'+
   '<button type="button" class="rxHomeSub" onclick="go(\'Тренды\')">Тренды дня уже готовы в виде сценариев.</button>'+
   '<div class="rxGlass"><label for="rxHomeTopic">Тема ролика</label><input id="rxHomeTopic" autocomplete="off" value="'+h(createState.prompt)+'" placeholder="'+h(trendTopic||'Например: почему Луна всегда одной стороной к нам')+'" onkeydown="if(event.key===\'Enter\')rxHomeGo()"><button type="button" class="primary" onclick="rxHomeGo()">Создать ролик</button></div>'+
   '<div class="rxChips" role="group" aria-label="Параметры ролика">'+chips+'</div>'+
   '<div class="rxSecHead"><h2>Топ-3 недели</h2><button type="button" onclick="go(\'Тренды\')">Все тренды</button></div>'+
   '<div class="rxTopList" id="rxTopList">'+topRows()+'</div>'+
   '<div class="rxSecHead"><h2>Шаблоны</h2><button type="button" onclick="rxHomeAll(this)" aria-expanded="false">Все</button></div>'+
   '<div class="rxTpls">'+TPLS.map(([i,d,t],k)=>'<button type="button" class="rxTpl c'+(k%3)+'" onclick="rxHomeTpl('+k+')"><span>'+fmtDur(d)+'</span><b>'+h(t)+'</b></button>').join('')+'</div>'+
   '<div class="rxAllFormats" id="rxAllFormats" hidden>'+tiles([0,1,2,3,4,5,6,7,8,9,10,11,12])+'</div>'+
   '<button type="button" class="rxDaily" onclick="rxHomeDaily()"><i>'+svg('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>')+'</i><div><b>Серия дня</b><small>Этот день в истории · '+h(today)+'</small></div><em>'+svg('<path d="M8 5v14l11-7z"/>')+'</em></button>'+
  '</section>';
 };
 window.rxHomeReady=function(){
  if(typeof rxTrendTop!=='function'){addEventListener('load',()=>{if(typeof rxTrendTop==='function')rxHomeReady()},{once:true});return}
  if(topItems===null)rxTrendTop().then(items=>{topItems=items;const box=document.getElementById('rxTopList');if(box)box.innerHTML=topRows();if(!trendTopic&&items[0]){trendTopic=items[0].title;const el=document.getElementById('rxHomeTopic');if(el&&!el.value)el.placeholder=trendTopic}}).catch(()=>{topItems=[];const box=document.getElementById('rxTopList');if(box)box.innerHTML=topRows()});
 };
 window.rxHomeGo=function(){
  const el=document.getElementById('rxHomeTopic');
  const v=(el&&el.value.trim())||trendTopic;
  if(v)createState.prompt=v;
  go('Создать');
 };
 window.rxHomeDur=function(b){duration=DURS[(DURS.indexOf(duration)+1)%DURS.length]||30;b.textContent=duration+' сек'};
 window.rxHomeFormat=function(i){
  preset=presets[i];
  document.querySelectorAll('.rxChips button').forEach((b,k)=>{if(k)b.setAttribute('aria-pressed',String(CHIPS[k-1][0]===i))});
 };
 window.rxHomeTpl=function(k){const [i,d]=TPLS[k];preset=presets[i];duration=d;rxHomeGo()};
 window.rxHomeDaily=function(){preset=presets[8];duration=30;go('Создать')};
 window.rxHomeAll=function(b){const box=document.getElementById('rxAllFormats');const open=box.hidden;box.hidden=!open;b.setAttribute('aria-expanded',String(open));b.textContent=open?'Скрыть':'Все'};
})();
