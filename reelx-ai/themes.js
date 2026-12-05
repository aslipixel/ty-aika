// ReelX themes: applies one of the colour themes to the whole app and draws the theme picker.
(function(){
 const THEMES=[
  {id:'classic',name:'Классическая',bg:'#11152e',acc:'#7b8aff',meta:'#090e24'},
  {id:'midnight',name:'Midnight Pro',bg:'#0B0F1E',acc:'#8B7BFF',meta:'#0B0F1E',font:'Onest:wght@400;500;700;800'},
  {id:'gold',name:'Gold Press',bg:'#FBF6EF',acc:'#D9A13B',meta:'#FBF6EF',font:'Inter:wght@400;500;700&family=Oswald:wght@600;700'},
  {id:'acid',name:'Acid Creator',bg:'#0A0A0A',acc:'#C6FF3D',meta:'#0A0A0A',font:'Inter:wght@400;500;700&family=Unbounded:wght@600;800'},
  {id:'cloud',name:'Cloud iOS',bg:'#F2F4F8',acc:'#2F6BFF',meta:'#F2F4F8',font:'Manrope:wght@400;500;700;800'},
  {id:'clay',name:'Material Clay',bg:'#FFF8F4',acc:'#9C4A1F',meta:'#FFF8F4',font:'Roboto:wght@400;500;700'}
 ];
 const KEY='reelx-theme';
 function current(){try{return localStorage.getItem(KEY)||'classic'}catch(e){return 'classic'}}
 function apply(id){
  const t=THEMES.find(x=>x.id===id)||THEMES[0];
  const root=document.documentElement;
  if(t.id==='classic')root.removeAttribute('data-theme');else root.setAttribute('data-theme',t.id);
  let meta=document.querySelector('meta[name=theme-color]');
  if(meta)meta.setAttribute('content',t.meta);
  let link=document.getElementById('rxThemeFont');
  if(t.font){
   const href='https://fonts.googleapis.com/css2?family='+t.font+'&display=swap';
   if(!link){link=document.createElement('link');link.id='rxThemeFont';link.rel='stylesheet';document.head.appendChild(link)}
   if(link.getAttribute('href')!==href)link.setAttribute('href',href);
  }else if(link)link.remove();
  try{localStorage.setItem(KEY,t.id)}catch(e){}
  document.querySelectorAll('.rxThemePick button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.theme===t.id)));
 }
 window.rxThemeApply=apply;
 window.rxThemePicker=function(){
  const now=current();
  return '<section class="rxThemes"><h2>Тема оформления</h2><div class="rxThemePick" role="group" aria-label="Тема оформления">'+THEMES.map(t=>'<button type="button" data-theme="'+t.id+'" aria-pressed="'+(t.id===now)+'" onclick="rxThemeApply(\''+t.id+'\')"><i style="background:'+t.bg+'"><b style="background:'+t.acc+'"></b></i>'+t.name+'</button>').join('')+'</div></section>';
 };
 apply(current());
})();
