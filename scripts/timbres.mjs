// One isolated C per instrument. The middle key plays the sample at its native
// rate, keeping HTMLAudio playback between 0.5x and 2x across the keyboard.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
const {sin,exp,PI,tanh}=Math;
const rate=24000, tau=2*PI;
const instruments={
  // Plucked C3. Upper partials help the low notes carry on small speakers.
  low:(x,t)=>tanh(1.4*(sin(x)+.64*sin(2*x)+.35*sin(3*x)+
    exp(-9*t)*(.45*sin(5*x)+.32*sin(7*x))))*exp(-1.55*t),
  robot:(x,t)=>sin(x+(1.55+.78*sin(tau*4*t))*sin(2*x))*
    (.72+.28*tanh(5*sin(tau*8*t)))*exp(-.52*t),
  bells:(x,t)=>sin(x)*exp(-1.65*t)+.53*sin(2.01*x)*exp(-3*t)+
    .33*sin(3.94*x)*exp(-4*t)+.17*sin(6.12*x)*exp(-8*t),
  pixel:(x,t)=>[1,3,5,7,9].reduce((sum,n)=>sum+sin(n*x)/n,0)*
    (t<.09?1:.68+.32*exp(-60*(t-.09)))*exp(-.85*t),
  flute:(x,t)=>{
    const air=1-exp(-46*t), phase=x+.32*air*sin(tau*5*t);
    return air*(sin(phase)+.14*sin(2*phase)+.06*sin(3*phase))*
      (.94+.06*sin(tau*5*t))*exp(-.36*t);
  },
  wood:(x,t)=>sin(x)*exp(-5*t)+.65*sin(4*x)*exp(-17*t)+.4*sin(9.15*x)*exp(-43*t),
  space:(x,t)=>(sin(x)+.48*sin(x*1.005)+.38*sin(x*.996)+
    .24*sin(2*x+1.4*sin(tau*2*t)))*(1-exp(-28*t))*exp(-.61*t)
};
for(const [id,synth] of Object.entries(instruments)){
  const frames=rate*(id==='wood'?1:3);
  const frequency=440*2**((id==='low'?-21:3)/12);
  const samples=new Float64Array(frames);
  let peak=0,energy=0;
  for(let i=0;i<frames;i++){
    const t=i/rate;
    const y=synth(tau*frequency*t,t)*Math.min(1,t/.004,(frames-i-1)/(.14*rate));
    samples[i]=y;
    peak=Math.max(peak,Math.abs(y));
    if(t<.2)energy+=y*y;
  }
  const gain=Math.min(.76/peak,(id==='low' ? .32 : .24)/Math.sqrt(energy/(rate*.2)));
  const wav=Buffer.alloc(44+frames*2);
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);
  wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
  wav.write('data',36);wav.writeUInt32LE(frames*2,40);
  samples.forEach((v,i)=>wav.writeInt16LE(Math.round(v*gain*32767),44+i*2));
  writeFileSync(join(process.argv[2]||'dist/sounds',id+'.wav'),wav);
}
