import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const math=Object.create(Math);let seed=89127;
math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const context=vm.createContext({window:{},Math:math,console});
vm.runInContext((await readFile('royale.js','utf8')).replace('window.DevourRoyale={','window.GunplayTest=Royale;window.DevourRoyale={'),context);
const R=context.window.GunplayTest,W=context.window.DevourRoyale.weapons;
function setup(key='rifle'){
 const g=Object.create(R.prototype),sounds=[];
 const p={x:1000,y:1000,altitude:0,air:'ground',hp:250,armor:0,radius:18,angle:0,pitch:0,player:true,mode:'gun',guns:[{key,loaded:100}],slot:0,ammo:{heavy:100},cooldown:0};
 Object.assign(g,{player:p,firstPerson:true,time:0,bullets:[],host:{sound:(...args)=>sounds.push(args)}});return {g,p,sounds};
}
for(const key of ['rifle','akm','scar','mini14','sniper','awm']){
 const {g,p}=setup(key),w=W[key];p.scoped=true;
 const standing=g.shotSpread(p,w);p.moving=true;const moving=g.shotSpread(p,w);
 assert.ok(moving>standing*1.5,`${key}移动射击明显更散`);
 p.moving=false;p.crouched=true;assert.ok(g.shotSpread(p,w)<standing,'蹲射更稳');
 p.jumpHeight=12;assert.ok(g.shotSpread(p,w)>moving,'跳射更散');
}
const {g,p,sounds}=setup();p.scoped=true;
g.attack(p);assert.equal(sounds[0][0],'gunshot');assert.equal(sounds[0][1].kind,'rifle');
const firstPitch=Math.asin(g.bullets[0].vh/W.rifle.speed);
for(let shot=1;shot<10;shot++){
 for(let frame=0;frame<7;frame++){g.updateGunHandling(p,1/60);g.time+=1/60;}
 p.cooldown=0;g.attack(p);
}
assert.ok(p.recoilPitch>.015,'连射有累计抬枪');assert.ok(p.bloom>.006,'连射累积散布');
const lastPitch=Math.asin(g.bullets.at(-1).vh/W.rifle.speed);assert.ok(lastPitch>firstPitch+.01,'后坐力实际进入后续弹道');
const aimBefore=g.gunAim(p).pitch;p.pitch-=.025;assert.ok(g.gunAim(p).pitch<aimBefore-.024,'玩家能向下压枪');
const loaded=p.guns[0].loaded,bloom=p.bloom;assert.equal(g.attack(p),false);assert.equal(p.guns[0].loaded,loaded);assert.equal(p.bloom,bloom,'冷却中不会产生假射击/后坐力');
for(let i=0;i<180;i++)g.updateGunHandling(p,1/60);
assert.ok(p.recoilPitch<.00001&&p.bloom<.00001&&p.gunKick<.00001,'停火后平滑复位');
const sniper=setup('sniper');sniper.g.attack(sniper.p);g.updateGunHandling(p,1/60);sniper.g.updateGunHandling(sniper.p,1/60);
assert.ok(sniper.p.gunKick>1,'狙击枪有强枪体后冲');assert.ok(sniper.p.recoilPitch>.03,'狙击枪明显抬镜');assert.ok(W.sniper.interval>=3&&W.awm.interval>=3,'不改变栓狙慢射速');
const bot={...sniper.p,player:false,x:1100,cooldown:0,guns:[{key:'awm',loaded:5,pickedUp:true}]};g.attack(bot);assert.equal(sounds.at(-1)[1].remote,true,'附近敌人枪声带距离/方向');
for(const key of ['sniper','awm']){
 const {g,p}=setup(key);p.scoped=true;g.blocks=[{x:2000,y:1000,r:35,height:90}];g.actors=[p];g.attack(p);
 assert.equal(g.gunSmoke.length,1,'开枪产生枪口烟');assert.equal(g.gunSmoke[0].sniper,true);
 g.updateBullets(1/60);assert.equal(g.bullets.length,0,'高速狙击弹一帧内命中墙体');assert.equal(g.shotTraces.length,1,'实际子弹消失后仍有短暂可见弹迹');
 const t=g.shotTraces[0];assert.ok(t.to.x>=1960&&t.to.x<=2040,'弹迹在真实墙体处截止');assert.ok(t.total<=.12,'橙红色弹迹不能慢吞吞飞行');
 const age=t.age;assert.equal(g.shotTraces[0].age,age,'绘制不推进特效时间');g.updateShotVisuals(.13);assert.equal(g.shotTraces.length,0,'弹迹快速消退');
 assert.equal(g.gunSmoke.length,1,'枪口烟比弹迹持续更久');g.updateShotVisuals(1.3);assert.equal(g.gunSmoke.length,0,'烟雾到时消散');
}

// 用音频节点替身检查缓存、音量/静音、远处衰减、声部上限与清理。
const sources=[];let buffers=0;
const param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}});
const node=()=>({connect(){},disconnect(){},gain:param(),frequency:param(),pan:param()});
class Audio {
 constructor(){this.sampleRate=48000;this.currentTime=1;this.state='running';this.destination=node();}
 createGain(){return node();}createBiquadFilter(){return node();}createStereoPanner(){return node();}
 createDynamicsCompressor(){return {...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()};}
 createBuffer(channels,length,rate){buffers++;const data=new Float32Array(length);return {getChannelData:()=>data,duration:length/rate};}
 createBufferSource(){const s={...node(),playbackRate:param(),start(){},stop(){this.onended?.();}};sources.push(s);return s;}
}
const audio=vm.createContext({window:{AudioContext:Audio},localStorage:{getItem:()=>null},Math,performance:{now:()=>1000},Float32Array});
const game=await readFile('game.js','utf8');vm.runInContext(game.slice(game.indexOf('const gameAudio ='),game.indexOf('function updateSoundButtons()')),audio);
const play=details=>vm.runInContext(`playGameSound('gunshot',${JSON.stringify(details)});`,audio);
play({kind:'sniper'});assert.equal(buffers,1);const wave=sources[0].buffer.getChannelData(0);
assert.ok(wave.some(n=>Math.abs(n)>.3),'狙击枪不是微弱提示音');assert.ok(wave.every(Number.isFinite)&&wave.every(n=>Math.abs(n)<=.88),'合成波形有限且限幅');
for(let i=0;i<30;i++)play({kind:'sniper'});assert.equal(buffers,1,'同类连射重复使用缓存');assert.equal(vm.runInContext('gameAudio.gunVoices.length',audio),16,'限制重叠声部');
vm.runInContext('gameAudio.volume=0',audio);const count=sources.length;play({kind:'rifle'});assert.equal(sources.length,count,'音量0时不播放');
vm.runInContext('gameAudio.volume=80;gameAudio.enabled=false',audio);play({kind:'rifle'});assert.equal(sources.length,count,'静音有效');
vm.runInContext('gameAudio.enabled=true',audio);play({kind:'rifle',remote:true,distance:800,pan:-.5});const remoteCount=sources.length;play({kind:'rifle',remote:true,distance:800});assert.equal(sources.length,remoteCount,'百人AI枪声限频');
console.log('通过：移动/跳跃散布、蹲射、连射抬枪与真实弹道、压枪、平滑回正、狙击重后坐力、枪型音效缓存/静音/声部限额、狙击高速弹迹在墙面截止和枪口烟消散。');
