// Add new features to existing planners in place. No changes to the original storage key.
const accents={Ocean:['#235ced','#8db7ff'],Iris:['#6d42d8','#bcabff'],Forest:['#067967','#80dfc5'],Rose:['#bf325e','#ff9bb8'],Amber:['#aa4d0c','#ffc38e'],Slate:['#384865','#bdd0ee']};
const covers=['Campus','Sunset','Botanical','Blueprint','My photo'];
const materialKinds=['Reviewer','Notes','Module','Past exam','Reference','Other'];
const periods=['General','Prelims','Midterms','Finals'];
const defaultDesign=()=>({accent:'Ocean',cover:'Campus',wall:'',greeting:'Welcome back',first:'Schedule',activities:true,profile:true,timer:true,pins:true});
const codeKey=v=>String(v||'').replace(/\s/g,'').toUpperCase();
const isID=id=>str(id,50)&&/^[\w-]+$/.test(id);
const realText=(v,len)=>str(v,len)&&!!v.trim();
const isLink=v=>{try{return str(v,2000)&&(!v||(/^https:\/\//i.test(v)&&!/[\\\s<>]/.test(v)&&!!v.slice(8).split(/[/?#]/)[0]&&!v.slice(8).split('/')[0].includes('@')&&(typeof URL==='undefined'||!!new URL(v).hostname)))}catch{return false}};
const termName=t=>t.name+' · '+t.year;
function courseFor(bucket,code){return bucket.subjects.find(s=>codeKey(s.code)===codeKey(code))}
function enroll(bucket,x){
 if(!codeKey(x.code)||courseFor(bucket,x.code))return;
 bucket.subjects.push({id:uid(),code:x.code.trim(),title:x.title,color:x.color,teacher:'',note:''});
}
function extendState(s){
 if(!s.term){
  s.term={id:uid(),name:'1st Semester',year:'2026–2027',start:SCHOOL_START,end:''};
  s.archives=[];s.subjects=[];s.materials=[];
  for(const c of s.classes)enroll(s,c);
  const chem={code:'CHEM 101',title:'Chemistry for Engineers',color:'violet'};
  enroll(s,chem);
  const subject=courseFor(s,chem.code).id;
  for(const [title,period,file] of [
   ['Chemistry for Engineers · Midterm reviewer','Midterms','libfile_89eada1ec2a48191ba0e7778a6add838'],
   ['Polymers · Final exam reviewer','Finals','libfile_fde3_f-a8ba7fa27bf481919735990aaa4fc8e8_abe47375375c81919876f4e0519ec8b0'],
   ['Nuclear chemistry · Midterm reviewer','Midterms','libfile_faa75f42dd68819198fbccb3940ef73e']
  ])s.materials.push({id:uid(),subject,title,period,kind:'Reviewer',link:'https://chatgpt.com/library?file_id='+file+'&account_id=personal',text:'',pin:period==='Finals',file:'',filename:''});
 }
 s.design??=defaultDesign();
 return s;
}
function validBucket(b){
 const t=b.term;
 if(!t||!isID(t.id)||!realText(t.name,45)||!realText(t.year,25)||!validDate(t.start)||t.start<SCHOOL_START||!validDate(t.end)||t.end&&t.end<t.start||!Array.isArray(b.subjects)||!Array.isArray(b.materials))throw Error('Invalid term');
 const courses=new Set(),codes=new Set(),docs=new Set();
 for(const c of b.subjects){
  if(!isID(c.id)||courses.has(c.id)||!realText(c.title,160)||!realText(c.code,40)||codes.has(codeKey(c.code))||!colors.includes(c.color)||!str(c.note,4000)||!str(c.teacher,150))throw Error('Invalid subject');
  courses.add(c.id);codes.add(codeKey(c.code));
 }
 for(const m of b.materials){
  if(!isID(m.id)||docs.has(m.id)||!courses.has(m.subject)||!realText(m.title,160)||!materialKinds.includes(m.kind)||!periods.includes(m.period)||!isLink(m.link)||!str(m.text,60000)||typeof m.pin!=='boolean'||!str(m.filename,255)||!str(m.file,2100000)||(m.file&&(!/^JVBER[a-z0-9+/=]+$/i.test(m.file)||!/\.pdf$/i.test(m.filename))))throw Error('Invalid material');
  docs.add(m.id);
 }
}
function validPlanner(s){
 extendState(s);
 const d=s.design;
 if(!Object.hasOwn(accents,d.accent)||!covers.includes(d.cover)||!str(d.wall,850000)||d.wall&&!/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(d.wall)||!str(d.greeting,32)||!['Schedule','Tasks'].includes(d.first)||['profile','timer','activities','pins'].some(k=>typeof d[k]!=='boolean')||!Array.isArray(s.archives))throw Error('Invalid layout');
 validBucket(s);
 let start=s.term.start;
 const terms=new Set([s.term.id]);
 for(const b of s.archives){
  validBucket(b);validItems(b);
  if(!b.term.end||b.term.end>=start||terms.has(b.term.id)||!str(b.section,350)||!str(b.level,350))throw Error('Invalid semester archive');
  terms.add(b.term.id);start=b.term.start;
 }
 return s;
}
function fitsPlanner(s){
 const json=JSON.stringify(s);
 return json.length<4500000&&(typeof Blob==='undefined'||new Blob([json]).size<5700000);
}
function saveDraft(next,message,onSuccess){
 try{
  validated(next);
  if(!fitsPlanner(next))return formError('This planner is full. Use a link for a large PDF or a smaller cover image.');
  if(canSave&&!corrupt)localStorage.setItem(storageKey,JSON.stringify(next));
  else if(!cloud.adapter)return formError('This browser cannot save changes. Allow website storage or connect a sync file.');
 }catch(e){return formError(e.name==='QuotaExceededError'?'Storage is full. Try using a link instead of a file.':'Could not save. Check your inputs and available storage.')}
 state=next;if(onSuccess)onSuccess();hide();update(message);
}
const termStart=()=>state.term.start;
const inTerm=d=>d>=termStart()&&(!state.term.end||d<=state.term.end);
