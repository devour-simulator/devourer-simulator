import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
let source=await readFile('scripts/check-royale.mjs','utf8');
source=source.replace("from 'three'",`from '${pathToFileURL(resolve('node_modules/three/build/three.module.js')).href}'`);
source=source.slice(0,source.indexOf('for(let i=0;i<900;i++)mass.update(.1);'))+`
for(let i=0;i<320;i++)mass.update(.1);
const samples=[];for(let i=0;i<120;i++){const start=performance.now();mass.update(.05);samples.push(performance.now()-start);}
samples.sort((a,b)=>a-b);console.log('CPU_BENCH',JSON.stringify({actors:mass.actors.filter(a=>a.hp>0).length,averageMs:samples.reduce((a,b)=>a+b,0)/samples.length,p95Ms:samples[Math.floor(samples.length*.95)]}));`;
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
