function applyDesign(d,theme){
 const el=document.documentElement;
 el.dataset.theme=theme;el.dataset.cover=d.cover;el.dataset.accent=d.accent;
 const [ink,pale]=accents[d.accent];
 const set=(k,v)=>el.style?.setProperty(k,v);
 set('--action',ink);set('--accent',theme==='dark'?pale:ink);set('--strong',theme==='dark'?pale:ink);
 set('--tint','color-mix(in srgb,var(--accent) '+(theme==='dark'?16:9)+'%,var(--paper))');
 set('--focus',pale);set('--wallpaper',d.cover==='My photo'&&d.wall?'url("'+d.wall+'")':'var(--campus-image)');
}
function dashboardBar(){
 return `<div class="dashBar">${button('semesters',icon('Archive',17)+'<span>'+esc(termName(state.term))+'</span>'+icon('ChevronDown',14),'termLink','Semesters and archive')}
 <div>${button('cloud',icon('Cloud',17)+'<span data-cloud-status>'+esc(cloudLabel())+'</span>','cloudBtn','Cloud sync')}
 ${button('personalize',icon('SlidersHorizontal',17)+'<span>Personalize</span>','designBtn','Personalize dashboard')}</div></div>`;
}
let draftWall='',coverJob=0;
function customize(d=state.design){
 draftWall=d.wall;
 const choices=Object.entries(accents).map(([name,pair])=>`<label title="${name}"><input class="sr" type="radio" value="${name}" name="accent" ${d.accent===name?'checked':''}><i style="background:${pair[0]}">${icon('Check',17)}</i><small>${name}</small></label>`).join('');
 const widgets=[['profile','Profile card'],['timer','Focus timer'],['activities','Activities'],['pins','Pinned materials']].map(([k,label])=>`<label class="checkRow"><input type="checkbox" name="${k}" ${d[k]?'checked':''}>${label}</label>`).join('');
 show('Personalize Folio',`<form class="form" id="designForm">
 <div class="welcome designPreview"><h1><b id="greetPreview">${esc(d.greeting)}</b>, <span>${esc(firstName())}!</span></h1></div>
 ${field('greeting','Greeting',d.greeting,'text','required maxlength="32" placeholder="Welcome back"')}
 <fieldset><legend>Accent color</legend><div class="accentSet">${choices}</div></fieldset>
 <div class="pair"><label class="field">Appearance${selectBox('appearance',['Light','Dark'],state.theme==='dark'?'Dark':'Light','Appearance')}</label>
 <label class="field">Dashboard cover${selectBox('cover',covers,d.cover,'Dashboard cover')}</label></div>
 <div id="customCover" ${d.cover==='My photo'?'':'hidden'}><label class="field">Choose a wide photo<input id="coverImage" type="file" accept="image/jpeg,image/png,image/webp"></label>
 <small>JPG, PNG or WebP. The center of the photo is used.</small></div>
 <label class="field">First on the dashboard${selectBox('first',['Schedule','Tasks'],d.first,'First on dashboard')}</label>
 <fieldset><legend>Show on dashboard</legend><div class="widgetChoices">${widgets}</div></fieldset>
 ${buttons('Save design',ib('resetDesign','RotateCcw','Reset to original design'))}</form>`);
 applyDesign(d,state.theme);
}
function designFrom(form){
 const fd=new FormData(form),get=k=>String(fd.get(k)||'').trim();
 return {theme:get('appearance')==='Dark'?'dark':'light',design:{accent:get('accent'),cover:get('cover'),wall:get('cover')==='My photo'?draftWall:'',greeting:get('greeting'),first:get('first'),profile:fd.has('profile'),timer:fd.has('timer'),activities:fd.has('activities'),pins:fd.has('pins')}};
}
function previewDesign(form){
 const {design:d,theme}=designFrom(form);
 applyDesign(d,theme);$('#greetPreview').textContent=d.greeting;$('#customCover').hidden=d.cover!=='My photo';
}
async function newWallpaper(input){
 const f=input.files?.[0];if(!f)return;
 const token=++coverJob,form=input.form,save=form.querySelector('button[type=submit]');
 if(f.size>18000000||!['image/jpeg','image/png','image/webp'].includes(f.type))return formError('Choose a JPG, PNG or WebP under 18 MB.');
 const url=URL.createObjectURL(f);
 try{
  save.disabled=true;formError('');
  const img=new Image();img.src=url;await img.decode();
  if(!form.isConnected||token!==coverJob)return;
  const canvas=document.createElement('canvas');canvas.width=1560;canvas.height=520;
  const scale=Math.max(canvas.width/img.naturalWidth,canvas.height/img.naturalHeight);
  const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#e0ebfa';ctx.fillRect(0,0,1560,520);ctx.drawImage(img,(1560-w)/2,(520-h)/2,w,h);
  let data=canvas.toDataURL('image/jpeg',.85);
  if(data.length>850000)data=canvas.toDataURL('image/jpeg',.62);
  if(data.length>850000)throw Error('Photo too large');
  draftWall=data;previewDesign(form);
 }catch{if(form.isConnected)formError('Could not load the photo. Please choose a smaller image.')}
 finally{if(token===coverJob)save.disabled=false;URL.revokeObjectURL(url)}
}
function saveDesign(form){
 const choice=designFrom(form),d=choice.design;
 if(!d.greeting)return formError('Enter a greeting.');
 if(!d.wall&&d.cover==='My photo')return formError('Choose a cover photo first.');
 saveDraft({...state,...choice},'Dashboard personalized');
}
