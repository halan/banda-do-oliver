// Bundle the exact same app for opening from Android's Downloads folder.
import fs from 'node:fs';
const read=name=>fs.readFileSync('dist/'+name,'utf8');
const data=name=>fs.readFileSync('dist/'+name).toString('base64');
let page=read('index.html').replace(/<link rel="manifest".+\n/,'');
page=page.replace(/<link rel="preload".+\n/g,'');
const wav={};
for(const n of ['bass','snare','cymbal','tom','piano','low','robot','bells','pixel','flute','wood','space']) wav[n]=data('sounds/'+n+'.wav');
page=page.replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace('<script src="./sounds.js"></script>',()=>'<script>globalThis.offlineSamples='+JSON.stringify(wav)+';\n'+read('sounds.js')+'</script>')
  .replace('<script src="./rhythms.js"></script>',()=>'<script>'+read('rhythms.js')+'</script>')
  .replace('<script src="./lessons.js"></script>',()=>'<script>'+read('lessons.js')+'</script>')
  .replace('<script src="./app.js"></script>',()=>'<script>'+read('app.js')+'</script>');
for(const name of ['kit.webp','keys.webp','oliver-192.png']){
  page=page.replaceAll('./img/'+name, 'data:image/'+name.split('.')[1]+';base64,'+data('img/'+name));
}
fs.writeFileSync('dist/Banda-do-Oliver.html',page);
