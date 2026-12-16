const academicYear=start=>{const yr=Number(start.slice(0,4))-(Number(start.slice(5,7))<7?1:0);return yr+'–'+(yr+1)};
const termCounts=b=>[count(b.subjects.length,'subject'),count(b.materials.length,'material'),count(b.tasks.length,'task'),count(b.activities.length,'activity','activities')].join(' · ');
const rangeLabel=t=>shortDay(t.start)+(t.end?' – '+shortDay(t.end):' onward');
function semesters(){
 const t=state.term;
 const choices=state.archives.map(b=>button('browseTerm',`<span class="docIcon">${icon('Archive',20)}</span><span><b>${esc(termName(b.term))}</b><small>${esc(rangeLabel(b.term))}</small><small>${esc(termCounts(b))}</small></span>${icon('ChevronRight',17)}`,'choice termChoice','',b.term.id)).join('');
 show('Semesters',`<div class="backup termPanel"><section class="currentTerm"><div class="termHeading">${badge('Current')}${ib('editTerm','Pencil','Edit semester')}</div>
 <h3>${esc(termName(t))}</h3><small>${esc(rangeLabel(t))}</small><p>${esc(termCounts(state))}</p>
 <div class="termActions">${button('hubHome','Open subjects','link')}${button('nextTerm',icon('Archive',17)+'Archive & start next','primary')}</div></section>
 <h3>Semester archive</h3>${choices||'<p>After your first semester ends, find its schedule, work and reviewers here.</p>'}
 <small>Only the current semester appears on your calendar. All semesters are included in backups and sync.</small></div>`);
}
function termForm(next=false){
 const t=state.term;
 const common=`<div class="pair">${field('name','Semester',next?(/1st|first/i.test(t.name)?'2nd Semester':'1st Semester'):t.name,'text','required maxlength="45"')}${field('year','Academic year',next?'':t.year,'text','required maxlength="25" placeholder="2026–2027"')}</div>`;
 const starts=field('start','First day',next?'':t.start,'date',`required min="${next?shift(t.end||t.start,1):state.archives.length?shift(state.archives[0].term.end,1):SCHOOL_START}"`);
 const end=field('end','Last day (optional)',next?'':t.end,'date','min="'+t.start+'"');
 const closing=next?`<div class="termSummary"><b>${esc(termName(t))}</b><small>${esc(termCounts(state))}</small></div>
 ${field('closeDate','Last day of this semester',t.end,'date','required min="'+t.start+'"')}
 <h3>Next semester</h3>`:'';
 const hint=next?'Your current classes, tasks, activities, subjects and materials go into a read-only archive. The new semester starts empty. Your profile and preferences carry over.':'Weekly classes only appear within these dates. Each class can still have a shorter date range.';
 show(next?'Archive & start next':'Edit semester',`<form class="form" id="termForm" data-next="${Number(next)}">${closing}${common}<div class="pair">${starts}${end}</div><p class="hint">${hint}</p>
 ${next?`<label class="checkRow"><input type="checkbox" name="ready" required>Archive ${esc(t.name)} and start a new semester</label>`:''}${buttons(next?'Archive & start':'Save changes')}</form>`);
}
function saveTerm(form){
 const v=valueOfForm(form),next=form.dataset.next==='1',t=state.term;
 const term={id:next?uid():t.id,name:v('name'),year:v('year'),start:v('start'),end:v('end')};
 if(!term.name||!term.year)return formError('Enter a semester name and academic year.');
 if(!validDate(term.start)||term.start<SCHOOL_START||term.start<=(state.archives[0]?.term.end||''))return formError('Choose a start date after the last archive and on or after August 17, 2026.');
 if(!validDate(term.end)||term.end&&term.end<term.start)return formError('The last day must follow or match the first.');
 const last=next?v('closeDate'):term.end;
 if(next&&(!v('ready')||!validDate(last)||last<t.start||last>=term.start))return formError('Check the confirmation and choose a last day before the next semester starts.');
 const first=next?t.start:term.start;
 const invalid=state.classes.find(c=>{
  const d=c.repeat?[first,c.date].sort().at(-1):c.date;
  const until=[c.until,last].filter(Boolean).sort()[0];
  return d<first||until&&(d>until||c.repeat&&!c.days.some(day=>shift(d,(day-dow(d)+7)%7)<=until));
 });
 if(invalid)return formError('These dates would exclude every meeting of '+invalid.title+'. Check the class or choose a wider range.');
 let s={...state,term};
 if(next){
  const snapshot={term:{...t,end:last},level:state.profile.year,section:state.profile.section};
  for(const k of ['classes','tasks','activities','subjects','materials']){snapshot[k]=state[k];s[k]=[]}
  s.archives=[snapshot,...state.archives];s.read=[];
 }
 saveDraft(s,next?'Semester archived. Your new planner is ready.':'Semester saved',()=>{
  resetHub();selected=term.start>today||term.end&&today>term.end?term.start:today;
  query='';catalogMode='This week';activityFilter='Upcoming';statusFilter='All';calendarFilter='all';monthAnchor=0;
 });
}
function recordRow(b,k,x){
 const when=k==='classes'?[x.repeat?x.days.map(d=>weekDays[d]).join(', '):shortDay(x.date),timeLabel(x.start)+' – '+timeLabel(x.end),x.place]:[x.done?'Completed':'Pending',x.date?shortDay(x.date):'No date',x.time?timeLabel(x.time):'',x.place];
 const summary=`<span class="tint ${x.color} swatch"></span><span><b>${esc(x.title)}</b><small>${joined(x.code||x.cat,...when)}</small></span>`;
 if(b===state)return button('edit',summary,'reminder','',k+':'+x.id);
 const dates=k==='classes'&&x.repeat?shortDay(x.date>b.term.start?x.date:b.term.start)+' – '+shortDay(x.until&&x.until<b.term.end?x.until:b.term.end):'';
 return `<div class="archiveRow">${summary}</div>${dates||x.notes||x.priority?`<div class="archiveNote">${joined(dates,x.priority?x.priority+' priority':'',x.notes)}</div>`:''}`;
}
function archiveOverview(b){
 return `<section class="card archiveOverview"><div class="archiveBanner">${icon('Archive',22)}<div><strong>${esc(rangeLabel(b.term))}</strong><small>Read-only archive · ${count(b.tasks.filter(x=>x.done).length,'completed task')}</small></div></div>
 <div class="archiveLists">${Object.entries({classes:'Schedule',tasks:'To-do list',activities:'Activities'}).map(([k,label])=>`<details><summary>${label} (${b[k].length})</summary>${b[k].map(x=>recordRow(b,k,x)).join('')||'<small>No entries saved</small>'}</details>`).join('')}</div></section>`;
}
function termAction(a,v){
 switch(a){
 case 'semesters':semesters();break;
 case 'browseTerm':openHub(v);break;
 case 'editTerm':termForm();break;
 case 'nextTerm':termForm(true);break;
 default:return false;
 }
 return true;
}
