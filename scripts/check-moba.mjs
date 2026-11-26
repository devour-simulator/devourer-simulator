import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';

// 载入真实英雄目录，但不触发页面、网络或账号写入。
const nodes=new Map(),values=new Map();
const node=id=>{if(!nodes.has(id))nodes.set(id,{style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},append(){},getContext:()=>({}),setAttribute(){},getBoundingClientRect:()=>({width:1000,height:700}),querySelectorAll:()=>[]});return nodes.get(id);};
const storage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k),get length(){return values.size;},key:i=>[...values.keys()][i]};
const ctx=vm.createContext({window:{addEventListener(){},alert(){},confirm:()=>true},document:{readyState:'loading',getElementById:node,addEventListener(){},querySelectorAll:()=>[],body:node('body')},localStorage:storage,location:{hostname:'localhost'},console,performance:{now:()=>1000},setInterval(){},setTimeout(){},clearTimeout(){},requestAnimationFrame(){},URL,Blob,AbortController});
vm.runInContext(await readFile('game.js','utf8'),ctx);
const heroes=vm.runInContext('Object.entries(ANIMALS).map(([key,h])=>({key,name:h.name,owned:true,icon:h.emoji}))',ctx);
const source=await readFile('moba.js','utf8');vm.runInContext(source.replace('window.DevourMoba={','window.MobaItems=ITEMS;window.MobaTest=Moba;window.MobaNames=NAMES;window.MobaLanePoint=lanePoint;window.MobaLanes=LANES;window.DevourMoba={'),ctx);
const R=ctx.window.MobaTest,kit=ctx.window.DevourMoba.kit;
for(const h of heroes){const k=kit(h.key);assert.ok(ctx.window.MobaNames[h.key],`${h.key}必须有专属四技能名`);assert.equal(k.skills.length,3);assert.ok(k.passive.name&&k.passive.desc);assert.equal(k.skills[2].unlock,4);assert.ok(k.skills.every(s=>s.desc&&s.cd>0));}
console.log(`通过：真实目录 ${heroes.length} 位英雄，每位一个被动 + 三个主动，均有独立名称、说明与冷却。`);
let rewards=0,hits=0,kills=0;
function game(type='cat'){
 const g=Object.create(R.prototype);Object.assign(g,{THREE,host:{createModel:()=>{const group=new THREE.Group();group.add(new THREE.Mesh(new THREE.BoxGeometry(20,25,20),new THREE.MeshStandardMaterial()));return group;},sound(){},volume:()=>0,reward(){rewards++;return '测试奖励';},hit(){hits++;},kill(){kills++;}},catalog:heroes.map(h=>({...h,kit:kit(h.key)})),selected:type,scene:new THREE.Scene(),units:[],structures:[],projectiles:[],effects:[],zones:[],floaters:[],kills:{blue:0,red:0},time:0,wave:0,nextWave:1e9,phase:'battle',input:{x:0,y:0,keys:{},attack:false},modal:{hidden:true,innerHTML:''},voice:false});g.player=g.hero(type,'blue',0,true);g.player.ranks=[1,1,1];return g;
}
const arena=game();arena.buildMap();arena.units=[];arena.spawnRosters();assert.equal(arena.units.filter(u=>u.side==='blue').length,5);assert.equal(arena.units.filter(u=>u.side==='red').length,5);for(const post of ['clash','mid','farm','jungle','support']){const a=arena.units.find(u=>u.side==='blue'&&u.post===post),b=arena.units.find(u=>u.side==='red'&&u.post===post);assert.ok(a&&b);assert.equal(a.kit.role,b.kit.role,'双方同分路定位配平');}assert.equal(arena.structures.length,14);
arena.spawnWave();assert.equal(arena.units.filter(u=>u.kind==='minion').length,18);const blue=arena.units.find(u=>u.kind==='minion'&&u.side==='blue'),initial={x:blue.x,y:blue.y};for(let i=0;i<20;i++)arena.update(.05);assert.ok(Math.hypot(blue.x-initial.x,blue.y-initial.y)>20,'小兵沿三路前进');
const redOuter=arena.structures.find(t=>t.side==='red'&&t.kind==='tower'&&t.lane===0&&t.outer),redInner=arena.structures.find(t=>t.side==='red'&&t.kind==='tower'&&t.lane===0&&!t.outer),redBase=arena.structures.find(t=>t.side==='red'&&t.kind==='base');
assert.equal(arena.structuresOpen(redOuter),true);assert.equal(arena.structuresOpen(redInner),false);assert.equal(arena.structuresOpen(redBase),false);arena.hurt(redInner,9999,arena.player);assert.equal(redInner.hp,redInner.maxHp,'内塔不能越过外塔直接摧毁');arena.hurt(redOuter,9999,arena.player);assert.equal(redOuter.hp,0);assert.equal(arena.structuresOpen(redInner),true);arena.hurt(redInner,9999,arena.player);assert.equal(arena.structuresOpen(redBase),true,'一路全破即可攻击基地');
console.log('通过：真实5v5阵容、三路小兵、12座塔+2座基地、外塔/内塔/基地攻击顺序。');
// 回归：双边三路、两种单位都要绕过路线中央的己方塔，不得贴塔原地挤。
const point=ctx.window.MobaLanePoint;
for(const side of ['blue','red'])for(let lane=0;lane<3;lane++)for(const kind of ['hero','minion']){
 const g=game();g.buildMap();g.spawnWave();
 const u=kind==='hero'?g.player:g.units.find(v=>v.kind==='minion'&&v.side===side&&v.lane===lane),sign=side==='blue'?1:-1;
 Object.assign(u,{side,lane,post:'mid',player:false,think:1e9,speed:kind==='hero'?122:72,...point(lane,side==='blue'?.11:.89)});
 g.structures=g.structures.filter(s=>s.kind==='tower'&&s.lane===lane&&(s.side===side||s.outer));g.units=[u];g.attack=()=>{};
 const path=ctx.window.MobaLanes[lane],indices=path.map((p,i)=>({i,t:g.laneProjection({...p,lane}).t})).filter(p=>sign*(p.t-g.laneProjection(u).t)>0);
 u.nextPoint=(side==='blue'?indices[0]:indices.at(-1)).i;
 const start=g.laneProjection(u).t;
 for(let i=0;i<600;i++){
  g.time+=.05;if(kind==='hero')g.heroAI(u,.05);else g.minionAI(u,.05);
  for(const tower of g.structures)assert.ok(Math.hypot(u.x-tower.x,u.y-tower.y)>=u.r+tower.r-.01,'绕行不能穿过塔身');
 }
 assert.ok(sign*(g.laneProjection(u).t-start)>.35,`${side} ${lane} ${kind}必须通过己方内外两座塔，实际进度${g.laneProjection(u).t}`);
}
// 绕行缓存遇到目标变化、塔拆除和传送，都必须重新计算。
const nav=game();nav.structures=[{kind:'tower',side:'blue',x:500,y:500,r:27,hp:1800}];
const walker=nav.player;Object.assign(walker,{x:400,y:500,speed:122});nav.moveTo(walker,{x:600,y:500},.05);assert.ok(walker.navigation?.route.length);
const previousKey=walker.navigation.key;nav.structures[0].hp=0;nav.moveTo(walker,{x:600,y:500},.05);assert.equal(walker.navigation,null,'塔倒后直接通行');
nav.structures[0].hp=1800;Object.assign(walker,{x:500,y:500});for(let i=0;i<60;i++)nav.moveTo(walker,{x:650,y:500},.05);assert.ok(walker.x>600,'出生在基地/塔碰撞圈中也能正常离开');
Object.assign(walker,{x:400,y:500});nav.moveTo(walker,{x:600,y:500},.05);Object.assign(walker,{x:500,y:350});for(let i=0;i<100;i++)nav.moveTo(walker,{x:500,y:650},.05);assert.ok(walker.y>600,'目标转到塔另一侧或传送后不使用失效路线');
assert.ok(previousKey);
const siege=game();siege.buildMap();siege.spawnWave();const soldier=siege.units.find(u=>u.kind==='minion'&&u.side==='blue'&&u.lane===1),enemyTower=siege.structures.find(s=>s.kind==='tower'&&s.side==='red'&&s.outer&&s.lane===1);
Object.assign(soldier,point(1,.58),{nextPoint:3});siege.units=[soldier];for(let i=0;i<300;i++){siege.time+=.05;soldier.cooldown=Math.max(0,soldier.cooldown-.05);siege.minionAI(soldier,.05);}
assert.ok(enemyTower.hp<enemyTower.maxHp,'到达敌塔时仍然正常停下拆塔');assert.ok(Math.hypot(soldier.x-enemyTower.x,soldier.y-enemyTower.y)>=soldier.r+enemyTower.r,'拆塔不挤进塔身');
console.log('通过：双方三路英雄和小兵绕塔、碰撞不穿塔、塔倒更新路线、出生脱困、目标转向和正常拆塔。');
const combat=game(),foe=combat.hero('rabbit','red',0);foe.x=combat.player.x+70;foe.y=combat.player.y;const hp=foe.hp;combat.attack(combat.player,foe);assert.ok(foe.hp<hp);assert.ok(hits>0);assert.equal(combat.cast(combat.player,2),false,'1级不能放大招');combat.player.level=4;combat.player.cd=[0,0,0];assert.equal(combat.cast(combat.player,2),true);assert.ok(combat.player.cd[2]>0);assert.equal(combat.cast(combat.player,2),false,'冷却期间不可重放');
const shell=game('hedgehog'),attacker=shell.hero('cat','red',0);attacker.x=shell.player.x+60;attacker.y=shell.player.y;shell.cast(shell.player,0);assert.ok(shell.player.shield>0);shell.player.shield=0;const attackHp=attacker.hp;shell.hurt(shell.player,100,attacker,{basic:true});assert.equal(attacker.hp,attackHp-50,'刺猬蜷缩反伤50%，且不递归');
const poison=game('jellyfish'),poisonVictim=poison.hero('cat','red',0);poisonVictim.x=poison.player.x+100;poisonVictim.y=poison.player.y;poison.poison(poisonVictim,poison.player);poisonVictim.player=true;const original=poisonVictim.hp;for(let i=0;i<22;i++)poison.update(.05);assert.ok(poisonVictim.hp<original,'毒伤真实持续扣血');
const ink=game('octopus');ink.player.level=2;assert.equal(ink.cast(ink.player,1),true);assert.equal(ink.zones[0].kind,'ink');assert.ok(ink.player.haste>0);
const gear=game();gear.player.gold=0;assert.equal(gear.buy(gear.player,'claw'),false);gear.player.gold=2000;assert.equal(gear.buy(gear.player,'boots'),true);assert.equal(gear.buy(gear.player,'boots'),false);for(let i=0;i<5;i++)gear.buy(gear.player,'claw');assert.equal(gear.player.items.length,6);assert.equal(gear.buy(gear.player,'hide'),false);
assert.equal(ctx.window.MobaItems.length,24);
for(const item of ctx.window.MobaItems){const g=game(),p=g.player;p.gold=10000;p.hp=p.maxHp/2;const before={};for(const key of ['attack','speed','maxHp','hp','armor','steal','cdr','reflect','skillAmp'])before[key]=p[key]||0;assert.equal(g.buy(p,item.id),true);assert.equal(g.sell(p,0),true);assert.equal(p.gold,10000-item.cost+Math.floor(item.cost*70/100));for(const key of Object.keys(before))assert.ok(Math.abs((p[key]||0)-before[key])<1e-8,`${item.id}出售后正确移除${key}`);assert.equal(g.sell(p,0),false,'同件不能重复出售');assert.equal(g.sell(p,-1),false);assert.equal(g.sell(p,.5),false);}
assert.equal(gear.sell(gear.player,0),true);assert.equal(gear.player.items.length,5);assert.equal(gear.buy(gear.player,'warBoots'),true);assert.equal(gear.buy(gear.player,'arcaneBoots'),false,'不同鞋类也互斥');
const deadGear=game();deadGear.player.gold=10000;deadGear.player.hp=0;deadGear.buy(deadGear.player,'heart');assert.equal(deadGear.player.hp,0,'购买生命装不能复活');deadGear.sell(deadGear.player,0);assert.equal(deadGear.player.hp,0);
const magic=game(),mage=magic.player,target=magic.hero('cat','red',0);Object.assign(target,{x:mage.x+50,y:mage.y});mage.gold=10000;mage.kit={...mage.kit,skills:[{effect:'cone',range:200,cd:1,unlock:1,scale:1.6}]};let dealt=0;magic.hurt=(v,value)=>dealt=value;magic.buy(mage,'orb');magic.cast(mage,0);assert.ok(Math.abs(dealt-mage.attack*1.6*1.2)<1e-8,'技能装真实提高技能伤害');
console.log('通过：24件装备、70%出售返金、逐项属性回滚、满格换装、鞋类互斥、防重复出售和死者购物不复活、技能增伤实际生效。');
const death=game(),killer=death.hero('tiger','red',0);death.hurt(death.player,9999,killer);assert.equal(death.phase,'battle','玩家死了不判队伍输');assert.ok(death.player.respawn>0);killer.player=true;for(let i=0;i<140;i++)death.update(.05);assert.ok(death.player.hp>0,'等待后在泉水复活');
arena.hurt(redBase,99999,arena.player);assert.equal(arena.phase,'ended');assert.equal(rewards,1);arena.finish(true);assert.equal(rewards,1,'基地结算只发一次奖励');
console.log('通过：普攻、技能解锁与冷却、反伤、毒伤、墨汁、装备上限、阵亡复活和基地胜负单次结算。');
const spoken=[];ctx.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};ctx.speechSynthesis={pending:false,cancel(){},speak(s){spoken.push(s);}};
const voice=game();voice.voice=true;voice.host.volume=()=>.75;voice.announce('全军出击！');assert.equal(spoken[0].lang,'en-US');assert.equal(spoken[0].volume,.75);voice.voice=false;voice.announce('静音测试');assert.equal(spoken.length,1);
voice.voice=true;voice.voiceLanguage='en';voice.speakAnnouncement('Double Kill!');assert.equal(spoken.at(-1).lang,'en-US');assert.equal(spoken.at(-1).text,'Double Kill!');
const keys=g=>(g.announcementHistory||[]).map(e=>e.key),rapid=game();rapid.time=5;const victims=Array.from({length:5},(_,i)=>rapid.hero('rabbit','red',i));
for(const v of victims){rapid.hurt(v,99999,rapid.player);rapid.time+=1;}
for(const key of ['firstBlood','doubleKill','tripleKill','quadraKill','pentaKill','killingSpree','rampage','unstoppable','aceEnemy'])assert.ok(keys(rapid).includes(key),`缺少${key}`);
assert.equal(rapid.player.chain,5);assert.equal(rapid.player.streak,5);assert.equal(keys(rapid).filter(k=>k==='firstBlood').length,1);
const spree=game(),repeatVictim=spree.hero('rabbit','red',0);for(let i=0;i<8;i++){spree.time+=12;repeatVictim.hp=repeatVictim.maxHp;spree.hurt(repeatVictim,99999,spree.player);}
for(const key of ['killingSpree','rampage','unstoppable','godlike','legendary'])assert.ok(keys(spree).includes(key));assert.equal(spree.player.streak,8);assert.equal(spree.player.chain,1);assert.ok(!keys(spree).includes('doubleKill'),'慢速不死连杀不能误报双杀');assert.equal(keys(spree).filter(k=>k==='legendary').length,2,'7次及以上保持超神播报');
repeatVictim.hp=repeatVictim.maxHp;spree.hurt(spree.player,999999,repeatVictim);assert.equal(spree.player.streak,0);assert.equal(spree.player.chain,0);assert.ok(keys(spree).includes('shutdown'));assert.ok(keys(spree).includes('playerSlain'));spree.player.hp=spree.player.maxHp;spree.time+=1;spree.hurt(repeatVictim,999999,spree.player);assert.equal(spree.player.streak,1,'死亡后重新累计');
const duplicate=game(),same=duplicate.hero('rabbit','red',0);duplicate.hurt(same,99999,duplicate.player);duplicate.time=7;same.hp=same.maxHp;duplicate.hurt(same,99999,duplicate.player);assert.equal(duplicate.player.chain,1,'同一英雄复活后再次击败不能凑多杀');
const execution=game(),eventualEnemy=execution.hero('cat','red',0);execution.hurt(execution.player,99999,{kind:'tower',side:'red'});assert.ok(keys(execution).includes('executed'));assert.ok(!execution.firstBlood,'小兵或塔击杀不消耗第一滴血');assert.equal(execution.kills.red,0,'处决不虚增敌方英雄击杀');execution.player.hp=execution.player.maxHp;execution.hurt(eventualEnemy,99999,execution.player);assert.ok(keys(execution).includes('firstBlood'));
const normal=game();normal.firstBlood=true;const nv=normal.hero('cat','red',0);normal.hurt(nv,99999,normal.player);assert.ok(keys(normal).includes('playerKill'));
const teamEvents=game();teamEvents.firstBlood=true;const ally=teamEvents.hero('cat','blue',1),foeOne=teamEvents.hero('rabbit','red',0),foeTwo=teamEvents.hero('rabbit','red',1);teamEvents.hurt(foeOne,99999,ally);assert.ok(keys(teamEvents).includes('enemySlain'));teamEvents.time+=12;teamEvents.hurt(ally,99999,foeTwo);assert.ok(keys(teamEvents).includes('allySlain'));
assert.ok(keys(arena).includes('enemyTower'));assert.ok(keys(arena).includes('victory'));
const lost=game();lost.buildMap();const invader=lost.hero('cat','red',0),blueOuter=lost.structures.find(t=>t.kind==='tower'&&t.side==='blue'&&t.outer);lost.hurt(blueOuter,99999,invader);assert.ok(keys(lost).includes('allyTower'));for(const t of lost.structures)if(t.kind==='tower'&&t.side==='blue')t.hp=0;lost.hurt(lost.structures.find(t=>t.kind==='base'&&t.side==='blue'),99999,invader);assert.ok(keys(lost).includes('defeat'));assert.equal(lost.currentAnnouncement.key,'defeat');
const q=game();q.announceEvent('firstBlood');q.announceEvent('doubleKill',{actor:q.player,side:'blue'});q.announceEvent('tripleKill',{actor:q.player,side:'blue'});q.announceEvent('shutdown');assert.ok(!q.announcementQueue.some(e=>e.key==='doubleKill'),'未播放的低阶多杀合并');assert.ok(q.announcementQueue.some(e=>e.key==='shutdown'));q.announceEvent('victory');assert.equal(q.currentAnnouncement.key,'victory');assert.equal(q.announcementQueue.length,0);
const stale=game();stale.announceEvent('firstBlood');stale.announceEvent('playerKill');stale.time=20;stale.pumpAnnouncements();assert.equal(stale.currentAnnouncement,null,'过期播报不能堆积到几十秒后');
const catalog=ctx.window.DevourMoba.announcements;for(const key of ['niceKilling','fabulous','marvelous','crucialKill','enemySlain','allySlain','executed','enemyTower','allyTower','victory','defeat'])assert.ok(catalog[key]);assert.ok(Object.values(catalog).every(e=>!e.en.includes('slained')),'英文使用正确的slain');
console.log('通过：中英文系统语音、独立多杀/不死连杀、死亡重置、重复目标去重、首杀、终结、处决、团灭与播报优先级。');

function highlightCase(allyDamage,ownDamage){const g=game();g.time=20;const helper=g.hero('cat','blue',1),foes=Array.from({length:3},(_,i)=>g.hero('rabbit','red',i));for(let i=0;i<3;i++){foes[i].x=g.player.x+80+i*30;foes[i].y=g.player.y;g.hurt(foes[i],allyDamage,helper);g.hurt(foes[i],ownDamage,g.player);}g.hurt(foes[0],99999,g.player);return g;}
const fabulous=highlightCase(100,300);assert.ok(fabulous.announcementHistory.some(e=>e.key==='fabulous'&&e.detail.includes('关键输出')));assert.ok(!keys(fabulous).includes('marvelous'));
const marvelous=highlightCase(10,500);assert.ok(keys(marvelous).includes('marvelous'));
const control=game('bear');control.player.level=4;for(let i=0;i<3;i++){const foe=control.hero('rabbit','red',i);foe.x=control.player.x+50+i*20;foe.y=control.player.y;}control.cast(control.player,2);assert.ok(!keys(control).includes('fabulous'),'群控不能代替50%输出/承伤判定');
assert.ok(keys(normal).includes('niceKilling'));
const ratio=game();ratio.time=20;const helper=ratio.hero('cat','blue',1),targets=Array.from({length:3},(_,i)=>ratio.hero('bear','red',i));
ratio.combatLog=targets.flatMap(target=>[{at:20,source:ratio.player,target,damage:98},{at:20,source:helper,target,damage:102}]);
ratio.evaluateHighlights(ratio.player,targets[0]);assert.ok(!keys(ratio).includes('fabulous'),'49%不得播报Fabulous');
ratio.combatLog.forEach(e=>e.damage=100);ratio.evaluateHighlights(ratio.player,targets[0]);assert.ok(keys(ratio).includes('fabulous'),'50%输出触发Fabulous');
const tank=game('bear');tank.time=20;const allyTank=tank.hero('cat','blue',1),attackers=Array.from({length:3},(_,i)=>tank.hero('cat','red',i));
tank.combatLog=attackers.flatMap(source=>[{at:20,source,target:tank.player,damage:100},{at:20,source,target:allyTank,damage:100}]);
tank.evaluateTankHighlight(tank.player);assert.ok(tank.announcementHistory.some(e=>e.key==='fabulous'&&e.detail.includes('承伤')));
tank.evaluateTankHighlight(tank.player);assert.equal(keys(tank).filter(k=>k==='fabulous').length,1,'高光冷却防刷屏');
console.log('通过：Fabulous为50%输出或承伤，49%不触发，完美输出90%，高光防刷屏。');

const training=game(),fresh=training.hero('fox','blue',1,true);assert.deepEqual(Array.from(fresh.ranks),[0,0,0]);assert.equal(fresh.skillPoints,1);assert.equal(training.cast(fresh,0),false);assert.equal(training.learn(fresh,2),false);assert.equal(training.learn(fresh,1),true);assert.deepEqual(Array.from(fresh.ranks),[0,1,0]);assert.equal(training.cast(fresh,1),true);assert.equal(training.learn(fresh,0),false);
training.gain(fresh,700,0);assert.equal(fresh.level,4);assert.equal(fresh.skillPoints,3);assert.equal(training.learn(fresh,2),true);assert.equal(fresh.ranks[2],1);
assert.ok(heroes.every(h=>['fighter','tank','mage','marksman','assassin','support'].includes(kit(h.key).role)));
console.log('通过：六种职业，开局不自动加点，可选二技能；升级获得技能点，4级才可学大招。');

const jungle=game();jungle.buildJungle();assert.equal(jungle.units.filter(u=>u.kind==='monster').length,10);jungle.time=12;jungle.updateJungle(0);
const redCamp=jungle.units.find(m=>m.campType==='red'&&m.homeSide==='blue'),intruder=jungle.hero('fox','red',1);redCamp.target=null;const before=redCamp.hp;jungle.hurt(redCamp,100,intruder);assert.equal(before-redCamp.hp,50,'前两分钟野区保护减伤50%');jungle.time=120;const health=redCamp.hp;jungle.hurt(redCamp,100,intruder);assert.equal(health-redCamp.hp,100,'两分钟后保护失效');
jungle.hurt(redCamp,99999,jungle.player);assert.equal(jungle.player.redBuff,70);assert.equal(redCamp.hp,0);const campRespawn=redCamp.respawnAt;jungle.time=campRespawn;jungle.updateJungle(0);assert.equal(redCamp.hp,redCamp.maxHp,'野怪到时重新刷新');
const blueCamp=jungle.units.find(m=>m.campType==='blue'&&m.homeSide==='blue');jungle.hurt(blueCamp,99999,jungle.player);assert.equal(jungle.player.blueBuff,70);jungle.player.level=4;jungle.player.cd=[0,0,0];jungle.cast(jungle.player,0);assert.ok(Math.abs(jungle.player.cd[0]-jungle.player.kit.skills[0].cd*.8)<.001);
const tyrant=jungle.units.find(m=>m.campType==='tyrant');assert.ok(tyrant.hp>0);jungle.hurt(tyrant,tyrant.maxHp*.8,intruder);jungle.hurt(tyrant,99999,jungle.player);assert.equal(jungle.player.tyrantBuff,60);assert.ok(keys(jungle).includes('tyrantKill'));assert.ok(keys(jungle).includes('crucialKill'),'从敌方抢下Boss有专属播报');
jungle.time=180;jungle.updateJungle(0);const overlord=jungle.units.find(m=>m.campType==='overlord');jungle.hurt(overlord,99999,jungle.player);assert.equal(jungle.siegeWaves.blue,3);jungle.spawnWave();assert.equal(jungle.siegeWaves.blue,2);assert.ok(jungle.units.find(m=>m.kind==='minion'&&m.side==='blue').maxHp>jungle.units.find(m=>m.kind==='minion'&&m.side==='red').maxHp);
console.log('通过：红蓝buff、保护时限、野怪刷新、蓝buff冷却、主宰强化三波兵线、暴君团队增益和Boss抢夺播报。');
const sim=game('lion');sim.buildMap();sim.units=[];sim.buildJungle();sim.spawnRosters();sim.player.player=false;sim.nextWave=8;const farmed=[];const defeatMonster=sim.defeatMonster;sim.defeatMonster=function(m,actor){farmed.push({at:this.time,home:m.homeSide,side:actor?.side});return defeatMonster.call(this,m,actor);};for(let i=0;i<1200&&sim.phase==='battle';i++){sim.update(.1);if(i===200){for(const u of sim.units.filter(u=>u.kind==='hero'&&u.post!=='jungle'))assert.ok(sim.laneProjection(u).distance<240,'开局按分路推进而不是直穿敌方野区');}}assert.ok(sim.wave>=5);assert.ok(sim.units.some(u=>u.kind==='hero'&&u.level>1),'实战中获得经验升级');assert.ok(sim.units.some(u=>u.kind==='hero'&&u.items.length>0),'AI自动购买装备');assert.ok(sim.combatLog.length>0,'AI可以正常对线交战');assert.ok(farmed.some(e=>e.home===e.side),'打野实际清理己方野区');assert.ok(!farmed.some(e=>e.at<120&&e.home&&e.home!==e.side),'开局不抢刷敌方野区');
console.log(`通过：120秒实战模拟，${sim.wave}波小兵，击败 ${sim.kills.blue}:${sim.kills.red}，AI升级与购买装备正常。`);
for(let i=0;i<6000&&sim.phase==='battle';i++)sim.update(.1);
assert.ok(sim.structures.some(t=>t.kind==='tower'&&t.hp<=0),'长期实战中AI必须实际推进并拆塔');
console.log(`长局检查：${Math.floor(sim.time)}秒，摧毁 ${sim.structures.filter(t=>t.kind==='tower'&&t.hp<=0).length}座塔，状态 ${sim.phase}。`);
