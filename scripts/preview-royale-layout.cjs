// 只渲染独立操作区，不读取玩家资料或启动真实对局。
const fs=require('node:fs/promises'),assert=require('node:assert/strict');
const {chromium}=require('C:/Users/lukex/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const html=await fs.readFile('index.html','utf8'),source=await fs.readFile('royale.js','utf8');
 const css=html.match(/<style>([\s\S]*?)<\/style>/)[1],markup=source.match(/this\.root\.innerHTML=`([\s\S]*?)`;/)[1];
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 await fs.mkdir('test-artifacts',{recursive:true});
 for(const [width,height] of [[844,390],[390,844],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height}});
  await page.setContent(`<style>${css}</style><div id="royaleRoot">${markup}</div>`);
  await page.addScriptTag({content:source.replace('window.DevourRoyale={','window.LayoutTest=Royale;window.DevourRoyale={')});
  await page.evaluate(()=>{
   const root=document.getElementById('royaleRoot'),r=Object.create(window.LayoutTest.prototype);r.root=root;
   root.querySelector('.br-weapon-dock').insertAdjacentHTML('beforeend','<button data-action="throwable" class="br-throw-slot">投掷物</button>');
   root.insertAdjacentHTML('beforeend','<div class="br-mobility"><button data-action="hop">跳跃</button><button data-action="slide">滑铲</button><button data-action="crouch">蹲下</button></div>');for(const [key,label]of [['hop','跳跃'],['slide','滑铲'],['crouch','蹲下']])r.control(key,'fist',label);
   root.querySelector('.br-dialog').hidden=true;root.querySelector('.br-map').style.background='linear-gradient(35deg,#4b7155,#a7ab78)';
   for(const [action,icon,label,key,detail] of [['fire','knife','轻击','Space'],['heavy','heavy','重击','C'],['scope','scope','开镜','右键','红点镜'],['gun','gun','M416 步枪','1','30 / 120'],['knife','knife','战术刀','2'],['reload','reload','换弹','R'],['throwable','throwable','手榴弹','3','2 雷 / 2 烟'],['pickup','door','进入房屋','F'],['bag','bag','背包','B']])r.control(action,icon,label,key,detail);
   root.querySelector('[data-action="heavy"]').disabled=false;root.querySelector('[data-action="jump"]').hidden=true;root.querySelector('[data-action="knife"]').classList.add('br-equipped');
   root.querySelector('.br-vitals').innerHTML='<div class="br-vitals-label"><span>生命 250 / 250</span><span>护甲 50 / 50</span></div><div class="br-health-track"><i style="width:100%"></i></div><div class="br-armor-track"><i style="width:100%"></i></div>';
   root.querySelector('.br-hud').innerHTML='<div class="br-match-count"><b>存活 100</b><span>击败 0</span></div><div>自由搜集 / 战斗</div><div>缩圈 120s</div>';
  });
  const overlaps=await page.evaluate(()=>{
   const elements=[...document.querySelectorAll('.br-actions button:not([hidden]),.br-mobility button,.br-stick,.br-aim,.br-vitals,.br-minimap,.br-top button')].filter(e=>e.getBoundingClientRect().width>0);
   const issues=[];for(let i=0;i<elements.length;i++)for(let j=i+1;j<elements.length;j++){const a=elements[i].getBoundingClientRect(),b=elements[j].getBoundingClientRect();if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)issues.push([elements[i].dataset.action||elements[i].className,elements[j].dataset.action||elements[j].className]);}return issues;
  });
  assert.deepEqual(overlaps,[],`${width}x${height}操作按钮不重叠`);console.log(`${width}x${height}: ${JSON.stringify(overlaps)}`);
  await page.screenshot({path:`test-artifacts/royale-${width}.png`});await page.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
