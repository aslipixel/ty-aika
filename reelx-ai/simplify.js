// ReelX without automatic stock footage or synthetic voices.
// Videos come only from the user's gallery; the voice is either none or the user's own recording.
(function(){
 const STOCK_BG=['ocean','ships','sky','sunset','forest','space'];
 const VOICE_OK=['none','upload'];
 const off=msg=>async function(){const s=document.getElementById('status')||document.getElementById('rxStatus');if(s&&msg)s.textContent=msg};
 // Stock search entry points do nothing now.
 for(const name of ['rxPrepareScenes','rxSearchShot','rxBrowseMedia','rxFindReplacement','searchMedia','edChooseBackground'])
  if(typeof window[name]==='function')window[name]=off('');
 if(typeof rxStyleFind==='function')rxStyleFind=async function(){document.getElementById('rxStyleFile')?.click()};
 if(typeof rxGenerateVoice==='function')rxGenerateVoice=off('Автоматическая озвучка отключена. Загрузите свой голос или оставьте ролик без голоса.');

 function clean(root=document){
  // Media: no stock search, no auto scene matching, no "another background" from stock.
  const plan=root.querySelector('#edPlanScenes');if(plan){plan.checked=false;plan.closest('label').hidden=true}
  const hide=el=>{if(el){el.hidden=true;el.classList.add('rxGone')}};
  hide(root.querySelector('#rxBrowseQuery')?.closest('details'));hide(root.querySelector('#edNewBg'));hide(root.querySelector('#edStockStatus'));
  const scenes=root.querySelector('#rxSceneBox');if(scenes){scenes.querySelectorAll('#rxAutoScenes,#rxSceneStatus,#rxSceneList').forEach(e=>e.hidden=true)}
  const bg=root.querySelector('#rxStyleBg');
  if(bg){for(const o of [...bg.options])if(STOCK_BG.includes(o.value))o.remove();if(STOCK_BG.includes(bg.value)){bg.value='animated';bg.dispatchEvent(new Event('change',{bubbles:true}))}}
  const find=root.querySelector('#rxStyleFind');if(find)find.textContent='Загрузить свой видеофон';
  const shot=root.querySelector('#rxShot');if(shot){shot.hidden=true;if(shot.previousElementSibling?.tagName==='LABEL')shot.previousElementSibling.hidden=true}
  // Sound: only "no voice" or "my own recording".
  const voice=root.querySelector('#rxVoiceSource');
  if(voice){for(const o of [...voice.options])if(!VOICE_OK.includes(o.value))o.remove();if(!VOICE_OK.includes(voice.value)){voice.value='none';voice.dispatchEvent(new Event('change',{bubbles:true}))}}
  root.querySelectorAll('#rxTtsBox,#rxVoiceGenerate,#rxGeminiFields').forEach(e=>e.hidden=true);
  // Profile: drop the Pixabay and Gemini voice keys.
  hint();galleryButton();keepOwnVideo();
  const mh=document.getElementById('rxMediaHint');if(mh&&!mh._rxWatch){mh._rxWatch=new MutationObserver(hint);mh._rxWatch.observe(mh,{childList:true,characterData:true,subtree:true})}
  for(const id of ['pixabayKey','geminiTtsKey'])hide(root.querySelector('#'+id)?.closest('details'));
 }

 // Own footage wins: a quiz template then only shapes the text, the video stays the user's.
 const ownMedia=()=>typeof rxAssets!=='undefined'&&rxAssets.some(a=>a.selected&&String(a.src||'').startsWith('blob:'));
 function keepOwnVideo(){const mode=document.getElementById('rxMode');if(mode&&mode.value==='quiz'&&ownMedia()){mode.value='standard';mode.dispatchEvent(new Event('change',{bubbles:true}));window.edSchedule?.()}}
 document.addEventListener('change',e=>{if(e.target.matches?.('#preset,#rxUploadMedia,.ed-film-row input,input[type=file]'))setTimeout(keepOwnVideo,0)},true);
 function hint(){const el=document.getElementById('rxMediaHint');if(el&&/Pixabay/.test(el.textContent))el.textContent='Викторина рисует своё оформление. Загрузите своё видео — тогда шаблон останется только в тексте.'}
 function galleryButton(){
  const pane=document.getElementById('ed-media');if(!pane||document.getElementById('rxGalleryAdd'))return;
  const b=document.createElement('button');b.type='button';b.id='rxGalleryAdd';b.className='primary rxGalleryAdd';b.textContent='＋ Видео или фото из галереи';
  b.onclick=()=>document.getElementById('rxUploadMedia')?.click();
  const after=document.getElementById('rxSplitBox')||pane.querySelector('.ed-window-head');after?.after(b);
 }
 window.rxSimplify=clean;
 if(typeof edLayout==='function'){const layout=edLayout;edLayout=function(){const r=layout.apply(this,arguments);clean();return r}}
 if(typeof render==='function'){const draw=render;render=function(){const r=draw.apply(this,arguments);clean();return r}}
 // Old saved choices from before this change.
 try{if(!VOICE_OK.includes(localStorage.getItem('reelx-voice-source')||'none'))localStorage.setItem('reelx-voice-source','none')}catch(e){}
})();
