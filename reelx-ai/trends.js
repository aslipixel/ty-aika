// ReelX "Тренды" screen: weekly / daily top-5 per region, each with a ready template.
(function(){
 const API='https://reelx-ai.asl-icopal.workers.dev/trends';
 const REGIONS=[['KZ','Казахстан'],['RU','Россия'],['FI','Финляндия'],['WORLD','Весь мир']];
 const TEMPLATE_PRESET={'5 фактов':1,'10 фактов':2,'ТОП-5':3,'Викторина':4,'Миф или правда':5,'А вы знали?':6,'История':7,'Этот день в истории':8,'Сравнение':9,'Новости':11};
 const st={region:localStorage.getItem('reelx-trend-region')||'RU',period:'week',data:null,error:'',loading:false,token:0};
 const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function when(iso){try{return new Date(iso).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}}
 async function load(){
  const token=++st.token;st.loading=true;st.error='';draw();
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
 function draw(){
  const box=document.getElementById('rxTrends');if(!box)return;
  const head='<div class="rxTrendBar"><div class="rxSeg" role="group" aria-label="Период">'+[['week','Неделя'],['day','Сегодня']].map(([k,l])=>'<button type="button" aria-pressed="'+(st.period===k)+'" onclick="rxTrendSet(\'period\',\''+k+'\')">'+l+'</button>').join('')+'</div><label class="rxTrendRegion"><span class="rxVisuallyHidden">Регион</span><select onchange="rxTrendSet(\'region\',this.value)">'+REGIONS.map(([k,l])=>'<option value="'+k+'"'+(k===st.region?' selected':'')+'>'+l+'</option>').join('')+'</select></label></div>';
  const title='<h2 class="rxTrendTitle">'+(st.period==='week'?'Топ-5 недели':'Топ-5 сегодня')+'</h2>';
  let body='';
  if(st.loading)body='<ol class="rxTrendList">'+'<li class="rxTrendCard rxSkeleton"></li>'.repeat(5)+'</ol>';
  else if(st.error)body='<p class="rxTrendNote">'+h(st.error)+'</p><button type="button" onclick="rxTrendLoad()">Повторить</button>';
  else if(st.data){
   const items=st.data.items||[];
   body='<p class="rxTrendNote">'+h(st.data.regionName)+' · обновлено '+h(when(st.data.generatedAt))+'</p><ol class="rxTrendList">'+items.map((it,i)=>'<li class="rxTrendCard">'+(it.video&&it.video.url?'<video src="'+h(it.video.url)+'" muted loop playsinline autoplay preload="metadata" aria-hidden="true"></video>':'<span class="rxTrendNoVideo" aria-hidden="true"></span>')+'<div class="rxTrendInfo"><span class="rxTrendRank">'+(i+1)+'</span><b>'+h(it.title)+'</b><small>'+h(it.metric)+'</small><span class="rxTrendHook">«'+h(it.hook)+'»</span><span class="rxTrendTpl">Шаблон: <em>'+h(it.template)+'</em></span></div><button type="button" class="primary" onclick="rxTrendUse('+i+')">Сделать</button></li>').join('')+'</ol>'+(items.length?'':'<p class="rxTrendNote">Сегодня подходящих тем не нашлось.</p>')+'<p class="rxTrendNote">Источники: Google Trends и Википедия. Видео: Pixabay.</p>';
  }
  box.innerHTML=head+title+body;
 }
 window.rxTrendSet=function(k,v){st[k]=v;if(k==='region')localStorage.setItem('reelx-trend-region',v);load()};
 window.rxTrendLoad=load;
 window.rxTrendUse=function(i){
  const it=st.data&&st.data.items&&st.data.items[i];if(!it)return;
  const idx=TEMPLATE_PRESET[it.template];
  if(idx!==undefined)preset=presets[idx];
  draft=it.script;
  createState.prompt=it.title;
  go('Создать');
  if(it.video&&it.video.url&&typeof rxAdd==='function'&&!rxAssets.some(x=>x.src===it.video.url)){try{rxAdd(it.video.url,'video','Pixabay · '+(it.video.author||''),'search')}catch(e){}}
  const status=document.getElementById('status');if(status)status.textContent='Сценарий из тренда «'+it.trend+'» готов. Проверьте текст и переходите к оформлению.';
 };
 window.rxTrendsPage=function(){setTimeout(()=>{if(st.data&&st.data.region===st.region&&st.data.period===st.period)draw();else load()},0);return '<section id="rxTrends" aria-live="polite"></section>'};
})();
