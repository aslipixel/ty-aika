/* Each cut pattern is in beats. The sequence repeats to accommodate longer edits. */
const reelFamilies = {
  travel: {name:'Путешествия', palette:'teal', type:'serif', score:'keys', art:'nature', accent:'#e5c28f'},
  report: {name:'Документальное', palette:'gold', type:'report', score:'pulse', art:'archive', accent:'#e4b571'},
  editorial: {name:'Предмет и стиль', palette:'orange', type:'serif', score:'pluck', art:'noir', accent:'#f7a58d'},
  action: {name:'Движение', palette:'green', type:'sport', score:'drums', art:'neon', accent:'#b7ed5b'},
  night: {name:'Ночной город', palette:'purple', type:'mono', score:'bass', art:'space', accent:'#a79aff'},
  craft: {name:'Процесс', palette:'blue', type:'report', score:'wood', art:'news', accent:'#83cee8'}
};
const reelCatalog = [
 ['blue-hour','Синий час','travel','Широкое вступление и долгий финал','cool',76,[8,4,4,8],'out','fade',2],
 ['ferry','С палубы','travel','Длинная панорама, серия деталей и горизонт','coast',88,[8,2,2,4,8],'out','fade',5],
 ['roadbook','Путевой журнал','travel','Ровные главы и короткие перебивки','fade',92,[4,4,2,2,4],'in','cut',7],
 ['slow-north','Северная тишина','travel','Редкие склейки и приглушённый цвет','soft',64,[8,8,6,10],'none','fade',0],
 ['witness','Свидетель','report','Короткое открытие, затем длинный план для речи','none',72,[2,8,4,8],'none','cut',0],
 ['contact','Контактный лист','report','Чередование коротких фото и архивных пауз','mono',84,[2,2,6,2,8],'in','cut',3],
 ['casefile','Дело №','report','Детали сгущаются к концу эпизода','ink',96,[8,4,4,2,2],'in','cut',5],
 ['portrait','Один человек','report','Спокойный портрет с местом для голоса','warm',68,[8,4,8,4],'none','fade',7],
 ['atelier','Ателье','editorial','Деталь, пауза и раскрытие предмета','soft',82,[2,4,2,8],'in','fade',4],
 ['lookbook','Лукбук','editorial','Ровный шаг и парные быстрые склейки','candy',112,[4,2,2,4],'none','cut',7],
 ['still-life','Натюрморт','editorial','Длинные статичные планы с мягким светом','warm',70,[6,8,4,8],'none','fade',0],
 ['launch','Премьера','editorial','Быстрые фрагменты перед длинным показом','bold',108,[1,1,2,4,8],'out','flash',2],
 ['apex','Апекс','action','Разгон к серии частых склеек','bold',144,[4,2,1,1,2,4],'in','cut',2],
 ['sideline','У кромки поля','action','Два акцента и протяжённый решающий кадр','vivid',124,[2,2,8,4],'none','cut',5],
 ['afterburn','После старта','action','Короткая вспышка на смене плана','cinema',136,[2,1,1,4,2],'in','flash',0],
 ['summit','Вершина','action','Подъём короткими шагами и долгий вид сверху','coast',108,[2,2,4,8],'out','fade',7],
 ['subway','Последнее метро','night','Пульс баса и жёсткие склейки','night',104,[4,2,4,2,8],'none','cut',3],
 ['midnight','Полночный маршрут','night','Медленный отъезд и растворения','cool',78,[8,4,8,6],'out','fade',0],
 ['frequency','Радиочастота','night','Синкопы, вспышки и короткие вставки','ink',128,[3,1,2,2],'in','flash',5],
 ['rain','Дождь на стекле','night','Длинные выдержанные планы','fade',66,[6,6,4,8],'none','fade',7],
 ['from-plan','От чертежа до объекта','craft','Общий вид, детали работы и готовый результат','none',92,[4,2,2,2,8],'none','cut',2],
 ['workshop','Руки мастера','craft','Размеренные детали под деревянную перкуссию','warm',86,[4,2,4,2,6],'in','cut',5],
 ['before-after','До и после','craft','Парные планы равной длины для сравнения','cinema',96,[4,4,2,2,8,8],'none','cut',0],
 ['precision','Точная сборка','craft','Ровный короткий шаг и остановка на результате','mono',120,[2,2,2,2,8],'none','cut',7]
].map(([id,name,family,note,filter,bpm,beats,motion,transition,key]) => ({
  id,name,family,note,filter,bpm,beats,motion,transition,key,...Object.fromEntries(
    Object.entries(reelFamilies[family]).filter(([k])=>k!=='name')
  ),a:'#343742',b:'#101117',c:reelFamilies[family].accent
}));

function reelSegments(assets,length,theme,scenes){
  if(!assets.length)return [];
  const count=assets.length;
  const unit=theme?.beats?60/theme.bpm:0;
  const manual=assets.some(a=>a.cutWeight>0);
  const weights=assets.map((asset,i)=>manual ? (asset.cutWeight||1) : scenes ? Math.max(1,scenes[i].weight||1) : theme?.beats?.[i%theme.beats.length]||1);
  const sum=weights.reduce((a,b)=>a+b,0);
  let progress=0,start=0;
  return assets.map((asset,i)=>{
    progress+=weights[i];
    let end=length*progress/sum;
    if(unit&&!scenes&&!manual&&length>=count*unit*2&&i<count-1){
      end=Math.min(length-(count-i-1)*unit,Math.max(start+unit,Math.round(end/unit)*unit));
    }
    const segment={asset,i,start,span:end-start};
    start=end;
    return segment;
  });
}

// Original four-bar instrumental loops. The mixer uses the same buffer for playback and export.
const reelScores=new Map();
function reelScore(context,theme){
  const token=[theme.score,theme.bpm,theme.key].join('/');
  if(reelScores.has(token))return reelScores.get(token);
  const rate=22050,beat=60/theme.bpm,buffer=context.createBuffer(1,Math.round(16*beat*rate),rate);
  const data=buffer.getChannelData(0), tau=Math.PI*2;
  const roots=[0,5,3,7],steps=[0,7,12,3,10,7,5,3];
  function note(at,beats,midi,level,timbre){
    const freq=440*2**((midi-69)/12),first=Math.round(at*beat*rate),duration=beats*beat;
    const count=Math.ceil(duration*rate);
    for(let i=0;i<count;i++){
      const t=i/rate,phase=tau*freq*t;
      let wave=Math.sin(phase)+.23*Math.sin(2*phase);
      let envelope=Math.min(1,t/.016)*Math.exp(-4*t/duration);
      if(timbre==='pad')envelope=Math.min(1,t/.18)*Math.sin(Math.PI*t/duration)**.8;
      if(timbre==='kick')wave=Math.sin(tau*(49*t+2.8*(1-Math.exp(-30*t))));
      if(timbre==='wood')wave=Math.sin(phase)+.45*Math.sin(2.71*phase);
      const idx=(first+i)%data.length;
      data[idx]+=level*wave*envelope*Math.min(1,(count-i)/180);
    }
  }
  for(let bar=0;bar<4;bar++){
    const root=45+theme.key+roots[bar],at=bar*4;
    for(const n of [0,3,7])note(at,3.8,root+n,.048,'pad');
    const density={keys:2,pluck:4,pulse:4,bass:4,wood:6,drums:8}[theme.score];
    for(let i=0;i<density;i++){
      const pos=at+i*4/density;
      const tone=root+(theme.score==='bass'?0:12)+steps[(i+bar)%steps.length];
      note(pos,theme.score==='keys'?1.7:.7,tone,.14,theme.score==='wood'?'wood':'lead');
    }
    if(['drums','bass','pulse','wood'].includes(theme.score)){
      for(const pos of (theme.score==='drums'?[0,1.5,2,3.5]:[0,2]))note(at+pos,.65,36,.24,'kick');
    }
  }
  if(reelScores.size>=4)reelScores.delete(reelScores.keys().next().value);
  reelScores.set(token,buffer);
  return buffer;
}

function reelThemeFile(value){
  if(value?.format!=='reelx-theme-v1'||!Array.isArray(value.themes)||!value.themes.length||value.themes.length>60)throw Error('Нужен файл тем ReelX (.json).');
  return value.themes.map(t=>{
    const base=reelCatalog.find(p=>p.id===t.base);
    if(!base||typeof t.name!=='string'||!t.name.trim()||t.name.length>70||!Number.isInteger(t.bpm)||t.bpm<45||t.bpm>200||!Array.isArray(t.beats)||t.beats.length<1||t.beats.length>32||!t.beats.every(n=>Number.isInteger(n)&&n>=1&&n<=32))throw Error('Проверьте название, базовый стиль, темп и длительности кадров.');
    return {base:base.id,name:t.name.trim(),bpm:t.bpm,beats:t.beats.slice()};
  });
}
function reelUserThemes(){
  try{return reelThemeFile(JSON.parse(localStorage.getItem('reelx-theme-pack')))}catch{return []}
}
function reelImported(entries){
  return entries.map((t,i)=>({...reelCatalog.find(x=>x.id===t.base),...t,id:'import-'+i,family:'user'}));
}

const reelBackgroundQueries=[
 'helsinki harbor blue hour','ferry wake sea','road mountain valley','nordic winter forest',
 'documentary city street','vintage camera film','old documents archive','portrait artist studio',
 'tailor sewing fabric','fashion runway','still life flowers','luxury product design',
 'motorsport race track','football stadium game','track sprint athletes','alpine mountain summit',
 'subway train platform night','city driving at night','electronic music equipment','rain on window city',
 'construction building site','craftsman woodworking hands','building renovation interior','precision machine assembly'
];
reelCatalog.forEach((theme,i)=>{theme.stockQuery=reelBackgroundQueries[i]});
