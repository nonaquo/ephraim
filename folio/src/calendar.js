// The monthly view reads the same course series, activities and tasks as the dashboard.
const calendarKinds={
 classes:{name:'Classes',short:'Class',icon:'BookOpen',tone:'blue'},
 tasks:{name:'Tasks',short:'Task',icon:'SquareCheckBig',tone:'violet'},
 activities:{name:'Activities',short:'Activity',icon:'Shapes',tone:'green'}
};
let calendarFilter='all',monthAnchor=0;
const monthTitle=d=>fmt(d,{month:'long',year:'numeric'});
const yearMonth=d=>d.slice(0,7);
const monthStart=d=>yearMonth(d)+'-01';
function shiftMonth(d,offset,day=asDate(d).getDate()){
 const p=asDate(monthStart(d));p.setMonth(p.getMonth()+offset);
 const last=new Date(p.getFullYear(),p.getMonth()+1,0,12).getDate();
 p.setDate(Math.min(day,last));return dateKey(p);
}
function monthGrid(d){
 const first=monthStart(d),start=weekStart(first);
 const end=week(shift(shiftMonth(first,1),-1))[6],dates=[];
 for(let day=start;day<=end&&dates.length<42;day=shift(day,1))dates.push(day);
 return dates;
}
function dateGroups(d,filter=calendarFilter){
 return {
  classes:filter==='all'||filter==='classes'?classesFor(d):[],
  tasks:filter==='all'||filter==='tasks'?state.tasks.filter(t=>t.date===d).sort((a,b)=>Number(a.done)-Number(b.done)||byDate(a,b)):[],
  activities:filter==='all'||filter==='activities'?state.activities.filter(a=>a.date===d).sort(byDate):[]
 };
}
function agendaEntries(d,filter=calendarFilter){
 const groups=dateGroups(d,filter);
 return Object.entries(groups).flatMap(([kind,items])=>items.map(item=>({kind,item,at:item.start||item.time||''})))
 .sort((a,b)=>Number(!!a.item.done)-Number(!!b.item.done)||(a.at||(a.kind==='activities'?'00:00':'24:00')).localeCompare(b.at||(b.kind==='activities'?'00:00':'24:00')));
}
function groupInfo(kind,list){
 const n=list.length,info=calendarKinds[kind],first=list[0];
 const word=n===1?info.short.toLowerCase():info.name.toLowerCase();
 const complete=list.every(x=>x.done);
 const text=n===1?(kind==='classes'?first.code||first.title:first.title):n+' '+word;
 return {n,word,text,complete,info};
}
function monthCell(d){
 const groups=dateGroups(d),active=d===selected,current=d===today,outside=yearMonth(d)!==yearMonth(selected);
 const names=[];
 const bars=Object.entries(groups).map(([kind,list])=>{
  if(!list.length)return '';
  const {text,complete,info,n,word}=groupInfo(kind,list);
  names.push(n+' '+word+(complete?' completed':''));
  return `<span class="calLabel tint ${info.tone} ${complete?'finished':''}">${icon(complete?'Check':info.icon,12)}<span>${esc(text)}</span></span>`;
 }).join('');
 const cls=`dateCell${active?' chosen':''}${current?' thisDay':''}${outside?' otherMonth':''}`;
 return button('calDay',`<span class="dateNumber">${asDate(d).getDate()}</span><span class="cellItems">${bars}</span>`,cls,[longDate(d),...names].join(', '),d,`tabindex="${active?'0':'-1'}" aria-pressed="${active}" ${current?'aria-current="date"':''} aria-controls="dailyPlan"`);
}
function calFilters(){
 return `<div class="calFilters" role="group" aria-label="Calendar contents">
 ${[['all','All'],...Object.entries(calendarKinds).map(([k,v])=>[k,v.name])].map(([k,label])=>
 button('calFilter',(k==='all'?'':`<span class="calDot tint ${calendarKinds[k].tone}"></span>`)+label,'calFilter'+(calendarFilter===k?' on':''),'',k,`aria-pressed="${calendarFilter===k}"`)).join('')}</div>`;
}
function calEntry({item:x,kind,at}){
 const info=calendarKinds[kind],task=kind==='tasks',lesson=kind==='classes';
 const clock=lesson?timeLabel(at)+' – '+timeLabel(x.end):task?at?'Due '+timeLabel(at):'Due today':timeLabel(at);
 const when=task&&!at&&selected!==today?'Due '+fmt(selected):clock;
 const description=lesson?[x.code,x.place]:task?[x.code,x.priority+' priority']:[x.cat,x.place];
 const status=task&&late(x)?'Overdue':lesson&&isLive(x,selected)?'In class':x.done?'Done':'';
 const meta=description.filter(Boolean).join(' · ');
 return `<div class="calEntry ${x.done?'done':''}">
 ${button('edit',`<span class="entryType tint ${info.tone}">${icon(info.icon,18)}</span>
 <span class="entryText"><span class="entryTime">${esc(when)}${status?`<em class="${status==='Overdue'?'late':''}">${status}</em>`:''}</span>
 <b>${esc(x.title)}</b>${meta?`<span class="entryMeta">${esc(meta)}</span>`:''}</span>`,'entryOpen','Edit '+info.short.toLowerCase()+' '+x.title+' · '+when,kind+':'+x.id)}
 ${lesson?'':button('toggle',icon('Check',14),'tick',(x.done?'Reopen ':'Complete ')+x.title,kind+':'+x.id,`role="checkbox" aria-checked="${x.done}"`)}
 </div>`;
}
function dayPanel(){
 const items=agendaEntries(selected);
 const heading=fmt(selected,{weekday:'long'}),label=fmt(selected,{month:'long',day:'numeric'});
 const type=calendarFilter==='all'?'plans':calendarKinds[calendarFilter].name.toLowerCase();
 const early=selected<termStart()&&(calendarFilter==='classes'||calendarFilter==='all');
 const empty=early?firstDayPrompt():blank('CalendarCheck','No '+type+' for '+label,calendarFilter!=='all'?button('calFilter','Show all entries','link','','all'):'');
 return `<section class="card dailyPlan" id="dailyPlan" aria-label="Daily agenda">
 <div class="dayPlanHead"><div aria-live="polite"><span>${heading}${selected===today?' · Today':''}</span><h2>${label}</h2></div>
 <div>${ib('dayStep','ChevronLeft','Previous day',-1)}${ib('dayStep','ChevronRight','Next day',1)}</div></div>
 <div class="entryList">${items.length?items.map(calEntry).join(''):empty}</div>
 ${button('calQuick',icon('Plus',17)+'Add to '+fmt(selected)+icon('ChevronDown',15),'addline','Add to '+longDate(selected),selected,'aria-haspopup="true"')}
 </section>`;
}
function calendarPage(){
 const span=monthGrid(selected);
 return `<div class="pageHead calendarTitle"><div><h1>Calendar</h1><p>Your classes, deadlines, and activities.</p></div><div class="rightActions">
 ${sampleButton()}${ib('calExport','Download','Export month (.ics)',null,'exportMonth',20)}
 ${button('calQuick',icon('Plus',18)+'Add entry'+icon('ChevronDown',15),'primary','','','aria-haspopup="true"')}</div></div>
 <div class="calLayout">
 <section class="card monthPanel" aria-label="Month calendar"><div class="monthTop">
 <h2>${button('chooseMonth',monthTitle(selected)+icon('ChevronDown',18),'monthTitle','Choose month and year')}</h2>
 <div class="monthBtns">${ib('month','ChevronLeft','Previous month',-1,'',20)}${button('calToday','Today','secondary small')}${ib('month','ChevronRight','Next month',1,'',20)}</div>
 </div>
 ${calFilters()}
 <div class="monthBody"><div class="weekdayNames" aria-hidden="true">${[1,2,3,4,5,6,0].map(i=>`<span>${weekDays[i]}</span>`).join('')}</div>
 <div id="dateGrid" class="dateGrid" role="group" aria-label="${monthTitle(selected)}">${span.map(monthCell).join('')}</div></div></section>
 ${dayPanel()}</div>`;
}
function chooseMonth(y=asDate(selected).getFullYear()){
 const year=Math.min(9998,Math.max(1001,y));
 show('Jump to month',`<div class="jumpBox"><div class="jumpHead">${ib('year','ChevronLeft','Previous year',year-1)}<b aria-live="polite">${year}</b>${ib('year','ChevronRight','Next year',year+1)}</div>
 <div class="jumpGrid">${Array.from({length:12},(_,i)=>{const target=year+'-'+pad(i+1)+'-01';return button('jump',fmt(target,{month:'short'}),yearMonth(selected)===yearMonth(target)?'on':'',monthTitle(target),target)}).join('')}</div></div>`,'jumpDialog');
}
function selectDate(d,focusDay=false,keepAnchor=false){
 if(!validDate(d)||!d||d<'1001-01-01'||d>'9998-12-31')return;
 const prev=selected,monthChanged=yearMonth(prev)!==yearMonth(d);
 selected=d;if(!keepAnchor)monthAnchor=0;
 render();
 if(focusDay)$('#dateGrid [aria-pressed="true"]')?.focus({preventScroll:true});
 const direction=prev<selected?1:-1;
 if(monthChanged)enterMonth(direction);
 else if(prev!==selected)enterDay(direction);
}
function stepMonth(by,focusDay=false){
 monthAnchor=monthAnchor||asDate(selected).getDate();
 selectDate(shiftMonth(selected,by,monthAnchor),focusDay,true);
}
function calendarKey(e){
 if(page!=='calendar'||!e.target.closest?.('.dateCell')||e.ctrlKey||e.altKey||e.metaKey)return;
 const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
 if(Object.hasOwn(delta,e.key)){e.preventDefault();selectDate(shift(selected,delta[e.key]),true)}
 else if(e.key==='Home'||e.key==='End'){e.preventDefault();selectDate(week(selected)[e.key==='Home'?0:6],true)}
 else if(e.key==='PageUp'||e.key==='PageDown'){e.preventDefault();stepMonth(e.key==='PageUp'?-1:1,true)}
}
function calQuickMenu(b){
 const day=fmt(selected,{weekday:'short',month:'short',day:'numeric'});
 const choices=selected<termStart()?['tasks','activities']:['tasks','classes','activities'];
 menu(b,`<div class="menuDate">${day}</div>`+choices.map(k=>menuRow('calAdd',calendarKinds[k].icon,'Add '+kinds[k],k)).join(''));
}
function monthItems(){
 const list=[];
 for(const d of monthGrid(selected)){
  if(yearMonth(d)!==yearMonth(selected))continue;
  for(const entry of agendaEntries(d))list.push({...entry,d});
 }
 return list;
}
// Local wall times keep the timetable independent of an external calendar provider.
const icsEscape=v=>String(v||'').replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&');
function icsLine(line){
 const utf8=new TextEncoder();
 let result='',bytes=0;
 for(const c of line){
  const n=utf8.encode(c).length;
  if(bytes+n>75){result+='\r\n ';bytes=1}
  result+=c;bytes+=n;
 }
 return result;
}
function calendarFile(items){
 const date=d=>d.replaceAll('-','');
 const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Folio//Student Portal//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:Folio '+monthTitle(selected)];
 for(const {kind,item:x,at,d} of items){
  const title=(x.done?'Done · ':'')+(kind==='tasks'?'Due · ':'')+(x.code?x.code+' · ':'')+x.title;
  lines.push('BEGIN:VEVENT','UID:'+kind+'-'+x.id+'-'+date(d)+'@folio.local','DTSTAMP:'+stamp,'SUMMARY:'+icsEscape(title));
  if(at){
   lines.push('DTSTART:'+date(d)+'T'+at.replace(':','')+'00');
   if(x.end&&kind==='classes')lines.push('DTEND:'+date(d)+'T'+x.end.replace(':','')+'00');
  }else lines.push('DTSTART;VALUE=DATE:'+date(d),'DTEND;VALUE=DATE:'+date(shift(d,1)));
  if(x.place)lines.push('LOCATION:'+icsEscape(x.place));
  if(x.notes)lines.push('DESCRIPTION:'+icsEscape(x.notes));
  if(kind==='tasks'||x.done)lines.push('TRANSP:TRANSPARENT');
  lines.push('END:VEVENT');
 }
 lines.push('END:VCALENDAR');
 return lines.map(icsLine).join('\r\n')+'\r\n';
}
function offerMonthExport(){
 const rows=monthItems(),demo=rows.some(({item})=>item.sample);
 const filter=calendarFilter==='all'?'all categories':calendarKinds[calendarFilter].name.toLowerCase();
 if(!rows.length)return show('Export calendar',`<div class="confirm"><p>No entries in ${filter} for ${monthTitle(selected)}.</p>${button('close','Close','secondary')}</div>`);
 const explanation=demo?`<p class="sampleWarning">${icon('Info',17)}This view includes sample entries.</p>`:'';
 show('Export '+monthTitle(selected),`<div class="confirm"><p>Save ${count(rows.length,'entry','entries')} from ${filter} as an .ics file for Apple Calendar, Google Calendar, or Outlook. This copy includes notes and locations. Later edits stay in Folio.</p>${explanation}
 <div class="dialogBtns">${button('close','Cancel','secondary')}${button('saveMonth',icon('Download',17)+'Download .ics','primary')}</div></div>`);
}
function saveMonth(){
 const rows=monthItems();
 if(!rows.length)return hide();
 downloadFile(new Blob([calendarFile(rows)],{type:'text/calendar;charset=utf-8'}),'Folio-'+yearMonth(selected)+'.ics');hide();
}
