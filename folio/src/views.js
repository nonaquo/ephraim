const attr=(k,v)=>v===undefined?'':` data-${k}="${esc(v)}"`;
function button(action,content,cls='',title='',value,more=''){
 return `<button type="button" class="${cls}" data-act="${action}" ${attr('value',value)} ${title?`aria-label="${esc(title)}" title="${esc(title)}"`:''} ${more}>${content}</button>`;
}
const ib=(act,key,label,value,cls='',size=19)=>button(act,icon(key,size),'iconbtn '+cls,label,value);
const add=(kind,label='Add '+kinds[kind],cls='primary')=>button('add',icon('Plus',18)+label,cls,'',kind);
const avatar=(cls='')=>`<img alt="" class="avatar ${cls}" src="${state.profile.photo||STUDENT}">`;
const badge=(name,color='blue')=>`<span class="tag tint ${color}">${esc(name)}</span>`;
function nav(){
 return Object.entries(pages).map(([k,[i,n]])=>`<a href="#${k}" class="navitem ${k===page?'active':''}" ${k===page?'aria-current="page"':''}>${icon(i,18)}<span class="longName">${n}</span><span class="shortName">${k==='home'?'Home':k==='tasks'?'Tasks':k==='subjects'?'Hub':k==='activities'?'Events':n}</span></a>`).join('');
}
function topBar(){
 const newAlerts=reminders().some(n=>!state.read.includes(n.key));
 $('#header').innerHTML=`<div class="wrap top">
 <a href="#home" class="logo" aria-label="Folio dashboard"><img src="${LOGO}" alt="" width="38" height="38">Folio</a>
 <nav aria-label="Main navigation">${nav()}</nav>
 <div class="tools">
 ${ib('search','Search','Search planner',null,'',21)}
 ${ib('theme',state.theme==='dark'?'Sun':'Moon',state.theme==='dark'?'Light mode':'Dark mode',null,'themeBtn',20)}
 ${button('alerts',icon('Bell',21)+(newAlerts?'<span class="unread"></span>':''),'iconbtn','Notifications'+(newAlerts?', unread items':''))}
 <span class="divider"></span>
 ${button('account',avatar()+icon('ChevronDown',16),'account','Profile and settings')}
 </div></div>`;
 $('#mobile').innerHTML=nav();
}
function sampleButton(){return hasSamples()?button('samples',icon('Info',15)+'Sample data','demo','Manage sample data'):''}
function welcome(){
 const n=classesFor(today).length,t=state.tasks.filter(due).length;
 const sentence=!(n||t)?'You have a clear day. Enjoy the time to yourself.':`You have <strong>${count(n,'class','classes')}</strong> and <strong>${count(t,'task')}</strong> due today.`;
 return `<section class="welcome">${heroFlyer()}<div class="heroCopy">
 <a href="#calendar" class="today" data-open-today title="Open today in Calendar">${icon('CalendarDays',17)}${longDate(today)}</a>
 <h1>${esc(state.design.greeting)}, <span>${esc(firstName())}!</span></h1>
 <p>${sentence}</p>
 <div class="heroActions">${button('quick',icon('Plus',18)+'Quick add'+icon('ChevronDown',15),'primary quick','','','aria-haspopup="true"')}${sampleButton()}</div>
 </div></section>`;
}
function cardHead(i,title,p,tail=''){
 return `<div class="cardHead"><h2>${icon(i,22)}${title}</h2>${tail|| (p?`<a class="link" href="#${p}">View all<span class="sr"> ${pages[p][1]}</span></a>`:'')}</div>`;
}
function blank(i,title,extra=''){
 return `<div class="blank"><span>${icon(i,25)}</span><strong>${esc(title)}</strong>${extra}</div>`;
}
function strip(){
 const days=week(selected);
 return `<div class="weekstrip">${ib('week','ChevronLeft','Previous week',-1,'nudge',17)}
 ${days.map(d=>button('day',`<span>${weekDays[dow(d)]}</span><b>${Number(d.slice(-2))}</b>`,`day ${selected===d?'selected':''} ${today===d?'current':''}`,longDate(d),d,`aria-pressed="${selected===d}"`)).join('')}
 ${ib('week','ChevronRight','Next week',1,'nudge',17)}</div>`;
}
function lesson(c,date,compact=false){
 const live=isLive(c,date);
 return button('edit',`${compact?'':`<span class="times"><b>${timeLabel(c.start)}</b><span>${timeLabel(c.end)}</span></span>`}
 <span class="lessonBlock tint ${c.color}">
 ${compact?`<small>${timeLabel(c.start)}</small>`:''}
 <b>${esc(c.title)}</b><span class="lessonMeta">${c.code?`<span>${esc(c.code)}</span>`:''}${c.place?`<span>${icon('MapPin',14)}${esc(c.place)}</span>`:''}</span>
 ${live?'<span class="live">In class</span>':''}</span>`,'lesson'+(compact?' compact':''),'Edit '+c.title+' · '+timeLabel(c.start)+' to '+timeLabel(c.end),'classes:'+c.id);
}
function agenda(date,limit=Infinity){
 if(date<termStart())return firstDayPrompt();
 const list=classesFor(date);
 return `<div class="agenda">${list.length?list.slice(0,limit).map(c=>lesson(c,date)).join(''):blank('CalendarCheck','No classes '+(date===today?'today':'on '+fmt(date)))}</div>
 ${list.length>limit?`<a class="link extra" href="#schedule">See ${list.length-limit} more</a>`:''}`;
}
function todaySchedule(){
 const title=today===selected?'My schedule':fmt(selected,{month:'short',day:'numeric',...(selected.slice(0,4)===today.slice(0,4)?{}:{year:'numeric'})});
 return `<section class="card myclasses">${cardHead('CalendarRange',title,'schedule')}${strip()}${agenda(selected,3)}
 ${selected>=termStart()&&(selected===today||!classesFor(selected).length)?add('classes','Add class','addline'):button('today',icon('CalendarDays',17)+'Back to today','addline')}</section>`;
}
function progress(){
 const total=state.tasks.length,done=state.tasks.filter(t=>t.done).length,pct=total?Math.round(done*100/total):0;
 return `<div class="progress"><div><span>${done} of ${total} completed</span><b>${pct}%</b></div><progress max="100" value="${pct}" aria-label="Task progress"></progress></div>`;
}
function taskRow(t,full=false){
 const info=t.done?'Completed':(late(t)?'Overdue · ':'')+dayText(t.date)+(t.time?' · '+timeLabel(t.time):'');
 const flag=`<span title="${t.priority} priority" aria-label="${t.priority} priority" class="flag ${t.priority}">${icon('Flag',16)}</span>`;
 return `<div class="task ${t.done?'checked':''}">
 ${button('toggle',icon('Check',14),'tick',(t.done?'Reopen ':'Complete ')+t.title,'tasks:'+t.id,`role="checkbox" aria-checked="${t.done}"`)}
 ${button('edit',`<span class="taskcopy"><b>${esc(t.title)}</b>
 <span class="taskmeta">${t.code?badge(t.code,t.color):''}<span class="due ${late(t)?'late':due(t)?'now':''}">${icon(t.done?'CheckCheck':'CalendarDays',14)}${esc(info)}</span></span>
 ${full&&t.notes?`<span class="notes">${esc(t.notes)}</span>`:''}</span>${t.done?'':flag}`,'taskBody','Edit '+t.title,'tasks:'+t.id)}
 </div>`;
}
function todo(){
 return `<section class="card mytasks">${cardHead('SquareCheckBig','To-do list','tasks')}${progress()}
 <div class="list">${state.tasks.length?tasks().slice(0,4).map(t=>taskRow(t)).join(''):blank('ListChecks','No tasks yet')}</div>
 ${add('tasks','Add task','addline')}</section>`;
}
function profileCard(){
 const p=state.profile;
 return `<section class="card profile">
 ${ib('profile','Pencil','Edit profile',null,'profileEdit',17)}
 <div class="portrait">${avatar()}${ib('photo','Camera','Change profile photo',null,'cam',15)}</div>
 <h2>${esc(p.name)}</h2>
 ${p.program?`<p class="program">${esc(p.program)}</p>`:''}
 <div class="studentline">${[p.section,p.year].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('')}</div>
 ${p.bio?`<p class="bio">${esc(p.bio)}</p>`:button('profile','Add a short bio','link')}</section>`;
}
function digits(){
 const r=remaining();
 return pad(Math.floor(r/60))+':'+pad(r%60);
}
function timerCard(){
 return `<section class="card timer${state.timer.until?' ticking':''}">
 ${cardHead('Timer','Focus timer',null,ib('timerSettings','SlidersHorizontal','Timer settings',null,'',18))}
 <div class="timerControls"><b id="digits" role="timer">${digits()}</b>
 <div>${ib('timer',state.timer.until?'Pause':'Play',state.timer.until?'Pause focus timer':'Start focus timer',null,'play',18)}
 ${ib('reset','RotateCcw','Reset timer',null,'reset',18)}</div></div>
 <progress id="focusprogress" max="${state.timer.minutes*60}" value="${remaining()}" aria-label="Focus time remaining"></progress></section>`;
}
function activityBlock(a,full=false){
 const more=[timeLabel(a.time),a.place].filter(Boolean).join(' · ');
 return `<div class="eventWrap ${full?'full':''}">
 ${button('edit',`<span class="dateTile tint ${a.color}"><span>${fmt(a.date,{month:'short'})}</span><b>${asDate(a.date).getDate()}</b></span>
 <span class="eventcopy"><b>${esc(a.title)}</b><span>${esc(more)}</span>
 ${full&&a.notes?`<span class="notes">${esc(a.notes)}</span>`:''}</span>
 ${full?badge(a.cat,a.color):''}`,'event','Edit '+a.title,'activities:'+a.id)}
 ${full?ib('toggle',a.done?'CheckCircle2':'Circle',a.done?'Reopen activity':'Mark activity done','activities:'+a.id,'actCheck'+(a.done?' complete':''),22):''}</div>`;
}
function upcoming(){
 const list=future().slice(0,3);
 return `<section class="card upcoming">${cardHead('Shapes','Upcoming activities','activities')}
 ${list.length?`<div class="eventrow">${list.map(a=>activityBlock(a)).join('')}</div>`:blank('CalendarHeart','No upcoming activities',add('activities','Add activity','link'))}</section>`;
}
function dashboard(){
 const d=state.design,side=(d.profile?profileCard():'')+(d.timer?timerCard():'');
 return welcome()+dashboardBar()+`<div class="dashboard ${side?'':'wide'}">${d.first==='Tasks'?todo()+todaySchedule():todaySchedule()+todo()}${side?'<div class="side">'+side+'</div>':''}${d.pins?pinnedWidget():''}${d.activities?upcoming():''}</div>`;
}
function pageHead(title,kind,desc){return `<div class="pageHead"><div><h1>${title}</h1><p>${esc(desc)}</p></div>
 <div class="rightActions">${sampleButton()}${add(kind)}</div></div>`}
function segments(action,tabs,active,cls=''){
 return `<div class="segments ${cls}">${tabs.map(t=>button(action,t,t===active?'on':'','',t,`aria-pressed="${t===active}"`)).join('')}</div>`;
}
function schedule(){
 const days=week(selected),first=days[0],last=days[6];
 const sameYear=first.slice(0,4)===last.slice(0,4);
 const range=fmt(first,{day:'numeric',month:'short',...(sameYear?{}:{year:'numeric'})})+' – '+fmt(last,{day:'numeric',month:'short',year:'numeric'});
 const grid=last<termStart()?'':days.map(d=>`<div class="col ${today===d?'todayCol':''}">
 ${button('openDay',weekDays[dow(d)]+' <b>'+asDate(d).getDate()+'</b>','columnDay',longDate(d),d)}
 ${classesFor(d).map(c=>lesson(c,d,true)).join('')}
 ${ib('addDay','Plus','Add class on '+longDate(d),d,'dayAdd',18)}</div>`).join('');
 const heading=scheduleHeader()+`<div class="card fullSchedule">
 <div class="toolbar"><div class="calendarControls">${ib('week','ChevronLeft','Previous week',-1)}<b>${range}</b>${ib('week','ChevronRight','Next week',1)}
 ${button('today','Today','secondary small')}</div>${last<termStart()?'':segments('view',['Week','Day'],weekMode,'viewPicker')}</div>`;
 if(last<termStart())return heading+firstDayPrompt()+'</div>';
 return heading+`${weekMode==='Week'?`<div class="calendarGrid">${grid}</div>`:''}
 <div class="dayAgenda ${weekMode==='Week'?'narrow':''}">${strip()}<h2>${longDate(selected)}</h2>${agenda(selected)}${add('classes','Add class','addline')}</div>
 </div>${classCatalog(days)}`;
}
function filterBox(kind){return `<label class="filter">${icon('Search',17)}<input aria-label="Search ${kind}" id="filter" type="search" placeholder="Search ${kind}" value="${esc(query)}"></label>`}
function taskResults(){
 let items=tasks().filter(t=>searchMatch(t,query)&&(statusFilter==='All'||(statusFilter==='Pending'&&!t.done)||(statusFilter==='Today'&&due(t))||(statusFilter==='Completed'&&t.done)));
 if(order==='Priority')items.sort((a,b)=>Number(a.done)-Number(b.done)||score(a)-score(b)||byDate(a,b));
 if(order==='Title')items.sort((a,b)=>a.title.localeCompare(b.title));
 return items.length?items.map(t=>taskRow(t,true)).join(''):blank('CheckCircle2',query?'No matching tasks':statusFilter==='Today'?'You’re all caught up for today.':'No tasks in this list.',add('tasks','New task','link'));
}
function taskPage(){
 const n=state.tasks.filter(t=>!t.done).length;
 return pageHead('To-do list','tasks',count(n,'task')+' remaining')+`<section class="card collection">${progress()}
 <div class="toolbar">${segments('status',['All','Pending','Today','Completed'],statusFilter)}
 <div class="filterrow">${filterBox('tasks')}${selectBox('order',['Due date','Priority','Title'],order,'Sort tasks')}</div></div>
 <div id="results">${taskResults()}</div></section>`;
}
function activityResults(){
 const isPast=a=>a.done||a.date<today;
 const items=state.activities.filter(a=>searchMatch(a,query)&&(activityFilter==='All'||(activityFilter==='Upcoming'?!isPast(a):isPast(a)))).sort(byDate);
 if(activityFilter==='Past')items.reverse();
 return items.length?items.map(a=>activityBlock(a,true)).join(''):blank('CalendarHeart',query?'No matching activities':'No '+(activityFilter==='All'?'':activityFilter.toLowerCase()+' ')+'activities',add('activities','New activity','link'));
}
function activityPage(){
 return pageHead('Activities','activities','Keep track of projects, campus events, and plans.')+`<section class="card collection"><div class="toolbar">${segments('activityStatus',['Upcoming','Past','All'],activityFilter)}${filterBox('activities')}</div><div id="results">${activityResults()}</div></section>`;
}
function render(){
 applyDesign(state.design,state.theme);
 document.documentElement.dataset.motion=motionOK()?'on':'off';
 topBar();
 document.title='Folio · '+pages[page][1];
 $('#main').innerHTML=(!canSave?`<div class="warning">${corrupt?'This browser’s saved planner could not be read.':'This browser cannot save your changes.'} ${button('backup','Back up your data','link')}</div>`:'')+
 ({home:dashboard,schedule,calendar:calendarPage,tasks:taskPage,activities:activityPage,subjects:hubPage}[page]())+
 `<footer><span>${icon('GraduationCap',17)}${esc(state.profile.school||'Folio Student Portal')}</span>${button('backup',icon('DatabaseBackup',16)+'Backup & restore','footerLink')}</footer>`;
}
