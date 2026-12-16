// Weekly series can have different start dates. The first day at school is a lower
// bound, including when an older backup contains an empty start date.
const fullDay=d=>fmt(d,{day:'numeric',month:'long',year:'numeric'});
const shortDay=d=>fmt(d,{day:'numeric',month:'short',year:'numeric'});
const firstDayPrompt=()=>blank('School','Classes begin '+fullDay(termStart()),button('firstDay','Go to the first day','link'));
const canSetEnd=()=>state.classes.some(c=>c.repeat&&!c.until);
let catalogMode='This week';
function classDates(c){
 if(!c.repeat)return fullDay(c.date);
 return c.until?shortDay(classStart(c))+' – '+shortDay(c.until):'From '+shortDay(classStart(c));
}
function scheduleHeader(){
 const extra=selected>=termStart()&&canSetEnd()?button('semesterEnd',icon('CalendarCheck',18)+'Set semester end','secondary'):'';
 return `<div class="pageHead scheduleTitle"><div><h1>Schedule</h1><p>Semester starts · ${fullDay(termStart())}</p></div>
 <div class="rightActions">${sampleButton()}${extra}${selected>=termStart()?add('classes'):''}</div></div>`;
}
function classCatalog(days){
 const visible=state.classes.filter(c=>catalogMode==='All'||days.some(d=>onDay(c,d))).sort((a,b)=>a.start.localeCompare(b.start));
 const empty=catalogMode==='All'||!state.classes.length?'No classes saved yet.':'No classes scheduled this week.';
 return `<section class="card catalog">${cardHead('BookOpen','Classes',null,segments('catalog',['This week','All'],catalogMode,'coursePicker'))}
 ${visible.length?visible.map(c=>{
  const details=[c.code,c.place,classDates(c)].filter(Boolean).join(' · ');
  return button('edit',`<span class="tint ${c.color} swatch"></span><span class="courseCopy"><b>${esc(c.title)}</b><span>${esc(details)}</span></span>
  <span class="classWhen">${c.repeat?c.days.map(i=>weekDays[i]).join(', '):'One-time class'}<span>${timeLabel(c.start)} – ${timeLabel(c.end)}</span></span>${icon('Pencil',17)}`,'courseRow','Edit '+c.title,'classes:'+c.id)
 }).join(''):blank('BookOpen',empty,catalogMode!=='All'&&state.classes.length?button('catalog','View all classes','link','','All'):'')}</section>`;
}
function semesterEnd(){
 const options=state.classes.filter(c=>c.repeat&&!c.until).sort((a,b)=>a.title.localeCompare(b.title));
 if(!options.length)return toast('Every weekly class already has an end date.');
 const days=week(selected);
 show('Set semester end',`<form class="form" id="semesterForm">
 <p class="termIntro">Choose which weekly classes should stop after the last day of the semester. Classes with their own end dates stay unchanged.</p>
 ${field('lastDay','Last day of classes','','date',`required min="${termStart()}"`)}
 <fieldset class="seriesSet"><legend>Weekly classes</legend>
 ${options.map(c=>`<label><input type="checkbox" name="series" value="${esc(c.id)}" ${days.some(d=>onDay(c,d))?'checked':''}>
 <span><b>${esc(c.title)}</b><small>${esc([c.code,classDates(c),c.sample?'Sample':''].filter(Boolean).join(' · '))}</small></span></label>`).join('')}
 </fieldset>
 ${buttons('Save end date')}</form>`);
}
function saveSemesterEnd(form){
 const fd=new FormData(form),until=String(fd.get('lastDay')||''),ids=new Set(fd.getAll('series'));
 if(!until||!validDate(until)||until<termStart())return formError('Choose a last day on or after '+fullDay(termStart())+'.');
 if(!ids.size)return formError('Select at least one weekly class.');
 const courses=state.classes.filter(c=>ids.has(c.id)&&c.repeat&&!c.until);
 if(courses.length!==ids.size)return formError('A class changed. Reopen this form to see the latest dates.');
 for(const c of courses){
  if(!hasMeetingBy(c,until))return formError('The end date must include at least one meeting of '+c.title+'. Choose a later date or uncheck this class.');
 }
 for(const c of courses)c.until=until;
 hide();catalogMode='This week';
 update(`End date set for ${count(courses.length,'class','classes')} · ${shortDay(until)}`,()=>{
  for(const c of courses)if(lookup('classes',c.id)===c&&c.until===until)c.until='';
 });
}
