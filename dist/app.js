'use strict';
const $ = id=>document.getElementById(id);
const band=$('band'), grid=$('grid'), keys=$('keyboard'), kit=$('kit'), mini=$('mini');
const storageKey='banda-do-oliver-v1';
const drumNames=['Prato','Caixa','Bumbo','Tom'], ink=['#ffbf19','#13cfa6','#ff5343','#bd73de'];
const pitches=['Dó','Dó sustenido','Ré','Ré sustenido','Mi','Fá','Fá sustenido','Sol','Sol sustenido','Lá','Lá sustenido','Si','Dó agudo'];
const paints=['#ff5c48','#ff9861','#ffaf14','#ffd540','#ffe113','#80da3f','#39de85','#1ddaca','#30b4ee','#4abaef','#978fff','#cd8af3','#ff5c48'];
const kitSample=[[0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0, 1, 0], [1, 0, 0, 0, 1, 0, 0, 1], [0, 0, 0, 0, 0, 0, 0, 0]];
const fresh=(demo=false)=>({drums:demo?kitSample.map(a=>a.slice()):drumNames.map(()=>Array(8).fill(0)),notes:[],bpm:96});
let session={song:fresh(true),saved:[],next:1}, permanent=true;
try {
  const fromDisk=JSON.parse(localStorage.getItem(storageKey));
  if (fromDisk?.song?.drums?.length===4 && Array.isArray(fromDisk.saved)) session=fromDisk;
} catch {permanent=false}
let song=session.song, view='kit', historyStack=[], storeTimer, toastTimer;
let running=false, recording=false, startTime=0, cursor=0, nextStep=0, engineTimer, animation, token=0, recOrigin=0;
let preview=null;
const stepLength=()=>30/(preview||song).bpm;
const beatLength=()=>song.drums[0].length;
const beatOffset=()=>drumPart*8%beatLength();
function noteStart(n){return Number.isFinite(n.at)?n.at:n.start||0}
function noteEnd(n){return Number.isFinite(n.end)?n.end:noteStart(n)+(n.len??n.duration??.75)}
function bars(){return Math.min(8,Math.max(1,...song.notes.map(n=>Math.ceil(noteEnd(n)/8))))}
function storeSong(){
  clearTimeout(storeTimer);
  try {session.song=song;localStorage.setItem(storageKey,JSON.stringify(session));permanent=true}
  catch {permanent=false}
  $('storage').textContent=permanent?'As músicas ficam salvas neste navegador.':'Este navegador só mantém as músicas enquanto o app estiver aberto.';
}
function writeSoon(){clearTimeout(storeTimer);storeTimer=setTimeout(storeSong,150)}
function snapshot(){
  const saved=JSON.stringify(song);
  if(historyStack[historyStack.length-1]!==saved)historyStack.push(saved);
  if(historyStack.length>60)historyStack.shift();
}
function toast(text,duration=1450){
  const n=$('notice');n.textContent=text;n.classList.add('show');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>n.classList.remove('show'),duration);
}
function element(parent,tag,cls){
  const node=document.createElement(tag);node.className=cls;parent.append(node);return node;
}
function place(node,x,y,w,h){
  Object.assign(node.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});return node;
}
function button(parent,cls,label){
  let node=element(parent,'button',cls);
  node.setAttribute('aria-label',label);node.type='button';return node;
}
function pressed(node,b){node.setAttribute('aria-pressed',String(!!b))}
function setRect(node,rect){
  place(node,...rect);node.style.backgroundPosition=(-rect[0])+'px '+(-rect[1])+'px';
}
function pointer(parent){
  const n=element(parent,'div','pointer');
  n.innerHTML='<svg viewBox="0 0 44 30" aria-hidden="true"><path d="M7 2H37Q45 2 40 10L26 25Q22 30 18 25L4 10Q-1 2 7 2Z" fill="#ffcf0a" stroke="#ffe657" stroke-width="3"/></svg>';
  return n;
}
const pads=[],icons=[],drums=[],whites=[],timeline=[],drumPointer=pointer(grid),pianoPointer=pointer(mini);
const drumAreas={
  kit:[[289,210,252,130],[451,319,236,147],[690,290,306,242],[1004,274,252,181]],
  keys:[[66,249,136,94],[164,326,124,99],[276,318,143,120],[416,312,119,119]]
};
const rowY=[576,672,772,872], colX=[416,552,686,819,967,1105,1244,1383];
const padLit=[[416,576],[552,672],[416,772],[823,872]];
for(let r=0;r<4;r++){
  const drum=button(kit,'strike',drumNames[r]);drum.dataset.drum=r;drums.push(drum);
  const icon=button(grid,'row-icon','Tocar '+drumNames[r]);
  icon.dataset.drum=r;place(icon,288,rowY[r]-541,109,94);
  icon.style.backgroundPosition='-288px '+(4-rowY[r])+'px';icons.push(icon);
  pads[r]=[];
  for(let col=0;col<8;col++){
    const n=button(grid,'pad',drumNames[r]+', passo '+(col+1));
    n.dataset.row=r;n.dataset.col=col;place(n,colX[col],rowY[r]-537,123,84);
    n.style.setProperty('--on',padLit[r].map(v=>-v+'px').join(' '));
    pads[r][col]=n;
  }
}
const miniPos=[[575,311],[694,311],[933,311],[1052,311],[812,311]];
for(let i=0;i<8;i++){
  const n=button($('rail'),'step','Passo '+(i+1));
  n.style.backgroundImage='var(--keys)';n.style.left=(15+119*i)+'px';
  n.onclick=()=>{setView('kit');if(!running)moveLight(i)};
  timeline.push(n);
}
const labels=['Dó','Dó♯','Ré','Ré♯','Mi','Fá','Fá♯','Sol','Sol♯','Lá','Lá♯','Si'];
const width=1278/15;
for(let p=0,i=0;p<=24;p++){
  const pc=p%12, sharp=labels[pc].includes('♯');
  const n=button(keys,sharp?'key sharp':'key',pitches[pc]+' '+(4+Math.floor(p/12)));
  n.dataset.pitch=p;
  paints[p]=paints[pc];
  n.style.setProperty('--glow',paints[p]);
  place(n,(i-(sharp ? .34 : 0))*width,0,width*(sharp ? .68 : 1),sharp?230:437);
  element(n,'span','').textContent=labels[pc];
  whites[p]=n;
  if(!sharp)i++;
}
function layout(){
  const W=$('viewport').clientWidth,H=$('viewport').clientHeight,ratio=W/H;
  const tall=ratio<1.16,designHeight=tall?1545:992;
  const sx=Math.min(W/1586,H/designHeight*(tall?1.12:1.25));
  const sy=Math.min(H/designHeight,W/1586*(tall?1.31:1.28));
  const x=(W-sx*1586)/2, y=(H-sy*designHeight)/2;
  Object.assign(band.style,{height:designHeight+'px',transform:'translate('+x+'px,'+y+'px) scale('+sx+','+sy+')'});
  $('viewport').style.background='linear-gradient(#ffebc6,#ffdc96 '+(y+sy*(tall?635:510))+'px,#12294c '+(y+sy*(tall?671:550))+'px,#0d2042)';
  band.classList.toggle('tall',tall);
}
new ResizeObserver(layout).observe($('viewport'));layout();
function setView(name){
  if(name!=='keys' && lesson)leaveLesson();
  releaseAll();view=name;band.dataset.view=view;
  const isPiano=view==='keys';
  pressed($('keys-tab'),isPiano);pressed($('kit-tab'),!isPiano);
  mini.hidden=keys.hidden=!isPiano;grid.hidden=isPiano;
  drums.forEach((d,i)=>setRect(d,drumAreas[view][i]));
  drawGrid();moveLight(running?cursor:-1);
}
function pulse(node,cls,ms=130){
  clearTimeout(node.timer);node.classList.add(cls);
  node.timer=setTimeout(()=>node.classList.remove(cls),ms);
}
function sparkle(n,c,symbol){
  if($('sparks').childElementCount>=16)return;
  const box=n.getBoundingClientRect(),surface=band.getBoundingClientRect();
  const s=element($('sparks'),'span','spark');s.textContent=symbol;
  s.style.left=((box.left+box.width/2-surface.left)/surface.width*100)+'%';
  s.style.top=((box.top+box.height*.22-surface.top)/surface.height*100)+'%';
  s.style.setProperty('--c',c);s.style.setProperty('--offset',(Math.random()-.5)*94+'px');
  setTimeout(()=>s.remove(),640);
}
function flash(r,col=-1){
  pulse(drums[r],'hit');pulse(icons[r],'hit');
  if(col>=0)pulse(pads[r][col],'note-on');
  sparkle(drums[r],ink[r],'✦');
}
function drawGrid(){
  const offset=beatOffset();
  pressed($('partA'),offset===0);
  pressed($('partB'),offset===8);
  $('partB').textContent=beatLength()===8?'+ B':'B';
  $('partB').setAttribute('aria-label',beatLength()===8?'Copiar A para criar a parte B':'Parte B');
  $('shorten').hidden=beatLength()===8;
  for(let c=0;c<8;c++){
    const act=[];
    for(let r=0;r<4;r++){
      const on=song.drums[r][offset+c];
      pads[r][c].setAttribute('aria-label',drumNames[r]+', passo '+(offset+c+1));pressed(pads[r][c],on);
      if(on)act.push(r);
    }
    const tile=timeline[c];
    tile.replaceChildren();
    tile.setAttribute('aria-label','Passo '+(offset+c+1)+', '+(act.map(r=>drumNames[r]).join(' e ')||'pausa')+'. Editar bateria');
    tile.classList.toggle('many',act.length>1);
    if(act.length>1){
      tile.style.backgroundImage='';
      for(let r of act)element(tile,'span','').style.backgroundColor=ink[r];
    }else{
      tile.style.backgroundImage='var(--keys)';
      tile.style.backgroundPosition=miniPos[act[0]??4].map(k=>-k+'px').join(' ');
    }
    for(const note of song.notes.filter(n=>noteStart(n)>=currentPage*8+c&&noteStart(n)<currentPage*8+c+1)){
      const mark=element(tile,'i','pitch');
      mark.style.left=((noteStart(note)-(currentPage*8+c))*100)+'%';
      mark.style.setProperty('--span',Math.max(.12,noteEnd(note)-noteStart(note))*100+'%');
      mark.style.backgroundColor=paints[note.p];
      mark.setAttribute('aria-label','Nota '+labels[note.p%12]+', dura '+(noteEnd(note)-noteStart(note)).toFixed(2)+' tempos');
    }
  }
  const pageCount=Math.max(4,bars());
  while($('pages').childElementCount<pageCount)element($('pages'),'i','');
  while($('pages').childElementCount>pageCount)$('pages').lastChild.remove();
  Array.from($('pages').children).forEach((n,i)=>{
    n.classList.toggle('used',i<Math.max(bars(),beatLength()/8));n.classList.toggle('selected',i===currentPage);
  });
}
let currentPage=0, drumPart=0;
function moveLight(step,part=drumPart){
  const c=step<0?-1:step%8;
  const page=step<0?currentPage:Math.floor(step/8)%8;
  if(drumPart!==part){
    for(const [id,drag] of drags)if(drag.kind==='pad')drags.delete(id);
  }
  if(currentPage!==page||drumPart!==part){currentPage=page;drumPart=part;drawGrid()}
  drumPointer.style.translate=(colX[c<0?0:c]+39)+'px 0';
  pianoPointer.style.translate=(606+(c<0?0:c)*119)+'px 0';
  for(let i=0;i<8;i++){
    for(const row of pads)row[i].classList.toggle('now',c===i);
    timeline[i].classList.toggle('now',c===i);
  }
}
function editCell(n,on,remember=true){
  const r=Number(n.dataset.row),c=Number(n.dataset.col);
  const index=beatOffset()+c;
  if(Boolean(song.drums[r][index])===on)return;
  if(remember)snapshot();
  song.drums[r][index]=Number(on);
  if(on){sound.voice(r);flash(r,c)}
  drawGrid();writeSoon();
}
// A short scheduling window keeps the beat on the audio clock even during painting or scrolling.
const events=[], playedDuringTake=new Set();
const liveDrums=new Map();
let queued=false;
function buttons(){
  pressed($('play'),running);pressed($('record'),recording);
  $('play').setAttribute('aria-label',running?'Parar':'Tocar');
  $('record').setAttribute('aria-label',recording?'Concluir gravação':'Gravar');
}
function finishTake(announce=true) {
  if(!recording)return;
  releaseAll();recording=false;buttons();drawGrid();storeSong();
  if(announce)toast('Gravação pronta!');
}
function schedule(){
  if(!running)return;
  const step=stepLength(), now=sound.time;
  // Skip missed time after an OS interruption instead of firing a burst of notes.
  if(now-startTime>nextStep*step+.15)nextStep=Math.max(nextStep,Math.ceil((now-startTime)/step));
  while(startTime+nextStep*step<now+.075){
    const absolute=nextStep++, t=startTime+absolute*step;
    if(recording && absolute-recOrigin>=32)finishTake();
    const local=recording?absolute-recOrigin:absolute%(8*bars());
    const hits=[];
    const rows=(preview||song).drums;
    const col=absolute%rows[0].length;
    rows.forEach((row,i)=>{
      if(!row[col]||liveDrums.get(i)===absolute)return;
      sound.voice(i,0,t,undefined,true);hits.push(i);
    });
    if(preview)continue;
    // Piano and drums loop independently, including three piano bars over A/B.
    const visual=recording?local:absolute%(8*Math.max(bars(),beatLength()/8));
    events.push({t,local:visual,hits,part:Math.floor(col/8)});
    for(const n of song.notes){
      const at=noteStart(n), end=noteEnd(n);
      if(Math.floor(at)!==local || (recording&&playedDuringTake.has(n)))continue;
      const time=t+(at-local)*step;
      // Each key has its own release, including overlapping chord notes.
      const duration=(end-at)*step;
      if(duration<=0)continue;
      sound.keyboard(song.timbre,n.p,time,duration,true);
      events.push({t:time,p:n.p,len:duration});
    }
    events.sort((a,b)=>a.t-b.t);
  }
}
function tick(){
  if(!running)return;
  const now=sound.time;
  while(events.length && events[0].t<=now+.009){
    const e=events.shift();
    if(e.t<now-.22)continue;
    if(e.hits){
      cursor=e.local;moveLight(cursor,e.part);
      for(const r of e.hits)flash(r,cursor%8);
    } else if(view==='keys'){
      pulse(whites[e.p],'sounding',Math.max(100,e.len*1000));
      sparkle(whites[e.p],paints[e.p],'♪');
    }
  }
  animation=requestAnimationFrame(tick);
}
function stop(){
  stopDemo();
  token++;queued=false;playedDuringTake.clear();liveDrums.clear();releaseAll();finishTake(false);running=false;
  clearInterval(engineTimer);cancelAnimationFrame(animation);events.length=0;
  if(preview){preview=null;showSelection()}
  sound.stop();buttons();moveLight(-1);cursor=0;
  if(lesson)$('play').setAttribute('aria-label','Ouvir '+lesson.title);
  for(const k of whites){k.classList.remove('sounding');clearTimeout(k.timer)}
}
function start(rec=false,audition=null,firstStep=0){
  if(lesson)leaveLesson();
  stop();
  preview=audition;
  const request=++token;queued=true;
  sound.unlock().then(()=>{
    if(request!==token)return;
    if(rec){snapshot();recording=true;recOrigin=0}
    queued=false;running=true;nextStep=firstStep;
    startTime=sound.time+(sound.direct ? .023 : 0)-firstStep*stepLength();
    buttons();schedule();engineTimer=setInterval(schedule,22);tick();
  }).catch(()=>{if(request===token){stop();sound.fail()}});
}
function togglePlay(){
  if(lesson){toggleDemo();return}
  if(running||queued){stop();return}
  if(!song.drums.some(row=>row.some(Boolean))&&!song.notes.length){
    toast('A música está vazia. Marque quadradinhos ou grave com o botão vermelho.',3100);
    return;
  }
  start();
}
function toggleRec(){
  if(recording){finishTake();return}
  start(true);
}
function recordDrum(r){
  if(!recording)return;
  const position=Math.round(Math.max(0,(sound.time-startTime)/stepLength()));
  liveDrums.set(r,position);
  const c=position%beatLength();
  song.drums[r][c]=1;drawGrid();writeSoon();
}
function recordPitch(p,when){
  if(!recording)return;
  const pos=Math.max(0,(when-startTime)/stepLength()-recOrigin);
  const at=Math.min(31.999,pos);
  const prior=song.notes.find(n=>n.p===p&&Math.abs(noteStart(n)-at)<.01);
  const note=prior||{p,at,end:Math.min(32,at+.75)};
  if(!prior)song.notes.push(note);
  playedDuringTake.add(note);
  drawGrid();writeSoon();return note;
}
const active=new Map(), drags=new Map();
function keyOn(node,id){
  if(!node)return;
  const p=Number(node.dataset.pitch), voice=sound.keyboard(song.timbre,p);
  const when=sound.time;
  const note=recordPitch(p,when);
  active.set(id,{node,voice,note,when});
  advanceLesson(p);
  node.classList.add('down');sparkle(node,paints[p],song.timbre&&song.timbre!=='piano'?timbreFor(song.timbre).icon:'♪');
}
function keyOff(id){
  const a=active.get(id);if(!a)return;
  active.delete(id);
  if(!Array.from(active.values()).some(k=>k.node===a.node))a.node.classList.remove('down');
  const elapsed=Math.max(0,sound.time-a.when);
  const end=()=>a.voice.stop(.24);
  if(!a.voice.src&&!a.voice.player)a.voice.shortTap=true;
  else if(elapsed<.10)setTimeout(end,Math.max(0,100-elapsed*1000));else end();
  if(a.note && recording){
    a.note.end=Math.min(32,a.note.at+Math.max(.02,elapsed/stepLength()));
    a.note.len=a.note.end-a.note.at;
    drawGrid();
    writeSoon();
  }
}
function releaseAll(){
  for(const id of active.keys())keyOff(id);
  drags.clear();
}
function strike(r){sound.voice(r);recordDrum(r);flash(r)}
function protectLongPress(){
  const capture={capture:true,passive:false};
  const cancel=e=>{if(e.cancelable)e.preventDefault()};
  for(const type of ['contextmenu','selectstart','dragstart']){
    window.addEventListener(type,cancel,capture);
  }
  // These controls already play on pointerdown. On touch screens, suppress the
  // native long-press gesture before it can claim an active note or a slide.
  // Preserve native clicks on navigation, transport and dialog controls.
  const playArea='#kit,#keyboard,#grid';
  $('viewport').addEventListener('touchstart',e=>{
    if(window.PointerEvent && e.target.closest(playArea))cancel(e);
  },capture);
  // A title can trigger a separate tooltip on long press. Keep accessible names.
  if(navigator.maxTouchPoints>0 || window.matchMedia?.('(any-pointer: coarse)').matches){
    for(const el of band.querySelectorAll('[title]'))el.removeAttribute('title');
  }
}
function setupInput(){
  protectLongPress();
  // Touch browsers may grant activation on pointer-up instead of pointer-down.
  const wakeAudio=()=>sound.wake();
  for(const event of ['pointerup','touchend','click']){
    document.addEventListener(event,wakeAudio,{capture:true,passive:true});
  }
  band.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    const b=e.target.closest('button');if(!b)return;
    const id=e.pointerId;
    if(b.matches('.pad')){
      const on=b.getAttribute('aria-pressed')!=='true';
      drags.set(id,{on,last:b,kind:'pad'});editCell(b,on);
    }else if(b.matches('.key')){
      drags.set(id,{last:b,kind:'key'});keyOn(b,id);
    }else if(b.hasAttribute('data-drum')){
      strike(+b.dataset.drum);drags.set(id,{last:b,kind:'drum'});
    }else return;
    e.preventDefault();b.setPointerCapture(id);
  });
  band.addEventListener('pointermove',e=>{
    const d=drags.get(e.pointerId);if(!d)return;
    const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('button');
    if(d.last===b)return;
    d.last=b;
    if(d.kind==='key'){
      keyOff(e.pointerId);if(b?.matches('.key'))keyOn(b,e.pointerId);
    }else if(d.kind==='pad'&&b?.matches('.pad'))editCell(b,d.on,false);
    else if(d.kind==='drum'&&b?.hasAttribute('data-drum'))strike(+b.dataset.drum);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    window.addEventListener(type,e=>{keyOff(e.pointerId);drags.delete(e.pointerId)});
  }
  // Keyboard and accessibility activation also work without pointer events.
  band.addEventListener('click',e=>{
    if(e.detail!==0)return;
    const n=e.target.closest('button');
    if(n?.matches('.key')){
      keyOn(n,'access');setTimeout(()=>keyOff('access'),280);
    }else if(n?.matches('.pad'))editCell(n,n.getAttribute('aria-pressed')!=='true');
    else if(n?.hasAttribute('data-drum'))strike(+n.dataset.drum);
  });
  const mapping='awsedftgyhujk';
  window.addEventListener('keydown',e=>{
    if($('toneBook').open || $('beatBook').open || $('catalog').open || $('library').open || $('soundTest').open || e.repeat||e.altKey)return;
    const k=e.key.toLowerCase();
    if(e.ctrlKey||e.metaKey){if(k==='z'){e.preventDefault();undo()}return}
    if((k===' '||k==='enter')&&document.activeElement?.tagName==='BUTTON')return;
    if(k===' '){e.preventDefault();togglePlay()}
    else if(k==='escape')stop();
    else if(k==='r')toggleRec();
    else if(k==='b')setView('kit');
    else if(k==='p')setView('keys');
    else if(/^[1-4]$/.test(k))strike(+k-1);
    else if(view==='keys'&&k.length===1&&mapping.includes(k))keyOn(whites[mapping.indexOf(k)+(e.shiftKey?12:0)],k);
    else if(view==='kit'&&k.length===1&&'asdf'.includes(k))strike('asdf'.indexOf(k));
  });
  window.addEventListener('keyup',e=>keyOff(e.key.toLowerCase()));
  window.addEventListener('blur',()=>releaseAll());
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();storeSong()}});
  window.addEventListener('pagehide',()=>{stop();storeSong()});

}
function undo(){
  stop();
  let last=historyStack.pop();
  if(last===JSON.stringify(song))last=historyStack.pop();
  if(!last){toast('Nada para desfazer');return}
  song=JSON.parse(last);paintTone();currentPage=drumPart=0;drawGrid();storeSong();toast('Desfeito!',800);
}
function replaceSong(next,label){
  if(lesson)leaveLesson();
  stop();snapshot();song=next;song.timbre??='piano';paintTone();currentPage=drumPart=0;drawGrid();storeSong();$('library').close();toast(label);
}
function renderSaves(){
  const list=$('songs');list.replaceChildren();
  for(const item of session.saved){
    const row=element(list,'div','song');
    const title=item.data.title||'Música '+item.id;
    const open=button(row,'','Abrir '+title);
    open.textContent='♪  '+title;
    const stats=element(open,'span','');
    stats.textContent=item.data.bpm+' bpm · '+(item.data.notes.length?timbreFor(item.data.timbre).name:'Bateria');
    open.onclick=()=>replaceSong(JSON.parse(JSON.stringify(item.data)),title);
    const rem=button(row,'erase','Excluir '+title);
    rem.textContent='Excluir';
    rem.onclick=()=>{
      if(rem.dataset.confirm!=='ok'){
        rem.textContent='Excluir mesmo?';rem.dataset.confirm='ok';
        setTimeout(()=>{rem.textContent='Excluir';delete rem.dataset.confirm},3200);return;
      }
      session.saved=session.saved.filter(a=>a.id!==item.id);storeSong();renderSaves();
    };
  }
}
function speed(value){
  song.bpm=Math.max(60,Math.min(156,value));$('speed').value=song.bpm;$('bpm').textContent=song.bpm+' bpm';
  writeSoon();
}
function fullScreen(){
  if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
  else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('Tela cheia indisponível neste navegador.'));
  else toast('Use o modo horizontal para tocar.');
}
function controls(){
  $('undo').onclick=undo;
  $('play').onclick=togglePlay;$('record').onclick=toggleRec;
  $('kit-tab').onclick=()=>setView('kit');$('keys-tab').onclick=()=>setView('keys');
  $('folder').onclick=()=>{
    stop();renderSaves();speed(song.bpm);
    $('screen').textContent=document.fullscreenElement?'Sair da tela cheia':'Tela cheia';
    $('library').showModal();$('library').scrollTop=0;
  };
  $('brand').onclick=fullScreen;
  $('screen').onclick=()=>{$('library').close();fullScreen()};
  $('close').onclick=()=>$('library').close();
  $('library').addEventListener('click',e=>{
    if(e.target!==$('library'))return;
    const r=e.target.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('library').close();
  });
  $('save').onclick=()=>{
    const id=session.next++;
    session.saved.unshift({id,data:JSON.parse(JSON.stringify(song))});storeSong();renderSaves();
    $('save').textContent=permanent?'✓ Música '+id+' salva!':'✓ Só nesta sessão';
    clearTimeout($('save').timer);
    $('save').timer=setTimeout(()=>$('save').textContent='★ Guardar música',1350);
  };
  $('new').onclick=()=>replaceSong(fresh(),'Nova música!');
  $('shorten').onclick=()=>replaceSong({...song,drums:song.drums.map(row=>row.slice(0,8))},'Só a parte A');
  $('clear-kit').onclick=()=>replaceSong({...song,drums:fresh().drums},'Bateria limpa');
  $('clear-keys').onclick=()=>replaceSong({...song,notes:[]},'Piano limpo');
  $('demo').onclick=()=>replaceSong({...song,drums:fresh(true).drums},'Batida inicial');
  $('speed').oninput=e=>speed(+e.target.value);
  $('faster').onclick=()=>speed(song.bpm+4);
  $('slower').onclick=()=>speed(song.bpm-4);
  $('download').hidden=!!globalThis.offlineSamples;
  $('download').onclick=()=>{const a=document.createElement('a');a.href='./Banda-do-Oliver.html';a.download='Banda-do-Oliver.html';a.click()};
}
function audioTools(){
  const panel=$('soundTest'), msg=$('testStatus');
  let testTimer,waiting=false;
  function highlight(){
    pressed($('testWeb'),sound.direct);pressed($('testMedia'),!sound.direct);
    $('testWeb').hidden=!sound.supported;
  }
  function trySound(direct){
    stop();clearTimeout(testTimer);waiting=true;
    sound.selectRoute(direct);highlight();
    msg.textContent='Tocando uma nota de piano…';
    testTimer=setTimeout(()=>{
      if(waiting){
        waiting=false;
        msg.textContent='Sem confirmação de áudio. Experimente a outra opção ou abra o app no navegador.';
      }
    },1800);
    sound.voice(4);
  }
  function enter(){
    stop();
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
    trySound(sound.direct);
  }
  $('speaker').onclick=enter;
  $('testWeb').onclick=()=>trySound(true);
  $('testMedia').onclick=()=>trySound(false);
  $('testDone').onclick=$('soundClose').onclick=()=>panel.close();
  panel.addEventListener('close',()=>{sound.stop();waiting=false;clearTimeout(testTimer)});
  window.addEventListener('signal',e=>{
    if(!panel.open||!waiting)return;
    clearTimeout(testTimer);waiting=false;
    msg.textContent=e.detail==='media'?'O navegador iniciou o piano. Ouviu? Volte aos instrumentos para usar este modo.':'O app enviou a nota para a saída de som. Se não ouviu, toque em Som alternativo.';
  });
  window.addEventListener('sounderror',()=>{
    if(panel.open){
      waiting=false;clearTimeout(testTimer);
      msg.textContent='O navegador não iniciou o som. Experimente a outra opção ou abra o app no navegador.';
    }else{
      stop();toast('Som indisponível. Abra a pasta com estrela e toque em Testar som.',3700);
    }
  });
  highlight();
}
// A timbre belongs to the keyboard track, so existing notes can change sound.
const toneBook=$('toneBook');
let example;
function toneColors(node,tone){
  node.style.setProperty('--light',tone.light);
  node.style.setProperty('--dark',tone.dark);
}
function paintTone(){
  const tone=timbreFor(song.timbre);
  band.dataset.timbre=tone.id;
  toneColors(band,tone);
  $('tone').textContent=tone.icon+' '+(tone.id==='piano'?'Sons':tone.name)+' ▾';
  $('lessonTone').textContent=tone.icon+' ▾';
  for(const id of ['tone','lessonTone'].filter(id=>$(id)))$(id).setAttribute('aria-label','Trocar som das teclas, atual: '+tone.name);
  for(const card of $('toneList').children)pressed(card,card.dataset.tone===tone.id);
}
for(const tone of timbres){
  const card=button($('toneList'),'toneCard',tone.name);
  toneColors(card,tone);
  card.dataset.tone=tone.id;
  element(card,'span','face').textContent=tone.icon;
  element(card,'strong','').textContent=tone.name;
  card.onclick=()=>{
    if(timbreFor(song.timbre)!==tone){
      snapshot();song.timbre=tone.id;paintTone();storeSong();
    }
    example?.stop(.04);
    example=sound.keyboard(tone.id,7,undefined,.7);
  };
}
$('tone').onclick=$('lessonTone').onclick=()=>{
  releaseAll();
  if(recording)finishTake(false);
  if(listening)stop();
  toneBook.showModal();toneBook.scrollTop=0;
};
$('toneDone').onclick=$('toneClose').onclick=()=>toneBook.close();
toneBook.onclose=()=>example?.stop(.08);
paintTone();

// Auditions use the same audio clock as playback, but never enter the saved song.
const beatBook=$('beatBook');
let chosen=null, fillIndex=0;
function showSelection(){
  Array.from($('beatList').children).forEach((card,i)=>{
    pressed(card,rhythms[i]===chosen);
    card.classList.toggle('audible',rhythms[i]===preview);
  });
  $('useBeat').disabled=!chosen;
  $('beatStatus').textContent=chosen?chosen.icon+' '+chosen.title+' · '+chosen.bpm+' bpm':'Toque para ouvir';
}
for(const item of rhythms){
  const card=button($('beatList'),'beatCard','Ouvir '+item.title);
  element(card,'span','picture').textContent=item.icon;
  const info=element(card,'span','');
  element(info,'strong','').textContent=item.title;
  const pattern=element(info,'span','pattern');
  for(const [r,row] of item.drums.entries()){
    const line=element(pattern,'span','');
    for(const hit of row)element(line,'i','').style.background=hit?ink[r]:'#dde4eb';
  }
  card.onclick=()=>{
    chosen=item;
    if(preview===item)stop();
    else start(false,item);
    showSelection();
  };
}
$('beats').onclick=()=>{
  stop();
  chosen=null;showSelection();
  beatBook.showModal();
  beatBook.scrollTop=0;
};
function cancelBeat(){stop();beatBook.close()}
$('beatClose').onclick=cancelBeat;
beatBook.oncancel=cancelBeat;
function applyBeat(item){
  stop();snapshot();
  song.drums=item.drums.map(row=>row.slice());
  song.bpm=item.bpm;
  currentPage=drumPart=0;
  drawGrid();storeSong();start();
  toast(item.icon+' '+item.title,950);
}
$('useBeat').onclick=()=>{
  if(!chosen)return;
  beatBook.close();applyBeat(chosen);
};
$('shuffle').onclick=()=>{
  const other=rhythms.filter(item=>item.drums.some((row,i)=>row.join('')!==song.drums[i].join('')));
  applyBeat(other[Math.floor(Math.random()*other.length)]);
};
function selectPart(part){
  stop();
  if(part===1&&beatLength()===8){
    snapshot();song.drums=extendBeat(song.drums);storeSong();
  }
  currentPage=drumPart=part;
  drawGrid();
}
$('partA').onclick=()=>selectPart(0);
$('partB').onclick=()=>selectPart(1);
$('fill').onclick=()=>{
  if(recording||queued)stop();
  snapshot();
  song.drums=withFill(song.drums,fills[fillIndex++%fills.length]);
  if(!running)currentPage=drumPart=1;
  drawGrid();storeSong();
  if(!running)start(false,null,8);
  toast('✨ Virada na parte B',900);
};

// LESSONS
// Lessons use a separate cursor so a long melody never replaces a recorded loop.
let lesson=null, position=0, listening=false, demoTimer, slow=false;
const catalog=$('catalog');
function browse(items){
  stop();
  $('catalogTitle').textContent=items===scales?'Explore as escalas':'Escolha uma música';
  $('choices').replaceChildren();
  const groups=items===scales?[{category:'Escalas',items}]:[
    {category:'Comece por aqui',items:tunes},
    ...moreTunes
  ];
  for(const group of groups){
    const heading=element($('choices'),'h2','group-title');
    heading.textContent=group.category;
    for(const item of group.items){
    const card=button($('choices'),'choice',item.title);
    element(card,'span','picture').textContent=item.icon;
    const info=element(card,'span','');
    element(info,'strong','').textContent=item.title;
    element(info,'small','').textContent=item.detail||item.steps.map(p=>labels[p%12]).join(' · ');
    card.onclick=()=>{
      catalog.close();
      lesson=item;
      $('mini').classList.add('learning');
      $('lesson').hidden=false;
      $('choose').textContent=item.icon+' '+item.title+' ▾';
      song.timbre??='piano';paintTone();
      position=0;
      showLesson();
    };
    }
  }
  catalog.showModal();
  catalog.scrollTop=0;
}
function showLesson(){
  const done=position===lesson.notes.length;
  const target=lesson.notes[position]?.[0];
  for(const [p,k] of whites.entries()){
    k.classList.toggle('target',target===p);
    k.classList.toggle('muted',!!lesson.steps&&!lesson.steps.includes(p));
  }
  const strip=$('sequence');
  strip.replaceChildren();
  const first=Math.floor(Math.min(position,lesson.notes.length-1)/8)*8;
  lesson.notes.slice(first,first+8).forEach(([p,beats],offset)=>{
    const i=first+offset;
    const tile=button(strip,'tile',whites[p].getAttribute('aria-label')+', nota '+(i+1));
    tile.style.setProperty('--glow',paints[p]);
    tile.style.setProperty('--duration',beats*24+'%');
    tile.textContent=labels[p%12];
    tile.classList.toggle('current',i===position);
    tile.classList.toggle('past',i<position);
    tile.onclick=()=>{
      stop();position=i;showLesson();
      sound.keyboard(song.timbre,p,undefined,.45);
      pulse(whites[p],'sounding',450);
    };
  });
  $('progress').textContent=done?'⭐ Muito bem!':(listening?'Ouça e acompanhe':'Toque na tecla com a estrela')+'   ·   '+(position+1)+' / '+lesson.notes.length;
  $('listen').textContent=listening?'■ Parar':'▶ Ouvir';
  pressed($('play'),listening);
  $('play').setAttribute('aria-label',listening?'Parar':'Ouvir '+lesson.title);
}
function advanceLesson(p){
  if(!lesson||listening||lesson.notes[position]?.[0]!==p)return;
  position++;
  showLesson();
  if(position===lesson.notes.length)sparkle(whites[p],'#ffcc28','★');
}
function stopDemo(){
  clearTimeout(demoTimer);
  if(!listening)return;
  listening=false;
  showLesson();
}
function leaveLesson(){
  stop();
  lesson=null;buttons();
  $('mini').classList.remove('learning');
  $('lesson').hidden=true;
  for(const k of whites)k.classList.remove('muted','target');
}
async function toggleDemo(){
  const wasPlaying=listening;
  stop();
  if(wasPlaying)return;
  const request=++token;
  listening=true;
  position=0;
  showLesson();
  try{await sound.unlock()}catch{
    if(request===token){stop();sound.fail()}
    return;
  }
  if(request!==token)return;
  let next=sound.time;
  function playNote(){
    if(request!==token)return;
    if(position===lesson.notes.length){position=0;stopDemo();return}
    const [p,beats]=lesson.notes[position];
    const seconds=beats*60/lesson.bpm*(slow?1.65:1);
    sound.keyboard(song.timbre,p,next,seconds*.84,true);
    pulse(whites[p],'sounding',seconds*840);
    showLesson();
    next=Math.max(next,sound.time)+seconds;
    demoTimer=setTimeout(()=>{position++;playNote()},(next-sound.time)*1000);
  }
  playNote();
}
$('tunes').onclick=()=>browse(tunes);
$('scales').onclick=()=>browse(scales);
$('choose').onclick=()=>browse(lesson.steps?scales:tunes);
$('dismiss').onclick=()=>catalog.close();
$('leave').onclick=leaveLesson;
$('listen').onclick=toggleDemo;
$('practice').onclick=()=>{stop();position=0;showLesson()};
$('slow').onclick=()=>{slow=!slow;pressed($('slow'),slow)};
setupInput();setView('kit');controls();audioTools();buttons();storeSong();
sound.prime();
if(!globalThis.offlineSamples && 'serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
}
