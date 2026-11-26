// 真实大厅、真实动物模型的离线渲染负载检查；不连接账号或上传数据。
const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/lukex/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
let browser;
(async()=>{
 browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:process.argv.includes('--hardware')?[]:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:2}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.dismiss());
 await page.addInitScript(()=>{localStorage.setItem('playerName','本地测试');localStorage.setItem('tutorialComplete','true');localStorage.setItem('royaleTutorialV2','1');let seed=12345;Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);});
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());let file;
  if(url.hostname==='royale.test')file={'/':'index.html','/game.js':'game.js','/royale.js':'royale.js','/moba.js':'moba.js','/moba.css':'moba.css'}[url.pathname];
  else if(url.hostname==='cdn.jsdelivr.net'&&url.pathname.endsWith('/three.module.js'))file='node_modules/three/build/three.module.js';
  else if(url.hostname==='cdn.jsdelivr.net'&&url.pathname.endsWith('/three.core.js'))file='node_modules/three/build/three.core.js';
  if(!file)return route.abort();let body=await fs.readFile(file,'utf8');
  if(file==='royale.js')body=body.replace('if(!current)current=new Royale(host);','if(!current)current=new Royale(host);window.royaleTest=current;');
  return route.fulfill({contentType:file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'application/javascript; charset=utf-8',headers:{'Access-Control-Allow-Origin':'*'},body});
 });
 await page.goto('http://royale.test/');await page.waitForFunction(()=>typeof render3DReady!=='undefined'&&render3DReady);
 if(process.argv.includes('--no-blur'))await page.addStyleTag({content:'#royaleRoot .br-actions button{backdrop-filter:none!important}'});
 await page.locator('#royaleModeButton').click();await page.locator('#royaleRoot .br-dialog [data-action="settings"]').click();assert.ok((await page.locator('.br-graphics-card').textContent()).includes('0.13.6'));await page.locator('#royaleRoot [data-action="resume"]').click();assert.ok(await page.locator('#royaleRoot [data-hero="cat"]').count());await page.locator('#royaleRoot [data-hero="cat"]').click();
 await page.evaluate(crowd=>{const g=window.royaleTest;cancelAnimationFrame(g.frame);g.paused=true;g.tutorial=null;g.phase='battle';g.time=30;g.planeTime=30;g.player.x=4500;g.player.y=4500;g.player.air='ground';g.player.altitude=0;g.player.hp=250;for(const a of g.actors)if(!a.player){a.air='ground';a.altitude=0;if(!crowd){a.x=a.landing.x;a.y=a.landing.y;}}g.draw();},process.argv.includes('--crowd'));
 if(process.argv.includes('--transport')){
  await fs.mkdir('test-artifacts',{recursive:true});
  const count=await page.evaluate(()=>{const g=window.royaleTest,p=g.player,v=g.vehicles[0];g.paused=false;g.player.inside=null;Object.assign(p,{x:v.x+50,y:v.y,altitude:0,air:'ground'});g.loot=[];g.draw();return g.vehicles.length;});
  assert.ok(count>=6);await page.keyboard.press('f');assert.equal(await page.evaluate(()=>!!window.royaleTest.player.vehicle),true);
  await page.evaluate(()=>{const g=window.royaleTest,p=g.player;for(let i=0;i<12;i++)g.drive(p,0,1,false,.04);g.lastHudAt=-Infinity;g.draw();});
  await page.screenshot({path:'test-artifacts/royale-driving.png'});
  await page.keyboard.press('f');assert.equal(await page.evaluate(()=>!!window.royaleTest.player.vehicle),false);
  await page.evaluate(()=>{const g=window.royaleTest,p=g.player;g.nextAirdropAt=g.time;g.updateAirdrops(0);const d=g.airdrops[0];Object.assign(p,{x:d.x-280,y:d.y,angle:0,pitch:.25});g.updateAirdrops(8);g.draw();});
  await page.screenshot({path:'test-artifacts/royale-airdrop.png'});
  await page.evaluate(()=>{const g=window.royaleTest,d=g.airdrops[0],p=g.player;g.updateAirdrops(1);p.x=d.x-45;p.y=d.y;p.pitch=0;g.pickup(p);g.draw();});
  assert.ok((await page.locator('.br-crate-card').textContent()).includes('空投补给'));await page.locator('.br-crate-card [data-crate-item="0"]').click();
  assert.equal(await page.evaluate(()=>window.royaleTest.player.guns[0].key),'awm');assert.deepEqual(errors,[]);
  console.log(`通过：实际页面 ${count} 辆车，F上下车、3D车和降落伞显示、空投开箱并拾取。`);await browser.close();return;
 }
 if(process.argv.includes('--reticle')){
  await fs.mkdir('test-artifacts',{recursive:true});const results=[];
  for(const viewport of [{width:1280,height:720},{width:844,height:390}]){
   await page.setViewportSize(viewport);
   results.push(await page.evaluate(()=>{
    const g=window.royaleTest,p=g.player;g.resize();const out=[];
    for(const key of ['sniper','awm','mini14','rifle'])for(const moving of [false,true,false]){
     Object.assign(p,{mode:'gun',guns:[{key,loaded:5}],slot:0,scoped:true,moving,angle:0,pitch:0});g.draw();
     const scope=g.overlay.querySelector('.br-scope-overlay'),dot=getComputedStyle(scope,'::after'),rect=scope.getBoundingClientRect();
     if(dot.content==='none'||dot.backgroundColor!=='rgb(255, 56, 56)'||dot.zIndex!=='2'||Math.abs(parseFloat(dot.left)-rect.width/2)>.1||Math.abs(parseFloat(dot.top)-rect.height/2)>.1||dot.animationName!=='none')throw Error('红点必须常驻且精确位于镜头中心');
     out.push({key,moving,dot:dot.backgroundColor,width:dot.width,fov:g.firstCamera.fov});
    }
    p.guns=[{key:'sniper',loaded:5}];p.moving=false;g.draw();return {viewport:[g.w,g.h],checks:out};
   }));await page.screenshot({path:`test-artifacts/royale-reticle-${viewport.width}.png`});
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({results,errors},null,2));await browser.close();return;
 }
 if(process.argv.includes('--pointerlock')){
  await page.evaluate(()=>{const g=window.royaleTest;g.input.fire=true;g.bag();});
  assert.equal(await page.evaluate(()=>document.pointerLockElement===null),true);
  await page.locator('#royaleRoot .br-dialog [data-action="resume"]').click();
  await page.waitForFunction(()=>document.pointerLockElement===window.royaleTest.canvas);
  assert.equal(await page.evaluate(()=>!window.royaleTest.paused&&window.royaleTest.dialog.hidden&&!window.royaleTest.input.fire),true);
  await page.keyboard.press('b');await page.waitForFunction(()=>document.pointerLockElement===null&&window.royaleTest.paused);
  assert.ok((await page.locator('#royaleRoot .br-dialog').textContent()).includes('关闭背包'));
  await page.evaluate(()=>{const g=window.royaleTest,p=g.player;p.inside=null;const crate={key:'deathCrate',x:p.x,y:p.y,height:0,house:null,contents:[],ownerName:'测试'};g.loot.push(crate);g.openCrate(crate);});
  await page.locator('#royaleRoot .br-dialog [data-action="resume"]').click();
  await page.waitForFunction(()=>document.pointerLockElement===window.royaleTest.canvas);
  assert.equal(await page.evaluate(()=>window.royaleTest.activeCrate===null&&!window.royaleTest.paused),true);
  await page.evaluate(()=>document.exitPointerLock());await page.waitForFunction(()=>window.royaleTest.paused);
  const guarded=await page.evaluate(()=>{const g=window.royaleTest;let requests=0;g.canvas.requestPointerLock=()=>{requests++;};g.lastPointerType='touch';g.action('resume');g.firstPerson=false;g.lastPointerType='mouse';g.restoreMouseLook();g.firstPerson=true;g.phase='ended';g.restoreMouseLook();return requests;});
  assert.equal(guarded,0,'手机触屏、俯视和结算界面不能锁鼠标');assert.deepEqual(errors,[]);
  console.log('通过：背包关闭自动隐藏鼠标并恢复转向，B打开背包释放鼠标，战利品包关闭自动恢复，Esc释放鼠标仍暂停，手机/俯视/结算不抢鼠标。');await browser.close();return;
 }
 if(process.argv.includes('--sniper-effects')){
  await fs.mkdir('test-artifacts',{recursive:true});
  const trace=await page.evaluate(()=>{
   const g=window.royaleTest,p=g.player;
   Object.assign(p,{mode:'gun',guns:[{key:'sniper',loaded:5}],slot:0,scoped:false,cooldown:0,pitch:.045,angle:0,air:'ground',moving:false,recoilPitch:0,recoilYaw:0,recoilTargetPitch:0,recoilTargetYaw:0});
   g.actors=[p];g.blocks=[{x:p.x+1000,y:p.y,r:35,height:90}];g.bullets=[];g.gunSmoke=[];g.shotTraces=[];
   g.attack(p);g.updateGunHandling(p,1/60);g.updateBullets(1/60);g.lastHudAt=-Infinity;g.draw();
   if(g.shotTraces.length!==1||g.bullets.length!==0)throw Error('高速狙击弹结算后必须留下可见弹迹');
   const m=g.traceMeshes[0],t=g.shotTraces[0];if(!m.visible||m.children[1].material.color.getHex()!==0xff641f)throw Error('弹迹没有橙红色可见模型');
   return {endDistance:t.to.x-p.x,duration:t.total,visible:m.visible,colour:m.children[1].material.color.getHexString()};
  });await page.screenshot({path:'test-artifacts/royale-sniper-tracer.png'});
  const smoke=await page.evaluate(()=>{
   const g=window.royaleTest;g.updateShotVisuals(.24);g.updateGunHandling(g.player,.24);g.draw();const m=g.gunSmokeMeshes[0],visible=m.children.filter(c=>c.visible);
   if(visible.length!==4||!visible.every(c=>c.material.opacity>0&&c.position.y>0))throw Error('枪管烟雾必须上升并逐渐散开');
   return {wisps:visible.length,height:visible[0].position.y,opacity:visible[0].material.opacity,texture:!!g.gunSmokeTexture};
  });await page.screenshot({path:'test-artifacts/royale-sniper-smoke.png'});
  await page.evaluate(()=>{const g=window.royaleTest;g.updateShotVisuals(2);g.draw();if(g.shotTraces.length||g.gunSmoke.length||g.traceMeshes[0].visible||g.gunSmokeMeshes[0].visible)throw Error('特效没有到时回收');});
  assert.deepEqual(errors,[]);console.log(JSON.stringify({trace,smoke,errors},null,2));await browser.close();return;
 }
 if(process.argv.includes('--gunplay')){
  await fs.mkdir('test-artifacts',{recursive:true});
  const result=await page.evaluate(async()=>{
   const g=window.royaleTest,p=g.player;
   Object.assign(p,{mode:'gun',guns:[{key:'sniper',loaded:5}],slot:0,scoped:true,cooldown:0,pitch:0,angle:0,air:'ground',moving:false,recoilPitch:0,recoilYaw:0,recoilTargetPitch:0,recoilTargetYaw:0});
   const start=g.gunAim(p).pitch;g.attack(p);g.updateGunHandling(p,1/60);g.draw();
   const direction=g.firstCamera.getWorldDirection(new g.THREE.Vector3()),aim=g.gunAim(p),sniper={kick:p.gunKick,pitch:aim.pitch,cameraPitch:Math.asin(direction.y),velocity:Math.hypot(g.bullets.at(-1).vx,g.bullets.at(-1).vy,g.bullets.at(-1).vh)};
   if(!(sniper.pitch>start+.025&&Math.abs(sniper.cameraPitch-aim.pitch)<1e-6))throw Error('狙击镜和后坐力方向不一致：'+JSON.stringify(sniper));
   Object.assign(p,{scoped:false,guns:[{key:'rifle',loaded:30}],cooldown:0,recoilPitch:0,recoilYaw:0,recoilTargetPitch:0,recoilTargetYaw:0});
   g.bullets=[];g.attack(p);g.updateGunHandling(p,1/60);g.updateBullets(1/60);g.draw();
   const rifle={muzzle:g.muzzleFlash.visible,weaponZ:g.viewWeapon.position.z,weaponTilt:g.viewWeapon.rotation.x};
   if(!rifle.muzzle||rifle.weaponZ<=-23||rifle.weaponTilt<=0)throw Error('枪口火光和枪体后冲没有显示');
   const original={context:gameAudio.context,master:gameAudio.master,buffers:gameAudio.gunBuffers,voices:gameAudio.gunVoices,enabled:gameAudio.enabled,volume:gameAudio.volume};
   const audio=[];
   for(const kind of ['rifle','sniper']){
    const offline=new OfflineAudioContext(1,57600,48000);gameAudio.context=offline;gameAudio.master=offline.createGain();gameAudio.master.gain.value=.8;gameAudio.master.connect(offline.destination);gameAudio.gunBuffers=new Map();gameAudio.gunVoices=[];gameAudio.enabled=true;gameAudio.volume=80;
    playGameSound('gunshot',{kind});const buffer=await offline.startRendering(),data=buffer.getChannelData(0);let peak=0,energy=0,tail=0;
    for(let i=0;i<data.length;i++){peak=Math.max(peak,Math.abs(data[i]));energy+=data[i]*data[i];if(i>14400)tail+=data[i]*data[i];}
    audio.push({kind,peak,rms:Math.sqrt(energy/data.length),tail});
   }
   Object.assign(gameAudio,{context:original.context,master:original.master,gunBuffers:original.buffers,gunVoices:original.voices,enabled:original.enabled,volume:original.volume});
   if(!(audio[1].rms>audio[0].rms*1.5&&audio[1].tail>audio[0].tail*10))throw Error('狙击枪应比步枪更厚重且有拉栓/回响');
   return {sniper,rifle,audio};
  });
  await page.screenshot({path:'test-artifacts/royale-gunplay.png'});assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors},null,2));await browser.close();return;
 }
 if(process.argv.includes('--elevation')){
  await fs.mkdir('test-artifacts',{recursive:true});
  const values=await page.evaluate(()=>{
   const g=window.royaleTest,p=g.player,h=g.blocks.find(b=>b.house),r=h.stairs[0];
   window.walkElevation=(to)=>{for(let i=0;i<3000;i++){const d=Math.hypot(to.x-p.x,to.y-p.y);if(d<.15)return;const v=Math.min(140,d/.025);p.angle=Math.atan2(to.y-p.y,to.x-p.x);g.move(p,Math.cos(p.angle)*v,Math.sin(p.angle)*v,.025);g.updateLocomotion(p,.025);}throw Error('真实浏览器未走到楼梯终点');};
   Object.assign(p,{x:r.x1,y:r.y1+45,altitude:0,air:'ground',jumpHeight:0,fallVelocity:0});p.angle=Math.atan2(r.y2-p.y,r.x2-p.x);p.pitch=.15;g.draw();return {house:{x:h.x,y:h.y},towerHeight:g.towers[2].height};
  });await page.screenshot({path:'test-artifacts/royale-house-stairs.png'});
  const roof=await page.evaluate(()=>{const g=window.royaleTest,p=g.player,h=g.blocks.find(b=>b.house),r=h.stairs[0];window.walkElevation({x:r.x2,y:r.y2});window.walkElevation({x:h.x+h.halfW-25,y:r.y2});window.walkElevation({x:h.x,y:h.y});p.angle=0;p.pitch=-.2;g.draw();return {height:p.altitude,camera:g.firstCamera.position.y,expected:g.eyeHeight(p),inside:p.inside===null};});assert.equal(roof.height,81.5);assert.equal(roof.inside,true);assert.ok(Math.abs(roof.camera-roof.expected)<.001,'镜头必须跟随楼层高度且不重复相加');await page.screenshot({path:'test-artifacts/royale-rooftop.png'});
  await page.evaluate(()=>{const g=window.royaleTest,T=g.THREE,b=g.towers[2],camera=new T.PerspectiveCamera(55,g.w/g.h,1,9000);camera.position.set(b.x+950,650,b.y+1150);camera.lookAt(b.x,400,b.y);camera.updateMatrixWorld();g.renderer.render(g.scene,camera);});await page.screenshot({path:'test-artifacts/royale-high-tower.png'});
  const top=await page.evaluate(()=>{const g=window.royaleTest,p=g.player,b=g.towers[2],r=b.stairs[0];Object.assign(p,{x:r.x1,y:r.y1,altitude:0,jumpHeight:0,jumpVelocity:0,fallVelocity:0,inside:null});for(const flight of b.stairs)window.walkElevation({x:flight.x2,y:flight.y2});window.walkElevation(b.topBend);window.walkElevation({x:b.x+25,y:b.y});p.angle=.5;p.pitch=-.5;g.draw();return {height:p.altitude,expected:b.height,loot:g.nearbyLoot(p).length,camera:g.firstCamera.position.y};});assert.equal(top.height,top.expected);assert.ok(top.loot>0,'塔顶能找到并拾取高处物资');await page.screenshot({path:'test-artifacts/royale-tower-top.png'});
  assert.deepEqual(errors,[]);console.log(JSON.stringify({values,roof,top,errors},null,2));await browser.close();return;
 }
 const result=await page.evaluate(async turning=>{
  const g=window.royaleTest,out=[];let totalMeshes=0;g.scene.traverse(o=>{if(o.isMesh)totalMeshes++;});
  let categoryFrame={},peakCategories={},peakCalls=0;for(const root of g.scene.children){const category=g.actors.some(a=>a.model===root)?'actors':[...g.lootMeshes.values()].includes(root)?'loot':g.blocks.some(b=>b.meshes?.includes(root))?'houses':root.isInstancedMesh?'instances':'landscape';root.traverse(o=>{if(o.isMesh)o.onBeforeRender=()=>{categoryFrame[category]=(categoryFrame[category]||0)+1;};});}
  const programsBefore=g.renderer.info.programs.length,lightCounts=new Set();
  for(const scoped of (turning?[false]:[false,true])){
   g.player.scoped=scoped;g.player.mode='gun';g.player.guns=[{key:'sniper',loaded:5}];const samples=[],updates=[],renders=[],calls=[],triangles=[],intervals=[];let previousFrame=0;
   const original=g.renderer.render.bind(g.renderer);let renderMs=0;g.renderer.render=(...args)=>{const start=performance.now();original(...args);renderMs=performance.now()-start;};
   for(let i=0;i<(turning?180:48);i++){categoryFrame={};g.player.angle=turning?Math.sin(i*.09)*Math.PI:i*.13;const start=performance.now();g.update(1/60);const after=performance.now();g.draw();let lights=0;g.scene.traverseVisible(o=>{if(o.isPointLight)lights++;});lightCounts.add(lights);if(g.renderer.info.render.calls>peakCalls){peakCalls=g.renderer.info.render.calls;peakCategories={...categoryFrame};}if(i>=8){samples.push(performance.now()-start);updates.push(after-start);renders.push(renderMs);calls.push(g.renderer.info.render.calls);triangles.push(g.renderer.info.render.triangles);}const frame=await new Promise(requestAnimationFrame);if(previousFrame&&i>=8)intervals.push(frame-previousFrame);previousFrame=frame;}
   g.renderer.render=original;const stats=a=>({avg:+(a.reduce((s,n)=>s+n,0)/a.length).toFixed(2),p95:+a.slice().sort((a,b)=>a-b)[Math.floor(a.length*.95)].toFixed(2)});
   const categories={};for(const root of g.scene.children){let category=g.actors.some(a=>a.model===root)?'actors':[...g.lootMeshes.values()].includes(root)?'loot':g.blocks.some(b=>b.meshes?.includes(root))?'houses':root.isInstancedMesh?'instances':'landscape';root.traverse(o=>{if(o.isMesh)o.onBeforeRender=()=>{categories[category]=(categories[category]||0)+1;};});}g.player.angle=0;g.draw();for(const root of g.scene.children)root.traverse(o=>{if(o.isMesh)o.onBeforeRender=()=>{};});
   out.push({scoped,frame:stats(samples),frameIntervals:stats(intervals),over25ms:intervals.filter(n=>n>25).length,simulation:stats(updates),render:stats(renders),calls:stats(calls),triangles:stats(triangles),categories});
  }
  const gl=g.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
  return {actors:g.actors.length,loot:g.loot.length,totalMeshes,peakCalls,peakCategories,programsBefore,programsAfter:g.renderer.info.programs.length,lightCounts:[...lightCounts],gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown',canvas:[g.renderer.domElement.width,g.renderer.domElement.height],scenarios:out};
 },process.argv.includes('--turning'));
 const checks=await page.evaluate(()=>{
  const g=window.royaleTest,p=g.player,T=g.THREE,b=g.blocks.find(b=>b.house);p.scoped=false;p.x=b.x;p.y=b.y+b.halfD+180;p.angle=-Math.PI/2;p.pitch=0;g.draw();
  b.doorOpen=b.doorTarget=1;g.updateDoors(0);g.draw();const leaf=new T.Vector3(23.5,25,0).applyMatrix4(b.doorPivot.matrixWorld),local=g.doorLocal({x:leaf.x,y:leaf.z},b);
  const door=Math.abs(local.x-23.5)<.001&&Math.abs(local.y)<.001;
  const a=g.actors.find(a=>!a.player);a.x=p.x;a.y=p.y-150;a.hp=250;g.draw();const actor=Math.abs(a.model.matrixWorld.elements[12]-a.x)<.001&&Math.abs(a.model.matrixWorld.elements[14]-a.y)<.001;
  const scale=g.renderScale;g.frameCosts=[];g.paused=false;for(let i=0;i<45;i++)g.adjustRenderScale(40);const reduced=g.renderScale;for(let i=0;i<45*6;i++)g.adjustRenderScale(g.refreshMs||1000/60);const recovered=g.renderScale;g.paused=true;g.renderScale=scale;g.resize();g.draw();
  return {door,actor,scale,reduced,recovered};
 });
 assert.equal(checks.door,true,'跳过静态矩阵后，真实门板动画仍与碰撞对齐');assert.equal(checks.actor,true,'动态角色矩阵仍随移动刷新');assert.ok(checks.reduced<checks.scale&&checks.recovered>checks.reduced,'自动画面调节应在卡顿时降低像素负担、恢复流畅后缓慢恢复');
 await page.locator('#royaleRoot .br-top [data-action="settings"]').click();await page.locator('[data-action="quality:smooth"]').click();assert.equal(await page.evaluate(()=>window.royaleTest.quality),'smooth');assert.ok(await page.evaluate(()=>window.royaleTest.renderer.getPixelRatio()<=.85));await page.locator('[data-action="toggleFps"]').click();await page.locator('#royaleRoot [data-action="resume"]').click();await page.evaluate(()=>{window.royaleTest.lastHudAt=-Infinity;window.royaleTest.draw();});assert.ok((await page.locator('.br-performance').textContent()).includes('流畅'));assert.equal(await page.locator('#royaleRoot [data-action="fire"]').evaluate(el=>getComputedStyle(el).backdropFilter),'none','按钮不能持续模糊背后的动态场景');
 await page.locator('#royaleRoot .br-top [data-action="settings"]').click();for(const [width,height]of [[390,844],[844,390],[1280,720]]){await page.setViewportSize({width,height});const box=await page.locator('.br-graphics-card').boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,'画面设置在手机和电脑上均可完整操作');}await page.locator('[data-action="quality:auto"]').click();await page.locator('#royaleRoot [data-action="resume"]').click();await page.evaluate(()=>window.royaleTest.draw());
 await fs.mkdir('test-artifacts',{recursive:true});await page.screenshot({path:'test-artifacts/royale-real-performance.png'});
 console.log(JSON.stringify({result,checks,errors},null,2));if(errors.length)throw Error(errors.join('\n'));await browser.close();
})().catch(async e=>{console.error(e);await browser?.close();process.exitCode=1;});
