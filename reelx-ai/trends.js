// ReelX "Тренды": full-screen vertical feed of trend templates (Reels-style), week / today per region.
(function(){
 const API='https://reelx-ai.asl-icopal.workers.dev/trends';
 const REGIONS=[['KZ','Казахстан'],['RU','Россия'],['FI','Финляндия'],['WORLD','Весь мир']];
 const TEMPLATE_PRESET={'5 фактов':1,'10 фактов':2,'ТОП-5':3,'Викторина':4,'Миф или правда':5,'А вы знали?':6,'История':7,'Этот день в истории':8,'Сравнение':9,'Новости':11};
 const store={get(k,d){try{return localStorage.getItem(k)??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
 const st={region:store.get('reelx-trend-region','RU'),period:'week',data:null,error:'',loading:false,token:0,index:0};
 const liked=new Set(JSON.parse(store.get('reelx-trend-liked','[]')));
 const saved=new Set(JSON.parse(store.get('reelx-trend-saved','[]')));
 const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const ico={
  search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  heart:'<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  save:'<svg viewBox="0 0 24 24"><path d="M6 4h12v16l-6-4-6 4z"/></svg>',
  remix:'<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  share:'<svg viewBox="0 0 24 24"><path d="M12 15V4m0 0-4 4m4-4 4 4M5 13v6h14v-6"/></svg>',
  wand:'<svg viewBox="0 0 24 24"><path d="m4 20 11-11m2-5v3m3 1h-3m-1-3 2 2M13 7l4 4"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'
 };
 function key(it){return st.region+':'+it.title}
 function persist(){store.set('reelx-trend-liked',JSON.stringify([...liked]));store.set('reelx-trend-saved',JSON.stringify([...saved]))}
 function when(iso){try{return new Date(iso).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}}
 async function load(){
  const token=++st.token;st.loading=true;st.error='';st.index=0;draw();
  try{
   const r=await fetch(API+'?region='+st.region+'&period='+st.period);
   const d=await r.json().catch(()=>({}));
   if(token!==st.token)return;
   if(!r.ok)throw Error(d.error||('HTTP '+r.status));
   if(!Array.isArray(d.items))throw Error('Тренды ещё не подключены на сервере.');
   st.data=d;
  }catch(e){if(token!==st.token)return;st.data=null;st.error=e.message==='Failed to fetch'?'Нет связи с сервером трендов.':e.message}
  st.loading=false;draw();
 }
 function slide(it,i){
  const k=key(it);
  const media=it.video&&it.video.url?'<video src="'+h(it.video.url)+'" muted loop playsinline preload="metadata" aria-hidden="true"></video>':'';
  return '<article class="rxFeedSlide" data-i="'+i+'" aria-label="Тренд '+(i+1)+' из '+(st.data.items.length)+'">'+media+'<div class="rxFeedShade"></div>'+
   '<div class="rxFeedSide">'+
    '<button type="button" aria-pressed="'+liked.has(k)+'" onclick="rxTrendLike('+i+')">'+ico.heart+'<span>Нравится</span></button>'+
    '<button type="button" aria-pressed="'+saved.has(k)+'" onclick="rxTrendSave('+i+')">'+ico.save+'<span>В избр.</span></button>'+
    '<button type="button" onclick="rxTrendUse('+i+')">'+ico.remix+'<span>Ремикс</span></button>'+
    '<button type="button" onclick="rxTrendShare('+i+')">'+ico.share+'<span>Отпр.</span></button>'+
   '</div>'+
   '<div class="rxFeedBody">'+
    '<h2>'+h(it.title)+'</h2>'+
    '<p class="rxFeedHook">«'+h(it.hook)+'»</p>'+
    '<p class="rxFeedMeta"><span class="rxFeedBadge">Шаблон</span>'+h(it.template)+' · 30 сек</p>'+
    (it.metric?'<p class="rxFeedStat">'+h(it.metric)+'</p>':'')+
    '<div class="rxFeedActions"><button type="button" class="rxFeedMake" onclick="rxTrendUse('+i+')">'+ico.wand+'Сделать такой же</button></div>'+
    '<p class="rxFeedHint">'+(i<st.data.items.length-1?'Свайп вверх — следующий шаблон':h(st.data.regionName)+' · обновлено '+h(when(st.data.generatedAt))+'<br>Источники: Google Trends, Википедия. Видео: Pixabay.')+'</p>'+
   '</div></article>';
 }
 function bars(n){let s='';for(let i=0;i<n;i++)s+='<i class="'+(i<=st.index?'on':'')+'"></i>';return '<div class="rxFeedBars">'+s+'</div>'}
 function draw(){
  const box=document.getElementById('rxTrends');if(!box)return;
  const items=st.data&&st.data.items||[];
  const top='<header class="rxFeedTop">'+
   '<label class="rxFeedRound" title="Регион">'+ico.search+'<span class="rxVisuallyHidden">Регион</span><select onchange="rxTrendSet(\'region\',this.value)">'+REGIONS.map(([k,l])=>'<option value="'+k+'"'+(k===st.region?' selected':'')+'>'+l+'</option>').join('')+'</select></label>'+
   '<div class="rxFeedTabs" role="group" aria-label="Период">'+[['week','Неделя'],['day','Сегодня']].map(([k,l])=>'<button type="button" aria-pressed="'+(st.period===k)+'" onclick="rxTrendSet(\'period\',\''+k+'\')">'+l+'</button>').join('')+'</div>'+
   '<span class="rxFeedRegion">'+h(st.region==='WORLD'?'Мир':st.region)+'</span>'+
  '</header>'+(items.length&&!st.loading?bars(items.length):'');
  let body;
  if(st.loading)body='<div class="rxFeedEmpty"><div class="rxFeedSpin"></div><p>Загружаем тренды…</p></div>';
  else if(st.error)body='<div class="rxFeedEmpty"><p>'+h(st.error)+'</p><button type="button" class="rxFeedMake" onclick="rxTrendLoad()">Повторить</button></div>';
  else if(!items.length)body='<div class="rxFeedEmpty"><p>Сегодня подходящих тем не нашлось.</p></div>';
  else body='<div class="rxFeedScroll" id="rxFeedScroll">'+items.map(slide).join('')+'</div>';
  box.innerHTML=top+body;
  const sc=document.getElementById('rxFeedScroll');
  if(sc){
   const io=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target.querySelector('video');if(e.isIntersecting&&e.intersectionRatio>.6){st.index=+e.target.dataset.i;box.querySelectorAll('.rxFeedBars i').forEach((b,j)=>b.classList.toggle('on',j<=st.index));if(v)v.play().catch(()=>{})}else if(v)v.pause()}),{root:sc,threshold:[.6]});
   sc.querySelectorAll('.rxFeedSlide').forEach(s=>io.observe(s));
  }
 }
 function toggle(set,i){const it=st.data&&st.data.items[i];if(!it)return;const k=key(it);set.has(k)?set.delete(k):set.add(k);persist();const b=document.querySelector('.rxFeedSlide[data-i="'+i+'"] .rxFeedSide button:nth-child('+(set===liked?1:2)+')');if(b)b.setAttribute('aria-pressed',String(set.has(k)))}
 window.rxTrendLike=i=>toggle(liked,i);
 window.rxTrendSave=i=>toggle(saved,i);
 window.rxTrendShare=async function(i){
  const it=st.data&&st.data.items[i];if(!it)return;
  const text=it.title+' — '+it.hook;
  try{if(navigator.share){await navigator.share({title:it.title,text});return}await navigator.clipboard.writeText(text);alert('Текст скопирован')}catch(e){}
 };
 window.rxTrendSet=function(k,v){st[k]=v;if(k==='region')store.set('reelx-trend-region',v);load()};
 window.rxTrendLoad=load;
 window.rxTrendTop=async function(){st.period='week';const r=await fetch(API+'?region='+st.region+'&period=week');const d=await r.json().catch(()=>({}));if(!r.ok||!Array.isArray(d.items))return [];st.data=d;return d.items};
 window.rxTrendPeek=async function(){const r=await fetch(API+'?region='+st.region+'&period=day');if(!r.ok)return '';const d=await r.json();return d.items&&d.items[0]?d.items[0].title:''};
 window.rxTrendUse=function(i){
  const it=st.data&&st.data.items&&st.data.items[i];if(!it)return;
  const idx=TEMPLATE_PRESET[it.template];
  if(idx!==undefined)preset=presets[idx];
  draft=it.script;
  createState.prompt=it.title;
  go('Создать');
  if(it.video&&it.video.url&&typeof rxAdd==='function'&&!rxAssets.some(x=>x.src===it.video.url)){try{rxAdd(it.video.url,'video','Pixabay · '+(it.video.author||''),'search')}catch(e){}}
  const status=document.getElementById('status');if(status)status.textContent='Сценарий из тренда «'+(it.trend||it.title)+'» готов. Проверьте текст и переходите к оформлению.';
 };
 window.rxTrendsPage=function(){setTimeout(()=>{if(st.data&&st.data.region===st.region&&st.data.period===st.period)draw();else load()},0);return '<section id="rxTrends" class="rxFeed" aria-live="polite"></section>'};
})();
