// Motion is layered over the ordinary planner. It never delays reading or writing data.
const reduceQuery=typeof window.matchMedia==='function'?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
const motionOK=()=>state.motion!==false&&!reduceQuery?.matches;
const easeOut='cubic-bezier(.18,.78,.21,1)';
let introNode=null,introEnd=0,introLeaving=false;
function tween(el,frames,options={}){
 if(!motionOK()||!el?.animate)return null;
 return el.animate(frames,{duration:350,easing:easeOut,fill:'backwards',...options});
}
function sparkle(cls){
 return `<svg class="glint ${cls}" viewBox="0 0 36 36" fill="currentColor" aria-hidden="true"><path d="M18 0C20.5 14 22 15.5 36 18C22 20.5 20.5 22 18 36C15.5 22 14 20.5 0 18C14 15.5 15.5 14 18 0Z"/></svg>`;
}
function paperFlight(type){
 const path=type==='opening'
  ?'M -36 217 C 142 250 346 117 263 58 C 205 16 152 124 270 137 C 389 148 432 6 609 67 S 842 217 1034 24'
  :'M -65 209 C 100 211 367 144 319 70 C 274 1 152 154 340 167 C 561 185 680 27 839 67 S 981 81 1080 2';
 return `<svg class="flyPath ${type}" aria-hidden="true" viewBox="0 0 1000 260" fill="none">
 <defs><mask id="trail-${type}" maskUnits="userSpaceOnUse" x="-90" y="-80" width="1200" height="450">
 <path class="trailReveal" d="${path}" stroke="white" stroke-width="10" stroke-linecap="round" fill="none"/></mask></defs>
 <path mask="url(#trail-${type})" class="flightLine" d="${path}" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="7 11"/>
 <g class="aircraft"><path d="M-34-26 42 0-32 26-18 1Z" fill="#fafcff"/>
 <path d="M-18 1 42 0-34-26Z" fill="#90c5ff"/><path d="M-18 1-29 13 42 0Z" fill="#2354c8"/>
 <path d="M-29 13-32 26 42 0Z" fill="#5e9aff"/>
 <path d="M-34-26 42 0-32 26-29 13-18 1Z" stroke="#245fdb" stroke-width="2" stroke-linejoin="round"/></g></svg>`;
}
function heroFlyer(){return `<div class="skyDetail" aria-hidden="true">${paperFlight('banner')}</div>`}
function fly(svg,duration,delay){
 if(!svg||!motionOK()||!svg.animate)return;
 const path=svg.querySelector('.flightLine'),plane=svg.querySelector('.aircraft');
 if(!path?.getTotalLength)return;
 const length=path.getTotalLength(),frames=[];
 for(let n=0;n<=144;n++){
  const t=n/144,s=t*length;
  const p=path.getPointAtLength(s),prev=path.getPointAtLength(Math.max(s-1,0)),next=path.getPointAtLength(Math.min(s+1,length));
  const angle=Math.atan2(next.y-prev.y,next.x-prev.x)*180/Math.PI;
  const scale=.82+.16*Math.sin(Math.PI*t*2);
  frames.push({transform:`translate(${p.x}px,${p.y}px) rotate(${angle}deg) scale(${scale})`,opacity:Math.min(1,t*10,(1-t)*8)});

 }
 tween(plane,frames,{duration,delay,easing:'linear'});
 // A second path acts as a moving reveal so the dotted trail follows even around the loop.
 const mask=svg.querySelector('.trailReveal');
 mask.style.strokeDasharray=length+' '+length;
 tween(mask,[{strokeDashoffset:String(length)},{strokeDashoffset:'0'}],{duration,delay,easing:'linear'});
 tween(path,[{opacity:0,offset:0},{opacity:.63,offset:.12},{opacity:.55,offset:.74},{opacity:0,offset:1}],{duration,delay,easing:'linear'});
}
function introMarkup(){
 return `<div class="openingSky" aria-hidden="true"><div class="openingCampus"></div><div class="openingHaze"></div></div>
 <div class="introCenter"><div class="brandStage" aria-hidden="true">
 ${paperFlight('opening')}
 <div class="openBook">/*BOOK*/<i class="loosePage firstPage"></i><i class="loosePage nextPage"></i>
 ${sparkle('halfStar')}${sparkle('goldStar')}${sparkle('blueStar')}</div>
 <div class="brandLetters">${Array.from('Folio',(c,i)=>`<span style="--i:${i}">${c}</span>`).join('')}</div></div>
 <p class="welcomeName">Welcome back, ${esc(firstName())}.</p></div>
 <button type="button" class="skipIntro" data-act="skipIntro" autofocus>Skip intro${icon('ChevronRight',16)}</button>`;
}
function playIntro(replay=false){
 if(introNode||!document.body)return;
 if(!motionOK()||(!replay&&!state.intro)){if(!replay)enterPage();return}
 const el=document.createElement('dialog');el.id='opening';el.setAttribute('aria-label','Folio introduction');
 el.innerHTML=introMarkup();introNode=el;introLeaving=false;
 el.addEventListener('cancel',e=>{e.preventDefault();finishIntro()});
 el.addEventListener('click',e=>{e.stopPropagation();finishIntro()});
 document.body.append(el);
 // The fallback still dismisses the screen if a browser lacks an animation feature.
 introEnd=setTimeout(finishIntro,3100);
 if(typeof el.showModal==='function')el.showModal();else el.setAttribute('open','');
 fly(el.querySelector('.flyPath'),1750,110);
 clearTimeout(introEnd);
 introEnd=setTimeout(leaveIntro,2080);
}
function leaveIntro(){
 const el=introNode;
 if(!el||introLeaving)return;
 if(!motionOK()||!el.animate)return finishIntro();
 introLeaving=true;
 introEnd=setTimeout(finishIntro,480);
 const book=el.querySelector('.openBook'),dest=$('.logo img');
 if(book&&dest){
  const a=book.getBoundingClientRect(),b=dest.getBoundingClientRect();
  const dx=b.left+b.width/2-a.left-a.width/2,dy=b.top+b.height/2-a.top-a.height/2;
  if(b.top>=0&&b.width>0&&a.width>0){
   tween(book,[{transform:'translate(0,0) scale(1)'},{transform:`translate(${dx}px,${dy}px) scale(${b.width/a.width})`}],{duration:440,fill:'forwards',easing:'cubic-bezier(.64,0,.25,1)'});
  }else tween(book,[{opacity:1},{opacity:0}],{duration:270,fill:'forwards'});
 }
 for(const node of el.querySelectorAll('.openingSky,.welcomeName,.brandLetters,.skipIntro')){
  tween(node,[{opacity:1},{opacity:0}],{duration:node.classList.contains('openingSky')?385:185,fill:'forwards'});
 }
 enterPage();
}
function finishIntro(){
 if(!introNode)return;
 const el=introNode,entered=introLeaving;introNode=null;introLeaving=false;
 clearTimeout(introEnd);
 if(el.open&&el.close)el.close();
 el.remove();
 if(!entered)enterPage();
}
function motionPrefs(){
 const row=(id,label,desc,yes)=>`<label class="motionChoice"><span><b>${label}</b><small>${desc}</small></span>
 <input id="${id}" role="switch" type="checkbox" ${yes?'checked':''}></label>`;
 show('Intro & motion',`<div class="motionOptions">
 ${row('allowIntro','Play intro on startup','Show the opening scene when you open Folio.',state.intro)}
 ${row('allowMotion','Animations','Animate the intro, page changes, and task completions.',state.motion)}
 <p id="motionHint" class="hint" ${motionOK()?'hidden':''}>${reduceQuery?.matches?'Your device is set to reduce motion. Folio will skip animations.':'Turn on animations to see the intro.'}</p>
 ${button('playIntro',icon('Play',17)+'Replay intro','primary','','',motionOK()?'':'disabled')}</div>`);
}
function setPreference(t){
 state[t.id==='allowIntro'?'intro':'motion']=t.checked;persist();render();
 $('#motionHint').hidden=motionOK();$('#modal [data-act="playIntro"]').disabled=!motionOK();
}
if(reduceQuery?.addEventListener)reduceQuery.addEventListener('change',()=>{
 if(!motionOK())finishIntro();
 render();if($('#allowIntro'))motionPrefs();
});
function enterPage(){
 if(!motionOK()||!document.body)return;
 const list=page==='home'?['.welcome','.myclasses','.mytasks','.profile','.timer','.upcoming']:['.pageHead','.monthPanel,.fullSchedule,.collection','.dailyPlan,.catalog'];
 list.forEach((s,i)=>{
  const node=$(s);
  tween(node,[{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'translateY(0)'}],{duration:455,delay:55*i});
 });
 tween($('.navitem.active .ico'),[{transform:'scale(.76) rotate(-12deg)'},{transform:'scale(1.11) rotate(3deg)',offset:.54},{transform:'scale(1)'}],{duration:400});
 if(page==='home'){
  fly($('.flyPath.banner'),2100,400);
  tween($('.welcome h1 span'),[{opacity:0,filter:'blur(4px)'},{opacity:1,filter:'blur(0px)'}],{delay:115,duration:440});
 }
}
function riseList(selector,dir=1){
 if(!motionOK()||!document.body)return;
 $$(selector).slice(0,9).forEach((node,i)=>tween(node,[{opacity:.13,transform:`translate(${dir*8}px,5px)`},{opacity:1,transform:'translate(0,0)'}],{duration:275,delay:Math.min(i,6)*28}));
}
function turnWeek(direction,keepStrip=false){
 if(!keepStrip)tween($('.weekstrip'),[{transform:`translateX(${direction*15}px)`,opacity:.3},{transform:'translateX(0)',opacity:1}]);
 riseList('.agenda .lesson,.calendarGrid .col',direction);
}
function enterMonth(direction){
 tween($('.monthBody'),[
 {opacity:.2,transform:`perspective(1500px) rotateY(${direction*-7}deg) translateX(${direction*24}px)`,transformOrigin:direction>0?'0 50%':'100% 50%'},
 {opacity:1,transform:'perspective(1500px) rotateY(0) translateX(0)',transformOrigin:direction>0?'0 50%':'100% 50%'}
 ],{duration:340});
 enterDay(direction);
}
function enterDay(direction){
 tween($('.dateCell.chosen .dateNumber'),[{transform:'scale(.7)'},{transform:'scale(1.14)',offset:.5},{transform:'scale(1)'}],{duration:300});
 riseList('.entryList .calEntry,.entryList .blank',direction);
}
function measureList(button){
 if(!motionOK()||!button?.getBoundingClientRect)return;
 const rect=button.getBoundingClientRect(),rows=new Map();
 for(const el of $$('[data-act="toggle"]')){
  const row=el.closest('.task,.eventWrap,.calEntry');
  if(row)rows.set(el.dataset.value,row.getBoundingClientRect().top);
 }
 return {left:rect.x+rect.width/2,top:rect.y+rect.height/2,rows,value:button.dataset.value,bar:$('.progress progress')?.value,focused:document.activeElement===button};
}
function celebrate(x,y,allDone){
 const frame=document.createElement('div');frame.className='celebration';frame.setAttribute('aria-hidden','true');
 frame.style.left=x+'px';frame.style.top=y+'px';frame.innerHTML=`<i>${icon('Check',17)}</i>`;document.body.append(frame);
 const burst=allDone?22:10;
 for(let i=0;i<burst;i++){
  const part=document.createElement('b');
  const a=i*2*Math.PI/burst-.15,d=(allDone?105:39)*(.7+.3*Math.sin(i*2.31));
  part.style.background=['#3168fa','#2ac59c','#fdae2b','#976bff'][i%4];
  frame.append(part);const dx=Math.cos(a)*d,dy=Math.sin(a)*d;
  tween(part,[{transform:'translate(0,0) scale(.3)',opacity:0},
    {transform:`translate(${dx*.76}px,${dy*.76-4}px) scale(1) rotate(${i*21}deg)`,opacity:1,offset:.38},
    {transform:`translate(${dx}px,${dy+11}px) scale(.34) rotate(${i*47}deg)`,opacity:0}],{duration:allDone?720:490,delay:i%3*16,fill:'both'});
 }
 tween(frame.querySelector('i'),[{transform:'scale(.2)',opacity:0},{transform:'scale(1.16)',opacity:1,offset:.25},{transform:'scale(1)',opacity:1,offset:.56},{transform:'scale(.72)',opacity:0}],{duration:540,fill:'forwards'});
 setTimeout(()=>frame.remove(),850);
}
function finishCheck(before,done,kind){
 if(!before||!motionOK())return;
 for(const el of $$('[data-act="toggle"]')){
  const row=el.closest('.task,.eventWrap,.calEntry'),old=before.rows.get(el.dataset.value);
  if(!row||old==null)continue;
  const delta=Math.max(-215,Math.min(215,old-row.getBoundingClientRect().top));
  if(before.value===el.dataset.value){
   if(before.focused)el.focus({preventScroll:true});
   tween(row,[{opacity:.13,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{delay:95,duration:300});
  }else if(delta)tween(row,[{transform:`translateY(${delta}px)`},{transform:'translateY(0)'}],{duration:325,delay:85});
 }
 const bar=$('.progress progress');
 if(bar&&before.bar!=null&&bar.value!==before.bar){
  const to=bar.value,from=before.bar,start=performance.now();bar.value=from;
  const tick=now=>{if(!bar.isConnected)return;const p=Math.min(1,(now-start)/400);bar.value=from+(to-from)*(1-Math.pow(1-p,3));if(p<1)requestAnimationFrame(tick)};
  requestAnimationFrame(tick);
 }
 if(done)celebrate(before.left,before.top,kind==='tasks'&&state.tasks.every(t=>t.done));
}
function renderKeepingFocus(){
 const a=document.activeElement,act=a?.dataset?.act,v=a?.dataset?.value;render();
 if(act)$$('[data-act]').find(b=>b.dataset.act===act&&b.dataset.value===v)?.focus({preventScroll:true});
}
