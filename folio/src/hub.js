let hubTerm='',hubCourse='',hubQuery='',hubPeriod='All',hubType='All',pinOnly=false;
const getBucket=id=>state.archives.find(b=>b.term.id===id)||state;
const activeHub=()=>getBucket(hubTerm);
const getCourse=(b,id)=>b.subjects.find(x=>x.id===id);
const getMaterial=(b,id)=>b.materials.find(x=>x.id===id);
const joined=(...list)=>esc(list.filter(Boolean).join(' · '));
const outLink=(url,label,cls='link')=>`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon('ExternalLink',16)}${esc(label)}</a>`;
const valueOfForm=form=>{const f=new FormData(form);return k=>String(f.get(k)||'').trim()};
const upsert=(list,item)=>list.some(x=>x.id===item.id)?list.map(x=>x.id===item.id?item:x):[...list,item];
function resetHub(term='',subject=''){
 hubTerm=term;hubCourse=subject;hubQuery='';hubType=hubPeriod='All';pinOnly=false;
}
function openHub(term='',subject=''){
 if(modal.open)hide();
 resetHub(term,subject);
 if(page!=='subjects'){location.hash='subjects';return}
 render();window.scrollTo?.({top:0,behavior:'instant'});enterPage();
}
function materialRow(b,m){
 const c=getCourse(b,m.subject),archive=b!==state;
 return `<div class="materialRow">${button('readDoc',`<span class="docIcon tint ${c.color}">${icon(m.kind==='Reviewer'?'BookOpenText':m.file?'FileText':m.link?'Link2':'NotebookPen',21)}</span>
 <span class="materialText"><b>${esc(m.title)}</b><small>${joined(c.code,m.period,m.kind,m.file?'PDF':m.link?'Link':'')}</small></span>`,'openDoc','',b.term.id+':'+m.id)}
 ${archive?'':ib('pinDoc','Pin',m.pin?'Unpin '+m.title:'Pin '+m.title,m.id,m.pin?'isPinned':'',17)}
 ${ib('readDoc','ChevronRight','Read '+m.title,b.term.id+':'+m.id,'docArrow',17)}</div>`;
}
function pinnedWidget(){
 const list=state.materials.filter(x=>x.pin);
 if(!list.length)return '';
 return `<section class="card pinnedWidget">${cardHead('Pin','Pinned study materials',null,button('hubHome','Subject Hub '+icon('ChevronRight',16),'link'))}<div class="pinnedGrid">${list.slice(0,3).map(m=>materialRow(state,m)).join('')}</div></section>`;
}
function matchesDoc(b,m,q){
 const s=getCourse(b,m.subject);
 return [m.title,m.kind,m.text,m.period,m.filename,s.code,s.title,codeKey(s.code)].join(' ').toLowerCase().includes(q.trim().toLowerCase());
}
function hubList(){
 const b=activeHub(),subject=getCourse(b,hubCourse),archive=b!==state;
 const list=b.materials.filter(m=>(!subject||m.subject===subject.id)&&(!pinOnly||m.pin)&&(hubPeriod==='All'||m.period===hubPeriod)&&(hubType==='All'||m.kind===hubType)&&matchesDoc(b,m,hubQuery)).sort((x,y)=>Number(y.pin)-Number(x.pin)||x.title.localeCompare(y.title));
 const filters=!!(hubQuery||pinOnly||hubType!=='All'||hubPeriod!=='All');
 return `<div class="listMeta">${count(list.length,'material')}${filters?button('clearHub','Clear filters','link'):''}</div>`+
 (list.map(m=>materialRow(b,m)).join('')||blank('BookMarked',filters?'No matching materials':archive?'No materials saved this semester':'Keep your reviewers and notes together',filters||archive?'':b.subjects.length?button('newDoc','Add material','link'):button('newSubject','Add a subject','link')));
}
function subjectShelf(b){
 if(!b.subjects.length)return blank('BookPlus','No subjects yet',b===state?button('newSubject','Add a subject','link'):'');
 return `<div class="shelf">${b.subjects.map(c=>{
 const n=b.materials.filter(m=>m.subject===c.id).length;
 return button('viewCourse',`<span class="bookTop"><span class="docIcon">${icon('BookMarked',21)}</span>${esc(c.code)}${icon('ChevronRight',17)}</span><strong>${esc(c.title)}</strong><small>${joined(count(n,'material'),c.teacher)}</small>`,'courseBook tint '+c.color,'',c.id)
 }).join('')}</div>`;
}
function subjectDetails(b,s){
 const linked=x=>codeKey(x.code)===codeKey(s.code);
 const matching=b.classes.filter(linked),work=b.tasks.filter(linked).sort(byDate);
 return `<section class="card courseInfo"><div>${badge(s.code,s.color)} ${s.teacher?'<small>'+esc(s.teacher)+'</small>':''}</div>
 ${s.note?'<p class="noteBody">'+esc(s.note)+'</p>':''}
 <div class="courseColumns"><div><b>Class meetings</b>${matching.map(c=>recordRow(b,'classes',c)).join('')||'<small>No classes linked</small>'}</div>
 <div><b>To-do list</b>${work.map(t=>recordRow(b,'tasks',t)).join('')||'<small>No tasks linked</small>'}</div></div></section>`;
}
function hubPage(){
 const b=activeHub(),archive=b!==state,s=getCourse(b,hubCourse);
 const heading=s?s.title:archive?b.term.name:'Subject Hub';
 const sub=archive?joined('Archived',b.term.year,b.level,b.section):esc(termName(b.term));
 const right=archive?button('hubHome',icon('BookOpen',17)+'Current semester','primary'):button(s?'editSubject':'newSubject',s?icon('Pencil',16)+'Edit subject':icon('Plus',17)+'Subject','secondary','',s?.id)+(b.subjects.length?button('newDoc',icon('Plus',18)+'Add material','primary'):'');
 return `<div class="hubCrumb">${button('semesters',icon('Archive',16)+'Semesters','link')}
 ${s?icon('ChevronRight',15)+button('hubAll',archive?esc(b.term.name):'All subjects','link'):''}</div>
 <div class="pageHead hubHead"><div><h1>${esc(heading)}</h1><p>${sub}</p></div><div class="rightActions">${right}</div></div>
 ${archive&&!s?archiveOverview(b):''}${s?subjectDetails(b,s):subjectShelf(b)}
 <section class="card libraryCard">${cardHead('Library','Study materials',null,button('filterPins',icon('Pin',16)+'Pinned','secondary small '+(pinOnly?'isPinned':''),'','','aria-pressed="'+pinOnly+'"'))}
 <div class="hubTools"><label class="filter">${icon('Search',18)}<input type="search" id="hubQuery" value="${esc(hubQuery)}" placeholder="Search titles, subjects or notes" aria-label="Search study materials"></label>
 <label class="field"><span class="sr">Exam period</span>${selectBox('hubPeriod',['All',...periods],hubPeriod,'Exam period').replace('>All</option>','>All periods</option>')}</label>
 <label class="field"><span class="sr">Material type</span>${selectBox('hubType',['All',...materialKinds],hubType,'Material type').replace('>All</option>','>All types</option>')}</label></div>
 <div id="hubList">${hubList()}</div></section>`;
}
function subjectForm(id=''){
 const c=getCourse(state,id)||{id:'',color:colors[state.subjects.length%colors.length]};
 show(id?'Edit subject':'New subject',`<form class="form" id="subjectForm" data-id="${c.id}">
 ${field('code','Course code',c.code,'text','required maxlength="40" autofocus placeholder="e.g. ECE 102"')}
 ${field('title','Subject name',c.title,'text','required maxlength="140"')}
 ${field('teacher','Instructor (optional)',c.teacher,'text','maxlength="120"')}
 ${textarea('note','Course notes',c.note,4000,'Room, office hours or grading details…')}
 ${swatches(c.color)}<p class="hint">Matching course codes connect classes and tasks. Renaming the code also updates linked entries.</p>
 ${buttons('Save subject',id?ib('removeSubject','Trash2','Delete subject',id,'remove'):'')}</form>`);
}
function saveSubject(form){
 const id=form.dataset.id,v=valueOfForm(form),old=getCourse(state,id),match=courseFor(state,v('code'));
 if(!v('title')||!v('code'))return formError('Enter a course code and name.');
 if(match&&match.id!==id)return formError('This course code is already in the hub.');
 const c={id:id||uid(),title:v('title'),code:v('code'),teacher:v('teacher'),note:v('note'),color:v('color')};
 const rename=x=>old&&codeKey(x.code)===codeKey(old.code)?{...x,code:c.code}:x;
 saveDraft({...state,subjects:upsert(state.subjects,c),classes:state.classes.map(rename),tasks:state.tasks.map(rename)},'Subject saved');
}
function courseSelect(current){
 return `<label class="field">Subject<span class="selectWrap"><select required name="subject">${state.subjects.map(s=>`<option value="${s.id}" ${s.id===current?'selected':''}>${joined(s.code,s.title)}</option>`).join('')}</select>${icon('ChevronDown',16)}</span></label>`;
}
function materialForm(id='',source=null){
 if(!state.subjects.length)return subjectForm();
 const m=source||getMaterial(state,id)||{subject:hubCourse,kind:'Reviewer',period:'General'};
 show(source?'Copy to this semester':id?'Edit material':'Add study material',`<form class="form" id="materialForm" data-id="${id}">
 ${field('title','Title',m.title,'text','required maxlength="160" autofocus placeholder="e.g. Related rates and optimization"')}
 ${courseSelect(m.subject)}
 <div class="pair"><label class="field">Type${selectBox('kind',materialKinds,m.kind,'Material type')}</label><label class="field">Period${selectBox('period',periods,m.period,'Period')}</label></div>
 ${textarea('text','Study notes',m.text,60000,'Write or paste your reviewer here…')}
 ${field('link','Document link',m.link,'url','maxlength="2000" placeholder="https://…"')}
 <label class="field">${m.file?'Replace PDF':'Attach a PDF'}<input type="file" name="pdf" accept=".pdf,application/pdf"></label>
 ${m.file?`<label class="checkRow"><input type="checkbox" name="detach">Remove ${esc(m.filename)}</label>`:''}
 <small>Include notes, a secure link or a PDF up to 1.5 MB. Link large files to save space.</small>
 <label class="checkRow"><input type="checkbox" name="pin" ${m.pin?'checked':''}>Pin for quick access</label>
 ${buttons(source?'Save copy':'Save material',id?ib('removeDoc','Trash2','Delete material',id,'remove'):'')}</form>`,'reading');
 if(source)$('#materialForm').source=source;
}
async function saveMaterial(form){
 const id=form.dataset.id,fd=new FormData(form),v=k=>String(fd.get(k)||'').trim();
 const old=form.source||getMaterial(state,id);
 const m={id:id||uid(),subject:v('subject'),title:v('title'),kind:v('kind'),period:v('period'),link:v('link'),text:v('text'),pin:fd.has('pin'),filename:fd.has('detach')?'':old?.filename||'',file:fd.has('detach')?'':old?.file||''};
 if(!m.title||!getCourse(state,m.subject))return formError('Choose a subject and add a title.');
 if(!isLink(m.link))return formError('Use a complete https:// link.');
 const f=fd.get('pdf');
 if(f?.size){
  if(f.size>1500000)return formError('This PDF is larger than 1.5 MB. Paste a link to the document instead.');
  try{
   const bytes=new Uint8Array(await f.arrayBuffer());let payload='';
   if(!form.isConnected)return;
   for(let n=0;n<bytes.length;n+=8192)payload+=String.fromCharCode(...bytes.subarray(n,n+8192));
   if(!payload.startsWith('%PDF-')||!f.name.toLowerCase().endsWith('.pdf'))return formError('Choose a PDF document.');
   m.file=btoa(payload);m.filename=f.name;
  }catch{return formError('The PDF could not be read. Try a link or another file.')}
 }
 if(!m.file&&!m.text&&!m.link)return formError('Write notes, link a reviewer or attach a PDF.');
 saveDraft({...state,materials:upsert(state.materials,m)},form.source?'Saved a copy to the current semester':'Material saved',()=>resetHub('',hubCourse||form.source?m.subject:''));
}
function readDoc(term,id){
 const b=getBucket(term),m=getMaterial(b,id);if(!m||b.term.id!==term)return;
 const c=getCourse(b,m.subject),arch=b!==state;
 const lib=m.link.startsWith('https://chatgpt.com/library?');
 const actions=arch?button('copyDoc',icon('Plus',16)+'Copy to current semester','secondary','',term+':'+id):ib('pinDoc','Pin',m.pin?'Unpin':'Pin',m.id,m.pin?'isPinned':'')+button('editDoc',icon('Pencil',16)+'Edit','secondary','',id);
 show(m.title,`<div class="backup reader"><div>${badge(c.code,c.color)} <small>${joined(m.period,m.kind,arch?b.term.name:'')}</small></div>
 ${m.text?`<article class="noteBody">${esc(m.text)}</article>`:''}
 ${m.link?outLink(m.link,lib?'Open in ChatGPT Library':'Open linked document','choice'):''}
 ${lib?'<small>Sign in to your personal ChatGPT account to open this reviewer.</small>':''}
 ${m.file?button('downloadDoc',icon('FileDown',19)+esc(m.filename),'choice','',term+':'+id):''}
 <div class="dialogBtns docBtns">${actions}</div></div>`,'reading');
}
function downloadDoc(term,id){
 const b=getBucket(term),m=getMaterial(b,id);
 if(!m?.file||b.term.id!==term)return;
 downloadFile(new Blob([Uint8Array.from(atob(m.file),x=>x.charCodeAt(0))],{type:'application/pdf'}),m.filename.replace(/[\\/]/g,'-'));
}
function studyAction(a,v){
 const [term,id]=v.split(':');
 switch(a){
 case 'hubHome':openHub();break;
 case 'hubAll':openHub(hubTerm);break;
 case 'viewCourse':openHub(hubTerm,v);break;
 case 'hubCourse':openHub('',v);break;
 case 'filterPins':pinOnly=!pinOnly;render();break;
 case 'clearHub':resetHub(hubTerm,hubCourse);render();break;
 case 'newSubject':subjectForm();break;
 case 'editSubject':subjectForm(v);break;
 case 'removeSubject':
  if(state.materials.some(x=>x.subject===v))return formError('Move or remove this subject’s materials first.');
  confirmBox('Remove subject?','Its classes and tasks will stay in your planner.','Remove','dropSubject',true);modal.dataset.remove=v;break;
 case 'dropSubject':state.subjects=state.subjects.filter(x=>x.id!==modal.dataset.remove);resetHub();hide();update('Subject removed');break;
 case 'newDoc':materialForm();break;
 case 'readDoc':readDoc(term,id);break;
 case 'editDoc':materialForm(v);break;
 case 'copyDoc':{
  const m=getMaterial(getBucket(term),id);if(!m)return;
  if(!state.subjects.length)return show('Create a subject first','<div class="backup"><p>Add a subject to the current semester, then return to this archive to copy the material.</p>'+button('newSubject','Add subject','primary')+'</div>');
  const dest=courseFor(state,getCourse(getBucket(term),m.subject).code);
  materialForm('',{...m,subject:dest?.id||''});break;
 }
 case 'downloadDoc':downloadDoc(term,id);break;
 case 'pinDoc':{
  const m=getMaterial(state,v);if(!m)return;
  m.pin=!m.pin;update(m.pin?'Pinned to study materials':'Pin removed');if(modal.open)readDoc(state.term.id,v);break;
 }
 case 'removeDoc':confirmBox('Delete material?','This removes the saved notes or attachment. Original linked files stay where they are.','Delete','dropDoc',true);modal.dataset.remove=v;break;
 case 'dropDoc':{
  const m=getMaterial(state,modal.dataset.remove);if(!m)return;
  state.materials=state.materials.filter(x=>x.id!==m.id);hide();update('Material deleted',()=>state.materials.push(m));break;
 }
 default:return false;
 }
 return true;
}
