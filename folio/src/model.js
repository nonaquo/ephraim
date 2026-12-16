const $ = s=>document.querySelector(s);
const $$ = s=>Array.from(document.querySelectorAll(s));
const esc = v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const icon = (key,size=20,cls='')=>`<svg class="ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[key]||''}</svg>`;
const uid=()=> 'f'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const pad=n=>String(n).padStart(2,'0');
const dateKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const asDate=s=>new Date(s+'T12:00:00');
const shift=(s,n)=>{const d=asDate(s); d.setDate(d.getDate()+n);return dateKey(d)};
const dow=s=>asDate(s).getDay();
const weekStart=s=>shift(s,-((dow(s)+6)%7));
const week=s=>Array.from({length:7},(_,i)=>shift(weekStart(s),i));
const fmt=(s,o={month:'short',day:'numeric'})=>asDate(s).toLocaleDateString('en-US',o);
const longDate=s=>fmt(s,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
const timeLabel=t=>t?`${Number(t.slice(0,2))%12||12}:${t.slice(3,5)} ${Number(t.slice(0,2))<12?'AM':'PM'}`:'All day';
const nowTime=()=>{const d=new Date(); return pad(d.getHours())+':'+pad(d.getMinutes())};
const count=(n,noun,plural=noun+'s')=>`${n} ${n===1?noun:plural}`;
let today=dateKey(new Date()), selected=today;
function dayText(date){
 if(!date)return 'No due date';
 return date===today?'Today':date===shift(today,1)?'Tomorrow':date===shift(today,-1)?'Yesterday':fmt(date,date.slice(0,4)===today.slice(0,4)?undefined:{month:'short',day:'numeric',year:'numeric'});
}
const pages={home:['LayoutDashboard','Dashboard'],schedule:['CalendarRange','Schedule'],calendar:['CalendarDays','Calendar'],tasks:['SquareCheckBig','To-do list'],activities:['Shapes','Activities'],subjects:['BookOpen','Subjects']};
const kinds={classes:'class',tasks:'task',activities:'activity'};
const colors=['blue','violet','green','orange','rose','cyan'];
const categories=['Academic','Organization','Personal','Sports','Community','Workshop','Exam','Other'];
const weekDays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const SCHOOL_START='2026-08-17';
const seed=document.getElementById('plannerSeed');
const storageKey='folio.academic.v1'+(seed?'.'+seed.dataset.id:'');
const makeTimer=(minutes=25)=>({minutes,left:minutes*60,until:0});
function initial(){
 const state={version:1,theme:'light',intro:true,motion:true,profile:{name:'Ephraim A. Serenio',program:'BS Electronics Engineering',section:'ECE-1104',year:'1st Year',school:'Batangas State University – Alangilan',bio:'I’m an ECE student who loves photography, graphic design, and building circuits.',photo:''},classes:[],tasks:[],activities:[],timer:makeTimer(),read:[]};
 const placed=(kind,items)=>state[kind]=items.map(row=>({id:uid(),sample:true,notes:'',...row}));
 const sampleDay=dow(today);
 const lesson=(title,code,start,end,place,color,days)=>({title,code,start,end,place,color,days,date:SCHOOL_START,until:'',repeat:true});
 const primary=[1,3,5,...([0,6].includes(sampleDay)?[sampleDay]:[])];
 const secondary=[2,4];
 const setA=[lesson('Differential Calculus','MATH 101','08:00','09:30','Room 302','blue',primary),
  lesson('Chemistry for Engineers','CHEM 101','10:00','11:30','Science Lab 2','violet',primary),
  lesson('Purposive Communication','GED 106','13:00','14:30','Room 205','green',primary)];
 const setB=[lesson('Introduction to Engineering','ENGG 101','08:30','10:00','Room 304','orange',secondary),
  lesson('Understanding the Self','GED 101','10:30','12:00','Room 201','rose',secondary),
  lesson('Mathematics in the Modern World','GED 102','13:00','14:30','Room 106','cyan',secondary)];
 placed('classes',[...setA,...setB]);
 const task=(title,code,offset,priority,color,done=false)=>({title,code,date:shift(today,offset),priority,color,done,time:''});
 placed('tasks',[
  task('Finish problem set 3','MATH 101',0,'High','blue'),
  task('Submit lab report','CHEM 101',0,'High','violet'),
  task('Prepare speech outline','GED 106',1,'Medium','green'),
  task('Review circuit diagrams','ENGG 101',3,'Low','orange'),
  task('Organize calculus notes','MATH 101',-1,'Low','blue',true),
  task('Read the course module','GED 101',0,'Medium','rose',true)
 ]);
 const activity=(title,cat,offset,time,place,color)=>({title,cat,date:shift(today,offset),time,place,color,done:false});
 placed('activities',[
  activity('ECE Society meeting','Organization',1,'15:00','Student Center','blue'),
  activity('Project presentation','Academic',2,'10:00','Engineering Building','violet'),
  activity('Photo walk','Personal',4,'16:00','Campus grounds','orange')
 ]);
 return extendState(state);
}
const str=(s,n)=>typeof s==='string'&&s.length<=n;
const validDate=s=>str(s,10)&&(!s||(/^\d{4}-\d\d-\d\d$/.test(s)&&dateKey(asDate(s))===s));
const validTime=s=>str(s,5)&&(!s||/^([01]\d|2[0-3]):[0-5]\d$/.test(s));
function validated(s){
 if(!s||s.version!==1||!s.profile||!['light','dark'].includes(s.theme))throw Error('Unknown format');
 if(s.intro===undefined)s.intro=true;
 if(s.motion===undefined)s.motion=true;
 if(typeof s.intro!=='boolean'||typeof s.motion!=='boolean')throw Error('Invalid preferences');
 const p=s.profile;
 if(!str(p.name,65)||!p.name.trim()||!['year','program','section','school','bio'].every(k=>str(p[k],350))||!str(p.photo,1600000)||(p.photo&&!/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(p.photo)))throw Error('Invalid profile');
 validItems(s);
 if(!s.timer||![s.timer.left,s.timer.minutes,s.timer.until].every(n=>Number.isSafeInteger(n)&&n>=0)||s.timer.minutes>180||s.timer.minutes<1||s.timer.left>10800||!Array.isArray(s.read))throw Error('Invalid settings');
 return validPlanner(s);
}
function validItems(s){
 const ids=new Set();
 for(let kind of Object.keys(kinds)){
  if(!Array.isArray(s[kind]))throw Error('Missing list');
  for(const x of s[kind]){
   if(!x||!str(x.id,50)||!/^[a-z0-9_-]+$/i.test(x.id)||ids.has(x.id)||!str(x.title,160)||!x.title.trim()||!validDate(x.date)||!colors.includes(x.color)||!str(x.notes,4000)||!str(x.code??'',40)||!str(x.place??'',160))throw Error('Invalid record');
   ids.add(x.id);
   if(kind==='classes'){
    if(x.repeat&&!x.date)x.date=SCHOOL_START;
    if(!(x.start&&x.end&&validTime(x.start)&&validTime(x.end)&&x.end>x.start&&validDate(x.until)&&Array.isArray(x.days)&&x.days.every(i=>Number.isInteger(i)&&i>=0&&i<=6)&&(x.repeat?x.days.length:x.date)))throw Error('Invalid class');
   }else if(!validTime(x.time)||typeof x.done!=='boolean'||(kind==='tasks'?!['High','Medium','Low'].includes(x.priority):(!x.date||!categories.includes(x.cat))))throw Error('Invalid item');
  }
 }
}
let canSave=true, corrupt=false, hadPlanner=false;
function read(){
 let raw;
 try{raw=localStorage.getItem(storageKey)}catch{canSave=false}
 if(!raw&&seed)raw=seed.textContent;
 if(raw){hadPlanner=true;try{return validated(JSON.parse(raw))}catch{corrupt=true;canSave=false}}
 return initial();
}
let state=read(), changeHook=null;
function persist(){
 try{if(corrupt)return; localStorage.setItem(storageKey,JSON.stringify(state)); canSave=true}
 catch{canSave=false}
 changeHook?.();
}
if(canSave)persist();
let page=Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'home';
let statusFilter='All',order='Due date',query='',weekMode='Week',activityFilter='Upcoming';
const hasSamples=()=>Object.keys(kinds).some(k=>state[k].some(x=>x.sample));
const classStart=c=>c.date&&c.date>termStart()?c.date:termStart();
function onDay(c,d){
 if(!d||!inTerm(d))return false;
 if(!c.repeat)return c.date===d;
 return d>=classStart(c)&&(!c.until||d<=c.until)&&c.days.includes(dow(d));
}
function hasMeetingBy(c,until){
 const first=classStart(c);
 return c.days.some(day=>shift(first,(day-dow(first)+7)%7)<=until);
}
const classesFor=d=>state.classes.filter(c=>onDay(c,d)).sort((a,b)=>a.start.localeCompare(b.start));
const isLive=(c,d)=>d===today&&c.start<=nowTime()&&c.end>nowTime();
const due=x=>x.date===today&&!x.done;
const late=x=>!x.done&&!!x.date&&(x.date<today||(x.date===today&&x.time&&x.time<nowTime()));
const score=x=>['High','Medium','Low'].indexOf(x.priority);
const byDate=(a,b)=>((a.date||'9999-12-31')+(a.time||'24:00')).localeCompare((b.date||'9999-12-31')+(b.time||'24:00'))||score(a)-score(b);
const tasks=()=>state.tasks.slice().sort((a,b)=>Number(a.done)-Number(b.done)||byDate(a,b));
const future=()=>state.activities.filter(x=>!x.done&&x.date>=today).sort(byDate);
const searchMatch=(item,q)=>[item.title,item.notes,item.place,item.code,item.cat,item.priority].join(' ').toLocaleLowerCase().includes(q.trim().toLocaleLowerCase());
const lookup=(kind,id)=>state[kind].find(x=>x.id===id);
function reminders(){
 const list=[];
 for(const kind of ['tasks','activities'])for(const item of state[kind]){
  if(!item.done&&item.date&&item.date<=shift(today,1)&&(kind==='tasks'||item.date>=today))
   list.push({kind,item,key:item.id+'_'+today+'_'+item.date+'_'+item.time,description:(kind==='tasks'?(late(item)?'Overdue · ':'Due '):'')+dayText(item.date)+(item.time?' · '+timeLabel(item.time):'')});
 }
 return list.sort((a,b)=>byDate(a.item,b.item));
}
const firstName=()=>state.profile.name.trim().split(/\s+/)[0];
const remaining=()=>state.timer.until?Math.max(0,Math.ceil((state.timer.until-Date.now())/1000)):state.timer.left;
