'use strict';
// Each digit marks a hit on the eight-step grid. Row order matches the kit.
function rhythm(icon,title,bpm,a,b){
  const drums=a.map((hits,r)=>Array.from({length:b?16:8},(_,i)=>
    Number((i<8?hits:b[r]).includes(String(i%8+1)))));
  return {icon,title,bpm,drums};
}
const rhythms=[
  rhythm('🐘','Passo pesado',72,['15','37','15','8']),
  rhythm('🚂','Trenzinho',104,['1357','37','1458',''],['1357','37','145','68']),
  rhythm('🎸','Rock',112,['12345678','37','156',''],['123456','378','145','68']),
  rhythm('🪩','Disco',120,['2468','37','1357','']),
  rhythm('🌴','Reggae',80,['2468','37','37','8']),
  rhythm('🪗','Baião',96,['1357','27','1458','36'],['1357','27','145','368']),
  rhythm('🐸','Pula-pula',92,['26','48','136','57']),
  rhythm('🚀','Foguete',132,['1357','37','125','68'],['12345','367','15','78']),
  rhythm('🦁','Na selva',88,['1','48','15','2367'],['15','4','16','3578']),
  rhythm('🤖','Robô',108,['248','37','1356','4']),
  rhythm('🏖️','Samba',100,['1357','247','3458','16'],['1357','2478','348','56']),
  rhythm('🥁','Fanfarra',116,['15','234678','15',''],['15','2367','15','48'])
];
const fills=[
  ['','56','5','78'],
  ['8','57','58','6'],
  ['5','78','5','56'],
  ['68','6','57','8']
];
function extendBeat(rows){
  return rows.map(row=>row.length===8?[...row,...row]:row.slice());
}
function withFill(rows,fill){
  return extendBeat(rows).map((row,r)=>{
    for(let i=4;i<8;i++)row[8+i]=Number(fill[r].includes(String(i+1)));
    return row;
  });
}
