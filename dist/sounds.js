// Shared by touch, playback, lessons and the offline media player.
const timbres=[
  {id:'piano',name:'Piano',icon:'🎹',light:'#fff3d6',dark:'#344769'},
  {id:'low',name:'Baixo',icon:'🎸',light:'#ffc68d',dark:'#863e23'},
  {id:'robot',name:'Robô',icon:'🤖',light:'#9eeafa',dark:'#105778'},
  {id:'bells',name:'Sinos',icon:'🔔',light:'#ffe788',dark:'#a35a10'},
  {id:'pixel',name:'Arcade',icon:'👾',light:'#d0ff8e',dark:'#3c3079'},
  {id:'flute',name:'Flauta',icon:'🐦',light:'#aaf3d8',dark:'#107466'},
  {id:'wood',name:'Marimba',icon:'🪵',light:'#ffb798',dark:'#913432'},
  {id:'space',name:'Galáxia',icon:'🪐',light:'#d9c1ff',dark:'#503086'}
];
const timbreFor=id=>timbres.find(t=>t.id===id)||timbres[0];
const sound = (() => {
  const files=['cymbal','snare','bass','tom',...timbres.map(t=>t.id)];
  const urls=files.map(n=>globalThis.offlineSamples
    ? 'data:audio/wav;base64,'+globalThis.offlineSamples[n] : './sounds/'+n+'.wav');
  const Context=window.AudioContext || window.webkitAudioContext;
  const voices=new Set(), pools=files.map(()=>[]);
  const routeKey='oliver-output-v2';
  let direct=!!Context;
  try {if(localStorage.getItem(routeKey)==='media')direct=false}catch{}
  let context,output,meter,buffers,decoding,raw;
  const root=document.documentElement;
  function selectRoute(preferWeb) {
    stop();
    direct=!!(preferWeb&&Context);
    root.dataset.route=direct?'web':'media';
    try {localStorage.setItem(routeKey,root.dataset.route)}catch{}
  }
  function mediaSession(){
    try {
      if(navigator.audioSession && navigator.audioSession.type!=='playback')navigator.audioSession.type='playback';
    } catch {}
  }
  function readFile(index){
    if(globalThis.offlineSamples){
      const binary=atob(globalThis.offlineSamples[files[index]]);
      const bytes=new Uint8Array(binary.length);
      for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
      return Promise.resolve(bytes.buffer);
    }
    return fetch(urls[index]).then(r=>{
      if(!r.ok)throw Error('sample');
      return r.arrayBuffer();
    });
  }
  function prime(){
    root.dataset.route=direct?'web':'media';
    if(!raw)raw=Promise.all(files.map((_,i)=>readFile(i))).catch(()=>{raw=null;return null});
    return raw;
  }
  function init(){
    if(!context||context.state==='closed'){
      try{context=new Context({latencyHint:'interactive'})}catch{context=new Context()}
      output=context.createGain();output.gain.value=.87;
      const limiter=context.createDynamicsCompressor();
      limiter.threshold.value=-7;limiter.knee.value=5;limiter.ratio.value=14;
      limiter.attack.value=.001;limiter.release.value=.12;
      meter=context.createAnalyser();meter.fftSize=2048;
      output.connect(limiter).connect(meter).connect(context.destination);
      decoding=null;buffers=null;
    }
    if(!decoding)decoding=prime().then(data=>{
      if(!data)throw Error('samples');
      return Promise.all(data.map(file=>context.decodeAudioData(file.slice(0))));
    }).then(b=>{buffers=b;root.dataset.audio='ready'}).catch(e=>{decoding=null;throw e});
  }
  function unlock(){
    mediaSession();
    if(!direct)return Promise.resolve();
    try{
      init();
      const ready=context.state==='running'?decoding:Promise.all([context.resume(),decoding]);
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('timeout')),3000);
        ready.then(()=>{clearTimeout(timer);resolve()},e=>{clearTimeout(timer);reject(e)});
      });
    }catch(e){return Promise.reject(e)}
  }
  function now(){return direct?(context?.currentTime||0):performance.now()/1000}
  function signal(peak){
    root.dataset.audio='playing';
    root.dataset.peak=String(peak);
    window.dispatchEvent(new CustomEvent('signal',{detail:peak}));
  }
  function checkOutput(start){
    const data=new Float32Array(meter.fftSize);
    const end=performance.now()+800;
    function check(){
      if(!direct||performance.now()>end)return;
      if(now()>=start){
        meter.getFloatTimeDomainData(data);
        let peak=0;
        for(const v of data)peak=Math.max(peak,Math.abs(v));
        if(peak>.002){signal(Math.round(peak*1000)/1000);return}
      }
      requestAnimationFrame(check);
    }
    requestAnimationFrame(check);
  }
  function fail(){
    root.dataset.audio='error';
    window.dispatchEvent(new Event('sounderror'));
  }
  function getPlayer(i){
    // Reuse elements that have already received a direct user gesture.
    const pool=pools[i];
    let player=pool.find(p=>!p.busy);
    if(!player){
      if(pool.length>=12){player=pool[0];player.busy?.stop()}
      else{
        player=new Audio(urls[i]);player.preload='auto';player.setAttribute('playsinline','');
        player.preservesPitch=false;player.webkitPreservesPitch=false;
        pool.push(player);
      }
    }
    return player;
  }
  function voice(instrument,pitch=0,when,hold,sequenced=false){
    const rate=instrument<4 ? 1 : instrument===4
      ? (261.625565/261.15)*2**(pitch/12)
      : 2**((pitch-12)/12);
    let timeout,cutoff;
    const v={sequenced,done:false,stop(delay=.12){
      if(v.done)return;
      v.done=true;clearTimeout(timeout);clearTimeout(cutoff);voices.delete(v);
      if(v.player){
        const p=v.player;p.onended=p.onplaying=p.onerror=null;
        p.pause();p.busy=null;v.player=null;
      }
      if(v.src&&direct){
        const t=context.currentTime;
        v.gain.gain.cancelScheduledValues(t);
        if(v.start>t)v.src.stop();
        else{v.gain.gain.setTargetAtTime(0,t,delay/4);v.src.stop(t+delay*1.3)}
      }
    }};
    voices.add(v);
    function webVoice(){
      if(v.done||!direct)return;
      const src=context.createBufferSource(),gain=context.createGain(),t=Math.max(when||0,context.currentTime);
      src.buffer=buffers[instrument];src.playbackRate.value=rate;
      src.connect(gain).connect(output);
      Object.assign(v,{src,start:t,gain});
      if(v.shortTap)hold=.14;
      if(hold!=null)gain.gain.setTargetAtTime(0,t+hold,.055);
      src.onended=()=>{voices.delete(v);src.disconnect();gain.disconnect();v.src=null;v.done=true};
      src.start(t);
      if(hold!=null)src.stop(t+hold+.34);
      if(document.getElementById('soundTest').open)checkOutput(t);
    }
    function mediaVoice(){
      if(v.done||direct)return;
      try{
        const p=getPlayer(instrument);
        v.player=p;p.busy=v;
        p.currentTime=0;p.playbackRate=rate;p.muted=false;p.volume=.85;
        p.onplaying=()=>{
          if(v.done)return;
          signal('media');
          if(hold!=null)cutoff=setTimeout(()=>v.stop(),hold*1000+100);
        };
        p.onended=()=>v.stop();
        p.onerror=()=>{if(!v.done){v.stop();fail()}};
        const played=p.play();
        if(played)played.catch(()=>{if(!v.done){v.stop();fail()}});
      }catch{v.stop();fail()}
    }
    if(!direct){
      mediaSession();
      const ms=(when-now())*1000;
      if(ms>2)timeout=setTimeout(mediaVoice,ms);
      else mediaVoice();
    }else if(buffers&&context.state==='running')webVoice();
    else unlock().then(webVoice).catch(()=>{if(!v.done){v.stop();fail()}});
    return v;
  }
  function stop(){for(const v of voices)v.stop(.045)}
  function wake(){
    if(direct&&context&&context.state!=='running')unlock().catch(()=>{});
  }
  function keyboard(id,pitch,when,hold,sequenced){
    return voice(files.indexOf(timbreFor(id).id),pitch,when,hold,sequenced);
  }
  return {prime,unlock,voice,keyboard,stop,fail,wake,selectRoute,get direct(){return direct},
    get supported(){return !!Context},get time(){return now()}};
})();
