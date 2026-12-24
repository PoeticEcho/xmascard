(()=>{
'use strict';
const $=id=>document.getElementById(id), body=document.body;
const movie=$('movie'),letter=$('letter'),stage=$('stage'),menu=$('menu'),logo=$('logo');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=t=>t*t*(3-2*t);
const phase=(v,a,b)=>smooth(clamp((v-a)/(b-a)));
let state='closed', position=0,recipient='Leo',objectURL='',playing=false,started=false;
let timer,finishTimer,sleepTimer,demoTime=0,previous=0,scene=-1,request=0;
function alertUser(message){
 $('notice').textContent=message;$('notice').hidden=false;
 clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,4200);
}
function setState(value){state=value;body.dataset.state=value}
function icon(id,symbol,label){
 $(id).querySelector('use').setAttribute('href','#'+symbol);
 $(id).setAttribute('aria-label',label);
}
function nameChange(){
 recipient=$('name').value.trim()||'Leo';
 $('person').textContent=recipient;
 $('address').setAttribute('aria-label',recipient+'에게 온 산타의 편지 열기');
 const to=$('to');
 to.style.fontSize=/[\uac00-\ud7af]/.test(recipient)?'10cqw':'14cqw';
 const ratio=Math.min(1,stage.offsetWidth*.76/Math.max(1,to.offsetWidth));
 to.style.fontSize=(parseFloat(to.style.fontSize)*ratio)+'cqw';
 showScene(true);
}
// 사이트 경로마다 안내 확인 여부만 기억한다. 개인 정보는 저장하지 않는다.
const hint=$('parentHint');
const hintPath=location.pathname.replace(/\/index\.html$/, '/');
const hintKey='north-pole:parent-hint:v1:'+hintPath;
let hintTimer;
function hasSeenHint(){
 try {return localStorage.getItem(hintKey)==='1'}
 catch {return false}
}
function hideHint(remember=true){
 clearTimeout(hintTimer);
 hint.hidden=true;
 body.classList.remove('hint-visible');
 if(remember){
  try {localStorage.setItem(hintKey,'1')} catch { /* 저장소가 차단돼도 카드는 작동한다. */ }
 }
}
function showHint(manual=false){
 if(!menu.hidden||state!=='closed')return;
 if(!manual&&(location.hash==='#card'||hasSeenHint()))return;
 hint.hidden=false;
 body.classList.add('hint-visible');
 if(manual)$('hintSetup').focus({preventScroll:true});
}
function dismissHint(){
 hideHint();
 logo.focus({preventScroll:true});
}
$('hintClose').onclick=dismissHint;
$('hintSkip').onclick=()=>{hideHint();$('open').focus({preventScroll:true})};
$('hintSetup').onclick=()=>setMenu(true);
$('hintAgain').onclick=()=>{setMenu(false);showHint(true)};
window.addEventListener('hashchange',()=>{
 if(location.hash==='#card')hideHint(false);
});
if(location.hash!=='#card'&&!hasSeenHint()){
 hintTimer=setTimeout(()=>showHint(),reduce.matches?0:1850);
}

function setMenu(on){
 if(on && (state==='closing'||state==='opening'))return;
 if(on)hideHint(location.hash!=='#card'||!hint.hidden);
 menu.hidden=$('scrim').hidden=!on;
 logo.setAttribute('aria-expanded',String(on));
 $('hintAgain').hidden=state!=='closed';
 stage.inert=on||state!=='closed';letter.inert=on||state!=='open';
 if(on){
  if(playing)pause();
  if(matchMedia('(pointer:coarse)').matches)$('done').focus({preventScroll:true});
  else{$('name').focus({preventScroll:true});$('name').select()}
 }
 else{$('name').value=recipient;logo.focus({preventScroll:true})}
}
logo.onclick=()=>setMenu(menu.hidden);
for(const id of ['done','apply','scrim'])$(id).onclick=()=>setMenu(false);
$('name').oninput=nameChange;
document.addEventListener('keydown',e=>{
 if(!hint.hidden&&e.key==='Escape'){
  e.preventDefault();dismissHint();return;
 }
 if(!menu.hidden){
  if(e.key==='Escape'||(e.key==='Enter'&&e.target===$('name')&&!e.isComposing)){e.preventDefault();setMenu(false)}
  if(e.key==='Tab'){
   const els=Array.from(menu.querySelectorAll('button:enabled:not([hidden]),input:not([hidden])'));
   if(e.shiftKey&&e.target===els[0]){e.preventDefault();els.at(-1).focus()}
   else if(!e.shiftKey&&e.target===els.at(-1)){e.preventDefault();els[0].focus()}
  }
 }else if(e.key==='Escape'&&!isWide()&&['open','opening'].includes(state))closeLetter();
 else if(e.code==='Space'&&state==='open'&&started&&e.target===body){e.preventDefault();toggle()}
});
// 파일 객체는 현재 문서 수명 동안만 참조한다. 전송하거나 저장하지 않는다.
function clearVideo(){
 clearTimeout(finishTimer);pause();started=false;request++;
 movie.removeAttribute('src');movie.load();
 if(objectURL)URL.revokeObjectURL(objectURL);
 objectURL='';movie.hidden=true;$('santa').hidden=false;
 $('fileName').textContent='기본 · 산타의 크리스마스 인사';
 $('reset').disabled=true;$('file').value='';ready();
}
function useFile(file){
 if(!file)return;
 if(!file.type.startsWith('video/')&&!/\.(mp4|m4v|webm|mov|ogv)$/i.test(file.name)){
  alertUser('영상 파일을 선택해 주세요.');return
 }
 clearVideo();
 objectURL=URL.createObjectURL(file);
 movie.src=objectURL;movie.hidden=true;$('santa').hidden=false;
 $('reset').disabled=false;$('fileName').textContent=file.name;
 $('mute').hidden=false;movie.load();
}
movie.onerror=()=>{
 if(!objectURL||!movie.error)return;
 if(isWide())exitWide();
 clearVideo();alertUser('재생할 수 없는 영상이에요. 다른 MP4 또는 WebM 파일을 선택해 주세요.');
};
$('choose').onclick=()=>$('file').click();
$('file').onchange=e=>{const file=e.target.files[0];e.target.value='';useFile(file)};
$('reset').onclick=()=>{clearVideo();$('choose').focus()};
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',e=>{e.preventDefault();if(!menu.hidden&&e.dataTransfer?.files?.length)useFile(e.dataTransfer.files[0])});
window.addEventListener('pagehide',e=>{if(!e.persisted&&objectURL)URL.revokeObjectURL(objectURL)});
// 표준 전체화면, WebKit 전체화면 및 지원되지 않는 브라우저의 화면 채우기
let fit=false;
const currentFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
const isWide=()=>!!(currentFull()||fit||movie.webkitDisplayingFullscreen);
function syncWide(){
 const wide=isWide(),symbol=wide?'shrink':'expand',text=wide?'전체화면 종료':'전체화면';
 body.classList.toggle('wide',wide);$('full').querySelector('span').textContent=text;
 icon('screen',symbol,text);icon('full',symbol,text);
 if(!wide)body.classList.remove('quiet');
 if(state==='open')wake();
}
async function exitWide(){
 fit=false;
 try{
  if(movie.webkitDisplayingFullscreen)movie.webkitExitFullscreen();
  if(currentFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
 }catch(e){if(currentFull())alertUser('Esc 키로 전체화면을 종료해 주세요.')}
 finally{syncWide()}
}
async function toggleWide(){
 if(!menu.hidden)setMenu(false);
 if(isWide()){await exitWide();return}
 const el=document.documentElement;
 try{
  const enter=el.requestFullscreen||el.webkitRequestFullscreen;
  if(!enter)throw Error();
  await enter.call(el);
 }catch{
  if(objectURL && state==='open'&&started&&movie.webkitEnterFullscreen){
   try{movie.webkitEnterFullscreen();return}catch{}
  }
  fit=true;alertUser('이 브라우저에서는 영상이 화면 안에 최대한 크게 표시돼요.');
 }
 syncWide();
}
for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,syncWide);
movie.addEventListener('webkitendfullscreen',syncWide);
$('full').onclick=$('screen').onclick=toggleWide;
// 하나의 시간축을 양방향으로 이동해 뒤집기와 재봉인을 정확히 대칭으로 만든다.
let stageY=0,cardH=0,scaleStart=1,cardDelta=0;
function measure(){
 const rect=stage.getBoundingClientRect();
 stageY=rect.top+rect.height/2;cardH=rect.height;
 scaleStart=.92*rect.width/(letter.offsetWidth*1.058||1);
 cardDelta=stageY-letter.offsetTop;
}
function render(p){
 const flip=phase(p,0,.39),breakSeal=phase(p,.37,.50),unfold=phase(p,.48,.68);
 const lift=phase(p,.61,.815),expand=phase(p,.815,1),hide=phase(p,0,.16);
 const down=cardH*(.13*unfold+.47*lift+1.1*expand);
 const tilt=Math.sin(Math.PI*flip);
 $('top').style.opacity=$('action').style.opacity=1-hide;
 $('top').style.transform='translateY('+(-32*hide)+'px)';
 $('shade').style.opacity=phase(p,.44,1);
 $('turn').style.transform='translateY('+(down-tilt*cardH*.07)+'px) rotateY('+(180*flip)+'deg) scale('+(1+.08*tilt)+')';
 $('seal').style.opacity=1-breakSeal;
 $('seal').style.transform='scale('+(1+.58*breakSeal)+')';
 $('lid').style.transform='perspective(1100px) rotateX('+(180*unfold)+'deg)';
 $('lid').style.zIndex=unfold>.5?'0':'3';
 $('insert').style.zIndex='1';
 $('insert').style.transform='translateY('+(-116*lift)+'%)';
 $('insert').style.visibility=p<.815?'visible':'hidden';
 $('back').style.opacity=1-expand;
 letter.style.opacity=p>=.815?1:0;
 if(p>=.815){
  const d=(cardDelta+cardH*(.60-1.16*.92))*(1-expand);
  letter.style.transform='translate(-50%,-50%) translateY('+d+'px) scale('+(scaleStart+(1-scaleStart)*expand)+')';
 }
}
let run=0;
function travel(target){
 const token=++run,origin=position,begin=performance.now(),duration=reduce.matches?0:Math.abs(target-origin)*(target?2860:2350);
 const tick=now=>{
  if(token!==run)return;
  const fraction=duration?clamp((now-begin)/duration):1;
  const last=position;
  position=origin+(target-origin)*fraction;
  if((last<.42&&position>=.42)||(last>.42&&position<=.42))burst(innerWidth/2,stageY,80);
  render(position);
  if(fraction<1){requestAnimationFrame(tick);return}
  logo.disabled=false;
  if(target){
   setState('open');stage.style.visibility='hidden';letter.inert=false;
   letter.style.transform='translate(-50%,-50%)';$('start').focus({preventScroll:true});
  }else{
   setState('closed');letter.hidden=true;stage.inert=false;
   $('open').querySelector('span').textContent='다시 열기';$('open').focus({preventScroll:true});
   $('turn').style.transform='rotateY(0deg)';ready();
  }
 };
 requestAnimationFrame(tick);
}
function openLetter(){
 if(state!=='closed'||!menu.hidden)return;
 hideHint(location.hash!=='#card'||!hint.hidden);
 for(const a of $('intro').getAnimations())a.finish();
 setState('opening');logo.disabled=true;stage.inert=true;letter.hidden=false;
 ready();measure();$('bell').volume=.28;$('bell').currentTime=0;$('bell').play().catch(()=>{});
 travel(1);
}
async function closeLetter(){
 if(!['opening','open'].includes(state))return;
 clearTimeout(finishTimer);++run;pause();$('bell').pause();
 if(!menu.hidden)setMenu(false);
 setState('closing');logo.disabled=true;letter.inert=true;
 $('controls').hidden=true;$('start').hidden=true;
 if(isWide())await exitWide();
 stage.style.visibility='';measure();render(position);travel(0);
}
$('address').onclick=$('open').onclick=openLetter;
$('close').onclick=closeLetter;
function wake(){
 clearTimeout(sleepTimer);body.classList.remove('quiet');$('controls').classList.remove('fade');
 if(playing)sleepTimer=setTimeout(()=>{if(playing){body.classList.add('quiet');$('controls').classList.add('fade')}},2500);
}
function ready(){
 body.classList.remove('watching');
 started=false;playing=false;demoTime=0;scene=-1;
 if(objectURL&&movie.readyState)movie.currentTime=0;
 movie.hidden=true;$('santa').hidden=false;
 $('start').hidden=false;$('controls').hidden=true;$('mute').hidden=!objectURL;
 $('seek').value=0;showScene(true);wake();
}
function showScene(force=false){
 const index=demoTime<3.2?0:demoTime<7?1:2;
 if(!force&&scene===index)return;
 scene=index;
 const text=$('line'),heading=$('words').firstElementChild;
 heading.hidden=index!==0;
 text.textContent=['To. '+recipient,'올해도 네 덕분에\n참 많이 웃었단다.','따뜻한 성탄절 보내렴!\n\n사랑을 담아, 산타가'][index];
 text.classList.toggle('short',index!==0||recipient.length>10);
 if(index===0&&recipient.length>14)text.style.fontSize='2.4cqw';else text.style.fontSize='';
 if(!reduce.matches&&!force)$('words').animate([{opacity:0,marginTop:'6px'},{opacity:1,marginTop:'0px'}],{duration:620});
}
const sec=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function progress(){
 const t=objectURL?movie.currentTime:demoTime,d=objectURL?movie.duration:11;
 if(Number.isFinite(d)&&d>0){
  $('seek').value=Math.round(t/d*1000);$('clock').textContent=sec(t)+' / '+sec(d);
 }
}
function update(){
 icon('play',playing?'pause':'triangle',playing?'일시 정지':'계속 재생');
 wake();progress();
}
function pause(){
 request++;playing=false;movie.pause();update();
}
function finish(){
 if(!started||state!=='open'||!playing)return;
 pause();$('controls').hidden=true;
 if(isWide())exitWide();
 if(!objectURL)burst(innerWidth*.35,innerHeight*.47,55);
 finishTimer=setTimeout(closeLetter,420);
}
function demoTick(now,key){
 if(key!==request)return;
 if(!playing||objectURL||state!=='open')return;
 demoTime+=Math.max(0,now-previous)/1000;previous=now;
 showScene();progress();
 if(demoTime>=11)finish();else requestAnimationFrame(now=>demoTick(now,key));
}
async function play(){
 if(state!=='open'||!menu.hidden||playing)return;
 const key=++request;
 started=playing=true;$('start').hidden=true;$('controls').hidden=false;
 update();
 if(objectURL){
  body.classList.add('watching');movie.hidden=false;$('santa').hidden=true;
  try{await movie.play();if(key===request&&state==='open'){movie.hidden=false;$('santa').hidden=true}}
  catch(e){if(key===request){pause();ready();alertUser('영상을 재생할 수 없어요. 파일 형식을 확인해 주세요.')}}
 }else{previous=performance.now();requestAnimationFrame(now=>demoTick(now,key))}
}
function toggle(){playing?pause():play()}
$('start').onclick=play;$('play').onclick=toggle;
$('frame').onclick=e=>{if(started&&[movie,$('santa'),$('frame')].includes(e.target))toggle()};
letter.onpointermove=wake;letter.onpointerdown=wake;
$('controls').onkeydown=wake;
movie.ontimeupdate=progress;movie.onended=finish;
movie.onpause=()=>{if(playing&&!movie.ended&&movie.paused){playing=false;update()}};
movie.onplay=()=>{if(!started||state!=='open'){movie.pause();return}playing=true;movie.hidden=false;$('santa').hidden=true;update()};
$('seek').oninput=e=>{
 const f=e.target.value/1000;
 if(objectURL){if(Number.isFinite(movie.duration))movie.currentTime=f*movie.duration}
 else{demoTime=11*f;showScene()}
 progress();wake();
};
$('mute').onclick=()=>{movie.muted=!movie.muted;icon('mute',movie.muted?'silent':'speaker',movie.muted?'소리 켜기':'음소거');wake()};
// 눈, 별, 전구의 빛과 봉인에서 흩어지는 금빛 입자
const ctx=$('lights').getContext('2d'),fx=$('dust').getContext('2d');
let w,h,flakes=[],sparks=[],lastFrame=0;
const random=Math.random,tau=Math.PI*2;
function resize(){
 w=innerWidth;h=innerHeight;
 const d=Math.min(devicePixelRatio||1,2);
 for(const c of [ctx,fx]){
  c.canvas.width=w*d;c.canvas.height=h*d;c.setTransform(d,0,0,d,0,0)
 }
 flakes=Array.from({length:Math.min(260,Math.round(w*h/5100)+46)},()=>({
  x:random(),y:random(),r:.4+Math.pow(random(),2)*2.1,s:random()*tau
 }));
 if(state==='opening'||state==='closing'){measure();render(position)}
 if(reduce.matches)paint(0);
}
function burst(x,y,n){
 if(reduce.matches)return;
 for(let i=0;i<n;i++){
  const a=random()*tau,r=(.05+random()*.36)*stage.offsetWidth;
  sparks.push({x,y,dx:Math.cos(a)*r,dy:Math.sin(a)*r,born:performance.now(),life:550+random()*780,r:1+random()*4});
 }
}
function star(c,x,y,r,o){
 c.globalAlpha=o;c.fillStyle='#ffe29a';c.beginPath();
 c.moveTo(x,y-r*1.5);c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+r*1.5);c.quadraticCurveTo(x,y,x-r,y);c.quadraticCurveTo(x,y,x,y-r*1.5);c.fill();
}
function glow(x,y,r,a){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'#ffeb9b');g.addColorStop(.27,'#ffac32a0');g.addColorStop(1,'#ff830000');
 ctx.fillStyle=g;ctx.globalAlpha=a;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function paint(now){
 const t=now*.001;
 if(!reduce.matches)requestAnimationFrame(paint);
 if(now&&now-lastFrame<30)return;
 lastFrame=now;ctx.clearRect(0,0,w,h);fx.clearRect(0,0,w,h);
 if(isWide()&&state==='open'&&objectURL)return;
 const narrow=w/h<=.9,box=state==='open'&&!objectURL&&playing?letter.getBoundingClientRect():null;
 const bulbs=narrow?[[.15,.64,.09],[.184,.76,.05],[.883,.84,.09],[.09,.835,.06],[.82,.064,.04]]:
 [[.12,.152,.064],[.133,.483,.032],[.066,.539,.03],[.13,.77,.034],[.86,.775,.052],[.948,.63,.06],[.978,.024,.03]];
 bulbs.forEach(([x,y,r],i)=>glow(x*w,y*h,r*w,.41+.28*Math.sin(t*1.72+i*3.8)));
 for(let i=0;i<flakes.length;i++){
  const f=flakes[i],x=f.x*w+Math.sin(f.s+t*.65)*f.r*7,y=((f.y*(h+20))+t*(9+f.r*12))%(h+20)-10;
  if(i%11===0){star(ctx,f.x*w,f.y*h,1.6+f.r*1.45,.48+.45*Math.sin(t*1.8+f.s));continue}
  ctx.globalAlpha=.42+.31*Math.sin(f.s+t*1.2);ctx.fillStyle='#fff9ea';ctx.beginPath();ctx.arc(x,y,f.r,0,tau);ctx.fill();
  if(i%7===0&&box){
   if(x>box.left+5&&x<box.left+box.width*.46&&y>box.top+4&&y<box.bottom-box.height*.16)star(fx,x,y,f.r*1.4,.55);
  }
 }
 sparks=sparks.filter(b=>now-b.born<b.life);
 for(const b of sparks){
  const k=clamp((now-b.born)/b.life),e=1-(1-k)**3;
  star(fx,b.x+b.dx*e,b.y+b.dy*e+50*k*k,b.r*(1-k),1-k);
 }
}
window.addEventListener('resize',resize);document.fonts.ready.then(nameChange);
resize();nameChange();syncWide();if(!reduce.matches)requestAnimationFrame(paint);
})();
