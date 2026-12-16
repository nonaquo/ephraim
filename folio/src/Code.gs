// Folio • private Google Drive web app
// Deploy as yourself, with access limited to Only myself.
const FOLIO_FOLDER='1FomLx72q0Om5TywB26AECod6Quvug1GT';
function owner_(){
  const me=Session.getEffectiveUser().getEmail();
  if(!me||Session.getActiveUser().getEmail()!==me)throw Error('Sign in as the owner of this private portal.');
}
function folioFile_(name){
  const folder=DriveApp.getFolderById(FOLIO_FOLDER);
  const iter=folder.getFilesByName(name);
  if(!iter.hasNext()){
    if(name==='Folio-Sync.json')return folder.createFile(name,JSON.stringify({format:'folio-sync-1',rev:'empty',data:null}),'application/json');
    throw Error('Upload Folio-Student-Portal.html to the private Folio Student Portal folder first.');
  }
  const f=iter.next();
  if(iter.hasNext())throw Error('Use only one file named '+name+' in the Folio folder.');
  return f;
}
function doGet(){
  owner_();
  const html=folioFile_('Folio-Student-Portal.html').getBlob().getDataAsString('UTF-8');
  return HtmlService.createHtmlOutput(html).setTitle('Folio · Student Portal').addMetaTag('viewport','width=device-width, initial-scale=1, viewport-fit=cover');
}
function sync_(expected,json){
  owner_();
  const lock=LockService.getScriptLock();
  lock.waitLock(12000);
  try{
    const file=folioFile_('Folio-Sync.json');
    const current=JSON.parse(file.getBlob().getDataAsString('UTF-8'));
    if(current.format!=='folio-sync-1'||!current.rev||!(current.rev==='empty'?current.data===null:current.data&&current.data.version===1))throw Error('Check your Folio-Sync.json file.');
    if(json===undefined)return expected===current.rev?{unchanged:true,rev:current.rev}:current;
    if(expected!==current.rev)return {conflict:true,latest:current};
    const data=JSON.parse(json);
    if(data.version!==1||!data.term||!Array.isArray(data.archives)||!Array.isArray(data.materials))throw Error('Invalid planner');
    const rev=Utilities.getUuid(),updated=new Date().toISOString();
    file.setContent(JSON.stringify({format:'folio-sync-1',rev,updated,data}));
    return {rev,updated};
  }finally{lock.releaseLock()}
}
function folioRead(expected){return sync_(expected)}
function folioWrite(expected,json){return sync_(expected,json)}
