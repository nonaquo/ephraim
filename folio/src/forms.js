const modal=$('#modal');
let draftPhoto='', picture=null,editor=null,stash=null;
function show(title,content,cls=''){
 closePop();
 modal.className=cls;
 modal.innerHTML=`<div class="dialogHead"><h2 id="modalHeading">${esc(title)}</h2>${ib('close','X','Close',null,'',21)}</div>${content}`;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
 (modal.querySelector('[autofocus]')||modal.querySelector('.dialogHead button')).focus({preventScroll:true});
}
function hide(){photoToken++;modal.close();modal.innerHTML='';editor=null;picture=null;stash=null}
function formError(msg){
 const holder=$('#formError');
 if(holder){holder.textContent=msg; holder.scrollIntoView({block:'nearest'})}
}
const errorNode='<div role="alert" id="formError"></div>';
function field(name,label,val='',type='text',opts=''){
 return `<label class="field">${label}<input name="${name}" type="${type}" value="${esc(val)}" ${opts}></label>`
}
function selectBox(name,options,current,desc){
 return `<span class="selectWrap"><select name="${name}" id="${name}" aria-label="${esc(desc)}">${options.map(o=>`<option ${o===current?'selected':''} value="${esc(o)}">${esc(o)}</option>`).join('')}</select>${icon('ChevronDown',16)}</span>`;
}
function textarea(name,label,text,limit=2000,placeholder=''){
 return `<label class="field">${label}<textarea rows="3" maxlength="${limit}" placeholder="${esc(placeholder)}" name="${name}">${esc(text)}</textarea></label>`;
}
function buttons(label,side='',danger=false){
 return `${errorNode}<div class="dialogBtns">${side}<span></span>${button('close','Cancel','secondary')}<button type="submit" class="primary ${danger?'danger':''}">${esc(label)}</button></div>`;
}
function swatches(selected){
 return `<fieldset class="palette"><legend>Color</legend>${colors.map(c=>`<label class="tint ${c}"><input class="sr" type="radio" name="color" aria-label="${c}" value="${c}" ${selected===c?'checked':''}><span>${icon('Check',16)}</span></label>`).join('')}</fieldset>`;
}
function openEditor(kind,id='',date=null){
 const item=id?lookup(kind,id):null;
 if(id&&!item)return toast('This item is no longer in the planner.');
 const type=kinds[kind],isClass=kind==='classes',isTask=kind==='tasks';
 const when=date||(isClass?selected:today);
 if(isClass&&!item&&state.term.end&&when>state.term.end)return semesters();
 if(isClass&&!item&&when<termStart())return show('First day of school',firstDayPrompt());
 const x=item||{date:when,priority:'Medium',cat:categories[0],repeat:page!=='calendar',days:[dow(when)],start:'08:00',end:'09:30',color:colors[state[kind].filter(a=>!a.sample).length%colors.length]};
 const fld=`<div class="pair">${field('code','Course code',x.code,'text','maxlength="40" list="courseCodes" placeholder="e.g. MATH 101" autocomplete="off"')}
 <datalist id="courseCodes">${[...new Set([...state.classes,...state.subjects].map(c=>c.code).filter(Boolean))].map(c=>`<option value="${esc(c)}"></option>`).join('')}</datalist>
 ${isClass?field('place','Location',x.place,'text','maxlength="110" placeholder="Room or online"'):`<label class="field">Priority${selectBox('priority',['High','Medium','Low'],x.priority,'Task priority')}</label>`}</div>`;
 let body='';
 if(isClass){
  const limit=`min="${termStart()}" ${state.term.end?'max="'+state.term.end+'"':''}`;
  const from=item&&x.repeat?classStart(x):when;
  const startOpts=`${limit} required ${x.repeat?'':'disabled'}`;
  const lastOpts=`min="${from}" ${x.repeat?'':'disabled'}`;
  body=`${fld}<div class="pair">${field('start','Starts',x.start,'time','required')}${field('end','Ends',x.end,'time','required')}</div>
  <label class="field">Repeat${selectBox('repeat',['Weekly','Once'],x.repeat?'Weekly':'Once','Repeat')}</label>
  <div id="weekly" ${x.repeat?'':'hidden'}><fieldset class="dayChecks"><legend>Class days</legend>
  ${[1,2,3,4,5,6,0].map(i=>`<label><input type="checkbox" class="sr" name="days" value="${i}" ${x.days.includes(i)?'checked':''}><span>${weekDays[i]}</span></label>`).join('')}</fieldset>
  <div class="pair">${field('from','Start date',from,'date',startOpts)}${field('until','End date (optional)',x.until,'date',lastOpts)}</div></div>
  <div id="once" ${x.repeat?'hidden':''}>${field('once','Class date',x.repeat?from:x.date||when,'date',`${limit} required ${x.repeat?'disabled':''}`)}</div>`;
 }else{
  body=`${isTask?fld:`<div class="pair"><label class="field">Category${selectBox('cat',categories,x.cat,'Category')}</label>${field('place','Location',x.place,'text','maxlength="110" placeholder="Room or online"')}</div>`}
  <div class="pair">${field('date',isTask?'Due date':'Date',x.date,'date',isTask?'':'required')}${field('time',isTask?'Due time (optional)':'Time (optional)',x.time,'time')}</div>`;
 }
 editor={kind,id};
 const side=id?ib('delete','Trash2','Delete '+type,kind+':'+id,'remove'):''; 
 const hint=isClass?'Course name':isTask?'What do you need to do?':'Activity name';
 show((id?'Edit ':'Add ')+type,`<form id="itemForm" class="form">
 ${field('title',isClass?'Class name':'Title',x.title,'text',`required autofocus maxlength="100" placeholder="${hint}"`)}
 ${body}${textarea('notes','Notes (optional)',x.notes,2000,'Add details…')}
 <div class="formbottom">${swatches(x.color)}${isClass?'':`<label class="doneLabel"><input type="checkbox" name="done" ${x.done?'checked':''}>Completed</label>`}</div>
 ${item?.sample?'<p class="hint">Saving turns this sample into a personal entry.</p>':item?.repeat?'<p class="hint">Changes apply to the whole series.</p>':''}
 ${buttons(id?'Save changes':'Add '+type,side)}</form>`);
}
function saveItem(form){
 const {kind,id}=editor, fd=new FormData(form),v=k=>String(fd.get(k)||'').trim();
 const x={id:id||uid(),title:v('title'),notes:v('notes'),sample:false,color:v('color')};
 if(!x.title)return formError('Enter a title.');
 if(kind==='classes'){
  const repeat=v('repeat')==='Weekly';
  Object.assign(x,{code:v('code'),place:v('place'),repeat,start:v('start'),end:v('end'),days:repeat?fd.getAll('days').map(Number):[],date:v(repeat?'from':'once'),until:repeat?v('until'):''});
  if(!x.date||!validDate(x.date)||x.date<termStart())return formError('Choose a date on or after '+fullDay(termStart())+'.');
  if(state.term.end&&(x.date>state.term.end||x.until>state.term.end))return formError('Choose dates within this semester, ending '+fullDay(state.term.end)+'.');
  if(!validDate(x.until))return formError('Choose a valid end date.');
  if(x.start>=x.end)return formError('Choose an end time after the start time.');
  if(repeat&&!x.days.length)return formError('Choose at least one class day.');
  if(repeat&&x.until&&x.date&&x.until<x.date)return formError('Choose an end date on or after the start date.');
  if(repeat&&x.until&&!hasMeetingBy(x,x.until))return formError('No selected class days fall within these dates.');
  if(!repeat)selected=x.date;
  else if(!onDay(x,selected)){
   const start=x.until&&x.until<selected?shift(x.until,-6):x.date&&x.date>selected?x.date:selected;
   const next=Array.from({length:7},(_,i)=>shift(start,i)).find(d=>onDay(x,d));
   selected=next||Array.from({length:7},(_,i)=>shift(x.date,i)).find(d=>onDay(x,d))||selected;
  }
 }else{
  Object.assign(x,{date:v('date'),time:v('time'),done:fd.has('done')});
  if(x.time&&!x.date)return formError('Choose a date for this time.');
  if(kind==='tasks')Object.assign(x,{code:v('code'),priority:v('priority')});
  else Object.assign(x,{place:v('place'),cat:v('cat')});
 }
 const at=state[kind].findIndex(i=>i.id===id);
 if(id&&at===-1)return formError('This entry was removed in another tab.');
 if(kind==='classes')enroll(state,x);
 if(at<0)state[kind].push(x);else state[kind][at]=x;
 if(page==='calendar'){
  if(kind!=='classes'&&x.date)selected=x.date;
  monthAnchor=0;
  if(calendarFilter!=='all'&&calendarFilter!==kind)calendarFilter='all';
 }
 if(!id){query='';statusFilter='All';activityFilter=x.done||x.date<today?'Past':'Upcoming'}
 hide();update(kinds[kind][0].toUpperCase()+kinds[kind].slice(1)+(id?' updated':' added'));
 if(page==='calendar')enterDay(1);
}
function confirmBox(title,message,label,action,danger=false){
 show(title,`<div class="confirm"><p>${esc(message)}</p><div class="dialogBtns">${button('close','Cancel','secondary')}${button(action,label,'primary '+(danger?'danger':''))}</div></div>`);
}
function openProfile(pick=false){
 photoToken++;
 const p=state.profile;
 draftPhoto=p.photo;picture=null;
 show('Edit profile',`<form id="profileForm" class="form"><div class="photoRow">
 <div class="cropper"><img id="previewPhoto" src="${draftPhoto||STUDENT}" alt="Profile photo preview" draggable="false"></div>
 <div><label class="secondary upload" tabindex="0" role="button" for="file">${icon('ImagePlus',17)}Upload photo</label>
 <input id="file" hidden type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif">
 ${button('removePhoto','Use illustration','link restorePhoto','','',draftPhoto?'':'hidden')}
 <p class="hint" id="photoHint">JPG, PNG or WebP</p>
 <label id="zoomWrap" hidden>${icon('ZoomIn',16)}<input type="range" id="zoom" aria-label="Zoom photo" min="1" max="3" step=".02" value="1"></label></div>
 </div>
 ${field('name','Name',p.name,'text','required maxlength="65"')}
 ${field('program','Degree program',p.program,'text','maxlength="90"')}
 <div class="pair">${field('section','Section',p.section,'text','maxlength="28"')}${field('year','Year level',p.year,'text','maxlength="28"')}</div>
 ${field('school','School',p.school,'text','maxlength="120"')}
 ${textarea('bio','About me',p.bio,220,'A little about yourself…')}
 ${buttons('Save profile')}</form>`);
 if(pick)$('#file').click();
}
let photoToken=0;
async function loadPhoto(file){
 if(!file)return;
 const token=++photoToken;
 if(file.size>30_000_000)return formError('Choose a photo smaller than 30 MB.');
 const url=URL.createObjectURL(file);
 const submit=$('#profileForm button[type="submit"]');
 const image=new Image();
 submit.disabled=true;
 try{
  image.src=url;
  await image.decode();
  if(!$('#previewPhoto')||token!==photoToken)return;
  picture={img:image,zoom:1,x:0,y:0};
  $('#zoom').value='1';$('#zoomWrap').hidden=false;
  $('.restorePhoto').hidden=false;
  $('#photoHint').textContent='Drag the photo to reposition.';
  const preview=$('#previewPhoto');preview.src=url;await preview.decode();
  if(token!==photoToken||!$('#previewPhoto'))return;
  $('#previewPhoto').classList.add('drag');
  formError('');drawPhoto();
 }catch{if($('#profileForm'))formError('This file could not be opened. Try a JPG, PNG, or WebP photo.')}
 finally{submit.disabled=false; URL.revokeObjectURL(url)}
}
function drawPhoto(){
 if(!picture)return;
 const {img,zoom}=picture,side=$('.cropper').clientWidth;
 const scale=side/Math.min(img.naturalWidth,img.naturalHeight)*zoom,w=img.naturalWidth*scale,h=img.naturalHeight*scale;
 const clamp=(v,size)=>Math.min((size-side)/2,Math.max((side-size)/2,v));
 picture.x=clamp(picture.x,w);picture.y=clamp(picture.y,h);
 Object.assign($('#previewPhoto').style,{width:w+'px',height:h+'px',left:(side-w)/2+picture.x+'px',top:(side-h)/2+picture.y+'px'});
 Object.assign(picture,{scale,side});
}
function saveProfile(form){
 const entries=Object.fromEntries(new FormData(form));
 for(const k in entries)entries[k]=entries[k].trim();
 if(!entries.name)return formError('Please enter your name.');
 if(picture){
  const {scale,side,x,y,img}=picture;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#cfe6ff';ctx.fillRect(0,0,512,512);
  ctx.drawImage(img,img.naturalWidth/2-(side/2+x)/scale,img.naturalHeight/2-(side/2+y)/scale,side/scale,side/scale,0,0,512,512);
  draftPhoto=canvas.toDataURL('image/jpeg',.9);
 }
 state.profile={...entries,photo:draftPhoto};
 hide();update('Profile updated');
}
function backup(){
 show('Backup & restore',`<div class="backup">
 <p>Backups include all semesters, materials, photos and preferences. Linked documents stay with their original provider. Keep your backup private.</p>
 ${button('portable',icon('MonitorDown',21)+'<span><b>Download a working copy</b><small>Open this HTML file on another device with your current entries and photo. Keep it private.</small></span>','choice')}
 ${button('export',icon('Download',21)+'<span><b>Export backup</b><small>Save your planner and photo as a JSON file.</small></span>','choice')}
 <label tabindex="0" role="button" for="import" class="choice">${icon('Upload',21)}<span><b>Restore backup</b><small>Load a previously exported Folio file.</small></span></label><input hidden type="file" id="import" accept=".json,application/json">
 ${errorNode}
 ${hasSamples()?button('samples',icon('Eraser',20)+'Remove sample data','link'):''}
 </div>`)
}
async function importData(file){
 if(!file)return;
 try{
  if(file.size>6_000_000)throw Error('size');
  const raw=JSON.parse(await file.text());const data=validated(raw.format==='folio-sync-1'?raw.data:raw);if(!fitsPlanner(data))throw Error('size');
  if(!$('#import'))return;
  stash=data;
  confirmBox('Restore backup?',`This replaces your profile, materials and archives with ${data.profile.name}’s backup, including ${count(data.classes.length,'class','classes')}, ${count(data.tasks.length,'task')} and ${count(data.archives.length,'archived semester')}. A connected sync file will also update.`,'Restore','applyImport');
 }catch{formError('Choose a valid Folio JSON backup. Your planner is unchanged.');if($('#import'))$('#import').value=''}
}
function exportData(){
 downloadFile(new Blob([JSON.stringify(state)],{type:'application/json'}),'Folio-'+today+'.json');
}
function downloadFile(blob,name){
 const url=URL.createObjectURL(blob);
 const link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
function timerSettings(){
 show('Focus timer',`<form id="timeForm" class="form">
 <div class="presets">${[5,15,25,45,60].map(t=>button('preset',t+' min','secondary small','',t)).join('')}</div>
 ${field('minutes','Session length in minutes',state.timer.minutes,'number','min="1" max="180" required')}
 <p class="hint">Saving starts a fresh countdown when you press play. Keep the portal open to hear the chime.</p>
 ${buttons('Set timer')}</form>`)
}

function portable(){
 const doc=document.implementation.createHTMLDocument('Folio · Student Portal');
 for(const selector of ['meta[charset]','meta[name="viewport"]','meta[name="theme-color"]','link[rel="icon"]','style']){
  const node=document.head.querySelector(selector);
  if(node)doc.head.appendChild(doc.importNode(node,true));
 }
 // Keep the app shell and code. Recreate the active view from the saved entries.
 for(const selector of ['.skip','#header','#main','#mobile','#pop','#modal','#toast','noscript']){
  const el=doc.importNode($(selector),selector==='.skip'||selector==='noscript');
  el.removeAttribute('open');el.removeAttribute('style');
  if(el.id==='pop')el.hidden=true;
  if(['modal','pop','toast'].includes(el.id))el.className='';
  doc.body.appendChild(el);
 }
 const data=doc.createElement('script');data.id='plannerSeed';data.type='application/json';data.dataset.id=uid();
 data.textContent=JSON.stringify(state).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 doc.body.appendChild(data);
 const script=doc.createElement('script');
 script.textContent=$('#folioApp').textContent;script.id='folioApp';doc.body.appendChild(script);
 for(const node of document.body.childNodes)if(node.nodeType===8&&node.textContent.includes('Lucide Icons'))doc.body.appendChild(doc.createComment(node.textContent));
 downloadFile(new Blob(['<!doctype html>\n',doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'}),'Folio-Portal-'+today+'.html');
}
