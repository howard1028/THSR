import {readFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';

const base = 'https://howard1028.github.io/THSR/';
const files = ['index.html','data.js','rail.js','app.js','style.css','train.svg','landscape.svg'];
const attempts = process.argv.includes('--wait')?12:1;
const normalize=s=>s.replaceAll('\r\n','\n');
for(let i=0;i<attempts;i++) {
  try {
    await Promise.all(files.map(async file=>{
      const url = new URL(file==='index.html'?'':file,base);
      url.searchParams.set('verify',Date.now());
      const res = await fetch(url,{signal:AbortSignal.timeout(12000)});
      assert.equal(res.status,200,file+' HTTP '+res.status);
      const local=await readFile(new URL('../docs/'+file,import.meta.url),'utf8');
      assert(normalize(local)===normalize(await res.text()),file+' version differs');
    }));
    console.log('Verified public HTTPS site, all '+files.length+' files match.');
    break;
  } catch(err) {
    if (i+1===attempts) throw err;
    console.log(err.message+' – waiting for Pages propagation');
    await delay(10000);
  }
}
