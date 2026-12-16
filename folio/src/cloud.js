// Sync only to a file chosen on this device, or to an owner-only Apps Script deployment.
const APPS_CODE=/*CLOUD_SCRIPT*/;
const FOLDER_LINK='https://drive.google.com/drive/folders/1FomLx72q0Om5TywB26AECod6Quvug1GT';
const hosted=typeof google!=='undefined'&&!!google.script?.run;
const canPick=typeof window.showOpenFilePicker==='function'&&typeof window.showSaveFilePicker==='function'&&!hosted;
const syncKey=storageKey+'.sync-v1';
const cloud={adapter:null,rev:'',baseline:'',edits:0,dirty:false,busy:false,error:'',latest:null,time:'',remembered:null};
let syncTimer;
function cloudLabel(){
 if(cloud.latest)return 'Resolve changes';
 if(cloud.error)return 'Sync paused';
 if(cloud.busy)return 'Syncing…';
 if(cloud.adapter)return cloud.dirty?'Changes pending':hosted?'Drive synced':'File synced';
 return cloud.remembered?'Reconnect':'Cloud sync';
}
function updateCloudLabel(){
 if(!document.body)return;
 for(const el of $$('[data-cloud-status]'))el.textContent=cloudLabel();
 if(modal.open&&modal.classList.contains('cloudPanel'))cloudPanel();
}
const emptySync=()=>({format:'folio-sync-1',data:null,rev:'empty'});
function validSync(record){
 if(!record||record.format!=='folio-sync-1'||!isID(record.rev))throw Error('Choose a Folio sync file. Other files stay unchanged.');
 if(record.rev==='empty'?record.data!==null:!record.data)throw Error('Invalid sync file. Check your backup.');
 if(record.data){validated(record.data);if(!fitsPlanner(record.data))throw Error('Sync file is too large.');}
 return record;
}
function fileAdapter(handle){
 async function get(){
  const f=await handle.getFile();
  if(!f.size)return emptySync();
  if(f.size>6500000)throw Error('This file is too large for Folio.');
  return validSync(JSON.parse(await f.text()));
 }
 return {label:handle.name,handle,async read(rev){
  const data=await get();
  return data.rev===rev?{rev,unchanged:true}:data;
 },async write(expected,json){
  const save=async()=>{
   const prior=await get();
   if(expected!==prior.rev)return {conflict:true,latest:prior};
   const rev=uid(),updated=new Date().toISOString();
   const stream=await handle.createWritable();
   try{
    await stream.write(JSON.stringify({format:'folio-sync-1',rev,updated,data:JSON.parse(json)}));
    await stream.close();
   }catch(e){try{await stream.abort()}catch{}throw e}
   const check=await get();
   return check.rev===rev?{rev,updated}:{conflict:true,latest:check};
  };
  return window.navigator?.locks?window.navigator.locks.request('folio-file-write',save):save();
 }};
}
function scriptAdapter(){
 const call=(name,...args)=>new Promise((resolve,reject)=>{
  const api=google.script.run.withSuccessHandler(resolve).withFailureHandler(reject);
  api[name](...args);
 });
 return {label:'Private Google Drive',read:rev=>call('folioRead',rev),write:(rev,json)=>call('folioWrite',rev,json)};
}
// Browser permission is separate from storing a file reference. Never serialize the handle in backups.
async function rememberFile(handle){
 if(!canPick||!window.indexedDB)return;
 const db=await new Promise((ok,fail)=>{
  const q=window.indexedDB.open('folio-handles',1);
  q.onupgradeneeded=()=>q.result.createObjectStore('file');
  q.onerror=()=>fail(q.error);q.onsuccess=()=>ok(q.result);
 });
 try{return await new Promise((ok,fail)=>{
  const tx=db.transaction('file',handle===undefined?'readonly':'readwrite'),table=tx.objectStore('file');
  const req=handle===undefined?table.get(syncKey):handle?table.put(handle,syncKey):table.delete(syncKey);
  tx.oncomplete=()=>ok(req.result);tx.onabort=()=>fail(tx.error);
 })}finally{db.close()}
}
function syncInfo(){
 try{return JSON.parse(localStorage.getItem(syncKey)||'{}')||{}}catch{return {}}
}
function stamp(json){
 let v=2166136261;
 for(let i=0;i<json.length;i++)v=Math.imul(v^json.charCodeAt(i),16777619);
 return json.length+'-'+(v>>>0);
}
function keepSyncInfo(){
 if(!cloud.adapter)return;
 try{localStorage.setItem(syncKey,JSON.stringify({label:cloud.adapter.label,rev:cloud.rev,baseline:cloud.baseline,dirty:cloud.dirty,time:cloud.time}))}catch{}
}
function scheduleSync(){
 clearTimeout(syncTimer);
 if(cloud.adapter&&!cloud.latest)syncTimer=setTimeout(()=>syncNow(),1350);
}
function noteChange(){
 cloud.edits++;
 if(!cloud.adapter)return;
 cloud.dirty=true;keepSyncInfo();updateCloudLabel();scheduleSync();
}
function acceptRemote(record){
 const next=validated(record.data);
 cloud.rev=record.rev;cloud.baseline=stamp(JSON.stringify(next));cloud.dirty=false;cloud.latest=null;cloud.error='';
 cloud.time=record.updated||new Date().toISOString();
 const hook=changeHook;changeHook=null;
 try{state=next;corrupt=false;persist()}finally{changeHook=hook}
 undoFn=null;$('#toast').classList.remove('show');closePop();resetHub();query='';selected=today;catalogMode='This week';
 keepSyncInfo();render();
}
function conflict(record){
 cloud.latest=validSync(record);
 cloud.error='';cloud.dirty=true;
 if(!modal.open)toast('Two planner copies differ. Open Cloud sync to choose.');
}
async function syncNow(force=false){
 const a=cloud.adapter;
 if(!a||cloud.busy||cloud.latest||corrupt)return;
 if(!force&&document.hidden)return;
 if(modal.open&&document.body&&!modal.classList.contains('cloudPanel')){scheduleSync();return}
 cloud.busy=true;cloud.error='';updateCloudLabel();
 let sent=false;
 try{
  const remote=await a.read(cloud.rev);
  if(a!==cloud.adapter)return;
  if(!remote.unchanged){
   validSync(remote);
   if(remote.rev==='empty'){
    if(cloud.rev&&cloud.rev!=='empty'){cloud.error='The saved sync file is now empty. Disconnect and select the correct file.';return}
    cloud.rev='empty';cloud.dirty=true;
   }else if(JSON.stringify(remote.data)===JSON.stringify(state)){
    cloud.rev=remote.rev;cloud.baseline=stamp(JSON.stringify(state));cloud.dirty=false;cloud.time=remote.updated||'';
   }else if(cloud.dirty||!cloud.rev&&(hadPlanner||cloud.edits)||modal.open&&document.body&&!modal.classList.contains('cloudPanel')){
    return conflict(remote);
   }else{acceptRemote(remote);return}
  }
  if(cloud.dirty){
   const snapshot=JSON.stringify(state),n=cloud.edits;
   if(!fitsPlanner(state))throw Error('Storage is full. Export a backup and use links for larger PDFs.');
   const result=await a.write(cloud.rev,snapshot);
   if(a!==cloud.adapter)return;
   if(result.conflict){if(result.latest.rev==='empty')throw Error('The sync file changed. Connect again.');return conflict(result.latest)}
   if(!isID(result.rev))throw Error('Could not verify the update.');
   sent=true;cloud.rev=result.rev;cloud.time=result.updated;cloud.baseline=stamp(snapshot);
   cloud.dirty=cloud.edits!==n;
  }
 }catch(e){
  if(a===cloud.adapter)cloud.error=e.name==='NotAllowedError'?'File access needs permission. Reconnect the sync file.':e.name==='SyntaxError'?'Choose a valid Folio sync file. Your planner is unchanged.':String(e.message||'Connection failed. Try again.').slice(0,215);
 }finally{
  if(a===cloud.adapter){
   cloud.busy=false;keepSyncInfo();updateCloudLabel();
   if(sent&&cloud.dirty)scheduleSync();
  }
 }
}
async function attachSync(adapter,resume=false){
 if(corrupt||cloud.busy||cloud.adapter)return;
 const prior=resume?syncInfo():{};
 const same=prior.label===adapter.label&&isID(prior.rev)&&hadPlanner;
 Object.assign(cloud,{adapter,rev:same?prior.rev:'',baseline:same?prior.baseline:'',dirty:!!(same&&(prior.dirty||stamp(JSON.stringify(state))!==prior.baseline)),time:same?prior.time:'',latest:null,error:''});
 await syncNow(true);
}
async function selectFile(mode){
 const options={types:[{description:'Folio sync file',accept:{'application/json':['.json']}}],excludeAcceptAllOption:true};
 try{
  const handle=mode==='create'?await window.showSaveFilePicker({...options,suggestedName:'Folio-Sync.json'}):mode==='resume'?cloud.remembered:(await window.showOpenFilePicker({...options,multiple:false}))[0];
  if(!handle)return;
  if(await handle.requestPermission({mode:'readwrite'})!=='granted')throw Error('Allow read and write access to the selected sync file.');
  const f=await handle.getFile();
  if(mode==='create'&&f.size)throw Error('Pick a new filename or choose Connect existing file. No data was written.');
  if(mode!=='create'&&!f.size)throw Error('This file is empty. Choose an existing Folio sync file.');
  const a=fileAdapter(handle);
  await a.read('');
  if(cloud.adapter)return;
  cloud.remembered=handle;rememberFile(handle).catch(()=>{});
  await attachSync(a,mode==='resume');
 }catch(e){if(e.name!=='AbortError'){cloud.error=e.name==='SyntaxError'?'Choose a Folio sync file, not a backup.':String(e.message||'Could not open this file.').slice(0,200);updateCloudLabel()}}
}
function disconnect(){
 if(cloud.busy)return;
 clearTimeout(syncTimer);
 Object.assign(cloud,{adapter:null,dirty:false,rev:'',baseline:'',time:'',remembered:null,error:'',latest:null});
 try{localStorage.removeItem(syncKey)}catch{}
 rememberFile(null).catch(()=>{});hide();updateCloudLabel();toast('Disconnected. Your saved files are unchanged.');
}
async function startCloud(){
 changeHook=noteChange;
 if(corrupt)return;
 if(hosted)await attachSync(scriptAdapter(),true);
 else if(canPick){
  try{
   const handle=await rememberFile();
   if(handle&&!cloud.adapter){
    cloud.remembered=handle;updateCloudLabel();
    if(await handle.queryPermission({mode:'readwrite'})==='granted'&&!cloud.adapter)await attachSync(fileAdapter(handle),true);
   }
  }catch{}
 }
 const refresh=()=>{if(!document.hidden&&cloud.adapter&&!cloud.latest&&!cloud.busy)syncNow()};
 window.addEventListener('focus',refresh);
 document.addEventListener('visibilitychange',refresh);
 setInterval(refresh,45000);
}
const cloudChoice=(a,i,t,n,v)=>button(a,icon(i,21)+`<span><b>${esc(t)}</b><small>${esc(n)}</small></span>`,'choice','',v);
function cloudPanel(){
 const a=cloud.adapter,r=cloud.latest;
 let body='';
 if(corrupt)body='<p>Restore a valid backup before connecting sync.</p>'+button('backup','Backup & restore','secondary');
 else if(r){
  const info=x=>termName(x.term)+' · '+termCounts(x)+' · '+count(x.archives.length,'archive');
  body=`<p>Two different planners were found. Sync is paused. Back up both copies before choosing which one to keep.</p>
  ${cloudChoice('chooseRemote','CloudDownload','Use the synced copy',info(r.data))}
  ${cloudChoice('chooseLocal','Upload','Keep this device’s copy',info(state))}
  <div class="termActions">${button('export','Save device backup','link')}${button('saveRemote','Save synced backup','link')}</div>`;
 }else if(a){
  const when=new Date(cloud.time||0);
  body=`<div class="syncState">${icon(cloud.error?'CircleAlert':'Cloud',23)}<span><b>${esc(a.label)}</b><small>${cloudLabel()}${cloud.time&&Number.isFinite(+when)?' · '+esc(when.toLocaleString()):''}</small></span></div>
  <p>Changes sync after you edit and while Folio is open. ${hosted?'Use this same private web app URL on your other devices.':'Your cloud provider transfers the file between computers. Wait for it to finish before editing elsewhere.'}</p>
  ${cloud.busy?'':button('syncNow',icon('RefreshCw',17)+'Sync now','primary')}`;
 }else if(hosted)body=button('googleStart','Connect Google Drive','primary');
 else{
  body=`<p>Keep your calendar, reviewers, photos and archives together. Choose one private sync location.</p>
  ${canPick?`${cloud.remembered?cloudChoice('selectFile','RefreshCw','Reconnect '+cloud.remembered.name,'Allow access to the saved file.','resume'):''}
  ${cloudChoice('selectFile','Cloud','Create sync file','Save a new Folio-Sync.json inside a private folder in iCloud Drive or another synced drive.','create')}
  ${cloudChoice('selectFile','FolderOpen','Connect existing file','Choose the same synced JSON file on a second computer.','open')}`:'<p>For file sync, open this HTML file in desktop Chrome or Edge. For phones, use the private web app below.</p>'}
  ${cloudChoice('googleSetup','Globe','Private Google web app','Use Folio on your phone and computer with one Google account. Requires available Drive space and one-time setup.')}
  <small>Folio files include personal data. Keep the folder private. Document links still require access from their original provider.</small>`;
 }
 const detail=cloud.error?`<p class="syncError" role="alert">${esc(cloud.error)}</p>`:'';
 show('Cloud sync',`<div class="backup">${detail}${body}<div class="termActions">${button('backup','Backup & restore','link')}${!hosted&&!cloud.busy&&(a||cloud.remembered)?button('disconnect','Disconnect','link'):''}</div></div>`,'cloudPanel');
}
function googleSetup(){
 show('Private Google web app',`<div class="backup setupBox">
 <p>Use your own Google account. Keep this folder and deployment private. You need free space on Google Drive.</p>
 <ol><li>Export a backup if you already use Folio. ${button('export','Save backup','link')}</li>
 <li>Upload <b>Folio-Student-Portal.html</b> to ${outLink(FOLDER_LINK,'Folio Student Portal')}. Keep that exact filename and only one copy in the folder.</li>
 <li>Copy the code below, open ${outLink('https://script.google.com/home/projects/create','a new Apps Script project')} and replace the contents of <b>Code.gs</b>. Save the project.</li>
 <li>Choose <b>Deploy → New deployment → Web app</b>. Set <b>Execute as</b> to <b>Me</b> and <b>Who has access</b> to <b>Only myself</b>. Deploy and review Google’s Drive permissions. If private access is unavailable, stop here.</li>
 <li>Open the web app URL on both devices with that account. On the first device, restore your backup once through <b>Backup & restore</b>. Use that URL for future edits.</li></ol>
 <small>The app creates Folio-Sync.json in the same folder. The standalone file and the web app have separate browser storage.</small>
 <textarea id="cloudCode" spellcheck="false" readonly aria-label="Google Apps Script">${esc(APPS_CODE)}</textarea>
 <div class="termActions">${button('cloud','Back','secondary')}${button('copyCode',icon('ClipboardList',17)+'Copy script','primary')}</div>${errorNode}</div>`,'reading');
}
async function copyScript(){
 const field=$('#cloudCode');
 try{await navigator.clipboard.writeText(APPS_CODE);const b=$('[data-act="copyCode"]');if(b)b.textContent='Copied'}
 catch{field.focus();field.select();formError('Code selected. Use Copy, then paste it into Code.gs.')}
}
function cloudAction(a,v){
 switch(a){
 case 'cloud':cloudPanel();break;
 case 'googleSetup':googleSetup();break;
 case 'copyCode':copyScript();break;
 case 'selectFile':selectFile(v);break;
 case 'googleStart':attachSync(scriptAdapter(),true);break;
 case 'syncNow':syncNow(true);break;
 case 'disconnect':if(cloud.dirty||cloud.latest)confirmBox('Disconnect sync?','Changes on this device will stay here. The other copy will remain separate.','Disconnect','detachFile');else disconnect();break;
 case 'detachFile':disconnect();break;
 case 'chooseLocal':confirmBox('Replace synced copy?','This device’s planner will replace the synced version on your other devices.','Keep device copy','keepLocal');break;
 case 'chooseRemote':confirmBox('Replace this planner?','The synced version will replace all planner data on this device.','Use synced copy','keepRemote');break;
 case 'saveRemote':if(cloud.latest)downloadFile(new Blob([JSON.stringify(cloud.latest.data)],{type:'application/json'}),'Folio-synced-'+today+'.json');break;
 case 'keepLocal':if(cloud.latest){cloud.rev=cloud.latest.rev;cloud.latest=null;cloud.dirty=true;cloudPanel();syncNow(true)}break;
 case 'keepRemote':if(cloud.latest){hide();acceptRemote(cloud.latest);toast('Synced copy loaded');syncNow(true)}break;
 }
}
