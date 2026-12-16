let menuButton=null,timerToast=null,undoFn=null,drag=null,audioCtx=null;
const pop=$('#pop');
function closePop(){
 if(menuButton)menuButton.setAttribute('aria-expanded','false');
 menuButton=null;pop.hidden=true;pop.innerHTML='';
}
function positionPop(){
 if(!menuButton)return;
 const box=menuButton.getBoundingClientRect(),p=pop.getBoundingClientRect(),edge=12;
 const start=menuButton.dataset.act==='quick'?box.left:box.right-p.width;
 pop.style.left=Math.max(edge,Math.min(innerWidth-p.width-edge,start))+'px';
 pop.style.top=(box.bottom+8+p.height<=innerHeight-edge||box.top<p.height+edge?Math.max(edge,Math.min(innerHeight-p.height-edge,box.bottom+8)):box.top-p.height-8)+'px';
}
function menu(el,content,cls=''){
 if(menuButton===el)return closePop();
 closePop();
 menuButton=el;el.setAttribute('aria-expanded','true');pop.hidden=false;pop.className=cls;pop.innerHTML=content;
 positionPop();pop.querySelector('button')?.focus({preventScroll:true});
}
function toast(msg,undo=null){
 const el=$('#toast');
 clearTimeout(timerToast);undoFn=undo;
 el.innerHTML=`${icon('CheckCircle2',18)}<span>${esc(msg)}</span>${undo?button('undo','Undo','undo'):''}`;
 el.classList.add('show');
 timerToast=setTimeout(()=>{el.classList.remove('show');undoFn=null},undo?6500:3300);
}
function update(message='',undo=null){
 persist();render();if(message)toast(canSave?message:'Changes in memory only. Export a backup.',undo);
}
function menuRow(action,i,title,value,extra=''){
 return button(action,icon(i,18)+`<span>${esc(title)}</span>`+extra,'menurow','',value);
}
function openAlerts(b){
 const list=reminders();
 const html=list.map(({kind,item,description,key})=>button('edit',`<span class="tint ${item.color}">${icon(kind==='tasks'?'SquareCheckBig':'Shapes',18)}</span><span><b>${esc(item.title)}</b><small>${esc(description)}</small></span>${state.read.includes(key)?'':'<i></i>'}`,'reminder','',kind+':'+item.id)).join('');
 menu(b,`<div class="alertHead"><b>Notifications</b>${list.some(x=>!state.read.includes(x.key))?button('markread','Mark all read','link'):''}</div>${html||blank('Bell','No upcoming reminders')}`,'alertPop');
}
function globalResults(q){
 const results=[];
 for(const k of ['classes','tasks','activities']){
  const a=state[k].filter(i=>searchMatch(i,q));
  if(!a.length)continue;
  results.push(`<h3>${pages[k==='classes'?'schedule':k][1]}</h3>`);
  for(const x of a){
   const more=(k==='classes'?(x.repeat?x.days.map(i=>weekDays[i]).join(', '):dayText(x.date))+' · '+timeLabel(x.start):x.done?'Completed':dayText(x.date));
   results.push(button('edit',`<span class="tint ${x.color} swatch"></span><span><b>${esc(x.title)}</b><small>${esc([x.code||x.cat,more].filter(Boolean).join(' · '))}</small></span>`,'reminder','',k+':'+x.id));
  }
 }
 return results.join('')||blank('Search',q?'No matches found':'Your planner is empty');
}
function searchPlanner(){
 show('Search planner',`<label class="filter searchAll">${icon('Search',19)}<input id="global" type="search" aria-label="Search planner" placeholder="Classes, tasks, activities…" autofocus></label><div id="matches">${globalResults('')}</div>`,'searchDialog');
}
function goToPage(){
 closePop();if(modal.open)hide();
 page=Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'home';
 query='';statusFilter='All';activityFilter='Upcoming';
 if(page==='home')selected=today;
 monthAnchor=0;catalogMode='This week';render();window.scrollTo({top:0,behavior:'instant'});enterPage();
}
function chime(){
 if(!audioCtx)return;
 try{
  [659,784,988].forEach((f,i)=>{
   const osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),t=audioCtx.currentTime+i*.16;
   osc.frequency.value=f;gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.12,t+.015);gain.gain.exponentialRampToValueAtTime(.001,t+.7);
   osc.connect(gain).connect(audioCtx.destination);osc.start(t);osc.stop(t+.8);
  })
 }catch{}
}
function toggleTimer(){
 if(state.timer.until){
  state.timer.left=remaining();state.timer.until=0;
 }else{
  try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume().catch(()=>{})}catch{}
  state.timer.until=Date.now()+(state.timer.left||state.timer.minutes*60)*1000;
 }
 update();
}
let minute=nowTime();
function clockTick(){
 const now=dateKey(new Date());
 if(state.timer.until){
  if(!remaining()){
   state.timer=makeTimer(state.timer.minutes);chime();update('Focus session complete. Time for a break!');
  }else{
   if($('#digits')&&$('#digits').textContent!==digits()){$('#digits').textContent=digits();$('#focusprogress').value=remaining()}
   document.title=digits()+' · Folio';
  }
 }
 if(now!==today){if(selected===today)selected=now;today=now;render()}
 if(minute!==nowTime()&&!modal.open&&pop.hidden&&!document.activeElement?.matches('input, select, textarea')){
  minute=nowTime();if(page==='home'||page==='schedule'||page==='calendar')renderKeepingFocus();
  else{topBar();refreshResults()}
 }
}
function refreshResults(){if($('#results'))$('#results').innerHTML=page==='tasks'?taskResults():activityResults()}
function setStatus(kind,id,target){
 const x=lookup(kind,id);if(!x)return;
 const before=measureList(target);
 x.done=!x.done;
 update(x.done?(kind==='tasks'?'Task completed':'Activity completed'):'Moved back to pending',()=>{const item=lookup(kind,id);if(item)item.done=!item.done});
 finishCheck(before,x.done,kind);
}
function takeAction(b){
 const a=b.dataset.act,v=b.dataset.value||'',[kind,id]=v.split(':');
 if(!['quick','account','alerts','calQuick'].includes(a))closePop();
 switch(a){
 case 'quick':menu(b,menuRow('add','SquareCheckBig','Add task','tasks')+menuRow('add','CalendarDays','Add class','classes')+menuRow('add','Shapes','Add activity','activities'));break;
 case 'account':menu(b,`<div class="menuProfile">${avatar()}<span><b>${esc(state.profile.name)}</b><small>${esc(state.profile.section||state.profile.program||'My profile')}</small></span></div>`+
  menuRow('profile','UserRoundPen','Edit profile')+menuRow('theme',state.theme==='dark'?'Sun':'Moon',state.theme==='dark'?'Light mode':'Dark mode')+
  menuRow('motionPrefs','Sparkles','Intro & motion')+menuRow('backup','DatabaseBackup','Backup & restore')+(hasSamples()?menuRow('samples','Eraser','Remove sample data'):'') );break;
 case 'theme':state.theme=state.theme==='dark'?'light':'dark';update();break;
 case 'alerts':openAlerts(b);break;
 case 'motionPrefs':motionPrefs();break;
 case 'skipIntro':finishIntro();break;
 case 'playIntro':hide();playIntro(true);break;
 case 'calQuick':calQuickMenu(b);break;
 case 'calAdd':openEditor(kind,'',selected);break;
 case 'calDay':selectDate(v,true);break;
 case 'calToday':selectDate(today);break;
 case 'dayStep':selectDate(shift(selected,Number(v)));break;
 case 'month':stepMonth(Number(v));break;
 case 'chooseMonth':chooseMonth();break;
 case 'year':chooseMonth(Number(v));break;
 case 'jump':hide();selectDate(shiftMonth(v,0,asDate(selected).getDate()));break;
 case 'calFilter':calendarFilter=v;render();enterDay(1);break;
 case 'calExport':offerMonthExport();break;
 case 'firstDay':
  if(modal.open)hide();
  catalogMode='This week';
  if(page==='calendar'){calendarFilter='all';selectDate(termStart())}
  else{selected=termStart();render();turnWeek(1)}
  break;
 case 'semesterEnd':semesterEnd();break;
 case 'catalog':catalogMode=v;render();riseList('.catalog .courseRow');break;
 case 'saveMonth':saveMonth();break;
 case 'markread':state.read=reminders().map(r=>r.key);update('Notifications marked as read');break;
 case 'search':searchPlanner();break;
 case 'close':hide();break;
 case 'week':catalogMode='This week';selected=shift(selected,Number(v)*7);render();turnWeek(Number(v));break;
 case 'today':selected=today;render();turnWeek(1);break;
 case 'openDay':weekMode='Day';selected=v;render();break;
 case 'day':{const dir=selected<v?1:-1;selected=v;render();turnWeek(dir,true);break}
 case 'view':weekMode=v;render();break;
 case 'addDay':openEditor('classes','',v);break;
 case 'add':openEditor(kind);break;
 case 'edit':openEditor(kind,id);break;
 case 'delete':{
  const x=lookup(kind,id);
  confirmBox('Delete '+kinds[kind]+'?',`“${x.title}” will be removed from your planner.${x.repeat?' This removes every occurrence in the weekly series.':''}`,'Delete','confirmDelete',true);
  break;
 }
 case 'confirmDelete':{
  const {kind:k,id:i}=editor;
  const position=state[k].findIndex(x=>x.id===i);
  if(position===-1){hide();break}
  const [item]=state[k].splice(position,1);
  hide();update('Entry deleted',()=>state[k].splice(position,0,item));break;
 }
 case 'toggle':setStatus(kind,id,b);break;
 case 'undo':{
  const fn=undoFn;undoFn=null;fn?.();update('Change undone');break;
 }
 case 'status':statusFilter=v;render();riseList('#results .task');break;
 case 'activityStatus':activityFilter=v;render();riseList('#results .eventWrap');break;
 case 'profile':case 'photo':openProfile(a==='photo');break;
 case 'removePhoto':{
  photoToken++;picture=null;draftPhoto='';
  const img=$('#previewPhoto');img.src=STUDENT;img.removeAttribute('style');img.classList.remove('drag');
  $('#file').value='';$('#zoomWrap').hidden=true;
  $('.restorePhoto').hidden=true;$('#photoHint').textContent='JPG, PNG or WebP';formError('');break;
 }
 case 'timerSettings':timerSettings();break;
 case 'preset':$('#timeForm input').value=v;break;
 case 'reset':state.timer=makeTimer(state.timer.minutes);update('Timer reset');break;
 case 'timer':toggleTimer();break;
 case 'samples':confirmBox('Remove sample data?','The example classes, tasks, and activities show how Folio works. Removing them keeps your profile and every entry you’ve added or edited.','Remove samples','clearSamples',true);break;
 case 'clearSamples':{
  const old={};
  for(const k in kinds){old[k]=state[k].filter(x=>x.sample);state[k]=state[k].filter(x=>!x.sample)}
  selected=today;hide();update('Sample data removed',()=>{for(const k in kinds)state[k].push(...old[k])});break;
 }
 case 'backup':backup();break;
 case 'export':exportData();break;
 case 'portable':portable();break;
 case 'applyImport':{
  const old=state;
  state=stash;corrupt=false;selected=today;query='';statusFilter='All';activityFilter='Upcoming';hide();
  update('Planner restored',()=>{state=old});break;
 }
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');
 if(b){takeAction(b);return}
 if(e.target===modal){
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide();
 }
 if(!pop.contains(e.target))closePop();
 if(e.target.closest('[data-open-today]')){selected=today;calendarFilter='all'}
 if(e.target.closest('a')?.hash==='#'+page)goToPage();
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='allowIntro'||t.id==='allowMotion'){setPreference(t);return}
 if(t.id==='file')loadPhoto(t.files[0]);
 if(t.id==='import')importData(t.files[0]);
 if(t.id==='repeat'){
  const once=t.value==='Once';
  $('#weekly').hidden=once;$('#once').hidden=!once;
  for(const input of $$('#weekly input[type="date"]'))input.disabled=once;
  $('#once input').disabled=!once;
 }
 if(t.name==='from')$('#weekly input[name="until"]').min=t.value>termStart()?t.value:termStart();
 if(t.id==='order'){order=t.value;refreshResults()}
 if(t.name==='code'){
  const c=state.classes.find(c=>c.code&&c.code.toLowerCase()===t.value.trim().toLowerCase());
  if(c){const radio=$(`input[name=color][value="${c.color}"]`);if(radio)radio.checked=true}
 }
});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='filter'){query=t.value;refreshResults()}
 if(t.id==='global')$('#matches').innerHTML=globalResults(t.value);
 if(t.id==='zoom'&&picture){picture.zoom=Number(t.value);drawPhoto()}
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='itemForm')saveItem(e.target);
 if(e.target.id==='semesterForm')saveSemesterEnd(e.target);
 if(e.target.id==='profileForm')saveProfile(e.target);
 if(e.target.id==='timeForm'){
  state.timer=makeTimer(Number(e.target.elements.minutes.value));hide();update('Timer updated');
 }
});
modal.addEventListener('pointerdown',e=>{
 if(e.target.id==='previewPhoto'&&picture){e.preventDefault();drag={id:e.pointerId,x:e.clientX-picture.x,y:e.clientY-picture.y};e.target.setPointerCapture(e.pointerId)}
});
modal.addEventListener('pointermove',e=>{if(drag&&picture&&e.pointerId===drag.id){picture.x=e.clientX-drag.x;picture.y=e.clientY-drag.y;drawPhoto()}});
for(const n of ['pointerup','pointercancel','lostpointercapture'])modal.addEventListener(n,()=>drag=null);
modal.addEventListener('cancel',e=>{e.preventDefault();hide()});
document.addEventListener('keydown',e=>{
 if(introNode){if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();finishIntro()}return}
 if(!modal.open&&pop.hidden)calendarKey(e);
 if(e.target.matches('label[role=button]')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.target.click();return}
 if(e.key==='Escape'&&!pop.hidden){const b=menuButton;closePop();b?.focus();return}
 if(!pop.hidden&&['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault();const opts=$$('#pop button'),n=opts.indexOf(document.activeElement);opts[(n+(e.key==='ArrowDown'?1:-1)+opts.length)%opts.length]?.focus();return;
 }
 if(e.key==='Enter'&&e.target.id==='global'){e.preventDefault();$('#matches button')?.click();return}
 if(modal.open||e.target.matches('input,textarea,select'))return;
 if(((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')||e.key==='/'){e.preventDefault();searchPlanner()}
});
document.addEventListener('focusin',e=>{if(!pop.hidden&&menuButton&&!pop.contains(e.target)&&!menuButton.contains(e.target))closePop()});
window.addEventListener('hashchange',goToPage);
window.addEventListener('resize',()=>{positionPop();if(picture&&$('#previewPhoto'))drawPhoto()});
window.addEventListener('scroll',positionPop,{passive:true});
window.addEventListener('storage',e=>{
 if(e.key===storageKey&&e.newValue){
  try{state=validated(JSON.parse(e.newValue));undoFn=null;$('#toast').classList.remove('show');closePop();render()}catch{}
 }
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)clockTick()});
render();clockTick();setInterval(clockTick,500);
if(document.body)playIntro(false);
