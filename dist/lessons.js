'use strict';
// Monophonic reductions of the historical scores listed in README.md.
// Each pair is [semitones from middle C, beats]. Fractions preserve the rhythm.
const phrase=(...notes)=>notes.map(n=>Array.isArray(n)?n:[n,1]);
const melody=(text)=>text.trim().split(/\s+/).map(token=>{
  const [name,duration='1']=token.split(':');
  const pitch={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[name[0]]+
    (name.includes('#')?1:name.includes('b')?-1:0)+12*(Number(name.at(-1))-4);
  return [pitch,Number(duration)];
});
const star=phrase(0,0,7,7,9,9,[7,2],5,5,4,4,2,2,[0,2]);
const middle=phrase(7,7,5,5,4,4,[2,2]);
const joy=phrase(4,4,5,7,7,5,4,2,0,0,2,4);
const twice=part=>[...part,...part];
const tunes=[
  {icon:'⭐',title:'Brilha, Estrelinha',detail:'Tema de Mozart · K. 265',bpm:100,
    notes:[...star,...twice(middle),...star]},
  {icon:'🔔',title:'Frei João',detail:'Cantiga francesa · Frère Jacques',bpm:90,
    notes:[...twice(phrase(5,7,9,5)),...twice(phrase(9,10,[12,2])),
      ...twice(phrase([12,.5],[14,.5],[12,.5],[10,.5],9,5)),...twice(phrase(5,0,[5,2]))]},
  {icon:'☀️',title:'Ode à Alegria',detail:'Beethoven · 9ª Sinfonia, início do tema',bpm:100,
    notes:[...joy,...phrase([4,1.5],[2,.5],[2,2]),...joy,...phrase([2,1.5],[0,.5],[0,2])]},
  {icon:'👑',title:'Minueto em Sol',detail:'Petzold · Primeiros 8 compassos',bpm:84,
    notes:phrase(14,[7,.5],[9,.5],[11,.5],[12,.5],14,7,7,
      16,[12,.5],[14,.5],[16,.5],[18,.5],19,7,7,
      12,[14,.5],[12,.5],[11,.5],[9,.5],11,[12,.5],[11,.5],[9,.5],[7,.5],
      6,[7,.5],[9,.5],[11,.5],[7,.5],[9,3])}
];
// Public-domain source melodies are in original keys. The Happy Birthday
// melody is brief and supplied as a wordless instrumental theme. Local status
// of that title and of individual arrangements can differ between countries.
const moreTunes=[
  {category:'Natal',items:[
    {icon:'❄️',source:'Franz Xaver Gruber, 1818', title:'Noite Feliz',detail:'Gruber · 1818',bpm:82,notes:melody('G4:1.5 A4:0.5 G4:1.5 E4:0.5 G4:1.5 A4:0.5 G4:3 E4:1 D4:1 C4:3 D4:1 C4:1 A3:3').map(([p,d])=>[p+12,d])},
    {icon:'🛷',source:'James Lord Pierpont, 1857', title:'Jingle Bells',detail:'Pierpont · 1857',bpm:112,notes:melody('E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4 D4 E4:4 F4 F4 F4 F4 F4 E4 E4 E4 E4 D4 D4 E4 D4 G4:3')},
    {icon:'🌿',source:'melodia galesa, publicada em 1784', title:'Deck the Halls',detail:'Cantiga galesa · século XVI',bpm:108,notes:melody('G4:1 F4:1 E4:1 D4:1 C4:1 D4:1 E4:1 F4:1 G4:2 G4:2 A4:1 G4:1 F4:1 E4:1 D4:2 D4:2 E4:1 D4:1 C4:1 B3:1 A3:1 G3:1 A3:1 B3:1 C4:3').map(([p,d])=>[p+12,d])}
  ]},
  {category:'Parabéns',items:[
    {icon:'🎂',source:'tema tradicional, sem letra', title:'Parabéns pra Você',detail:'Tema tradicional · instrumental',bpm:104,notes:melody('G4:0.75 G4:0.25 A4 G4 C5:2 B4:3 G4:0.75 G4:0.25 A4 G4 D5:2 C5:3 G4:0.75 G4:0.25 G5 E5 C5 B4 A4 F5:0.75 F5:0.25 E5 C5 D5 C5:2')}
  ]},
  {category:'Infantis',items:[
    {icon:'🐑',source:'cantiga inglesa tradicional', title:'Baa, Baa, Black Sheep',detail:'Cantiga inglesa · tradição oral',bpm:96,notes:phrase(0,0,7,7,9,9,[9,2],7,5,5,4,4,2,2,[0,2],7,7,5,5,4,4,[2,2],7,7,5,5,4,4,[2,2])},
    {icon:'🕷️',source:'tema original com notas e ritmo novos', title:'A Dona Aranha',detail:'Melodia tradicional · tema original',bpm:106,notes:phrase(0,2,2,4,5,5,5,5,5,4,4,2,0,[0,2],2,2,4,5,5,5,5,5,4,2,0,[0,2])},
    {icon:'🦆',source:'arranjo instrumental com notas novas', title:'Mary Had a Little Lamb',detail:'Cantiga infantil · melodia tradicional',bpm:92,notes:melody('G4 E4 D4 E4 G4:2 G4:2 E4:2 E4:2 G4 G4 B4:2 G4 E4 D4 E4 G4:2 G4:2 E4 E4 G4 E4 D4:2')}
  ]},
  {category:'De ninar',items:[
    {icon:'🌙',source:'Johannes Brahms, Op. 49 nº 4, 1868', title:'Brahms · Canção de Ninar',detail:'Wiegenlied · Op. 49 nº 4 · 1868',bpm:68,notes:melody('D4:1 F4:1 D4:1 F4:1 D4:1 F4:1 D4:1 F4:1 D4:1 F4:1 D4:1 F4:1 D4:1 F4:1 D4:1 F4:1 D4:1 F4:1 D4:1 F4:1 D4:1 F4:1 D4:1 F4:1 D4:1 F4:1 D4:1 F4:1 D4:1 F4:1 D4:1 F4:1')},
    {icon:'✨',title:'Brilha, Estrelinha · bem lento',detail:'Tema de Mozart · para ninar',bpm:62,notes:star.map(([p,b])=>[p,b*1.5])}
  ]}
];
const repertoire=[...tunes,...moreTunes.flatMap(group=>group.items)];
const scales=[
  ['🌞','Dó maior',[0,2,4,5,7,9,11,12]],
  ['🌙','Lá menor',[9,11,12,14,16,17,19,21]],
  ['🌈','Pentatônica de Dó',[0,2,4,7,9,12]],
  ['🌱','Sol maior',[7,9,11,12,14,16,18,19]]
].map(([icon,title,steps])=>({icon,title,steps,bpm:96,
  notes:phrase(...steps,...steps.slice(0,-1).reverse())}));
