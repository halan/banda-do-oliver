import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, cpSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { Script } from 'node:vm';
const read = name => readFileSync(join('dist', name));
const standalone = read('Banda-do-Oliver.html').toString();
test('JavaScript do app, do áudio, do cache e do HTML avulso compila', () => {
  for (const file of ['app.js','rhythms.js','lessons.js','sounds.js','sw.js']) new Script(read(file).toString(), {filename:file});
  const inline = [...standalone.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(inline.length, 4);
  for (const [,source] of inline) new Script(source);
});
test('o HTML independente contém as doze amostras de áudio e as duas telas', () => {
  assert.doesNotMatch(standalone, /<script[^>]+src=|<link rel="stylesheet"|<img [^>]*src="\.\//i);
  for(const name of ['bass','snare','tom','cymbal','piano','low','robot','bells','pixel','flute','wood','space']){
    const wav = read('sounds/'+name+'.wav');
    assert.equal(wav.toString('ascii',0,4),'RIFF');
    assert.equal(wav.toString('ascii',8,12),'WAVE');
    assert.ok(wav.length>44 && wav.subarray(44).some(byte=>byte!==0));
    assert.ok(standalone.includes(wav.toString('base64')), name);
  }
  for(const image of ['keys.webp','kit.webp','oliver-192.png'])
    assert.ok(standalone.includes(read('img/'+image).toString('base64')),image);
});
test('manifesto da PWA aponta para ícones existentes com dimensões corretas', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  for (const {src,sizes} of manifest.icons) {
    const image = read(src);
    assert.equal(image.readUInt32BE(16)+'x'+image.readUInt32BE(20),sizes);
  }
});
test('o gerador reproduz o HTML distribuído sem alterar a pasta de trabalho', t => {
  const temp=mkdtempSync(join(tmpdir(),'banda-do-oliver-'));
  t.after(()=>rmSync(temp,{recursive:true,force:true}));
  cpSync('dist', join(temp,'dist'),{recursive:true});
  cpSync('build-offline.mjs',join(temp,'build-offline.mjs'));
  rmSync(join(temp,'dist/Banda-do-Oliver.html'));
  execFileSync(process.execPath,['build-offline.mjs'],{cwd:temp});
  const result=readFileSync(join(temp,'dist/Banda-do-Oliver.html'),'utf8');
  assert.ok(result===standalone, 'Execute npm run build para atualizar o HTML avulso.');
});
const repertoire = new Script(read('lessons.js').toString()+'\n;({tunes,scales,all:repertoire,melody})').runInNewContext();
test('as melodias cabem nas duas oitavas e preservam o número de tempos', () => {
  assert.deepEqual(Array.from(repertoire.tunes,t=>t.notes.reduce((sum,[,beats])=>sum+beats,0)),[48,32,32,24]);
  for(const item of [...repertoire.tunes,...repertoire.scales]){
    assert.ok(item.bpm>0);
    for(const [p,beats] of item.notes){
      assert.ok(Number.isInteger(p)&&p>=0&&p<=24);
      assert.ok(beats>0);
    }
  }
});
test('cada escala sobe uma oitava e desce pelas mesmas notas', () => {
  for(const {steps,notes} of repertoire.scales){
    assert.equal(steps.at(-1)-steps[0],12);
    assert.ok(steps.every((p,i)=>!i||p>steps[i-1]));
    assert.deepEqual(Array.from(notes,([p])=>p),[...steps,...steps.slice(0,-1).reverse()]);
  }
});
const beats = new Script(read('rhythms.js').toString()+'\n;({rhythms,fills,extendBeat,withFill})').runInNewContext();
test('as 12 batidas são distintas e usam quatro peças em 8 ou 16 passos',()=>{
  assert.equal(beats.rhythms.length,12);
  assert.equal(new Set(beats.rhythms.map(item=>JSON.stringify(item.drums))).size,12);
  for(const {drums,bpm} of beats.rhythms){
    assert.ok(bpm>=60 && bpm<=156);
    assert.equal(drums.length,4);
    assert.ok([8,16].includes(drums[0].length));
    assert.ok(drums.every(row=>row.length===drums[0].length&&row.every(v=>v===0||v===1)));
  }
});
test('B copia A sem alterar o original e as viradas preservam os primeiros 12 passos',()=>{
  for(const {drums} of beats.rhythms){
    const before=JSON.stringify(drums);
    const extended=beats.extendBeat(drums);
    for(const [i,row] of drums.entries()){
      assert.equal(extended[i].length,16);
      assert.notEqual(extended[i],row);
      if(row.length===8)assert.deepEqual(extended[i].slice(8),row);
    }
    const endings=beats.fills.map(fill=>{
      const result=beats.withFill(drums,fill);
      result.forEach((row,i)=>assert.deepEqual(row.slice(0,12),extended[i].slice(0,12)));
      return JSON.stringify(result);
    });
    assert.equal(new Set(endings).size,4);
    assert.equal(JSON.stringify(drums),before);
  }
});
test('os sete novos timbres têm uma fundamental em Dó, sem saturação, e estão no cache',()=>{
  const cache=read('sw.js').toString();
  for(const id of ['low','robot','bells','pixel','flute','wood','space']){
    assert.ok(cache.includes("'"+id+"'"));
    const wav=read('sounds/'+id+'.wav');
    const rate=wav.readUInt32LE(24);
    const samples=Array.from({length:rate/2},(_,i)=>wav.readInt16LE(44+2*i)/32768);
    assert.ok(samples.every(x=>Math.abs(x)<.8));
    // Compare the expected fundamental to the two adjacent semitones.
    const power=semitones=>{
      const hz=(id==='low'?130.81278:523.25113)*2**(semitones/12);
      let re=0,im=0;
      for(let i=0;i<samples.length;i++){
        const phase=2*Math.PI*i*hz/rate;
        re+=samples[i]*Math.cos(phase);
        im+=samples[i]*Math.sin(phase);
      }
      return Math.hypot(re,im)/samples.length;
    };
    assert.ok(power(0)>Math.max(.02,3*power(-1),3*power(1)),id);
  }
});

test('as 13 músicas do guia usam posições relativas ao Dó 4',()=>{
  assert.deepEqual(Array.from(repertoire.melody('C4 G4 C5 C6'),n=>n[0]),[0,7,12,24]);
  assert.equal(repertoire.all.length,13);
  for(const song of repertoire.all){
    assert.ok(song.notes.length>0,song.title);
    for(const [pitch,duration] of song.notes){
      assert.ok(Number.isInteger(pitch)&&pitch>=0&&pitch<=24,song.title+' pitch '+pitch);
      assert.ok(Number.isFinite(duration)&&duration>0,song.title+' duration');
    }
  }
});

test('a edição offline e o Android dispensam acesso ao microfone',()=>{
  assert.doesNotMatch(standalone,/getUserMedia|earOpen|setupEar/);
  assert.doesNotMatch(read('sw.js').toString(),/ear\.js/);
  assert.doesNotMatch(readFileSync('android/AndroidManifest.xml','utf8'),/RECORD_AUDIO|hardware\.microphone/);
  assert.doesNotMatch(readFileSync('android/MainActivity.java','utf8'),/RESOURCE_AUDIO_CAPTURE/);
});
