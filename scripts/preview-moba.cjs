// 使用真实游戏入口、真实英雄建模和离线引擎测试新版5v5；不连接账号服务。
const fs=require('node:fs/promises'),assert=require('node:assert/strict');
const {chromium}=require('C:/Users/lukex/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
let browser;
(async()=>{
 browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:2}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.dismiss());
 await page.addInitScript(()=>{localStorage.setItem('playerName','本地测试');localStorage.setItem('tutorialComplete','true');localStorage.setItem('mobaVoice','off');localStorage.setItem('unlockedHeroes',JSON.stringify(['cat','rabbit','fox','hedgehog','lion','octopus','jellyfish']));});
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());let file;
  if(url.hostname==='moba.test'){file={'/':'index.html','/index.html':'index.html','/game.js':'game.js','/moba.js':'moba.js','/moba.css':'moba.css','/royale.js':'royale.js'}[url.pathname];}
  else if(url.hostname==='cdn.jsdelivr.net'&&url.pathname.endsWith('/three.module.js'))file='node_modules/three/build/three.module.js';
  else if(url.hostname==='cdn.jsdelivr.net'&&url.pathname.endsWith('/three.core.js'))file='node_modules/three/build/three.core.js';
  if(!file)return route.abort();let body=await fs.readFile(file,'utf8');if(file==='moba.js')body=body.replace('if(!current)current=new Moba(host);','if(!current)current=new Moba(host);window.mobaTest=current;');
  return route.fulfill({contentType:file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'application/javascript; charset=utf-8',headers:{'Access-Control-Allow-Origin':'*'},body});
 });
 await page.goto('http://moba.test/');await page.waitForFunction(()=>typeof render3DReady!=='undefined'&&render3DReady);
 await page.locator('#teamModeButton').click();await page.waitForFunction(()=>window.mobaTest?.phase==='select');
 assert.ok((await page.locator('#mobaRoot .mb-preview').textContent()).includes('三个主动'));
 await fs.mkdir('test-artifacts',{recursive:true});await page.locator('#mobaRoot [data-hero="hedgehog"]').click();
 for(const [width,height] of [[1280,720],[844,390],[390,844]]){await page.setViewportSize({width,height});const overflow=await page.locator('.mb-hero-icon').evaluateAll(icons=>icons.filter(icon=>{const r=icon.getBoundingClientRect(),b=icon.closest('button,h3').getBoundingClientRect();return r.width>44||r.height>44||r.left<b.left-1||r.right>b.right+1||r.top<b.top-1||r.bottom>b.bottom+1;}).length);assert.equal(overflow,0,'英雄图标应限制在卡框内');if(width===844)await page.screenshot({path:'test-artifacts/moba-selection.png'});}await page.setViewportSize({width:1280,height:720});await page.locator('#mobaRoot [data-action="start"]').click();
 await page.waitForFunction(()=>window.mobaTest?.phase==='battle');await page.locator('#mobaRoot [data-action="resume"]').click();
 assert.ok(await page.evaluate(()=>{const g=window.mobaTest;g.draw();return g.renderer.getPixelRatio()>=2&&g.canvas.width>=g.w*2&&g.canvas.height>=g.h*2&&g.root.querySelector('.mb-map').width>=360;}),'主画面和小地图都必须用双倍像素绘制，不能低分辨率放大');
 assert.deepEqual(await page.evaluate(()=>Array.from(window.mobaTest.player.ranks)),[0,0,0]);
 await page.keyboard.press('2');assert.deepEqual(await page.evaluate(()=>Array.from(window.mobaTest.player.ranks)),[0,1,0],'开局可以先选二技能');
 await page.evaluate(()=>{const g=window.mobaTest;g.player.skillPoints=3;g.player.level=4;g.learn(g.player,0);g.learn(g.player,2);cancelAnimationFrame(g.frame);g.paused=false;g.player.level=4;g.player.gold=1000;g.player.x=1250;g.player.y=1050;g.time=40;g.spawnWave();g.draw();});
 await page.keyboard.press('q');assert.ok(await page.evaluate(()=>window.mobaTest.player.shield>0));
 await page.keyboard.press('i');assert.ok((await page.locator('#mobaRoot .mb-modal').textContent()).includes('蜷缩御敌'));await page.locator('#mobaRoot [data-action="resume"]').click();
 const accountCoins=await page.evaluate(()=>gameState.stats.coins);await page.locator('#mobaRoot [data-action="shop"]').click();await page.locator('#mobaRoot [data-buy="boots"]').click();assert.equal(await page.evaluate(()=>gameState.stats.coins),accountCoins,'局内装备不能扣账号金币');assert.ok(await page.evaluate(()=>window.mobaTest.player.items.includes('boots')));await page.locator('#mobaRoot [data-action="resume"]').click();
 if(process.argv.includes('--shop')){
  await page.evaluate(()=>{const g=window.mobaTest;g.player.gold=10000;g.shop();});
  assert.equal(await page.locator('#mobaRoot [data-buy]').count(),24);
  await page.locator('#mobaRoot [data-buy="heart"]').click();await page.locator('#mobaRoot [data-buy="orb"]').click();
  const before=await page.evaluate(()=>window.mobaTest.player.gold);await page.locator('#mobaRoot [data-sell="1"]').click();assert.equal(await page.evaluate(()=>window.mobaTest.player.gold),before+308);
  await page.locator('#mobaRoot [data-category="skill"]').click();assert.equal(await page.locator('#mobaRoot [data-buy]').count(),6);
  for(const [width,height]of [[1280,720],[844,390],[390,844]]){await page.setViewportSize({width,height});await page.screenshot({path:`test-artifacts/moba-shop-${width}.png`});const overflow=await page.locator('#mobaRoot .mb-shop-card').evaluate(el=>el.scrollWidth>el.clientWidth+2);assert.equal(overflow,false,'装备商店不能横向溢出');}
  assert.deepEqual(errors,[]);console.log('通过：24件装备界面、出售按钮返金、分类筛选和电脑/手机布局。');await browser.close();return;
 }
 await fs.mkdir('test-artifacts',{recursive:true});
 for(const [width,height]of [[1280,720],[844,390],[390,844]]){
  await page.setViewportSize({width,height});await page.evaluate(()=>{window.mobaTest.resize();window.mobaTest.draw();});
  const issues=await page.evaluate(()=>{
   const all=[...document.querySelectorAll('#mobaRoot .mb-fight button,#mobaRoot .mb-tools button,#mobaRoot .mb-top button,#mobaRoot .mb-stick,#mobaRoot .mb-map,#mobaRoot .mb-stats,#mobaRoot .mb-score')].filter(el=>el.getBoundingClientRect().width>0);const out=[];
   for(let i=0;i<all.length;i++){const a=all[i].getBoundingClientRect();if(a.left<-.5||a.right>innerWidth+.5||a.top<-.5||a.bottom>innerHeight+.5)out.push(['out',all[i].className]);for(let j=i+1;j<all.length;j++){const b=all[j].getBoundingClientRect();if((all[i].dataset.action||'').replace('learn','skill')===(all[j].dataset.action||'').replace('learn','skill')&&(all[i].classList.contains('mb-learn')||all[j].classList.contains('mb-learn')))continue;if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)out.push([all[i].dataset.action||all[i].className,all[j].dataset.action||all[j].className]);}}return out;
  });assert.deepEqual(issues,[],`${width}x${height} 按钮不能重叠或越界`);await page.screenshot({path:`test-artifacts/moba-${width}.png`});console.log(`${width}x${height} 布局正常`);
 }
 await page.locator('#mobaRoot [data-action="roster"]').click();assert.ok((await page.locator('#mobaRoot .mb-modal').textContent()).includes('敌方 · 红方'));await page.locator('#mobaRoot [data-action="resume"]').click();
 await page.locator('#mobaRoot [data-action="voice"]').click();assert.ok((await page.locator('#mobaRoot .mb-modal').textContent()).includes('战场播报设置'));assert.ok(await page.locator('#mobaRoot [data-action="langEn"]').isDisabled());assert.equal(await page.evaluate(()=>localStorage.getItem('mobaVoiceLanguage')),'en');await page.locator('#mobaRoot [data-action="voiceToggle"]').click();assert.equal(await page.evaluate(()=>window.mobaTest.voice),true);await page.locator('#mobaRoot [data-action="voiceToggle"]').click();assert.equal(await page.evaluate(()=>window.mobaTest.voice),false);await page.locator('#mobaRoot [data-action="resume"]').click();
 await page.evaluate(()=>{const g=window.mobaTest;g.announcementQueue=[];g.currentAnnouncement=null;g.announceEvent('doubleKill',{actor:g.player,side:'blue'});g.draw();});assert.ok((await page.locator('#mobaRoot .mb-banner').textContent()).includes('双杀'));assert.ok((await page.locator('#mobaRoot .mb-banner').textContent()).includes('Double Kill'));
 await page.evaluate(()=>{const g=window.mobaTest;g.player.cd=[0,0,0];g.draw();});
 const positions=await page.evaluate(()=>{const a=document.querySelector('#mobaRoot .mb-stick').getBoundingClientRect(),b=document.querySelector('#mobaRoot [data-action="skill0"]').getBoundingClientRect();return {stick:{x:a.x+a.width*.7,y:a.y+a.height*.5,id:1},skill:{x:b.x+b.width*.5,y:b.y+b.height*.5,id:2}};});
 const cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[positions.stick]});assert.ok(await page.evaluate(()=>window.mobaTest.input.x>0));
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[positions.stick,positions.skill]});
 assert.ok(await page.evaluate(()=>window.mobaTest.input.x>0&&window.mobaTest.player.cd[0]>0),'手机应能按住移动时同时释放技能');await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal(await page.evaluate(()=>window.mobaTest.input.x),0);await cdp.detach();
 await page.evaluate(()=>{const g=window.mobaTest;g.time=200;g.updateJungle(0);g.player.x=1090;g.player.y=810;g.resize();g.draw();});await page.screenshot({path:'test-artifacts/moba-objectives.png'});
 const rewardCheck=await page.evaluate(()=>{const g=window.mobaTest,before=getMails().filter(m=>m.title==='万兽峡谷对战奖励').length,xp=gameState.account.exp;for(const t of g.structures)if(t.side==='red'&&t.kind==='tower')t.hp=0;const base=g.structures.find(t=>t.side==='red'&&t.kind==='base');g.hurt(base,99999,g.player);g.finish(true);return {phase:g.phase,mails:getMails().filter(m=>m.title==='万兽峡谷对战奖励').length-before,exp:gameState.account.exp-xp};});
 assert.equal(rewardCheck.phase,'ended');assert.equal(rewardCheck.mails,1,'结算邮件必须只发一次');assert.ok(rewardCheck.exp>0);await page.locator('#mobaRoot [data-action="exit"]').click();assert.equal(await page.locator('#mobaRoot').count(),0);assert.ok(await page.locator('#hallModal').isVisible());
 assert.deepEqual(errors,[]);console.log('通过：真实大厅入口、原英雄模型、Q/I操作、商店、阵容、手机双指操作、基地胜负、单次奖励邮件及返回大厅，无页面异常。');await browser.close();
})().catch(async e=>{console.error(e);await browser?.close();process.exitCode=1;});
