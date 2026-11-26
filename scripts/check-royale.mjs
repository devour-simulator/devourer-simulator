import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
const seededMath=Object.create(Math);let seed=912737;seededMath.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const sandbox={window:{},document:{pointerLockElement:null},Math:seededMath,performance:{now:()=>1000},console};
vm.createContext(sandbox);
vm.runInContext((await readFile('royale.js','utf8')).replace('window.DevourRoyale={','window.RoyaleTest=Royale; window.DevourRoyale={'),sandbox);
const R=sandbox.window.RoyaleTest,GUNS=sandbox.window.DevourRoyale.weapons;
sandbox.devicePixelRatio=2;const adaptive=Object.create(R.prototype);let scaleChanges=0;Object.assign(adaptive,{renderer:{},host:{settingsOpen:()=>false},quality:'auto',renderScale:1,refreshMs:1000/120,resize(){scaleChanges++;}});for(let i=0;i<45;i++)adaptive.adjustRenderScale(14);assert.equal(adaptive.renderScale,.85,'120Hz 屏幕14ms/帧也应触发调节，不再等到24ms');adaptive.renderScale=1;adaptive.frameCosts=[];adaptive.refreshMs=1000/60;for(let i=0;i<45;i++)adaptive.adjustRenderScale(14);assert.equal(adaptive.renderScale,1,'60Hz下14ms无需降低画质');adaptive.quality='smooth';for(let i=0;i<90;i++)adaptive.adjustRenderScale(40);assert.equal(adaptive.renderScale,1,'手动画质不应被自动调节覆盖');assert.equal(scaleChanges,1);
const r=Object.create(R.prototype);
Object.assign(r,{THREE,host:{createModel:()=>new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial()),sound(){}},scene:new THREE.Scene(),blocks:[],loot:[],effects:[],bullets:[],actors:[],phase:'battle',time:0,zone:{x:1800,y:1800,r:2450},input:{x:0,y:0,keys:{},fire:false},tip:{},dialog:{}});
const p=r.actor('cat',1800,1800,true),e=r.actor('tiger',1840,1800);
r.player=p;r.actors=[p,e];
assert.equal(p.hp,e.hp);assert.equal(p.radius,e.radius);assert.equal(p.guns.length,0);assert.equal(p.mode,'fist');
r.attack(p);r.updateSwing(p,.12);assert.equal(e.hp,238,'徒手轻击');
p.cooldown=0;p.heavyCooldown=0;r.loot.push({x:1800,y:1800,key:'knife'});r.pickup(p);p.mode='knife';r.attack(p,true);r.updateSwing(p,.26);assert.equal(e.hp,190,'持刀重击');
r.loot.push({x:1800,y:1800,key:'rifle'});r.pickup(p);assert.equal(p.mode,'gun');assert.equal(p.guns[0].loaded,30);assert.equal(p.ammo.heavy,30);
p.cooldown=0;r.attack(p);assert.equal(p.guns[0].loaded,29);assert.equal(r.bullets.length,1);
p.guns[0].loaded=0;r.reload(p);assert.equal(p.reload,1.6);r.update(.8);r.update(.9);assert.equal(p.guns[0].loaded,30);assert.equal(p.ammo.heavy,0);
r.move(p,-1e6,-1e6,1);assert.equal(p.x,20);assert.equal(p.y,20);
p.x=1800;p.y=1800;r.blocks=[{x:1850,y:1800,r:30}];r.move(p,100,0,.3);assert.ok(Math.hypot(p.x-1850,p.y-1800)>=48-.001,'障碍物碰撞');
r.blocks=[];r.actors=[p,e];p.x=3000;p.y=3000;p.hp=250;r.time=900;r.zone={x:3000,y:3000,r:100};e.x=8500;e.y=8500;const hp=e.hp;r.update(.1);assert.ok(e.hp<hp,'安全区外持续伤害');
r.paused=true;r.time=100;const before=r.player.hp;r.action('heavy');assert.equal(r.player.hp,before);
console.log('通过：属性统一、徒手开局、拾取枪刀、轻重击、弹药消耗、换弹、地图边界、障碍物与缩圈伤害。');
const batch=Object.create(R.prototype);
Object.assign(batch,{THREE,host:{...r.host,heroes:()=>[{key:'cat'}]},scene:new THREE.Scene(),actors:[],blocks:[],time:0,planeTime:0,tip:{},phase:'plane'});
batch.createRoster('cat');
assert.equal(batch.actors.length,100);assert.ok(batch.actors.every(a=>a.hp===250&&a.air==='plane'&&a.guns.length===0));
const destinations=batch.actors.slice(1).map(a=>a.landing);let minimum=Infinity;for(let i=0;i<destinations.length;i++)for(let j=i+1;j<destinations.length;j++)minimum=Math.min(minimum,Math.hypot(destinations[i].x-destinations[j].x,destinations[i].y-destinations[j].y));assert.ok(minimum>700,'AI 落点间隔至少700米');
batch.planeTime=4;for(const a of batch.actors)batch.updateAir(a,.1);assert.ok(batch.actors.some(a=>a.air==='drop'));assert.ok(batch.actors.some(a=>a.air==='plane'));
const bot=batch.actors.find(a=>a.air==='drop');const health=bot.hp;batch.damage(bot,100,batch.player);assert.equal(bot.hp,health,'空中不能受伤');
for(let i=0;i<210;i++)batch.updateAir(bot,.1);assert.equal(bot.air,'ground');assert.ok(!bot.protection);batch.damage(bot,100,batch.player);assert.equal(bot.hp,150,'落地后立即可以受伤，没有无敌护盾');
batch.trees=[];batch.loot=[];batch.buildWorld();assert.ok(batch.scene.children.length>10);assert.equal(batch.plane.isGroup,true);const chute=batch.makeChute(true);assert.ok(chute.children.length>=2);
console.log('通过：100 人统一250血、同机分批跳伞、更远落点、空中免伤、取消落地无敌、3D 地形与飞机降落伞。');
// 实际弹道扣血、命中提示及教学冻结。
Object.assign(r,{time:20,tutorial:{step:3,hits:0},phase:'battle',blocks:[],loot:[],bullets:[],effects:[]});
p.x=3000;p.y=3000;p.air='ground';p.angle=0;p.cooldown=0;p.reload=0;p.mode='gun';p.guns=[{key:'rifle',loaded:30}];
e.x=3150;e.y=3000;e.hp=250;e.air='ground';e.protection=0;e.training=true;r.attack(p);
for(let i=0;i<5;i++)r.update(.05);
assert.ok(e.hp<250,'子弹实际命中扣血');assert.ok(r.floaters.length>0,'显示伤害数字');assert.ok(/命中|爆头/.test(r.hitText));
assert.equal(r.tutorial.step,4,'命中后引导换弹');const stable=r.time;r.update(.1);assert.equal(r.time,stable,'教学期间缩圈时钟冻结');
const safeHp=p.hp;r.damage(p,100,e);assert.equal(p.hp,safeHp,'教学期间玩家不会受伤');
const camera=new THREE.OrthographicCamera(-500,500,350,-350,.1,8000);camera.up.set(0,0,-1);camera.position.set(3000,1800,4150);camera.lookAt(3000,0,3000);camera.updateMatrixWorld();r.threeCamera=camera;r.canvas={getBoundingClientRect:()=>({left:0,top:0,width:1000,height:700})};
const projected=new THREE.Vector3(e.x,20,e.y).project(camera);r.aimAt((projected.x*.5+.5)*1000,(-projected.y*.5+.5)*700);assert.ok(Math.abs(p.angle)<.001,'指向模型时弹道正确指向目标');
console.log('通过：实际子弹命中、伤害数字、射击瞄准、教学命中推进和教学免伤冻结。');
// 第一人称的相机、相对移动和弹道高度使用同一朝向。
r.firstPerson=true;r.paused=false;p.angle=0;p.pitch=0;r.host.settingsOpen=()=>false;
assert.equal(r.movement(0,-1).x,1);assert.equal(r.movement(1,0).y,1);
r.look(100,10000);assert.equal(p.pitch,-1.45);assert.ok(Math.abs(p.angle-.4)<.001);
p.angle=0;p.pitch=.5;p.cooldown=0;p.reload=0;p.guns[0].loaded=30;r.bullets=[];r.attack(p);assert.ok(r.bullets[0].vh>0,'向上瞄准时子弹向上飞');assert.equal(r.bullets[0].height,24);
r.w=1000;r.h=700;r.trees=[];r.blocks=[];r.loot=[];r.effects=[];r.planeTime=30;r.buildWorld();
r.firstCamera=new THREE.PerspectiveCamera(75,1,1,8000);r.scene.add(r.firstCamera);r.overheadCamera=camera;r.buildViewWeapon();
r.root={classList:{toggle(){}}};r.renderer={render(){}};Object.assign(p,{pitch:0,recoilPitch:0,recoilYaw:0});r.drawModels();
assert.equal(r.threeCamera.isPerspectiveCamera,true);assert.equal(p.model.visible,false,'第一人称不被自身模型挡住');
assert.equal(r.viewWeapon.visible,true);const centre=new THREE.Vector3(p.x+150,24,p.y).project(r.threeCamera);assert.ok(Math.abs(centre.x)<.001&&Math.abs(centre.y)<.001,'中央准星对齐射击方向');
r.firstPerson=false;r.drawModels();assert.equal(r.threeCamera.isOrthographicCamera,true);assert.equal(p.model.visible,true);assert.equal(r.viewWeapon.visible,false);
console.log('通过：第一人称透视相机、自身模型隐藏、视角相对移动、俯仰限幅、垂直弹道和俯视切换。');

function game(){const g=Object.create(R.prototype);Object.assign(g,{THREE,host:{...r.host,heroes:()=>[{key:'cat'}]},scene:new THREE.Scene(),blocks:[],trees:[],loot:[],actors:[],bullets:[],effects:[],throwables:[],smokes:[],blasts:[],input:{x:0,y:0,keys:{},fire:false},tip:{},dialog:{},phase:'battle',time:1,planeTime:40,zone:{x:4500,y:4500,r:6500}});g.player=g.actor('cat',4500,4500,true);g.actors.push(g.player);return g;}
// 不同长宽高、原点和已有缩放的模型，进入本模式后必须得到相同的竞技尺寸。
const sizes=game();sizes.host.createModel=type=>{const group=new THREE.Group(),dims={cat:[2,5,8],whale:[200,18,400],bird:[150,40,20]}[type];group.add(new THREE.Mesh(new THREE.BoxGeometry(...dims),new THREE.MeshBasicMaterial()));group.position.set(15,-8,32);group.scale.set(1.2,.7,2);return group;};
for(const type of ['cat','whale','bird'])for(const player of [true,false]){
 const a=sizes.actor(type,200,200,player),box=new THREE.Box3().setFromObject(a.model),dim=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
 assert.ok(Math.abs(dim.x-34)<.0001&&Math.abs(dim.y-38)<.0001&&Math.abs(dim.z-34)<.0001,`${type}的长宽高须统一`);assert.ok(Math.abs(box.min.y-3)<.0001&&Math.abs(center.x)<.0001&&Math.abs(center.z)<.0001,'模型与命中区居中对齐');assert.equal(a.radius,18);
}
for(const key of ['sniper','awm']){
 const g=game(),p=g.player,w=GUNS[key];Object.assign(p,{mode:'gun',angle:0,pitch:0,guns:[{key,loaded:5}],scoped:true});
 assert.ok(w.interval>=3&&w.speed>=1000000,'栓狙发射间隔长，但弹速快');assert.equal(g.attack(p),true);assert.equal(g.attack(p),false);assert.equal(p.guns[0].loaded,4,'不能连续快速射出第二发');
 p.cooldown=.01;assert.equal(g.attack(p),false);p.cooldown=0;assert.equal(g.attack(p),true);assert.equal(p.guns[0].loaded,3);
}
for(const dt of [.016,.1,.4])for(const [key,x,y,headshot]of [['sniper',3500,500,false],['awm',8000,500,false],['sniper',8500,6500,true],['rifle',2500,500,false]]){
 const g=game(),p=g.player;Object.assign(p,{x:500,y:500,mode:'gun',guns:[{key,loaded:5}],scoped:true});g.firstPerson=true;
 const v=g.actor('cat',x,y),d=Math.hypot(x-p.x,y-p.y);g.actors.push(v);p.angle=Math.atan2(y-p.y,x-p.x);p.pitch=headshot?Math.atan2(10,d-12):0;
 g.attack(p);let elapsed=0;for(let i=0;i<1000&&v.hp===250&&g.bullets.length;i++){g.updateBullets(dt);elapsed+=dt;}
 assert.ok(v.hp<250,`${key}在${Math.round(d)}距离、帧间隔${dt}必须实际命中`);
 if(headshot){assert.equal(v.hp,0,'远距离爆头仍然造成双倍伤害');assert.equal(g.hitText,'爆头 ×2');}
 if(key==='sniper'||key==='awm')assert.ok(elapsed<=d/GUNS[key].speed+dt+.02,'高弹速不能出现慢吞吞飞行');
}
const blocking=game();Object.assign(blocking.player,{x:500,y:500,angle:0,pitch:0,scoped:true,mode:'gun',guns:[{key:'awm',loaded:5}]});blocking.firstPerson=true;const hidden=blocking.actor('cat',4000,500);blocking.actors.push(hidden);blocking.blocks=[{x:2500,y:500,r:40}];blocking.attack(blocking.player);for(let i=0;i<20;i++)blocking.updateBullets(.1);assert.equal(hidden.hp,250,'高速远程弹道也不能穿墙');assert.equal(blocking.bullets.length,0);
const nearWall=game();Object.assign(nearWall.player,{x:500,y:500,angle:0,scoped:true,mode:'gun',guns:[{key:'awm',loaded:5}]});const closeTarget=nearWall.actor('cat',550,500);nearWall.actors.push(closeTarget);nearWall.attack(nearWall.player);nearWall.updateBullets(.1);assert.ok(closeTarget.hp<250,'高速弹不能跳过近距离目标');assert.equal(nearWall.bullets.length,0);
console.log('通过：统一模型长宽高/居中/受击范围，栓狙射击间隔与高速弹道，三种帧率远程实弹命中/爆头，近距离不穿人、远距离不穿墙。');
const modelNodes=new Map(),modelValues=new Map();
const modelNode=id=>{if(!modelNodes.has(id))modelNodes.set(id,{style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},append(){},getContext:()=>({}),setAttribute(){},getBoundingClientRect:()=>({width:1000,height:700}),querySelectorAll:()=>[]});return modelNodes.get(id);};
const modelContext=vm.createContext({window:{addEventListener(){},alert(){},confirm:()=>true},document:{readyState:'loading',getElementById:modelNode,addEventListener(){},querySelectorAll:()=>[],body:modelNode('body')},localStorage:{getItem:k=>modelValues.get(k)||null,setItem:(k,v)=>modelValues.set(k,String(v)),removeItem:k=>modelValues.delete(k),get length(){return modelValues.size;},key:i=>[...modelValues.keys()][i]},location:{hostname:'localhost'},console,performance:{now:()=>1000},setInterval(){},setTimeout(){},clearTimeout(){},requestAnimationFrame(){},URL,Blob,AbortController,THREE_TEST:THREE});
vm.runInContext(await readFile('game.js','utf8'),modelContext);vm.runInContext('Three=THREE_TEST;threeScene=new Three.Scene();window.modelTypes=Object.keys(ANIMALS);window.makeBattleModel=type=>build3DMesh(new Character(type,0,0,false),"enemy");',modelContext);
const realModels=game();realModels.host.createModel=modelContext.window.makeBattleModel;
for(const type of modelContext.window.modelTypes){
 const actor=realModels.actor(type,100,100),box=new THREE.Box3().setFromObject(actor.model),dim=box.getSize(new THREE.Vector3());
 assert.ok(Math.abs(dim.x-34)<.001&&Math.abs(dim.y-38)<.001&&Math.abs(dim.z-34)<.001,`${type}真实建模须统一竞技尺寸`);
 assert.ok(Math.abs(box.min.y-3)<.001&&actor.radius===18,`${type}真实模型需贴地并统一碰撞体`);
 realModels.scene.remove(actor.model);actor.model.traverse(o=>{o.geometry?.dispose();if(o.material)for(const material of Array.isArray(o.material)?o.material:[o.material])material.dispose();});
}
console.log(`通过：真实目录全部${modelContext.window.modelTypes.length}种动物的模型尺寸和受击范围统一。`);
const combat=game(),attacker=combat.actor('cat',4700,4500);combat.loot.push({key:'rifle',x:attacker.x,y:attacker.y});combat.pickup(attacker);attacker.ammo.heavy=60;attacker.mode='gun';combat.actors.push(attacker);
for(let i=0;i<60;i++)combat.update(.05);
assert.ok(combat.player.hp<250,'开局90秒内 AI 会主动射击玩家');assert.ok(attacker.guns[0].loaded<30);
const duel=game(),ai1=duel.actor('cat',1500,1500),ai2=duel.actor('cat',1600,1500);duel.actors.push(ai1,ai2);for(let i=0;i<40;i++)duel.update(.05);assert.ok(ai1.hp<250||ai2.hp<250,'无枪 AI 也会互相近战');
const map=game();map.generate();assert.equal(map.blocks.filter(b=>b.house).length,72);assert.equal(map.loot.filter(l=>!l.house&&!l.height).length,30);assert.ok(map.loot.every(l=>!map.onRoad(l)),'所有初始物资避开马路');assert.ok(map.loot.filter(l=>l.house).length>400);assert.ok(map.loot.filter(l=>l.house).every(l=>Math.hypot(l.x-l.house.x,l.y-l.house.y-l.house.halfD)>=82.9),'初始屋内物资远离门口');
const house=map.blocks[0],door=map.doorPoint(house);assert.equal(house.doorOpen,0);assert.equal(map.lineClear(door,{x:house.x,y:house.y},false),false,'关闭的门挡子弹');Object.assign(map.player,door);map.pickup(map.player);assert.equal(map.player.inside,null,'F只开门，不传送玩家');assert.equal(house.doorTarget,1);map.updateDoors(.3);map.move(map.player,0,-140,.7);assert.equal(map.player.inside,house,'开门后步行进屋');
const roomGun=map.loot.find(l=>l.house===house&&GUNS[l.key]);map.player.x=roomGun.x;map.player.y=roomGun.y;map.pickup(map.player);assert.equal(map.player.guns.length,1,'屋内可拾取枪');
map.move(map.player,140,0,.5);assert.ok(Math.abs(map.player.x-house.x)<house.halfW);assert.ok(Math.abs(map.player.y-house.y)<house.halfD,'屋内不能穿墙');
map.loot=[];Object.assign(map.player,map.doorPoint(house,true));map.move(map.player,0,140,.8);assert.equal(map.player.inside,null,'步行离开房屋');
assert.equal(map.lineClear({x:house.x-200,y:house.y},{x:house.x,y:house.y},false),false,'墙体阻挡射击');
house.doorOpen=1;house.doorTarget=1;assert.equal(map.lineClear({x:house.x,y:house.y+house.halfD+50},{x:house.x,y:house.y},false),true,'门洞不阻挡射击');
const looter=map.actor('cat',door.x,door.y+80);for(let i=0;i<120&&!looter.inside;i++){map.updateDoors(.05);const goal=map.aiGoal(looter,{x:house.x,y:house.y,house});map.aiMove(looter,goal,140,.05);}assert.equal(looter.inside,house,'AI 会走到门口进屋搜物资');
const safe=game();safe.generate();safe.createRoster('cat');safe.player.air='drop';safe.player.x=4500;safe.player.y=4500;safe.player.descent=6.95;for(const b of safe.actors)if(!b.player)b.air='drop';safe.updateAir(safe.player,.1);assert.ok(safe.actors.filter(a=>!a.player).every(a=>Math.hypot(a.landing.x-safe.player.x,a.landing.y-safe.player.y)>=1000),'玩家落点附近 AI 改去更远落点');
console.log('通过：AI 立即开火/近战、扩大落点间距、屋内物资、马路减量、F进出、房屋碰撞、墙体遮挡和AI进屋。');
assert.equal(map.blocks.filter(b=>b.kind==='tree').length,map.trees.length,'每棵树必须有实体碰撞');assert.equal(map.blocks.filter(b=>b.kind==='rock').length,80,'所有石头必须有实体碰撞');
for(const kind of ['tree','rock']){
 const g=game(),obstacle={kind,x:4600,y:4500,r:kind==='tree'?7:24,height:kind==='tree'?85:38};g.blocks=[obstacle];
 g.move(g.player,170,0,1);assert.ok(g.player.x<=obstacle.x-obstacle.r-g.player.radius+.01,`${kind}不能走穿`);assert.equal(g.lineClear({x:4500,y:4500},{x:4800,y:4500},false),false);
 const enemy=g.actor('cat',4800,4500);g.actors.push(enemy);Object.assign(g.player,{x:4500,y:4500,angle:0,pitch:0,mode:'gun',scoped:true,guns:[{key:'awm',loaded:5}]});g.attack(g.player);g.updateBullets(.016);assert.equal(enemy.hp,250,`${kind}挡住接近瞬达的狙击子弹`);
}
for(const player of [true,false])for(const open of [0,1]){
 const g=game(),h={house:true,x:4500,y:4500,halfW:90,halfD:80,r:121,doorOpen:open,doorTarget:open,furniture:[]};g.blocks=[h];
 const a=g.player;Object.assign(a,{player,air:'drop',x:4500,y:4500,altitude:95,descent:player?6.9:19.9,landing:{x:4500,y:4500}});g.updateAir(a,.2);
 assert.equal(a.air,'ground');assert.equal(a.inside,null,'从正上方降落不能穿屋顶进屋');assert.equal(a.altitude,81.5,'正上方降落应由屋顶接住，而不是推到屋外');assert.ok(Math.abs(a.x-h.x)<h.halfW&&Math.abs(a.y-h.y)<h.halfD,'允许正常降落在房顶');
 Object.assign(a,{air:'drop',x:4500,y:4380,altitude:40});g.move(a,0,200,.8);assert.ok(a.y<=h.y-h.halfD-a.radius,'低空横向滑翔不能穿墙');
}
const instant=game();Object.assign(instant.player,{x:500,y:500,angle:0,pitch:0,scoped:true,mode:'gun',guns:[{key:'sniper',loaded:5}]});const distant=instant.actor('cat',8500,500);instant.actors.push(distant);instant.attack(instant.player);instant.updateBullets(1/120);assert.ok(distant.hp<250,'8000距离在一个120Hz帧内完成命中');
console.log('通过：树石实体挡路/挡弹、玩家和AI不从屋顶穿入、低空不可横穿房屋，远距离狙击近乎瞬达。');
const landscapeSignatures=new Set();
for(let round=0;round<8;round++){
 const g=game();g.generate();const houses=g.blocks.filter(b=>b.house);
 assert.equal(new Set(g.regions.map(r=>r.kind)).size,6,'每局六种不同区域');assert.equal(houses.length,72,'布局随机后仍有充足房屋');assert.ok(g.fields.length>0,'农庄必须实际生成农田');assert.equal(g.waters.length,2);
 assert.ok(g.roads.length>=7&&g.roads.every(r=>r.points.length>=3),'道路连接区域并带转折');
 for(let i=0;i<houses.length;i++){const h=houses[i];assert.ok(!g.onRoad(h,h.r+30)&&!g.inWater(h,h.r+35)&&!g.onField(h,h.r+20),'建筑不能覆盖道路、水面或农田');for(let j=0;j<i;j++)assert.ok(Math.hypot(h.x-houses[j].x,h.y-houses[j].y)>=h.r+houses[j].r+99,'房屋之间要保留通路');}
 assert.equal(new Set(houses.map(h=>h.wallColor)).size,6,'每个区域使用不同建筑配色');assert.ok(g.loot.every(l=>!g.onRoad(l)),'物资不因改地图而跑到道路上');
 landscapeSignatures.add(JSON.stringify({regions:g.regions.map(r=>[r.kind,r.x,r.y]),houses:houses.slice(0,8).map(h=>[h.x,h.y])}));
}
assert.equal(landscapeSignatures.size,8,'不同对局不能重复同一张布局');
console.log('通过：8局随机地形、六种区域、农田/水面/弯折道路、72座房屋、建筑不重叠和物资不占道路。');

const bombs=game(),victim=bombs.actor('cat',4750,4500);bombs.actors.push(victim);bombs.player.grenade=1;bombs.action('throwable');assert.equal(bombs.player.mode,'throwable');bombs.attack(bombs.player);assert.equal(bombs.player.grenade,0);assert.equal(bombs.throwables.length,1);assert.equal(victim.hp,250,'手榴弹不会立刻造成伤害');
Object.assign(bombs.throwables[0],{x:victim.x,y:victim.y,height:4,vx:0,vy:0,vh:0,fuse:.01});bombs.updateThrowables(.02);assert.ok(victim.hp<250,'延时爆炸范围伤害');assert.equal(bombs.player.hp,250,'爆炸范围之外不受伤');
bombs.player.cooldown=0;bombs.player.smoke=1;bombs.action('throwable');assert.equal(bombs.player.throwKind,'smoke');bombs.attack(bombs.player);Object.assign(bombs.throwables[0],{x:4620,y:4500,vx:0,vy:0,vh:0,height:4,fuse:.01});const untouched=victim.hp;bombs.updateThrowables(.02);assert.equal(bombs.smokes.length,1);assert.equal(victim.hp,untouched,'烟雾无伤害');assert.equal(bombs.lineClear(bombs.player,victim),false,'烟雾阻挡AI视线');assert.equal(bombs.lineClear(bombs.player,victim,false),true,'烟雾不阻挡实际弹道/爆炸');for(let i=0;i<151;i++)bombs.updateThrowables(.1);assert.equal(bombs.smokes.length,0,'烟雾按对局时间消失');
const wallBomb=game();wallBomb.blocks=[house];const behind=wallBomb.actor('cat',house.x,house.y);wallBomb.actors.push(behind);wallBomb.throwables=[{x:house.x-house.halfW-20,y:house.y,height:4,vx:0,vy:0,vh:0,kind:'grenade',owner:wallBomb.player,fuse:.01}];wallBomb.updateThrowables(.02);assert.equal(behind.hp,250,'墙壁挡住爆炸伤害');
console.log('通过：投掷物选择、库存扣除、延时爆炸、范围伤害、墙壁挡爆炸、烟雾遮挡及到时消散。');
// 丢弃的枪保留弹匣，重复换枪不能重新赠送备用弹药。
const ammoLoop=game();ammoLoop.player.guns=[{key:'rifle',loaded:0},{key:'sniper',loaded:0}];ammoLoop.player.slot=0;ammoLoop.player.ammo.heavy=0;
ammoLoop.loot=[{x:4500,y:4500,key:'rifle',weapon:{key:'rifle',loaded:0},starterAmmo:0}];
for(let i=0;i<100;i++)ammoLoop.pickup(ammoLoop.player);
assert.equal(ammoLoop.player.ammo.heavy,0);assert.ok(ammoLoop.player.guns.every(g=>g.loaded===0));assert.ok(ammoLoop.loot.every(l=>l.weapon.loaded===0),'空枪丢下再拿仍为空');
ammoLoop.loot=[{x:4500,y:4500,key:'rifle'}];ammoLoop.pickup(ammoLoop.player);assert.equal(ammoLoop.player.ammo.heavy,30,'新枪只赠送一次固定备用弹药');
const dropped=ammoLoop.dropGun(ammoLoop.player,{key:'rifle',loaded:7});assert.equal(dropped.weapon.loaded,7);assert.equal(dropped.starterAmmo,0);
console.log('通过：100次反复换空枪不增加子弹，地面枪保留剩余弹匣，新枪弹药只赠送一次。');

const melee=game(),punchingBag=melee.actor('cat',4550,4500);melee.actors.push(punchingBag);melee.player.knife=true;melee.player.mode='knife';melee.player.angle=0;
assert.equal(melee.attack(melee.player),true);assert.equal(melee.player.swing.heavy,false);assert.equal(punchingBag.hp,250,'挥刀起手不立即叠伤');
melee.updateSwing(melee.player,.12);assert.equal(punchingBag.hp,226);melee.updateSwing(melee.player,.1);assert.equal(punchingBag.hp,226,'一轮挥刀只结算一次伤害');
melee.player.cooldown=0;melee.attack(melee.player,true);assert.equal(melee.player.heavyCooldown,2.5);assert.equal(melee.player.swing.heavy,true);melee.updateSwing(melee.player,.26);assert.equal(punchingBag.hp,178);
melee.player.cooldown=0;assert.equal(melee.attack(melee.player,true),false,'重击独立冷却尚未结束');assert.equal(melee.attack(melee.player),true,'重击冷却中仍能轻击');
const crowded=game(),crowd1=crowded.actor('cat',3000,3000),crowd2=crowded.actor('cat',3000,3000);crowded.actors.push(crowd1,crowd2);crowded.separateActors();assert.ok(Math.hypot(crowd1.x-crowd2.x,crowd1.y-crowd2.y)>=39.9,'同坐标角色会分离，不会粘住');
console.log('通过：轻重击动作分离、命中帧单次伤害、2.5秒重击冷却、冷却中轻击和角色防重叠。');

const scopeGame=game();scopeGame.player.mode='gun';scopeGame.player.guns=[{key:'rifle',loaded:30}];assert.equal(scopeGame.toggleScope(scopeGame.player),true);assert.equal(scopeGame.player.scoped,true);scopeGame.toggleScope(scopeGame.player);assert.equal(scopeGame.player.scoped,false);
for(const key of ['pistol','shotgun']){scopeGame.player.guns=[{key,loaded:5}];assert.equal(scopeGame.toggleScope(scopeGame.player),false);}
const head=game(),headTarget=head.actor('cat',4700,4500);headTarget.armor=50;head.actors.push(headTarget);head.firstPerson=true;head.player.mode='gun';head.player.guns=[{key:'sniper',loaded:5}];head.player.angle=0;head.player.pitch=Math.atan2(10,200);head.toggleScope(head.player);head.attack(head.player);assert.equal(head.player.guns[0].loaded,4);
for(let i=0;i<6&&headTarget.hp>0;i++)head.update(.04);assert.equal(headTarget.hp,0,'狙击枪爆头可淘汰250血+50护甲');assert.equal(head.hitText,'爆头 ×2');assert.ok(head.floaters.some(f=>f.headshot));
assert.equal(head.hitRegion(headTarget,{x:headTarget.x,y:headTarget.y,height:24}),'body');
assert.equal(head.hitRegion(headTarget,{x:headTarget.x,y:headTarget.y,height:34}),'head');
const closing=game();closing.time=89;closing.update(.5);const initialRadius=closing.zone.r;closing.update(1);assert.ok(initialRadius-closing.zone.r>8,'90秒开始、18码/秒，比原缩圈更快');
assert.ok(map.blocks.some(b=>b.villa)&&map.blocks.some(b=>!b.villa),'同时存在别墅和小屋');assert.ok(map.blocks.filter(b=>b.house).every(b=>b.furniture.length>=2));assert.ok(map.loot.filter(l=>l.house).every(l=>Math.hypot(l.x-l.house.x,l.y-l.house.y-l.house.halfD)>=82.9),'物资不挤在门口');
console.log('通过：步枪/狙击开镜、手枪/霰弹不带镜、双倍爆头和狙击一枪淘汰、加速缩圈、房型和家具。');
assert.equal(Object.keys(GUNS).length,14);assert.ok(new Set(Object.values(GUNS).map(w=>w.kind)).size>=7);
for(const [key,w]of Object.entries(GUNS)){const g=game();g.player.guns=[{key,loaded:w.clip}];g.player.mode='gun';g.attack(g.player);assert.equal(g.player.guns[0].loaded,w.clip-1);assert.equal(g.bullets.length,w.pellets);assert.equal(g.bullets[0].damage,w.damage);const model=g.weaponModel(key);assert.ok(model.children.length<=2,'枪械按材质合批');assert.ok(model.children.reduce((n,m)=>n+m.geometry.attributes.position.count,0)>=108,'合批后仍保留枪身/枪管/握把几何');assert.ok(model.children.some(m=>m.geometry.attributes.color),'合批部分的原枪械配色写入顶点');if(w.scope){g.toggleScope(g.player);assert.equal(g.player.scoped,true);}g.player.guns[0].loaded=0;g.player.ammo[w.ammo]=10;g.reload(g.player);assert.equal(g.player.reload,w.reload||1.6);}
const pooled=game();pooled.effects=[{r:50,time:.2,total:.32,angle:0,x:100,y:100}];pooled.syncProjectiles();const firstSwing=pooled.swingMeshes[0],firstGeometry=firstSwing.geometry;pooled.effects[0].time=.1;pooled.syncProjectiles();assert.equal(pooled.swingMeshes[0],firstSwing);assert.equal(firstSwing.geometry,firstGeometry,'连续帧复用挥刀几何体');pooled.effects=[];pooled.syncProjectiles();assert.equal(firstSwing.visible,false);pooled.effects=[{r:70,time:.3,total:.5,angle:1,x:100,y:100,heavy:true}];pooled.syncProjectiles();assert.equal(pooled.swingMeshes[0],firstSwing);assert.equal(firstSwing.visible,true);assert.equal(firstSwing.geometry,pooled.heavySwingGeometry);console.log('通过：枪械颜色/细节保留，挥击轻重切换复用模型、不逐帧销毁资源。');
const gunMap=game();gunMap.generate();assert.ok(new Set(gunMap.loot.filter(l=>GUNS[l.key]).map(l=>l.key)).size>=10,'新增枪械进入真实物资池');
const trophies=game(),fallen=trophies.actor('cat',4520,4500);trophies.actors.push(fallen);fallen.hp=1;fallen.armor=17;fallen.guns=[{key:'akm',loaded:7},{key:'awm',loaded:0}];fallen.ammo={light:11,heavy:23,shell:2,magnum:4};fallen.knife=true;fallen.meds=3;fallen.grenade=2;fallen.smoke=4;
trophies.damage(fallen,10,trophies.player);const crate=trophies.loot.find(l=>l.key==='deathCrate');assert.ok(crate);assert.equal(trophies.loot.length,1,'装备集中进包，不散落成一堆枪');
assert.equal(crate.contents.find(l=>l.key==='akm').weapon.loaded,7);assert.equal(crate.contents.find(l=>l.key==='awm').weapon.loaded,0);assert.equal(crate.contents.find(l=>l.key==='heavy').amount,23);assert.equal(crate.contents.find(l=>l.key==='magnum').amount,4);assert.equal(crate.contents.find(l=>l.key==='med').amount,3);assert.equal(crate.contents.find(l=>l.key==='grenade').amount,2);assert.equal(crate.contents.find(l=>l.key==='smoke').amount,4);assert.equal(crate.contents.find(l=>l.key==='armor').armor,12.5);assert.ok(crate.contents.some(l=>l.key==='knife'));assert.equal(fallen.guns.length,0);assert.equal(trophies.packDeathLoot(fallen),crate);assert.equal(trophies.loot.length,1,'重复处理淘汰不得复制战利品');
assert.equal(trophies.takeCrateItem(trophies.player,crate,crate.contents.findIndex(l=>l.key==='awm')),true);assert.equal(trophies.player.guns[0].loaded,0);assert.equal(trophies.player.ammo.magnum,0,'捡包里的空枪不赠送子弹');
const ammoIndex=crate.contents.findIndex(l=>l.key==='magnum');trophies.takeCrateItem(trophies.player,crate,ammoIndex);assert.equal(trophies.player.ammo.magnum,4);assert.ok(!crate.contents.some(l=>l.key==='magnum'));
trophies.player.guns.push({key:'rifle',loaded:3});trophies.player.slot=1;trophies.takeCrateItem(trophies.player,crate,crate.contents.findIndex(l=>l.key==='akm'));assert.equal(trophies.player.guns[1].key,'akm');assert.equal(trophies.player.guns[1].loaded,7);assert.equal(crate.contents.find(l=>l.key==='rifle').weapon.loaded,3,'换下来的旧枪放回包里');
const claimant=trophies.actor('cat',4520,4500);trophies.actors.push(claimant);assert.ok(trophies.wantsLoot(claimant,crate));for(let i=0;i<4&&!claimant.guns.length;i++)trophies.pickup(claimant);assert.ok(claimant.guns.length>0,'AI可以拾取战利品包里的枪');trophies.player.x=7000;assert.equal(trophies.takeCrateItem(trophies.player,crate,0),false,'不能远程捡包');
console.log('通过：14把枪/7种枪型、各枪射击和换弹、模型和真实刷新；死亡包完整转移装备、保留子弹/护甲、选择拾取、换枪放回、AI拾取及防复制。');
const lidGame=game(),sealed={key:'deathCrate',x:4500,y:4500,house:null,contents:[{key:'knife'}],opened:false,openedAt:null};
lidGame.loot.push(sealed);lidGame.lootMeshes=new Map();lidGame.makeLootMesh(sealed);const closedModel=lidGame.lootMeshes.get(sealed);
assert.ok(Math.abs(closedModel.userData.crateLid.rotation.x)<.0001,'新包必须合盖');
assert.equal(lidGame.markCrateOpened(sealed),true);const openedAt=sealed.openedAt;lidGame.paused=true;const battleTime=lidGame.time;
lidGame.updateCrateVisual(sealed,closedModel,openedAt+120);assert.ok(closedModel.userData.crateLid.rotation.x<-.1&&closedModel.userData.crateLid.rotation.x>-Math.PI*.62,'开盖经过中间动画状态');assert.equal(lidGame.time,battleTime,'视觉动画不推进暂停中的对局');
lidGame.updateCrateVisual(sealed,closedModel,openedAt+500);assert.ok(Math.abs(closedModel.userData.crateLid.rotation.x+Math.PI*.62)<.0001);assert.equal(lidGame.markCrateOpened(sealed),false);assert.equal(sealed.openedAt,openedAt,'再次查看不重置开盖动画');
lidGame.takeCrateItem(lidGame.player,sealed,0);assert.equal(sealed.contents.length,0);assert.equal(sealed.opened,true,'取空也不能合盖');
const previousClock=sandbox.performance.now;sandbox.performance.now=()=>openedAt+600;lidGame.makeLootMesh(sealed);sandbox.performance.now=previousClock;
assert.ok(Math.abs(lidGame.lootMeshes.get(sealed).userData.crateLid.rotation.x+Math.PI*.62)<.0001,'模型重新生成仍保持开盖');
const botLid=game(),looterBot=botLid.actor('cat',4500,4500);botLid.actors.push(looterBot);const botCrate={key:'deathCrate',x:4500,y:4500,house:null,contents:[{key:'knife'}],opened:false,openedAt:null};botLid.loot.push(botCrate);botLid.pickup(looterBot);assert.equal(botCrate.opened,true,'AI搜包也永久打开包盖');
console.log('通过：新包合盖、开盖动画、菜单暂停时继续动画、重复查看不重播、取空和模型重建不合盖、AI开盖。');
const mass=game();mass.actors=[];mass.generate();mass.createRoster('cat');mass.phase='battle';let shots=0;const armedEver=new Set(),originalTake=mass.takeLootItem;mass.takeLootItem=function(a,l,c){const ok=originalTake.call(this,a,l,c);if(ok&&GUNS[l.key])armedEver.add(a);return ok;};const originalAttack=mass.attack;mass.attack=function(a,heavy){const before=a.guns[a.slot]?.loaded;originalAttack.call(this,a,heavy);if(before>a.guns[a.slot]?.loaded)shots++;};
const motion=game(),mp=motion.player;assert.ok(motion.walkSpeed(mp)>195);mp.mode='knife';assert.equal(motion.walkSpeed(mp),195);mp.mode='gun';assert.equal(motion.walkSpeed(mp),170);motion.action('crouch');assert.ok(motion.walkSpeed(mp)<100);motion.action('jump');motion.updateLocomotion(mp,.1);assert.ok(mp.jumpHeight>0&&!mp.crouched);for(let i=0;i<20;i++)motion.updateLocomotion(mp,.05);assert.equal(mp.jumpHeight,0);
motion.input.keys.KeyD=true;motion.action('slide');assert.ok(mp.slideLeft>0);const slideCooldown=mp.slideCooldown;motion.action('slide');assert.equal(mp.slideCooldown,slideCooldown);motion.updateLocomotion(mp,.7);assert.equal(mp.slideLeft,0);
mp.knife=true;mp.guns=[{key:'rifle',loaded:5}];mp.mode='gun';motion.action('knife');assert.ok(mp.equipLeft>0);assert.equal(motion.attack(mp),false,'切换动画期间不能攻击');motion.updateLocomotion(mp,.5);assert.equal(motion.attack(mp),true);
const wallGame=game(),wallHouse={house:true,x:4500,y:4500,halfW:90,halfD:80,r:121,doorOpen:0,furniture:[]};wallGame.blocks=[wallHouse];const walker=wallGame.actor('cat',4380,4500);wallGame.actors.push(walker);for(let i=0;i<100;i++)wallGame.move(walker,1500,0,.05);assert.ok(walker.x<4407&&walker.inside===null,'高速移动也不能穿过实墙');
for(let i=0;i<12;i++)wallGame.actors.push(wallGame.actor('cat',4375-i*.1,4500));for(let i=0;i<30;i++)wallGame.separateActors();assert.ok(wallGame.actors.filter(a=>a!==wallGame.player).every(a=>a.x<4410),'人群挤压不能把AI挤进墙内');
const gearTruth=game(),botGear=gearTruth.actor('cat',4600,4500);for(const [key,loaded]of [['sniper',2],['rifle',7]]){const l={key,weapon:{key,loaded},x:botGear.x,y:botGear.y};gearTruth.loot.push(l);gearTruth.takeLootItem(botGear,l);gearTruth.loot.splice(gearTruth.loot.indexOf(l),1);}botGear.slot=1;botGear.mode='gun';gearTruth.syncActorWeapon(botGear);assert.equal(botGear.heldKey,'rifle');gearTruth.attack(botGear);assert.equal(botGear.lastFiredGun,'rifle');const actualCrate=gearTruth.packDeathLoot(botGear);assert.equal(actualCrate.contents[0].key,'rifle');assert.equal(actualCrate.contents[0].weapon.loaded,6);assert.equal(actualCrate.contents[0].equipped,true);assert.equal(actualCrate.contents[1].key,'sniper','副武器也正常保留，不凭空换枪');assert.equal(actualCrate.contents[1].weapon.loaded,2);
console.log('通过：持械移速顺序、跳跃/滑铲/蹲下、切换动作与攻击限制、AI移动/挤压不穿墙、手持枪/发射枪/死亡包一致。');
const unarmed=game();unarmed.createRoster('cat');assert.ok(unarmed.actors.every(a=>!a.guns.length&&Object.values(a.ammo).every(n=>n===0)),'所有AI开局必须空手且没有子弹');
const pickupTest=game(),scavenger=pickupTest.actor('cat',4600,4500),gunLoot={key:'rifle',x:4630,y:4500};pickupTest.loot.push(gunLoot);
scavenger.mode='gun';scavenger.guns=[{key:'rifle',loaded:30}];assert.equal(pickupTest.attack(scavenger),false,'没有实际拾取来源的AI枪不能开火');scavenger.guns=[];scavenger.mode='fist';
scavenger.x=4500;assert.equal(pickupTest.takeLootItem(scavenger,gunLoot),false,'不能远距离直接领枪');assert.equal(pickupTest.aiPickup(scavenger,gunLoot,.7),false);
scavenger.x=4600;pickupTest.blocks=[{x:4615,y:4500,r:5}];assert.equal(pickupTest.aiPickup(scavenger,gunLoot,1),false,'不能隔着遮挡拾取');assert.equal(pickupTest.takeLootItem(scavenger,gunLoot),false);
pickupTest.blocks=[];assert.equal(pickupTest.aiPickup(scavenger,gunLoot,.3),true);assert.equal(scavenger.guns.length,0,'拾取动作没结束时仍无枪');assert.ok(scavenger.pickPose>0);
pickupTest.aiPickup(scavenger,gunLoot,.4);assert.equal(scavenger.guns[0].pickedUp,true);assert.ok(!pickupTest.loot.includes(gunLoot),'拾取后对应地面物资确实消失');assert.equal(pickupTest.attack(scavenger),false,'装备过程没结束不能立即射击');pickupTest.updateLocomotion(scavenger,.6);assert.equal(pickupTest.attack(scavenger),true);assert.equal(scavenger.pickupHistory[0].key,scavenger.lastFiredGun);
console.log('通过：百人开局空手、无来源枪禁用、远程/隔墙不能拿枪、停下拾取、物资真实移除、装备后才能射击。');
for(const fraction of [0,.25,.5,.85,1]){
 const g=game(),b={house:true,x:4500,y:4500,halfW:90,halfD:80,r:121,doorOpen:fraction,doorTarget:fraction,furniture:[]};g.blocks=[b];const angle=-fraction*Math.PI*.53,c=Math.cos(angle),s=Math.sin(angle),world=(x,y)=>({x:b.x-24+c*x+s*y,y:b.y+b.halfD-s*x+c*y});
 const center=world(23.5,0),from=world(23.5,-45),to=world(23.5,45);assert.equal(g.wallAt(center,24),true,'可见门板在所有角度都必须挡子弹');assert.equal(g.doorCrosses(from,to,b),true);
 for(const player of [true,false]){const a=g.actor('cat',from.x,from.y,player);for(let i=0;i<50;i++){const before={x:a.x,y:a.y};g.move(a,(to.x-from.x)*2,(to.y-from.y)*2,.02);assert.equal(g.doorCrosses(before,a,b),false,`门角度${fraction} 玩家${player} 单次运动不能穿过门板`);}}
}
const passage=game(),pb={house:true,x:4500,y:4500,halfW:90,halfD:80,r:121,doorOpen:1,doorTarget:1,furniture:[]};passage.blocks=[pb];const through=passage.player;Object.assign(through,{x:4500,y:pb.y+pb.halfD+45});passage.move(through,0,-140,.7);assert.equal(through.inside,pb,'全开后的门洞仍然可以正常进入');
const closeGuard=game();closeGuard.blocks=[{...pb}];const cd=closeGuard.blocks[0];cd.doorTarget=0;Object.assign(closeGuard.player,{x:cd.x-25,y:cd.y+cd.halfD+25});closeGuard.updateDoors(.1);assert.equal(cd.doorOpen,1,'关门扫到角色时暂停，不挤穿角色');closeGuard.actors=[];closeGuard.updateDoors(.1);assert.ok(cd.doorOpen<1,'角色离开后继续关门');
const scan=game();scan.generate();for(let i=0;i<40;i++){const x=300+i*197,y=500+(i*531)%7800,found=scan.nearBlocks(x-90,y-90,x+90,y+90);for(const b of scan.blocks){const w=b.house?b.halfW+65:b.r,h=b.house?b.halfD+65:b.r;if(b.x+w>=x-90&&b.x-w<=x+90&&b.y+h>=y-90&&b.y-h<=y+90)assert.ok(found.includes(b),'空间分桶不能漏掉附近实体');}}
console.log('通过：五种门板角度挡人/挡弹、正常门洞通行、防关门夹人、空间查询不漏实体。');
for(let i=0;i<900;i++)mass.update(.1);
assert.ok(armedEver.size>30,'百人实战中AI能实际进屋取得枪械');assert.ok(shots>10,'百人实战中AI能搜装备并实际交火');
console.log(`通过：百人90秒模拟，${armedEver.size} 名AI实际拿过枪，存活 ${mass.actors.filter(a=>a.hp>0).length} 人，实际开火 ${shots} 次。`);
const transport=game(),driver=transport.player;
transport.roads=[{width:60,points:[{x:4000,y:4500},{x:6000,y:4500}]}];transport.spawnVehicles();
assert.equal(transport.vehicles.length,1);const car=transport.vehicles[0];assert.equal(transport.onRoad(car,16),false);
Object.assign(driver,{x:car.x-58,y:car.y});assert.equal(transport.nearbyVehicle(driver),car);
transport.pickup(driver);assert.equal(driver.vehicle,car,'F上车');assert.equal(transport.attack(driver,true),false,'车上不能用刀重击');
const blockedX=car.x+280;transport.blocks=[{x:blockedX,y:car.y,r:35,height:70}];
for(let i=0;i<80;i++)transport.drive(driver,0,1,false,.05);
assert.ok(car.x>4550&&car.x<=blockedX-70+.01&&car.speed===0,'车可加速且被岩石挡住');assert.equal(car.x,driver.x);
transport.drive(driver,0,-1,false,.05);assert.ok(car.speed<0,'可以倒车');
transport.action('pickup');assert.equal(driver.vehicle,null,'F安全下车');assert.ok(Math.hypot(driver.x-car.x,driver.y-car.y)>50);
transport.blocks=[];transport.time=45;transport.nextAirdropAt=45;transport.updateAirdrops(0);
assert.equal(transport.airdrops.length,1);const drop=transport.airdrops[0];assert.ok(!transport.loot.includes(drop.crate),'空中不能搜取');
transport.updateAirdrops(9);assert.ok(transport.loot.includes(drop.crate),'落地后可以搜取');
Object.assign(driver,{x:drop.x,y:drop.y});assert.ok(transport.takeCrateItem(driver,drop.crate,0));assert.equal(driver.guns[0].key,'awm');
transport.syncTransport();assert.equal(drop.model.visible,false);assert.equal(drop.beacon.visible,true);assert.ok(car.model.isGroup);
console.log('通过：路边载具、上车、加速、岩石碰撞、倒车、安全下车、空投降落与拾取、3D 模型。');
assert.ok(scan.vehicles.some(v=>v.kind==='boat')&&scan.vehicles.some(v=>v.kind==='heli'),'实战地图生成水空载具');
const fleet=game(),pilot=fleet.player;
fleet.waters=[{x:4000,y:4000,rx:400,ry:300}];fleet.regions=[{x:5000,y:4000}];fleet.spawnVehicles();
const boat=fleet.vehicles.find(v=>v.kind==='boat'),heli=fleet.vehicles.find(v=>v.kind==='heli');
Object.assign(pilot,{x:boat.x+45,y:boat.y});assert.equal(fleet.nearbyVehicle(pilot),boat);fleet.pickup(pilot);assert.equal(pilot.vehicle,boat);
for(let i=0;i<45;i++)fleet.drive(pilot,0,1,false,.05);
assert.ok(fleet.inWater(boat,-8),'快艇不冲上岸');Object.assign(boat,{x:4000,y:4000,speed:0});assert.equal(fleet.useVehicle(pilot),false,'湖中心不可下船');
Object.assign(boat,{x:4370,y:4000});assert.equal(fleet.useVehicle(pilot),true);assert.ok(!fleet.inWater(pilot),'下船在岸上');
Object.assign(pilot,{x:heli.x+60,y:heli.y});assert.equal(fleet.nearbyVehicle(pilot),heli);fleet.pickup(pilot);assert.equal(pilot.vehicle,heli);
for(let i=0;i<40;i++)fleet.drive(pilot,0,0,false,.05,1);
assert.equal(pilot.altitude,470);assert.equal(fleet.useVehicle(pilot),false,'空中不能跳机');
fleet.updateLocomotion(pilot,.05);assert.equal(pilot.altitude,470,'飞行不会被步行重力拉回地面');
fleet.blocks=[{x:heli.x,y:heli.y,r:42,height:80}];
for(let i=0;i<50;i++)fleet.drive(pilot,0,0,false,.05,-1);
assert.ok(heli.height>=92,'不能降落进障碍物');fleet.blocks=[];
fleet.syncTransport();assert.equal(heli.model.position.y,heli.height);assert.ok(heli.rotor.isGroup&&boat.model.isGroup);
for(let i=0;i<50;i++)fleet.drive(pilot,0,0,false,.05,-1);
assert.equal(pilot.altitude,0);assert.equal(fleet.useVehicle(pilot),true);
console.log('通过：快艇贴岸登乘、水域限制、靠岸离船、直升机升降与安全落地、旋翼和船体模型。');
const flightCam=new THREE.PerspectiveCamera(72,16/9,1,5700);
const viewPilot={x:5000,y:5000,altitude:240,angle:0,pitch:0,vehicle:{kind:'heli',speed:0}};
fleet.positionFlightCamera(flightCam,viewPilot);flightCam.updateMatrixWorld();
const baseline=flightCam.getWorldDirection(new THREE.Vector3()),ship=new THREE.Vector3(5000,262,5000).project(flightCam);
assert.ok(flightCam.position.x<viewPilot.x-140&&flightCam.position.y>viewPilot.altitude+100,'外部视角在机身后上方');
assert.ok(Math.abs(ship.x)<.95&&Math.abs(ship.y)<.95&&Math.abs(ship.z)<1,'机身保持在画面内');
viewPilot.pitch=-1;fleet.positionFlightCamera(flightCam,viewPilot);assert.ok(flightCam.getWorldDirection(new THREE.Vector3()).y<baseline.y-.3,'鼠标下看可勘察降落区');
viewPilot.angle=Math.PI/2;viewPilot.pitch=0;fleet.positionFlightCamera(flightCam,viewPilot);assert.ok(flightCam.position.z<viewPilot.y-140,'视角随转向旋转');
viewPilot.angle=0;viewPilot.altitude=0;fleet.blocks=[{x:4900,y:5000,r:28,height:140}];
fleet.positionFlightCamera(flightCam,viewPilot);assert.ok(flightCam.position.x>4930,'附近障碍物会缩短镜头，避免穿模');
console.log('通过：直升机后上方跟随、机身构图、向下观察、转向跟随和镜头避障。');
const flightFire=game(),shooter=flightFire.player;
flightFire.firstPerson=true;flightFire.firstCamera=new THREE.PerspectiveCamera(72,16/9,1,5700);
const firingHeli={x:shooter.x,y:shooter.y,height:180,r:48,speed:0,angle:0,kind:'heli'};
Object.assign(shooter,{vehicle:firingHeli,altitude:180,angle:0,pitch:-.35,mode:'gun',guns:[{key:'rifle',loaded:3},{key:'awm',loaded:2}]});
const aim=flightFire.gunAim(shooter),cam=flightFire.firstCamera,ray=cam.getWorldDirection(new THREE.Vector3()),toGround=(8-cam.position.y)/ray.y;
const crosshairX=cam.position.x+ray.x*toGround,distanceToAim=(flightFire.eyeHeight(shooter)-8)/-Math.tan(aim.pitch);
assert.ok(Math.abs(shooter.x+Math.cos(aim.angle)*distanceToAim-crosshairX)<1e-6,'飞行准星与弹道在地面瞄准点对齐');
const flightTarget=flightFire.actor('cat',crosshairX-20,shooter.y);flightTarget.training=true;flightFire.actors.push(flightTarget);
const restoreRandom=seededMath.random;seededMath.random=()=>0;
try{flightFire.tutorial={step:7};flightFire.input.fire=true;flightFire.update(.05);assert.equal(shooter.guns[0].loaded,2,'驾驶过程中可以开火并扣子弹');flightFire.updateBullets(.7);assert.ok(flightTarget.hp<250,'实际飞行弹道能击中地面目标');}finally{seededMath.random=restoreRandom;}
flightFire.action('gun');assert.equal(shooter.slot,1,'直升机内允许切枪');shooter.ammo.magnum=8;flightFire.action('reload');assert.ok(shooter.reload>0,'直升机内允许换弹');
shooter.vehicle={kind:'boat'};shooter.cooldown=shooter.reload=shooter.equipLeft=0;assert.equal(flightFire.attack(shooter),false,'快艇驾驶员不能开火');
console.log('通过：直升机飞行中开火、准星与弹道对齐、实际命中、消耗弹药及切枪换弹。');
const swim=game(),swimmer=swim.player;swim.waters=[{x:4000,y:4000,rx:300,ry:350}];swim.roads=[];
Object.assign(swimmer,{x:4320,y:4000,mode:'gun',scoped:true,guns:[{key:'rifle',loaded:4}]});
swim.move(swimmer,-100,0,.5);
assert.equal(swimmer.swimming,true,'走进湖面自动游泳');assert.equal(swimmer.scoped,false);assert.equal(swim.walkSpeed(swimmer),112);
assert.equal(swim.attack(swimmer),false);assert.equal(swimmer.guns[0].loaded,4);
assert.ok(swim.eyeHeight(swimmer)>1&&swim.eyeHeight(swimmer)<15,'泳姿视角在水面上方');
assert.equal(swim.hitRegion(swimmer,{x:swimmer.x,y:swimmer.y,height:12}),'body','水上暴露部分仍可命中');
swim.syncSwimWake(swimmer);assert.ok(swim.swimWake.visible);
swim.move(swimmer,112,0,.6);assert.equal(swimmer.swimming,false,'到岸自动退出游泳');assert.equal(swim.walkSpeed(swimmer),170);swim.syncSwimWake(swimmer);assert.equal(swim.swimWake.visible,false);
swim.roads=[{width:60,points:[{x:3600,y:4000},{x:4400,y:4000}]}];swim.move(swimmer,-100,0,1);assert.equal(swimmer.swimming,false,'桥上不游泳');
swim.roads=[];Object.assign(swimmer,{x:4040,y:4000,altitude:80});swim.updateSwimming(swimmer);assert.equal(swimmer.swimming,false,'在水上方的高处不误入泳姿');
swim.spawnVehicles();const shoreBoat=swim.vehicles.find(v=>v.kind==='boat');Object.assign(swimmer,{x:4325,y:4000,altitude:0});
assert.equal(swim.inWater(swimmer),false);assert.equal(swim.nearbyVehicle(swimmer),shoreBoat,'岸上直接登船，不必游到船旁');
console.log('通过：湖里自动游泳和上岸、桥上走路、高处不误入水、泳姿与水波、岸边直接登船。');
swim.action('crouch');assert.ok(!swimmer.diving,'岸上 Z 不会潜水');
Object.assign(swimmer,{x:4200,y:4000,armor:50});swim.updateSwimming(swimmer);swim.updateOxygen(swimmer,30);assert.equal(swimmer.oxygen,18,'水面游多久都不耗氧');
swim.action('crouch');assert.equal(swimmer.diving,true);assert.ok(swim.eyeHeight(swimmer)<0,'潜水时视角在水下');
swim.updateOxygen(swimmer,17.5);assert.equal(swimmer.oxygen,.5);assert.equal(swimmer.hp,250,'有氧气时不掉血');
swim.updateOxygen(swimmer,.75);assert.equal(swimmer.oxygen,0);assert.equal(swimmer.hp,245,'缺氧从耗尽那刻开始扣血');assert.equal(swimmer.armor,50,'溺水不会消耗护甲');
swim.action('hop');assert.equal(swimmer.diving,false,'空格或上浮按钮浮出水面');swim.updateOxygen(swimmer,1);assert.equal(swimmer.oxygen,6);assert.equal(swimmer.hp,245,'浮出水面停止掉血');
swim.action('crouch');swim.updateOxygen(swimmer,.5);assert.equal(swimmer.oxygen,5.5,'重新潜水使用剩余氧气');
swim.move(swimmer,112,0,1.1);assert.equal(swimmer.swimming,false);assert.equal(swimmer.diving,false,'游到岸边自动退出潜水');
swim.updateOxygen(swimmer,5);assert.equal(swimmer.oxygen,18,'岸上恢复满氧');
console.log('通过：潜水与上浮、水面不耗氧、18秒氧气、缺氧绕过护甲、上岸自动恢复。');
const turretGame=game(),gunner=turretGame.player,jeep={x:4500,y:4500,kind:'car',angle:0,r:35,speed:0,turretAmmo:60};
turretGame.vehicles=[jeep];turretGame.useVehicle(gunner,jeep);gunner.aimPitch=0;
const turretTarget=turretGame.actor('cat',4650,4500);turretTarget.altitude=25;turretGame.actors.push(turretTarget);
assert.equal(turretGame.attack(gunner),true,'不需要随身装备枪也能使用车载炮台');assert.equal(jeep.turretAmmo,59);assert.equal(turretGame.attack(gunner),false,'炮台有独立射击间隔');turretGame.updateBullets(.2);assert.ok(turretTarget.hp<250,'炮台弹道实际造成伤害');
turretGame.drive(gunner,0,1,false,.21);assert.equal(turretGame.attack(gunner),true,'移动中可以继续开火');
gunner.ammo.heavy=8;turretGame.action('reload');assert.equal(jeep.turretAmmo,60);assert.equal(gunner.ammo.heavy,6,'仅扣除补到上限所用的步枪弹');
jeep.turretAmmo=0;jeep.turretCd=0;assert.equal(turretGame.attack(gunner),false,'炮台没弹时无法开火');
turretGame.syncTransport();assert.ok(jeep.turret.pivot.isGroup&&jeep.turret.flash.visible,'炮台和开火效果可显示');
turretGame.useVehicle(gunner);turretGame.useVehicle(gunner,jeep);assert.equal(jeep.turretAmmo,0,'重新登乘不补弹');
console.log('通过：车载炮台边开边打、命中伤害、独立弹量、步枪弹补给、模型和火光。');
const wheelGame=game(),wheelPlayer=wheelGame.player;wheelGame.host.settingsOpen=()=>false;wheelGame.dialog.hidden=true;
Object.assign(wheelPlayer,{mode:'gun',slot:0,guns:[{key:'rifle',loaded:6},{key:'sniper',loaded:2}],knife:true,scoped:true,reload:1,swing:{left:1}});
assert.equal(wheelGame.cycleWeapon(1),true);assert.equal(wheelPlayer.slot,1);assert.equal(wheelPlayer.scoped,false);assert.equal(wheelPlayer.reload,0);assert.equal(wheelPlayer.swing,null);assert.equal(wheelPlayer.equipLeft,.42);
wheelGame.cycleWeapon(1);assert.equal(wheelPlayer.mode,'knife');wheelGame.cycleWeapon(1);assert.equal(wheelPlayer.mode,'gun');assert.equal(wheelPlayer.slot,0);
wheelGame.cycleWeapon(-1);assert.equal(wheelPlayer.mode,'knife');wheelGame.cycleWeapon(-1);assert.equal(wheelPlayer.slot,1);
wheelPlayer.vehicle={kind:'heli'};wheelGame.cycleWeapon(1);assert.equal(wheelPlayer.mode,'gun');assert.equal(wheelPlayer.slot,0);
wheelPlayer.vehicle={kind:'car'};assert.equal(wheelGame.cycleWeapon(1),false);wheelPlayer.vehicle=null;
wheelGame.paused=true;assert.equal(wheelGame.cycleWeapon(1),false);wheelGame.paused=false;wheelGame.dialog.hidden=false;assert.equal(wheelGame.cycleWeapon(1),false);wheelGame.dialog.hidden=true;
wheelGame.host.settingsOpen=()=>true;assert.equal(wheelGame.cycleWeapon(1),false);wheelGame.host.settingsOpen=()=>false;
let prevented=0;const wheelEvent={deltaY:100,deltaMode:0,preventDefault(){prevented++;}};
wheelGame.onWeaponWheel({...wheelEvent,ctrlKey:true});assert.equal(prevented,0,'Ctrl滚轮不切武器');
wheelGame.onWeaponWheel(wheelEvent);assert.equal(wheelPlayer.slot,1);assert.equal(prevented,1);
wheelGame.onWeaponWheel(wheelEvent);assert.equal(wheelPlayer.slot,1,'连续像素事件不会跳过多把武器');
wheelPlayer.guns=[];wheelPlayer.mode='fist';wheelPlayer.knife=false;assert.equal(wheelGame.cycleWeapon(1),false,'徒手开局不切出不存在的武器');
console.log('通过：滚轮双向循环已有枪械和刀、切枪取消开镜换弹、直升机仅切枪、菜单不误切、防连续事件跳武器。');
