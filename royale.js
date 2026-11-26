// 独立的大逃生试验模式：共享英雄模型，不使用英雄战力和局内成长。
(() => {
    const SIZE = 9000;
    const MAX_HP = 250;
    const PARTICIPANTS = 100;
    const ZONE_START=90,ZONE_SPEED=18;
    const HEAVY_CD=2.5;
    const BULLET_RANGE=Math.hypot(SIZE,SIZE)+100;
    const ACTOR_SIZE={width:34,height:38,depth:34,radius:18,bottom:3};
    const BUILD='0.13.6';
    const BREATH_SECONDS=18;
    const TURRET_CAPACITY=60;
    const CAR_RADIUS=35, DROP_DESCENT=9;
    const VEHICLE_NAMES={car:'越野车',boat:'快艇',heli:'直升机'};
    const ROOF_HEIGHT=81.5,FLIGHT_HEIGHT=1100;
    const QUALITY={auto:{label:'自动',start:1,max:1.25},smooth:{label:'流畅',start:.85,max:.85},high:{label:'高清',start:1.5,max:1.5}};
    const GUNS = {
        pistol: { kind:'pistol', name:'P92 手枪', damage:18, interval:.3, speed:850, range:620, clip:15, ammo:'light', pellets:1, spread:.025, color:'#e2d695' },
        rifle: { kind:'rifle', name:'M416 步枪', damage:15, interval:.11, speed:1100, range:900, clip:30, ammo:'heavy', pellets:1, spread:.065, scope:1.8, scopedSpread:.006, color:'#84d4fd' },
        shotgun: { kind:'shotgun', name:'S1897 霰弹枪', damage:12, interval:.85, speed:800, range:300, clip:5, ammo:'shell', pellets:6, spread:.23, color:'#ffb685' },
        sniper: { kind:'sniper', name:'Kar98k 栓动狙击枪', damage:155, interval:3, speed:1000000, range:BULLET_RANGE, clip:5, ammo:'heavy', pellets:1, spread:.055, scope:4, scopedSpread:.0006, color:'#caabff' },

        akm:{kind:'rifle',name:'AKM 突击步枪',damage:24,interval:.14,speed:1050,range:1050,clip:30,ammo:'heavy',pellets:1,spread:.085,scope:1.8,scopedSpread:.013,color:'#d39863'},
        scar:{kind:'rifle',name:'SCAR-L 突击步枪',damage:19,interval:.13,speed:1120,range:1100,clip:30,ammo:'heavy',pellets:1,spread:.055,scope:1.8,scopedSpread:.005,color:'#c6b183'},
        ump:{kind:'smg',name:'UMP45 冲锋枪',damage:20,interval:.12,speed:930,range:760,clip:25,ammo:'light',pellets:1,spread:.06,scope:1.8,scopedSpread:.008,color:'#9fb8bd'},
        uzi:{kind:'smg',name:'UZI 冲锋枪',damage:12,interval:.065,speed:900,range:520,clip:25,ammo:'light',pellets:1,spread:.09,scope:1.8,scopedSpread:.018,color:'#a6b39a'},
        vector:{kind:'smg',name:'Vector 冲锋枪',damage:16,interval:.075,speed:950,range:650,clip:19,ammo:'light',pellets:1,spread:.06,scope:1.8,scopedSpread:.008,color:'#b1b8a1'},
        dp28:{kind:'lmg',name:'DP-28 轻机枪',damage:26,interval:.15,speed:1100,range:1250,clip:47,ammo:'heavy',pellets:1,spread:.095,scope:2,scopedSpread:.014,reload:3.1,color:'#a5ac7b'},
        m249:{kind:'lmg',name:'M249 轻机枪',damage:20,interval:.095,speed:1150,range:1200,clip:75,ammo:'heavy',pellets:1,spread:.11,scope:2,scopedSpread:.018,reload:3.8,color:'#a1b383'},
        mini14:{kind:'dmr',name:'Mini14 精确射手步枪',damage:43,interval:.3,speed:1400,range:1700,clip:20,ammo:'heavy',pellets:1,spread:.06,scope:3,scopedSpread:.002,color:'#b9cbd6'},
        sks:{kind:'dmr',name:'SKS 精确射手步枪',damage:55,interval:.38,speed:1280,range:1650,clip:10,ammo:'heavy',pellets:1,spread:.08,scope:3,scopedSpread:.003,color:'#ad8268'},
        awm:{kind:'sniper',name:'AWM 狙击枪',damage:180,interval:3.5,speed:1000000,range:BULLET_RANGE,clip:5,ammo:'magnum',pellets:1,spread:.06,scope:6,scopedSpread:.0004,reload:2.6,color:'#89a9b1'}
    };
    const AMMO_NAMES={light:'轻型子弹',heavy:'步枪子弹',shell:'霰弹',magnum:'马格南弹'};
    const GUN_KINDS={pistol:'手枪',rifle:'突击步枪',smg:'冲锋枪',lmg:'轻机枪',dmr:'精确射手步枪',sniper:'栓动狙击枪',shotgun:'霰弹枪'};
    const HANDLING={pistol:{kick:.018,side:.006,bloom:.003},rifle:{kick:.018,side:.009,bloom:.004},smg:{kick:.009,side:.007,bloom:.0025},lmg:{kick:.021,side:.011,bloom:.005},dmr:{kick:.032,side:.011,bloom:.004},sniper:{kick:.075,side:.014,bloom:0},shotgun:{kick:.05,side:.012,bloom:.004}};
    const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
    const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
    const random = (a,b) => a+Math.random()*(b-a);
    const ICONS={
        scope:'<circle cx="12" cy="12" r="7"/><path d="M12 1v7m0 8v7M1 12h7m8 0h7"/>',
        fire:'<path d="m7 4 9 0 0 4-9 0zM8 8l1 12h6l1-12M5 11h14M10 2v2m4-2v2"/>',
        knife:'<path d="m4 20 7-7m-4 2 3 3M10 12 20 3c2 6-1 10-7 12z"/>',
        heavy:'<path d="m3 21 8-8m-5 3 3 3M10 12 19 3l2 6-8 7zM3 4l3 1M5 1l1 2m13 16 2 2M2 9h3"/>',
        fist:'<path d="M7 11V6a2 2 0 0 1 4 0v4-6a2 2 0 0 1 4 0v6-4a2 2 0 0 1 4 0v5c3-2 4 0 3 2l-5 8H8l-5-8c-2-4 2-5 4-2z"/>',
        gun:'<path d="M2 7h17v5H9l-1 8H4l1-8H2zm17 1h3v3h-3M11 12v4h4v-4"/>',
        reload:'<path d="M19 7a8 8 0 1 0 1 9M19 2v6h-6"/>',
        bag:'<path d="M8 6V4h8v2M7 7h10a3 3 0 0 1 3 3v11H4V10a3 3 0 0 1 3-3zm-1 8h12v6M8 10v2m8-2v2"/>',
        throwable:'<path d="M10 8h6l3 5v6l-5 3-6-3v-6zm1-4h5v4h-5zm5 0h4v5M10 12l7 6m-7 0 7-6"/>',
        door:'<path d="M4 22V3h15v19M8 22V6l9-2v18M13 13h1"/>',
        pickup:'<path d="M3 10 12 5l9 5-9 5zM3 10v9l9 4 9-4v-9M12 15v8M12 1v7m-3-3 3 3 3-3"/>',
        parachute:'<path d="M2 10a10 9 0 0 1 20 0H2zm0 0 9 10m11-10-9 10M7 10l4 10m6-10-4 10M9 20h6v3H9z"/>'
    };
    let current;
    class Royale {
        constructor(host) {
            this.host=host; this.root=document.createElement('section'); this.root.id='royaleRoot';
            this.root.innerHTML=`<canvas class="br-map"></canvas><div class="br-models"></div><div class="br-hud"></div><canvas class="br-minimap" width="160" height="160"></canvas><div class="br-tip"></div><div class="br-top"><button data-action="view" class="br-view-toggle" title="V 切换视角">第一人称</button><button data-action="settings" aria-label="设置">⚙</button><button data-action="pause" aria-label="暂停菜单">Ⅱ</button></div><div class="br-stick" aria-label="移动摇杆"><i></i><span>移动</span></div><div class="br-aim" aria-label="瞄准摇杆"><i>＋</i><span>瞄准</span></div><div class="br-actions"><button data-action="jump" class="br-jump">跳伞</button><button data-action="fire" class="br-fire">攻击</button><button data-action="heavy" class="br-heavy" disabled>重击</button><button data-action="scope" class="br-scope" disabled>开镜</button><div class="br-weapon-dock"><button data-action="gun" class="br-gun-slot">枪械</button><button data-action="knife" class="br-knife-slot">近战</button><button data-action="reload" class="br-reload">换弹</button></div><button data-action="pickup" class="br-pickup">拾取</button><button data-action="bag" class="br-bag">背包</button></div><div class="br-vitals"></div><div class="br-dialog"></div>`;
            this.root.querySelector('.br-weapon-dock').insertAdjacentHTML('beforeend','<button data-action="throwable" class="br-throw-slot">投掷物</button>');
            this.root.insertAdjacentHTML('beforeend','<div class="br-mobility"><button data-action="hop">跳跃</button><button data-action="slide">滑铲</button><button data-action="crouch">蹲下</button></div>');
            document.getElementById('gameContainer').append(this.root);
            this.canvas=this.root.querySelector('.br-map'); this.ctx=this.canvas.getContext('2d'); this.hud=this.root.querySelector('.br-hud'); this.tip=this.root.querySelector('.br-tip'); this.dialog=this.root.querySelector('.br-dialog');
            this.input={x:0,y:0,fire:false,keys:{}}; this.phase='select'; this.paused=false; this.time=0; this.camera={x:0,y:0}; this.last=null;
            this.quality=QUALITY[localStorage.getItem('royaleQuality')]?localStorage.getItem('royaleQuality'):'auto';this.showFps=localStorage.getItem('royaleShowFps')==='1';this.refreshMs=1000/60;this.root.dataset.build=BUILD;
            this.floaters=[];this.feed=[];this.hitUntil=0;this.damageUntil=0;this.shotTraces=[];this.gunSmoke=[];
            this.firstPerson=localStorage.getItem('royaleView')!=='overhead';this.lookInput={x:0,y:0};
            this.overlay=document.createElement('div');this.overlay.className='br-feedback';this.root.append(this.overlay);
            this.coach=document.createElement('div');this.coach.className='br-coach';this.coach.hidden=true;this.root.append(this.coach);
            this.zone={x:SIZE/2,y:SIZE/2,r:SIZE*.72}; this.bullets=[];this.effects=[];this.loot=[];this.blocks=[];this.trees=[];this.actors=[];this.throwables=[];this.smokes=[];this.blasts=[];
            this.listeners=[]; this.bind(); this.resize(); this.select();
            this.frame=requestAnimationFrame(t=>this.loop(t));
        }
        on(target,event,fn,options) { target.addEventListener(event,fn,options);this.listeners.push(()=>target.removeEventListener(event,fn,options)); }
        select() {
            this.dialog.hidden=false;
            this.dialog.innerHTML=`<div class="br-card"><h2>🪂 荒野大逃生 · 百人 3D 试验版</h2><p>你和 99 名 AI 同乘飞机，分批跳伞、分散落地。所有英雄统一 ${MAX_HP} 生命、移动速度、竞技体型和受击范围，无品质加成。地图、建筑、树木、飞机、降落伞和物资均为 3D。每局重新组合松林营地、湖畔渔村、赤岩采石场、金色农庄、浅湾度假区和旧城街区，房屋位置、颜色、大小与弯折道路不再整齐重复。</p><p>落点间隔扩大，附近 AI 尽量与玩家保持 1000 米距离；落地没有无敌护盾，AI 发现敌人会立即交战。只有空中无法攻击或受伤。90 秒后开始缩圈，缩圈速度比旧版更快。</p><p>飞机上选择跳伞时机 → 移动调整落点 → 拾取枪械 → 留在安全区，最后存活者获胜。</p><p>电脑：第一人称下点击场景控制鼠标转向，左键按住射击或连续轻击，右键开关瞄准镜（步枪/狙击枪），H刀重击、冷却2.5秒；V 切换俯视，Esc 释放鼠标；空格跳跃/跳伞，C 滑铲，Z 蹲下/起立，1 切枪（再次按可换另一把枪）、2 切刀、3 切投掷物（再次按切换手榴弹/烟雾弹）、H 刀重击、R 换弹、F 拾取/开关房门、B 背包。手机：左侧移动，右侧瞄准盘调整方向，按住攻击；动作按钮可跳跃、滑铲、蹲下。徒手移动最快、持刀其次、持枪最慢，切换武器会先收起再拔出。</p><p>落地只有拳头；主要物资在房屋内，靠近正门按 F 开门，再走进房间；降落时不能穿过屋顶进入室内，低空会避让到屋外；树干和石头会挡路、挡子弹。F 不会把你直接传送出屋。房屋有小屋与别墅，屋内有桌柜。刀、手榴弹和烟雾弹都需要拾取；持刀左键可连续轻击，H重击冷却2.5秒。步枪/狙击枪支持右键或“开镜”按钮，命中头部为双倍伤害，狙击枪头部命中可淘汰满血满甲目标；手枪/霰弹枪不带镜。选中投掷物后按攻击投出。手榴弹有爆炸范围和自伤，烟雾可阻挡 AI 视线。背包可切换两把枪、治疗；背包和菜单暂停游戏。栓狙两发之间需重新拉栓（Kar98k 3秒、AWM 3.5秒），狙击子弹近乎瞬间到达目标。枪弹在地图内实际命中就会造成伤害，不因超过旧射程而消失；墙壁仍可挡住子弹。现有14种枪械，覆盖手枪、突击步枪、冲锋枪、轻机枪、精确射手步枪、栓狙与霰弹枪。淘汰后会留下合盖的战利品包，靠近按F立即查看装备，同时播放开盖动画；开过的包一直保持开盖，AI也会开包拾取需要的装备。试验版不加星、不消耗账号道具、不保存对局。</p><div class="br-heroes">${this.host.heroes().map(h=>`<button data-hero="${h.key}">${h.icon}<span>${h.name}</span></button>`).join('')}</div><button data-action="exit">返回大厅</button></div>`;
            this.dialog.querySelector('[data-action="exit"]').insertAdjacentHTML('beforebegin','<button data-action="settings">画面与声音设置</button> ');
            this.dialog.innerHTML=this.dialog.innerHTML.replace('降落时不能穿过屋顶进入室内，低空会避让到屋外','可以降落在屋顶，但不会穿过屋顶进入室内');
            this.dialog.querySelector('.br-heroes').insertAdjacentHTML('beforebegin','<p>🏗 高处探索：房屋右侧的蓝色指示牌旁有楼梯，直接走上去就能到房顶，不需要按 F。地图 T1、T2、T3 是三座高塔，沿环绕楼梯和转角平台可一直登顶，顶部有远程枪械、弹药和医疗包。楼顶与地面存在真实高度差，射击要调整俯仰；走出边缘会自然下落，当前试验版不额外扣坠落血量。</p>');
            this.dialog.querySelector('.br-heroes').insertAdjacentHTML('beforebegin','<p>🔫 射击手感：步枪连射会抬枪、弹道逐渐散开，向下移动瞄准可以压枪；移动、滑铲和跳跃射击更不准，站稳、蹲下、开镜更准。狙击枪有更重的枪声、回响、拉栓声与后坐力，停稳后开镜单发最准确。音量可在右上角设置里调整。</p>');
            this.dialog.querySelector('.br-heroes').insertAdjacentHTML('beforebegin','<p>🚙 载具：路边有越野车（浅蓝点）、岸边有快艇（深蓝点）、空地停机坪有直升机（橙色 H）。靠近按 F 或点交互按钮登乘；W/S 前进后退，A/D 转向，手机用移动摇杆。车和船按空格刹车；直升机按住空格上升、Z 下降，手机点击升降按钮开始或停止升降。快艇靠岸、直升机落地后才能离开。直升机上可用自带枪械开火、切枪和换弹，不支持开镜；越野车可使用车顶炮台，快艇驾驶时不能开火。📦 落地后约 45 秒出现首个空投，随后约每 75 秒刷新，小地图用紫色菱形标记。等箱子落地后靠近按 F 搜取装备。</p>');
            this.dialog.querySelectorAll('[data-hero]').forEach(button=>button.onclick=()=>this.start(button.dataset.hero));
            this.dialog.querySelector('.br-heroes').insertAdjacentHTML('beforebegin','<p>🌊 走进湖里或海湾会自动游泳，游到岸边自动上岸。水中不能开火或开镜。游泳时按 Z 潜水，按空格或再次按 Z 上浮；手机点击“潜水 / 上浮”。水面不耗氧，水下可憋气 18 秒，耗尽后持续掉血；浮出水面恢复氧气。桥上仍能正常走，靠岸的快艇可以直接按 F 登乘。</p>');
            this.dialog.querySelector('.br-heroes').insertAdjacentHTML('beforebegin','<p>🚙 越野车配有车顶炮台。开车时用准星瞄准，按住左键或“炮台”按钮开火。每辆车自带 60 发弹药；按 R 或点击“补弹”，可用背包里的步枪弹补充。快艇没有武器。</p>');
            this.dialog.querySelector('.br-heroes').insertAdjacentHTML('beforebegin','<p>🖱 电脑滚轮可前后切换：第一把枪 → 第二把枪 → 战术刀（没刀时为拳头）。只循环已有武器；直升机上仅切换枪械。背包、战利品包和菜单打开时，滚轮只滚动界面。</p>');
        }
        actor(type,x,y,player=false) {
            const a={type,x,y,hp:MAX_HP,maxHp:MAX_HP,armor:0,radius:ACTOR_SIZE.radius,angle:0,cooldown:0,heavyCooldown:0,swing:null,scoped:false,reload:0,mode:'fist',knife:false,guns:[],slot:0,ammo:{light:0,heavy:0,shell:0,magnum:0},grenade:0,smoke:0,throwKind:'grenade',inside:null,meds:0,player,kills:0,aiTimer:0,air:'ground',altitude:0};
            a.id=this.nextActorId=(this.nextActorId||0)+1;
            const T=this.THREE,visual=this.host.createModel(type,player),model=new T.Group(),fit=new T.Group();fit.add(visual);model.add(fit);
            this.mergeOpaqueParts(visual,new Set([...(visual.userData.legs||[]),...(visual.userData.wings||[])]));
            // 独立竞技尺寸：不再只按最长边缩放，避免鱼很扁、鸟很宽而猫很小。
            const box=new T.Box3().setFromObject(fit),dim=box.getSize(new T.Vector3());
            fit.scale.set(ACTOR_SIZE.width/Math.max(dim.x,.001),ACTOR_SIZE.height/Math.max(dim.y,.001),ACTOR_SIZE.depth/Math.max(dim.z,.001));
            box.setFromObject(fit);const center=box.getCenter(new T.Vector3());fit.position.set(-center.x,ACTOR_SIZE.bottom-box.min.y,-center.z);
            model.userData={...visual.userData};this.scene.add(model);a.model=model;
            return a;
        }
        start(type) {
            if(!this.host.ready()) { this.message('3D 模型还在加载，请稍后再点英雄。');return; }
            this.THREE=this.host.three();const T=this.THREE;
            this.scene=new T.Scene();this.scene.add(new T.HemisphereLight(0xffffff,0x4e654b,2.4));const light=new T.DirectionalLight(0xffffff,2);light.position.set(-300,600,200);this.scene.add(light);
            this.renderer=new T.WebGLRenderer({alpha:true,antialias:true});this.renderScale=Math.min(devicePixelRatio,QUALITY[this.quality].start);this.frameCosts=[];this.scaleRecovery=0;this.renderer.setPixelRatio(this.renderScale);this.renderer.setClearColor(0,0);
            this.root.querySelector('.br-models').append(this.renderer.domElement);
            this.threeCamera=new T.OrthographicCamera(-1,1,1,-1,.1,8000);this.threeCamera.up.set(0,0,-1);
            this.overheadCamera=this.threeCamera;this.firstCamera=new T.PerspectiveCamera(75,1,1,BULLET_RANGE+1000);this.scene.add(this.firstCamera);this.buildViewWeapon();
            this.tutorial=!localStorage.getItem('royaleTutorialV2')?{step:0,hits:0}:null;
            this.generate();this.buildWorld();this.createRoster(type);
            // 只更新可见的动态根节点；隐藏的数千个模型零件不再逐帧计算矩阵。
            this.scene.updateMatrixWorld(true);this.scene.matrixWorldAutoUpdate=false;
            if(this.tutorial){for(const a of this.actors.slice(1)){this.scene.remove(a.model);a.model.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();});}this.actors=[this.player];}
            this.warmRenderer();
            this.phase='plane';this.planeTime=0;this.dialog.hidden=true;this.resize();this.message('百人同乘飞机！14 秒后自动跳伞，AI 正在分批跳出。',8);
        }
        warmRenderer(){
            // 入场时用一个像素预热整张地图和英雄资源，避免第一次转向时集中上传/编译。
            const T=this.THREE,camera=new T.OrthographicCamera(-SIZE/2-300,SIZE/2+300,SIZE/2+300,-SIZE/2-300,1,30000);
            camera.position.set(SIZE/2,15000,SIZE/2);camera.up.set(0,0,-1);camera.lookAt(SIZE/2,0,SIZE/2);camera.updateMatrixWorld();
            this.renderer.setSize(1,1,false);this.renderCssWidth=this.renderCssHeight=0;this.renderer.render(this.scene,camera);
        }
        tutorialProgress(){
            const t=this.tutorial,p=this.player;if(!t)return;
            if(t.step===0&&p.air==='drop')t.step=1;
            if(t.step===1&&p.air==='ground'){
                if(this.inWater(p,225)){
                    const points=[];for(const w of this.waters)for(let i=0;i<16;i++){const angle=i*Math.PI/8;const q={x:clamp(w.x+Math.cos(angle)*(w.rx+240),300,SIZE-300),y:clamp(w.y+Math.sin(angle)*(w.ry+240),300,SIZE-300)};if(!this.inWater(q,225))points.push(q);}
                    points.sort((a,b)=>distance(a,p)-distance(b,p));if(points[0])Object.assign(p,points[0]);p.swimming=false;
                }
                t.step=2;p.inside=null;p.altitude=0;p.supportStructure=null;p.fallVelocity=0;this.loot=[];this.blocks=this.blocks.filter(b=>{if(distance(b,p)>300)return true;for(const m of b.meshes||[])m.visible=false;return false;});
                this.trainingLoot={x:clamp(p.x+65,25,SIZE-25),y:p.y,key:'rifle'};this.loot.push(this.trainingLoot,{x:clamp(p.x+35,25,SIZE-25),y:clamp(p.y+35,25,SIZE-25),key:'knife'});
                const dummy=this.actor('rabbit',clamp(p.x+200,70,SIZE-70),p.y);dummy.training=true;this.actors.push(dummy);t.dummy=dummy;
                p.meds=1;this.message('教学场：其他 AI 和缩圈已冻结，你不会受伤。',6);
            }
            if(t.step===2&&p.guns.length)t.step=3;
            if(t.step===3&&t.hits>0)t.step=4;
            if(t.step===4&&t.reloaded){t.step=5;const knife=this.loot.find(l=>l.key==='knife');if(knife){knife.x=clamp(p.x+25,25,SIZE-25);knife.y=p.y;const mesh=this.lootMeshes?.get(knife);if(mesh)mesh.position.set(knife.x,8,knife.y);}}
            if(t.step===5&&t.heavyHit)t.step=6;
            if(t.step===6&&t.bagSeen&&!this.paused)t.step=7;
        }
        drawTutorial(){
            const t=this.tutorial;if(!t){this.coach.hidden=true;return;}
            const mobile=matchMedia('(pointer:coarse)').matches;
            const instructions=[['跳伞','点击右侧“跳伞”（电脑也可按空格）。'],['调整落点',mobile?'拖动左侧摇杆调整落点，等待降落。':'用 WASD 调整落点，等待降落。'],['移动与拾取','走到标记的步枪旁，点击“拾取”（电脑 F）。你落地只有拳头，枪和刀都要拾取。'],['瞄准并命中','训练兔不会攻击。'+(mobile?'拖动右侧瞄准区，把中央准星对准训练兔，再按住射击。':'第一人称下点击场景后移动鼠标，把中央准星对准训练兔，再按住左键。Esc 可释放鼠标。')+'步枪可点“开镜”（电脑右键）提高精度；命中头部伤害×2，爆头会显示红色数字。'],['换弹','点击“换弹”（电脑 R），等待弹匣装满。备用弹药和弹匣内子弹是分开计算的。'],['刀与重击','拾取身边的刀 → 点“切近战”（电脑 2）→ 靠近训练兔，用攻击旁的橙色“重击”（电脑 H）命中一次。普通攻击按钮会变成刀，按住左键可连续轻击；重击有独立2.5秒冷却，一次挥刀只命中结算一次。'],['背包','点“背包”（电脑 B）查看两把枪、备用弹药、护甲和医疗包，然后关闭背包继续。'],['掉血与安全区','红色边缘和箭头表示遭受枪击；蓝色警告表示在安全区外。小地图白圈是安全区，沿提示方向进圈。落地没有无敌保护。物资主要在屋内，靠近门按 F 开关，走进/走出房屋；按 1 切枪、2 切刀、3 切投掷物，再按 3 可切换手榴弹与烟雾弹。淘汰后会留下战利品包，靠近按F打开选择装备；里面旧枪不会重新补满子弹。']];
            instructions[3][1]+=' 移动、跳跃和持续连射会让弹道变散；先停稳，或蹲下开镜，再短点射更准。连射抬枪时向下调整瞄准可以压枪，停火后会逐渐回正。';
            instructions[7][1]+=' 房屋右侧有蓝色指示牌和上楼梯，可直接走上屋顶；小地图 T1/T2/T3 为高塔，沿外侧楼梯及转角平台登顶。降落可以落在屋顶，但不会穿进房间。';
            const [title,desc]=instructions[t.step];this.coach.hidden=false;
            if(t.renderedStep!==t.step){this.coach.innerHTML=`<strong>新手实战 ${t.step+1}/8 · ${title}</strong><p>${desc}</p>${t.step===7?'<button data-action="tutorialDone">完成教学，进入百人实战</button>':'<button data-action="tutorialSkip">跳过教学</button>'}`;t.renderedStep=t.step;}
            this.root.querySelectorAll('.br-tutorial-target').forEach(e=>e.classList.remove('br-tutorial-target'));
            const action={0:'jump',2:'pickup',3:this.player.scoped?'fire':'scope',4:'reload',5:this.player.knife?(this.player.mode==='knife'?'heavy':'knife'):'pickup',6:'bag'}[t.step];
            if(action)this.root.querySelector(`[data-action="${action}"]`)?.classList.add('br-tutorial-target');
        }
        completeTutorial(replay=false){
            if(replay)localStorage.removeItem('royaleTutorialV2');else localStorage.setItem('royaleTutorialV2','1');const type=this.player.type;
            this.disposeScene();this.root.querySelector('.br-models').replaceChildren();
            this.actors=[];this.loot=[];this.blocks=[];this.trees=[];this.bullets=[];this.effects=[];this.floaters=[];this.feed=[];this.throwables=[];this.smokes=[];this.blasts=[];
            this.bulletMesh=null;this.swingMeshes=[];this.swingGeometry=null;this.heavySwingGeometry=null;this.throwMeshes=null;this.shotTraces=[];this.gunSmoke=[];this.traceMeshes=[];this.gunSmokeMeshes=[];this.gunSmokeTexture=null;this.player=null;this.tutorial=null;this.coach.hidden=true;this.paused=false;this.time=0;this.input.fire=false;this.input.keys={};
            this.start(type);
        }
        createRoster(type){
            this.player=this.actor(type,200,SIZE/2,true);this.actors.push(this.player);
            const heroes=this.host.heroes();const spots=this.landingSpots();
            for(let i=0;i<PARTICIPANTS-1;i++){const a=this.actor(heroes[Math.floor(Math.random()*heroes.length)].key,200,SIZE/2);a.landing=spots[i];a.jumpAt=.4+i/(PARTICIPANTS-1)*13.4;a.air='plane';a.altitude=FLIGHT_HEIGHT;a.think=(i*.137)%.6;this.actors.push(a);}
            this.player.air='plane';this.player.altitude=FLIGHT_HEIGHT;this.player.pitch=-.3;
        }
        landingSpots(){const spots=[];for(let y=0;y<10;y++)for(let x=0;x<10;x++){const p={x:400+x*900+random(-40,40),y:400+y*900+random(-40,40)};if(this.blocks.some(b=>distance(p,b)<b.r+65))p.y+=120;spots.push(p);}for(let i=spots.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[spots[i],spots[j]]=[spots[j],spots[i]];}return spots;}
        jump(a){if(a.air!=='plane')return;a.air='drop';a.altitude=FLIGHT_HEIGHT;a.descent=0;if(a.player){this.phase='drop';this.message('已开伞！可以降落屋顶或高塔平台，不会穿进房间。');}}
        updateAir(a,dt){
            if(a.air==='plane'){a.x=200+Math.min(14,this.planeTime)/14*(SIZE-400);a.y=SIZE/2;if(!a.player&&this.planeTime>=a.jumpAt)this.jump(a);}
            if(a.air!=='drop')return;
            const previousAltitude=a.altitude;
            a.descent+=dt;
            if(!a.player){const remaining=Math.max(.05,20-a.descent);a.x+=(a.landing.x-a.x)*Math.min(1,dt/remaining);a.y+=(a.landing.y-a.y)*Math.min(1,dt/remaining);}
            a.altitude=Math.max(0,FLIGHT_HEIGHT*(1-a.descent/(a.player?7:20)));
            const landing=this.supportsAt(a.x,a.y).filter(s=>s.height<=previousAltitude+.01&&s.height>=a.altitude).sort((a,b)=>b.height-a.height)[0];
            if(landing){a.altitude=landing.height;a.air='ground';a.supportStructure=landing.structure;a.fallVelocity=0;}else this.resolveAirObstacles(a);
            if(a.air==='ground'||a.altitude<=0){a.air='ground';this.move(a,0,0,0);if(a.player){a.pitch=0;this.phase='battle';const reserved=this.actors.filter(b=>!b.player&&b.air!=='plane'&&distance(b.landing||b,a)>=1000).map(b=>b.landing||b);for(const b of this.actors){if(b.player||b.air!=='drop'||distance(b.landing,a)>=1000)continue;let best=null,score=-Infinity;for(let i=0;i<300;i++){const point=this.freePoint();if(distance(point,a)<1200)continue;const clearance=Math.min(...reserved.map(q=>distance(point,q)-700));if(clearance>score){score=clearance;best=point;}}if(best){b.landing=best;reserved.push(best);}}this.message(a.altitude>0?'已降落在高处！房侧楼梯可上下屋顶，高塔沿外侧楼梯攀登。':'已落地，无无敌护盾。靠近房门按 F 开门搜物资；房侧楼梯可登顶，地图 T1/T2/T3 为高塔。',8);}}
        }
        freePoint() { for(let i=0;i<200;i++){const p={x:random(90,SIZE-90),y:random(90,SIZE-90)};if(!this.blocks.some(b=>distance(p,b)<(b.reservedR||b.r)+45))return p;}return {x:1800,y:1800}; }
        onRoad(p,margin=24){return (this.roads||[]).some(road=>road.points.slice(1).some((b,i)=>{const a=road.points[i],dx=b.x-a.x,dy=b.y-a.y,n=dx*dx+dy*dy,t=n?clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/n,0,1):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)<road.width/2+margin;}));}
        regionAt(p){return (this.regions||[]).reduce((best,r)=>!best||distance(p,r)<distance(p,best)?r:best,null);}
        makeLandscape(){
            const themes=[
                {kind:'forest',name:'松林营地',ground:0x54754d,roof:0x4b6553,wall:0xa58b69},
                {kind:'lake',name:'湖畔渔村',ground:0x829c76,roof:0x568598,wall:0xd6c4a0},
                {kind:'quarry',name:'赤岩采石场',ground:0xaf9275,roof:0x777975,wall:0xb7aaa0},
                {kind:'farm',name:'金色农庄',ground:0xb7b274,roof:0x934d3d,wall:0xe4cf99},
                {kind:'coast',name:'浅湾度假区',ground:0xd4c89a,roof:0x5b8f9a,wall:0xe9dfc9},
                {kind:'town',name:'旧城街区',ground:0x87958a,roof:0x5b6172,wall:0xb0a698}
            ];
            for(let i=themes.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[themes[i],themes[j]]=[themes[j],themes[i]];}
            this.regions=[[1600,1700],[4500,1600],[7400,1800],[1800,6100],[4700,6200],[7400,6500]].map(([x,y],i)=>({...themes[i],x:x+random(-200,200),y:y+random(-200,200),radius:1250,layout:random(0,Math.PI*2)}));
            this.roads=[];
            for(const [a,b]of [[0,1],[1,2],[0,3],[1,4],[2,5],[3,4],[4,5],[1,3]]){
                const from=this.regions[a],to=this.regions[b];this.roads.push({width:random(48,76),points:[{x:from.x,y:from.y},{x:(from.x+to.x)/2+random(-300,300),y:(from.y+to.y)/2+random(-300,300)},{x:to.x,y:to.y}]});
            }
            this.waters=this.regions.filter(r=>['lake','coast'].includes(r.kind)).map(r=>({x:r.x+(r.kind==='lake'?-600:900),y:r.y,rx:r.kind==='lake'?310:520,ry:r.kind==='lake'?630:1100,kind:r.kind}));
            this.fields=[];const farm=this.regions.find(r=>r.kind==='farm');for(let i=0;i<16&&this.fields.length<4;i++){const a=i*Math.PI/8,p={x:farm.x+Math.cos(a)*1150,y:farm.y+Math.sin(a)*1050};if(p.x>230&&p.x<SIZE-230&&p.y>270&&p.y<SIZE-270&&!this.onRoad(p,300)&&!this.inWater(p,350)&&!this.fields.some(f=>distance(p,f)<650))this.fields.push(p);}
        }
        onField(p,margin=0){return (this.fields||[]).some(f=>Math.abs(p.x-f.x)<170+margin&&Math.abs(p.y-f.y)<240+margin);}
        inWater(p,margin=0){return (this.waters||[]).some(w=>((p.x-w.x)/(w.rx+margin))**2+((p.y-w.y)/(w.ry+margin))**2<1);}
        updateSwimming(a){
            const swimming=!a.vehicle&&a.air==='ground'&&(a.altitude||0)+(a.jumpHeight||0)<9&&this.inWater(a)&&!this.onRoad(a,-2);
            if(!!a.swimming===swimming)return;a.swimming=swimming;
            if(!swimming)a.diving=false;
            if(swimming){a.crouched=false;a.scoped=false;a.slideLeft=0;a.jumpHeight=0;a.jumpVelocity=0;a.swing=null;a.reload=0;}
            if(a.player&&!this.tutorial)this.message(swimming?'游泳中 · 朝岸边移动即可上岸':'已上岸。',2);
        }
        setDiving(a,diving){
            if(!a.swimming||a.vehicle||a.hp<=0||a.air!=='ground'||!!a.diving===diving)return;
            a.diving=diving;
            if(a.player)this.message(diving?'已潜水 · 按空格或 Z 上浮':'已浮出水面 · 正在恢复氧气',2);
        }
        updateOxygen(p,dt){
            const breath=p.oxygen??BREATH_SECONDS;
            if(!p.diving||!p.swimming||p.vehicle){p.oxygen=Math.min(BREATH_SECONDS,breath+dt*6);return;}
            p.oxygen=Math.max(0,breath-dt);
            if(dt>breath)this.damage(p,(dt-breath)*20,null,{drowning:true});
        }
        generate() {
            this.makeLandscape();
            for(const region of this.regions)for(let i=0;i<12;i++){
                const villa=Math.random()<(region.kind==='coast'?.65:region.kind==='forest'?.12:.3),halfW=villa?random(130,160):random(82,110),halfD=villa?random(112,135):random(78,96),radius=Math.hypot(halfW,halfD);
                let p;
                for(let attempt=0;attempt<1200;attempt++){
                    const angle=region.layout+i/12*Math.PI*2+random(-.22,.22),spread=region.kind==='town'?random(350,1150):random(260,1200);
                    p={x:clamp(region.x+Math.cos(angle)*spread,380,SIZE-380),y:clamp(region.y+Math.sin(angle)*spread,380,SIZE-380)};
                    if(!this.onRoad(p,radius+135)&&!this.inWater(p,radius+140)&&!this.onField(p,radius+125)&&!this.blocks.some(b=>distance(p,b)<radius+100+(b.reservedR||b.r)+100))break;p=null;
                }
                if(!p){for(let attempt=0;attempt<5000;attempt++){const q={x:random(380,SIZE-380),y:random(380,SIZE-380)};if(!this.onRoad(q,radius+135)&&!this.inWater(q,radius+140)&&!this.onField(q,radius+125)&&!this.blocks.some(b=>distance(q,b)<radius+100+(b.reservedR||b.r)+100)){p=q;break;}}}
                if(!p)continue;
                const b={...p,r:radius,reservedR:radius+100,region:region.kind,wallColor:region.wall,roofColor:region.roof,house:true,villa,halfW,halfD,roofHeight:ROOF_HEIGHT,doorOpen:0,doorTarget:0,furniture:[]};
                b.furniture=[{x:-halfW+35,y:-halfD+32,halfW:22,halfD:17,height:27,kind:'table'},{x:halfW-27,y:-halfD+30,halfW:16,halfD:17,height:37,kind:'drawer'}];
                if(villa)b.furniture.push({x:halfW-32,y:35,halfW:23,halfD:32,height:24,kind:'sofa'});
                this.blocks.push(b);
                const gun=Object.keys(GUNS)[Math.floor(Math.random()*Object.keys(GUNS).length)],keys=[gun,GUNS[gun].ammo,'knife','grenade','smoke',Math.random()<.5?'med':'armor'],placed=[];
                for(const key of keys){let point=null,score=-Infinity;
                    for(let attempt=0;attempt<160;attempt++){const q={x:random(-halfW+24,halfW-24),y:random(-halfD+25,halfD-36)};
                        if(Math.hypot(q.x,q.y-halfD)<83||b.furniture.some(f=>Math.abs(q.x-f.x)<f.halfW+14&&Math.abs(q.y-f.y)<f.halfD+14))continue;
                        const clearance=placed.length?Math.min(...placed.map(p=>distance(p,q))):100;if(clearance>score){point=q;score=clearance;}if(clearance>38)break;
                    }
                    point||={x:0,y:-halfD/2};placed.push(point);this.loot.push({x:b.x+point.x,y:b.y+point.y,key,house:b});
                }
            }
            this.addElevatedStructures();
            for(let i=0;i<380;i++){const p=this.freePoint(),region=this.regionAt(p),chance=region.kind==='forest'?1:region.kind==='farm'?.55:region.kind==='quarry'?.08:.35;if(!this.onRoad(p)&&!this.inWater(p,30)&&Math.random()<chance){this.trees.push({...p,r:random(12,24),region:region.kind});this.blocks.push({...p,r:7,height:85,kind:'tree'});}}
            const forest=this.regions.find(r=>r.kind==='forest');let groves=0;for(let attempt=0;attempt<1200&&groves<120;attempt++){const p={x:forest.x+random(-1150,1150),y:forest.y+random(-1000,1000)};if(this.onRoad(p,55)||this.inWater(p,40)||this.onField(p,30)||this.blocks.some(b=>distance(p,b)<(b.reservedR||b.r)+75))continue;this.trees.push({...p,r:20,region:'forest'});this.blocks.push({...p,r:7,height:85,kind:'tree'});groves++;}
            const quarry=this.regions.find(r=>r.kind==='quarry');this.rocks=[];for(let i=0;i<80;i++){const r=i<45?random(30,48):random(20,28);let p;for(let attempt=0;attempt<500;attempt++){const q=i<45?{x:quarry.x+random(-1000,1000),y:quarry.y+random(-800,800)}:this.freePoint();if(!this.onRoad(q,r+20)&&!this.inWater(q,r+20)&&!this.onField(q,r+20)&&!this.blocks.some(b=>distance(q,b)<(b.reservedR||b.r)+r+45)){p=q;break;}}p||=this.freePoint();const rock={...p,r,height:r*1.6,kind:'rock',region:i<45?'quarry':'wild'};this.rocks.push(rock);this.blocks.push(rock);}
            for(let i=0;i<30;i++){let p;do{p=this.freePoint();}while(this.onRoad(p)||this.inWater(p));this.loot.push({...p,key:['pistol','light','med','knife','grenade','smoke'][i%6]});}
            this.spawnVehicles();this.airdrops=[];this.nextAirdropAt=null;
        }
        vehicleClear(p,ignore=null,margin=CAR_RADIUS){
            if(p.x<margin||p.y<margin||p.x>SIZE-margin||p.y>SIZE-margin)return false;
            const height=p.height||0;
            if(ignore?.kind==='boat'?!this.inWater(p,-margin*.33):height<12&&this.inWater(p,margin*.5)&&(ignore?.kind==='heli'||!this.onRoad(p,-margin*.5)))return false;
            if((this.vehicles||[]).some(v=>v!==ignore&&Math.abs((v.height||0)-height)<40&&distance(v,p)<v.r+margin))return false;
            return !this.nearBlocks(p.x-margin,p.y-margin,p.x+margin,p.y+margin).some(b=>{
                if(ignore?.kind==='heli'){const e=this.blockExtent(b),top=b.house?(b.roofHeight||ROOF_HEIGHT):b.height||75;return height<top+12&&Math.abs(p.x-b.x)<e.x+margin&&Math.abs(p.y-b.y)<e.y+margin;}
                if(b.house){const dx=Math.max(0,Math.abs(p.x-b.x)-b.halfW-5),dy=Math.max(0,Math.abs(p.y-b.y)-b.halfD-5);if(Math.hypot(dx,dy)<margin)return true;}
                else if(distance(b,p)<b.r+margin)return true;
                if(b.columns?.some(c=>distance(c,p)<c.r+margin))return true;
                return b.stairs?.some(r=>{if(r.z1>=45)return false;const dx=r.x2-r.x1,dy=r.y2-r.y1,t=clamp(((p.x-r.x1)*dx+(p.y-r.y1)*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(p.x-r.x1-t*dx,p.y-r.y1-t*dy)<r.width/2+margin;});
            });
        }
        spawnVehicles(){
            this.vehicles=[];
            for(const road of this.roads||[])for(let i=1;i<road.points.length&&this.vehicles.length<14;i++){
                const a=road.points[i-1],b=road.points[i],angle=Math.atan2(b.y-a.y,b.x-a.x);
                for(const t of [.3,.65,.5]){const side=(i%2?1:-1)*(road.width/2+55),p={x:a.x+(b.x-a.x)*t-Math.sin(angle)*side,y:a.y+(b.y-a.y)*t+Math.cos(angle)*side};
                    if(this.inWater(p,55)||this.onRoad(p,16)||!this.vehicleClear(p,null,45)||this.vehicles.some(v=>distance(v,p)<400))continue;
                    this.vehicles.push({...p,kind:'car',angle,r:CAR_RADIUS,speed:0,turretAmmo:TURRET_CAPACITY});break;
                }
            }
            for(const water of this.waters||[])for(let side=0;side<2;side++)for(let i=0;i<8;i++){
                const angle=side*Math.PI+i*Math.PI/8,p={x:water.x+Math.cos(angle)*(water.rx-28),y:water.y+Math.sin(angle)*(water.ry-28),kind:'boat',r:32,speed:0,angle:angle+Math.PI};
                if(this.vehicleClear(p,p,p.r)){this.vehicles.push(p);break;}
            }
            for(const region of (this.regions||[]).filter((_,i)=>i%2===0))for(let i=0;i<48;i++){
                const angle=i*2.39996,radius=310+Math.floor(i/12)*170,p={x:region.x+Math.cos(angle)*radius,y:region.y+Math.sin(angle)*radius,kind:'heli',r:48,speed:0,height:0,angle};
                if(this.onRoad(p,75)||this.onField(p,55)||this.inWater(p,74)||!this.vehicleClear(p,p,72))continue;
                this.vehicles.push(p);break;
            }
        }
        nearbyVehicle(p){return !this.tutorial&&!p.diving&&p.air==='ground'&&!p.inside&&(p.altitude||0)+(p.jumpHeight||0)<8?(this.vehicles||[]).find(v=>distance(v,p)<78&&this.lineClear(p,v,false)):null;}
        useVehicle(p,v=p.vehicle||this.nearbyVehicle(p)){
            if(!v||p.hp<=0)return false;
            if(p.vehicle){
                if(v.kind==='heli'&&v.height>0){this.message('直升机还在空中，先降落再离开。');return false;}
                const offsets=v.kind==='boat'?Array.from({length:12},(_,i)=>i*Math.PI/6):[Math.PI/2,-Math.PI/2,Math.PI,0],reach=v.kind==='boat'?70:v.kind==='heli'?76:57;
                const exit=offsets.map(offset=>({x:v.x+Math.cos(v.angle+offset)*reach,y:v.y+Math.sin(v.angle+offset)*reach})).find(q=>this.vehicleClear(q,null,p.radius+2)&&this.lineClear(v,q,false)&&!(this.actors||[]).some(a=>a!==p&&a.hp>0&&a.air==='ground'&&distance(a,q)<a.radius+p.radius));
                if(!exit){this.message(v.kind==='boat'?'先把快艇开到岸边再下船。':'附近没有安全的离开位置，请移动一小段。');return false;}
                Object.assign(p,exit,{vehicle:null,moving:false,altitude:0});if(v.kind==='heli')p.pitch=0;v.speed=0;v.lift=0;this.input.fire=false;this.message('已离开'+(VEHICLE_NAMES[v.kind]||'载具')+'。');return true;
            }
            Object.assign(p,{vehicle:v,x:v.x,y:v.y,angle:v.angle,pitch:0,altitude:0,inside:null,swimming:false,crouched:false,scoped:false,reload:0,slideLeft:0,jumpHeight:0,jumpVelocity:0,fallVelocity:0,supportStructure:null,swing:null});
            if(v.kind==='heli'&&p.guns?.length)p.mode='gun';
            this.input.fire=false;this.message(v.kind==='heli'?'已登机：空格升高，Z 下降。携带枪械可用左键开火，R 换弹。':v.kind==='boat'?'已上船：W/S 前进倒退，A/D 转向，靠岸后按 F 下船。':'已上车：左键开炮台，R 补弹，F 下车。',5);return true;
        }
        drive(p,steer,throttle,brake,dt,vertical=0){
            const v=p.vehicle,heli=v.kind==='heli',limit=heli?670:v.kind==='boat'?510:this.onRoad(v,0)?565:470;
            if(v.kind==='car'){v.turretCd=Math.max(0,(v.turretCd||0)-dt);v.turretFlash=Math.max(0,(v.turretFlash||0)-dt);}
            if(heli&&vertical){
                const next=clamp(v.height+vertical*235*dt,0,970);
                if(this.vehicleClear({...v,height:next},v,v.r)){v.height=next;if(next===0||next===970)v.lift=0;}
                else if(vertical<0){v.lift=0;if(this.time>(v.warnAt||0)){this.message('下方有建筑或水面，找一块空地降落。');v.warnAt=this.time+3;}}
            }
            const target=brake||heli&&v.height<12?0:throttle*(throttle>0?limit:185);
            const accel=(brake?1000:throttle?620:320)*dt;v.speed+=clamp(target-v.speed,-accel,accel);
            if(heli||Math.abs(v.speed)>5){const turn=steer*(heli?1.7:(v.speed<0?-1:1)*Math.min(1,Math.abs(v.speed)/95)*2.1)*dt;v.angle+=turn;p.angle+=turn;}
            const travel=v.speed*dt,steps=Math.max(1,Math.ceil(Math.abs(travel)/8));
            for(let i=0;i<steps;i++){const q={x:v.x+Math.cos(v.angle)*travel/steps,y:v.y+Math.sin(v.angle)*travel/steps,height:v.height||0};if(!this.vehicleClear(q,v,v.r)){v.speed=0;break;}Object.assign(v,q);}
            p.x=v.x;p.y=v.y;p.altitude=v.height||0;p.moving=false;
        }
        refillTurret(p){
            const v=p.vehicle,amount=Math.min(TURRET_CAPACITY-v.turretAmmo,p.ammo.heavy||0);
            if(amount<=0){this.message(v.turretAmmo>=TURRET_CAPACITY?'炮台弹药已满。':'背包里没有步枪弹。');return false;}
            p.ammo.heavy-=amount;v.turretAmmo+=amount;this.host.sound('item');this.message('炮台补充了 '+amount+' 发弹药。');return true;
        }
        fireTurret(p){
            const v=p.vehicle;if(p.hp<=0||p.air!=='ground'||v.turretCd>0||!v.turretAmmo)return false;
            const aim=this.gunAim(p),yaw=aim.angle+random(-.009,.009),pitch=aim.pitch+random(-.008,.008),speed=1450;
            const dx=Math.cos(yaw)*Math.cos(pitch),dy=Math.sin(yaw)*Math.cos(pitch),dz=Math.sin(pitch);
            // 交给原有弹道碰撞系统。从炮台转轴起算，避免贴着墙时枪管伸过去射击。
            this.bullets.push({x:p.x,y:p.y,height:this.eyeHeight(p),vx:dx*speed,vy:dy*speed,vh:dz*speed,left:BULLET_RANGE,owner:p,damage:24,gunKey:'turret',color:'#ffac53'});
            v.turretAmmo--;v.turretCd=.18;v.turretFlash=.055;
            this.host.sound('gunshot',{kind:'rifle',weapon:'turret'});return true;
        }
        updateAirdrops(dt){
            if(this.tutorial||this.phase!=='battle')return;
            this.airdrops||=[];this.nextAirdropAt??=this.time+45;
            if(this.time>=this.nextAirdropAt){
                this.nextAirdropAt=this.time+75;
                const limit=Math.min(1600,this.zone.r*.7);
                for(let i=0;i<90;i++){const angle=random(0,Math.PI*2),radius=random(0,limit),q={x:this.zone.x+Math.cos(angle)*radius,y:this.zone.y+Math.sin(angle)*radius};
                    if(!this.vehicleClear(q,null,65)||this.inWater(q,65)||this.onRoad(q,40)||this.blocks.some(b=>distance(b,q)<(b.reservedR||b.r)+45)||this.airdrops.some(d=>distance(d,q)<140))continue;
                    const key=this.airdrops.length%2?'sniper':'awm',crate={...q,key:'deathCrate',airdrop:true,height:0,house:null,contents:[{key},{key:GUNS[key].ammo,amount:20},{key:'armor',armor:50},{key:'med',amount:2}],opened:false};
                    this.airdrops.push({...q,crate,fall:DROP_DESCENT});this.message('空投正在降落：查看小地图的紫色标记！',6);break;
                }
            }
            for(const drop of this.airdrops)if(drop.fall>0){drop.fall=Math.max(0,drop.fall-dt);if(drop.fall===0)this.loot.push(drop.crate);}
        }
        addElevatedStructures(){
            for(const b of this.blocks.filter(b=>b.house)){
                const x=b.x+b.halfW+48;b.extentX=b.halfW+90;b.extentY=b.halfD+90;
                b.stairs=[{x1:x,y1:b.y+b.halfD+80,x2:x,y2:b.y-b.halfD+20,z1:0,z2:ROOF_HEIGHT,width:68}];
                b.decks=[{x:b.x+b.halfW+28,y:b.y-b.halfD+20,halfW:58,halfD:36,height:ROOF_HEIGHT}];
            }
            this.towers=[];
            for(let i=0;i<3;i++){
                const region=this.regions[i*2];let p=null;
                for(let n=0;n<4000;n++){const q=n<1000?{x:clamp(region.x+random(-1300,1300),420,SIZE-420),y:clamp(region.y+random(-1300,1300),420,SIZE-420)}:{x:random(420,SIZE-420),y:random(420,SIZE-420)};if(!this.onRoad(q,260)&&!this.inWater(q,280)&&!this.onField(q,260)&&!this.blocks.some(b=>distance(q,b)<(b.reservedR||b.r)+350)){p=q;break;}}
                if(!p)continue;const flights=8+i*2,b={...p,tower:true,kind:'tower',r:34,reservedR:280,extentX:220,extentY:220,height:flights*70,name:'观景高塔 T'+(i+1),stairs:[],decks:[]},corners=[[150,150],[150,-150],[-150,-150],[-150,150]];
                for(let j=0;j<flights;j++){const a=corners[j%4],c=corners[(j+1)%4];b.stairs.push({x1:b.x+a[0],y1:b.y+a[1],x2:b.x+c[0],y2:b.y+c[1],z1:j*70,z2:(j+1)*70,width:76});b.decks.push({x:b.x+c[0],y:b.y+c[1],halfW:42,halfD:42,height:(j+1)*70});}
                b.columns=[-1,1].flatMap(x=>[-1,1].map(y=>({x:b.x+x*205,y:b.y+y*205,r:7,height:b.height})));const end=b.stairs[b.stairs.length-1];b.topEntry={x:end.x2,y:end.y2};b.topBend={x:end.x2,y:b.y};
                b.decks.push({x:b.x,y:b.y,halfW:100,halfD:100,height:b.height},{x:end.x2,y:(end.y2+b.y)/2,halfW:38,halfD:113,height:b.height},{x:(end.x2+b.x)/2,y:b.y,halfW:113,halfD:38,height:b.height});this.towers.push(b);this.blocks.push(b);
                const gun=['mini14','sks','awm'][i];for(const [j,key]of [gun,GUNS[gun].ammo,'med'].entries())this.loot.push({x:b.x+(j-1)*38,y:b.y,height:b.height,surface:b,key});
            }
        }
        rampHeight(r,x,y){const dx=r.x2-r.x1,dy=r.y2-r.y1,n=dx*dx+dy*dy,t=((x-r.x1)*dx+(y-r.y1)*dy)/n;if(t<-.005||t>1.005||Math.abs((x-r.x1)*dy-(y-r.y1)*dx)>Math.sqrt(n)*r.width/2)return null;return r.z1+clamp(t,0,1)*(r.z2-r.z1);}
        supportsAt(x,y,blocks=null){
            const out=[{height:0,structure:null}];blocks||=this.nearBlocks(x-1,y-1,x+1,y+1);
            for(const b of blocks){if(b.house&&Math.abs(x-b.x)<=b.halfW+8&&Math.abs(y-b.y)<=b.halfD+8)out.push({height:b.roofHeight??ROOF_HEIGHT,structure:b,thickness:9});for(const d of b.decks||[])if(Math.abs(x-d.x)<=d.halfW&&Math.abs(y-d.y)<=d.halfD)out.push({height:d.height,structure:b,thickness:6});for(const r of b.stairs||[]){const h=this.rampHeight(r,x,y);if(h!==null)out.push({height:h,structure:b,ramp:r});}}
            return out;
        }
        stepHeight(a,blocks){
            if(!blocks.some(b=>b.house||b.tower)&&!(a.altitude>0))return;
            const z=a.altitude||0,support=this.supportsAt(a.x,a.y,blocks).filter(s=>s.height<=z+10).sort((a,b)=>b.height-a.height)[0];
            if(support&&Math.abs(support.height-z)<=12){a.altitude=support.height;a.supportStructure=support.structure;a.fallVelocity=0;}
        }
        updateGroundHeight(a,dt){
            if(a.air!=='ground'||(!(a.altitude>0)&&!a.jumpHeight&&!a.fallVelocity))return;
            const z=a.altitude||0,surfaces=this.supportsAt(a.x,a.y),support=surfaces.filter(s=>s.height<=z+10).sort((a,b)=>b.height-a.height)[0];
            const ceiling=surfaces.filter(s=>!s.ramp&&s.height-(s.thickness||6)>z+42).sort((a,b)=>a.height-b.height)[0];
            if(ceiling&&z+(a.jumpHeight||0)+42>ceiling.height-(ceiling.thickness||6)){a.jumpHeight=Math.max(0,ceiling.height-(ceiling.thickness||6)-z-42);a.jumpVelocity=Math.min(0,a.jumpVelocity||0);}
            if(support&&Math.abs(support.height-z)<=12&&!a.fallVelocity){a.altitude=support.height;a.supportStructure=support.structure;return;}
            if(a.jumpHeight>0){a.altitude=z+a.jumpHeight;a.fallVelocity=-(a.jumpVelocity||0);a.jumpHeight=0;a.jumpVelocity=0;}
            const from=a.altitude||0;a.fallVelocity=(a.fallVelocity||0)+700*dt;const next=from-a.fallVelocity*dt,landing=surfaces.filter(s=>s.height<=from+.01&&s.height>=next).sort((a,b)=>b.height-a.height)[0];
            if(landing){a.altitude=landing.height;a.fallVelocity=0;a.supportStructure=landing.structure;}else{a.altitude=Math.max(0,next);a.supportStructure=null;}
            a.inside=a.altitude<40?this.nearBlocks(a.x-1,a.y-1,a.x+1,a.y+1).find(b=>b.house&&Math.abs(a.x-b.x)<b.halfW-2&&Math.abs(a.y-b.y)<b.halfD-2)||null:null;
        }
        blockExtent(b){return {x:b.extentX||(b.house?b.halfW+65:b.r),y:b.extentY||(b.house?b.halfD+65:b.r)};}
        doorPoint(b,inside=false){return {x:b.x,y:b.y+b.halfD+(inside?-46:42)};}
        nearbyDoor(a){if((a.altitude||0)>40)return null;return this.blocks.filter(b=>b.house&&(!a.inside||a.inside===b)&&Math.hypot(a.x-b.x,a.y-b.y-b.halfD)<82).sort((b,c)=>distance(a,this.doorPoint(b))-distance(a,this.doorPoint(c)))[0];}
        openDoor(b){b.doorTarget=1;b.doorPulse=.5;}
        toggleDoor(a,b){
            if(b.doorTarget&&this.actors.some(u=>u.hp>0&&u.air==='ground'&&(u.altitude||0)<50&&Math.abs(u.x-b.x)<40&&Math.abs(u.y-b.y-b.halfD)<30)){if(a.player)this.message('门口有人，先离开门口再关门。');return;}
            b.doorTarget=b.doorTarget?0:1;b.doorPulse=.5;if(a.player){this.host.sound('item');this.message(b.doorTarget?'正在开门，走进去即可搜物资。':'房门已关闭。');}
        }
        updateDoors(dt){for(const b of this.blocks)if(b.house){const target=b.doorTarget||0,previous=b.doorOpen||0;b.doorOpen=clamp((b.doorOpen||0)+Math.sign(target-(b.doorOpen||0))*Math.min(Math.abs(target-(b.doorOpen||0)),dt*3.8),0,1);if(b.doorOpen<previous&&this.actors.some(a=>a.hp>0&&a.air==='ground'&&Math.abs(a.x-b.x)<b.halfW+70&&Math.abs(a.y-b.y-b.halfD)<85&&this.doorOverlap(a,b)))b.doorOpen=previous;b.doorPulse=Math.max(0,(b.doorPulse||0)-dt);if(b.doorPivot)b.doorPivot.rotation.y=-b.doorOpen*Math.PI*.53;if(b.doorKnob)b.doorKnob.material.emissiveIntensity=b.doorPulse*.9;}}
        nearbyLoot(a){return this.loot.filter(l=>Math.abs((l.height||0)-(a.altitude||0))<22&&(l.house||null)===(a.inside||null)&&distance(l,a)<(a.player?65:45)&&this.lineClear(a,l,false)).sort((x,y)=>distance(x,a)+(x.key==='deathCrate'&&!x.contents.length?100:0)-distance(y,a)-(y.key==='deathCrate'&&!y.contents.length?100:0));}
        wallAt(p,height=17,blocks=this.blocks){return blocks.some(b=>{
            if((b.columns||[]).some(c=>height<c.height&&distance(p,c)<c.r))return true;
            if((b.decks||[]).some(d=>height>=d.height-6&&height<=d.height&&Math.abs(p.x-d.x)<=d.halfW&&Math.abs(p.y-d.y)<=d.halfD)||(b.stairs||[]).some(r=>{const h=this.rampHeight(r,p.x,p.y);return h!==null&&height>=h-6&&height<=h;}))return true;
            if(!b.house)return distance(p,b)<b.r&&height<(b.height||75);
            const roof=b.roofHeight??ROOF_HEIGHT;if(height>=roof-9&&height<=roof&&Math.abs(p.x-b.x)<=b.halfW+8&&Math.abs(p.y-b.y)<=b.halfD+8)return true;
            if(height>74)return false;if(this.wallRects(b).some(r=>p.x>=b.x+r[0]&&p.x<=b.x+r[1]&&p.y>=b.y+r[2]&&p.y<=b.y+r[3]))return true;
            if(height<50){const q=this.doorLocal(p,b);if(q.x>=0&&q.x<=47&&Math.abs(q.y)<=2.5)return true;}
            return (b.furniture||[]).some(f=>height<f.height&&Math.abs(p.x-b.x-f.x)<f.halfW&&Math.abs(p.y-b.y-f.y)<f.halfD);
        });}
        buildWorld(){
            const T=this.THREE;this.scene.background=new T.Color(0x91b6cf);this.scene.fog=new T.Fog(0x91b6cf,1200,4200);
            const groundGeometry=new T.PlaneGeometry(SIZE,SIZE,80,80),positions=groundGeometry.attributes.position,colors=[];
            for(let i=0;i<positions.count;i++){const p={x:positions.getX(i)+SIZE/2,y:SIZE/2-positions.getY(i)},color=new T.Color(0x73945a),mix=new T.Color(0),weights=(this.regions||[]).map(r=>Math.exp(-(distance(p,r)**2)/(r.radius*r.radius*1.8))),sum=weights.reduce((a,b)=>a+b,0);if(sum>.001){(this.regions||[]).forEach((r,j)=>mix.add(new T.Color(r.ground).multiplyScalar(weights[j]/sum)));color.copy(mix);}color.multiplyScalar(.98+Math.sin(p.x*.012)*Math.cos(p.y*.009)*.045);colors.push(color.r,color.g,color.b);}
            groundGeometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));const ground=new T.Mesh(groundGeometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.set(SIZE/2,0,SIZE/2);this.scene.add(ground);
            // 共享几何和材质，百人场景减少绘制负担。
            const patches=new T.InstancedMesh(new T.CircleGeometry(140,12),new T.MeshStandardMaterial({color:0xb8c496,roughness:1,transparent:true,opacity:.1,depthWrite:false}),500);
            const dummy=new T.Object3D();for(let i=0;i<500;i++){dummy.position.set(random(130,SIZE-130),.2,random(130,SIZE-130));dummy.rotation.set(-Math.PI/2,0,random(0,6));dummy.updateMatrix();patches.setMatrixAt(i,dummy.matrix);}this.scene.add(patches);
            this.buildLandscape();
            const waterMat=new T.MeshStandardMaterial({color:0x4d9db6,roughness:.2,metalness:.25,side:T.DoubleSide}),bedMat=new T.MeshStandardMaterial({color:0x53726d,roughness:.92});
            for(const w of this.waters||[]){const shape=new T.CircleGeometry(1,64);for(const [height,material]of [[.7,waterMat],[-55,bedMat]]){const surface=new T.Mesh(shape,material);surface.rotation.x=-Math.PI/2;surface.scale.set(w.rx,w.ry,1);surface.position.set(w.x,height,w.y);this.scene.add(surface);}}
            for(const b of this.blocks){
                if(!b.house)continue;const g=new T.Group();g.position.set(b.x,0,b.y);
                const part=(w,h,d,x,y,z,color)=>{const m=this.box(w,h,d,color);m.position.set(x,y,z);g.add(m);return m;};
                const w=b.halfW,d=b.halfD,tint=b.wallColor||(b.villa?0xc7beb1:0xb99d7e);
                part(w*2,2,d*2,0,1,0,0xbaaf98);part(7,72,d*2,-w,36,0,tint);part(7,72,d*2,w,36,0,tint);part(w*2,72,7,0,36,-d,tint);
                const sideW=w-24;part(sideW,72,7,-24-sideW/2,36,d,tint);part(sideW,72,7,24+sideW/2,36,d,tint);part(48,22,7,0,61,d,tint);
                part(48,2,32,0,1,d+18,0x9a9487);
                const hinge=new T.Group();hinge.position.set(-24,0,d);const leaf=this.box(47,49,5,0x705440);leaf.position.set(23.5,25,0);hinge.add(leaf);g.add(hinge);b.doorPivot=hinge;
                const knob=new T.Mesh(new T.SphereGeometry(2.5,8,6),new T.MeshStandardMaterial({color:0xeac97b,emissive:0xffc966,emissiveIntensity:0}));knob.position.set(40,26,4);hinge.add(knob);b.doorKnob=knob;
                const roof=part(w*2+16,9,d*2+16,0,77,0,b.roofColor||(b.villa?0x506879:0x825e58));b.roof=roof;b.meshes=[g];this.scene.add(g);
                if(b.villa){for(const dx of [-1,1])part(9,72,9,dx*(w-12),36,d+20,0xe1d7c5);part(w*2+25,7,50,0,77,d+15,0x506879);for(const dx of [-1,1])part(38,26,2,dx*w*.68,43,-d-4,0x7fa8b3);}
                for(const f of b.furniture||[]){const material=f.kind==='sofa'?0x536d70:f.kind==='drawer'?0x8d6848:0x9a7c59;
                    if(f.kind==='table'){part(f.halfW*2,5,f.halfD*2,f.x,f.height,f.y,material);for(const dx of [-1,1])for(const dz of [-1,1])part(4,f.height,4,f.x+dx*(f.halfW-4),f.height/2,f.y+dz*(f.halfD-4),0x66513d);}
                    else{part(f.halfW*2,f.height,f.halfD*2,f.x,f.height/2,f.y,material);if(f.kind==='drawer')for(let i=0;i<3;i++){part(f.halfW*2-3,1,2,f.x,8+i*10,f.y+f.halfD+1,0x5d4635);part(8,2,3,f.x,12+i*10,f.y+f.halfD+2,0xcbba8b);}}
                }
            }
            for(const b of this.blocks)if(b.house&&b.meshes?.[0])this.mergeHouseParts(b.meshes[0],b.roof);
            this.buildElevatedModels();
            const trunks=new T.InstancedMesh(new T.CylinderGeometry(4,6,30,5),new T.MeshStandardMaterial({color:0x70513b}),this.trees.length);
            const crowns=new T.InstancedMesh(new T.ConeGeometry(26,65,7),new T.MeshStandardMaterial({color:0x315f40}),this.trees.length);
            this.trees.forEach((t,i)=>{dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.position.set(t.x,15,t.y);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);dummy.position.y=51;dummy.updateMatrix();crowns.setMatrixAt(i,dummy.matrix);});this.scene.add(trunks,crowns);
            for(const p of this.rocks||[]){const rock=new T.Mesh(new T.DodecahedronGeometry(p.r,0),new T.MeshStandardMaterial({color:p.region==='quarry'?0x9e7660:0x8a9285,roughness:1}));rock.position.set(p.x,p.r*.6,p.y);this.scene.add(rock);}
            const border=new T.Mesh(new T.RingGeometry(SIZE*.8,SIZE*1.5,4),new T.MeshStandardMaterial({color:0x427f9c,side:T.DoubleSide}));border.rotation.x=-Math.PI/2;border.rotation.z=Math.PI/4;border.position.set(SIZE/2,-3,SIZE/2);this.scene.add(border);
            this.lootMeshes=new Map();for(const l of this.loot)this.makeLootMesh(l);
            this.zoneMesh=new T.Mesh(new T.RingGeometry(.997,1,128),new T.MeshBasicMaterial({color:0xa4e8ff,transparent:true,opacity:.9,side:T.DoubleSide}));this.zoneMesh.rotation.x=-Math.PI/2;this.scene.add(this.zoneMesh);
            this.zoneWall=new T.Mesh(new T.CylinderGeometry(1,1,180,96,1,true),new T.MeshBasicMaterial({color:0x4187ff,transparent:true,opacity:.1,side:T.DoubleSide,depthWrite:false}));this.scene.add(this.zoneWall);
            this.playerRing=new T.Mesh(new T.RingGeometry(22,25,32),new T.MeshBasicMaterial({color:0xffe56d,side:T.DoubleSide}));this.playerRing.rotation.x=-Math.PI/2;this.scene.add(this.playerRing);
            this.aimLine=new T.Group();for(let i=0;i<8;i++){const m=this.box(8,1,2,0xf2f7dd);m.position.x=35+i*14;this.aimLine.add(m);}this.scene.add(this.aimLine);
            this.plane=new T.Group();const fuselage=this.box(145,30,35,0xe4ecf2),wing=this.box(45,6,155,0x9baec6),tail=this.box(28,4,63,0xb0c8df);tail.position.x=-60;this.plane.add(fuselage,wing,tail);const fin=this.box(25,37,5,0x7290b5);fin.position.set(-57,25,0);this.plane.add(fin);this.scene.add(this.plane);
            const dynamic=new Set([this.firstCamera,this.zoneMesh,this.zoneWall,this.playerRing,this.aimLine,this.plane,...this.lootMeshes.values(),...this.blocks.filter(b=>b.house).flatMap(b=>b.meshes||[])]);
            // 道路、农田和石头按地块合批，转身不会突然提交几百次独立绘制。
            const tiles=new Map();for(const object of [...this.scene.children])if(!dynamic.has(object)&&object.isMesh&&!object.isInstancedMesh&&object.material?.isMeshStandardMaterial&&!object.material.transparent&&object.geometry.attributes.position.count<4000){const key=Math.floor(object.position.x/1000)+','+Math.floor(object.position.z/1000);if(!tiles.has(key)){const tile=new T.Group();tiles.set(key,tile);this.scene.add(tile);}tiles.get(key).add(object);}
            for(const tile of tiles.values())this.mergeOpaqueParts(tile);
            for(const object of this.scene.children)if(!dynamic.has(object))object.userData.brStatic=true;
        }
        buildLandscape(){
            const T=this.THREE,roadMarks=[];
            for(const r of this.regions||[]){
                if(r.kind==='farm'){
                    for(const {x,y} of this.fields||[]){const soil=this.box(340,1,480,0x876747);soil.position.set(x,.6,y);this.scene.add(soil);for(let row=0;row<12;row++){const crop=this.box(320,3,13,row%2?0xceb759:0xa7a158);crop.position.set(x,2,y-220+row*39);this.scene.add(crop);}}
                }
                if(r.kind==='quarry'){
                    // 阶梯状采石纹理贴地显示，不生成不能行走的假山壁。
                    for(let i=0;i<5;i++){const ring=new T.Mesh(new T.RingGeometry(420+i*60,445+i*60,40),new T.MeshStandardMaterial({color:i%2?0xc7b29a:0x8e8174}));ring.rotation.x=-Math.PI/2;ring.scale.set(1,.65,1);ring.position.set(r.x,.6,r.y);this.scene.add(ring);}
                }
                if(r.kind==='forest')for(let i=0;i<18;i++){const clearing=new T.Mesh(new T.CircleGeometry(random(70,150),16),new T.MeshStandardMaterial({color:0x456544,roughness:1}));clearing.rotation.x=-Math.PI/2;clearing.position.set(r.x+random(-1000,1000),.5,r.y+random(-1000,1000));this.scene.add(clearing);}
            }
            for(const road of this.roads||[])for(let i=1;i<road.points.length;i++){
                const a=road.points[i-1],b=road.points[i],middle={x:(a.x+b.x)/2,y:(a.y+b.y)/2},bridge=this.inWater(middle),strip=this.box(distance(a,b)+road.width,1.2,road.width,bridge?0x9c7c55:0xb2aa96);strip.position.set(middle.x,1.5,middle.y);strip.rotation.y=-Math.atan2(b.y-a.y,b.x-a.x);this.scene.add(strip);
                for(let n=1;n<distance(a,b)/95;n++){const t=n*95/distance(a,b);roadMarks.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:strip.rotation.y});}
            }
            if(roadMarks.length){const marks=new T.InstancedMesh(new T.BoxGeometry(22,.4,2.5),new T.MeshStandardMaterial({color:0xd9d4ba}),roadMarks.length),dummy=new T.Object3D();roadMarks.forEach((p,i)=>{dummy.position.set(p.x,2.3,p.y);dummy.rotation.y=p.angle;dummy.updateMatrix();marks.setMatrixAt(i,dummy.matrix);});this.scene.add(marks);}
        }
        buildElevatedModels(){
            const T=this.THREE;
            for(const b of this.blocks)if(b.stairs?.length){
                const g=new T.Group(),part=(w,h,d,x,y,z,c)=>{const m=this.box(w,h,d,c);m.position.set(x,y,z);g.add(m);return m;};
                for(const r of b.stairs){const length=Math.hypot(r.x2-r.x1,r.y2-r.y1),count=Math.ceil((r.z2-r.z1)/4.5),angle=-Math.atan2(r.y2-r.y1,r.x2-r.x1);
                    for(let i=0;i<count;i++){const t=(i+.5)/count,h=r.z1+(r.z2-r.z1)*(i+1)/count;const step=part(length/count+1,5,r.width,r.x1+(r.x2-r.x1)*t,h-2.5,r.y1+(r.y2-r.y1)*t,i%2?0x7b8a8a:0x9ea8a2);step.rotation.y=angle;}
                    // 低矮导向边条，不封死通往平台的出口。
                    for(const side of [-1,1]){const dx=(r.x2-r.x1)/length,dy=(r.y2-r.y1)/length,bar=part(Math.hypot(length,r.z2-r.z1),4,4,(r.x1+r.x2)/2-dy*(r.width/2+2)*side,(r.z1+r.z2)/2+6,(r.y1+r.y2)/2+dx*(r.width/2+2)*side,0xe1bd6c);bar.rotation.set(0,angle,Math.atan2(r.z2-r.z1,length));}
                }
                for(const d of b.decks||[])part(d.halfW*2,6,d.halfD*2,d.x,d.height-3,d.y,b.tower?0x668597:0x9ca38b);
                if(b.tower){part(64,b.height,64,b.x,b.height/2,b.y,0x526a7c);for(const side of [-1,1])for(const z of [-1,1])part(10,b.height,10,b.x+side*205,b.height/2,b.y+z*205,0x526a7c);for(let h=70;h<b.height;h+=140){part(410,9,10,b.x,h,b.y-205,0x76919d);part(410,9,10,b.x,h,b.y+205,0x76919d);}part(11,76,11,b.x-80,b.height+38,b.y-80,0xf2c167);part(58,36,4,b.x-51,b.height+60,b.y-80,0x3da4c6);}
                else{const r=b.stairs[0];part(6,38,6,r.x1-r.width/2,19,r.y1,0xdab764);part(28,18,4,r.x1-r.width/2,34,r.y1,0x3f7d96);}
                this.mergeOpaqueParts(g);this.scene.add(g);(b.meshes||=[]).push(g);
            }
        }
        mergeHouseParts(group,roof){
            this.mergeOpaqueParts(group,new Set([roof]));
        }
        mergeOpaqueParts(group,excluded=new Set()){
            // 颜色写入顶点而不是拆成一堆材质；保留门轴、屋顶和开盖等独立动画节点。
            const batches=new Map();
            for(const mesh of group.children){const m=mesh.material;if(!mesh.isMesh||excluded.has(mesh)||!m?.isMeshStandardMaterial||m.transparent||m.map||m.emissive?.getHex())continue;const key=[m.roughness,m.metalness,m.side,m.flatShading].join(':');if(!batches.has(key))batches.set(key,[]);batches.get(key).push(mesh);}
            const oldGeometries=new Set(),oldMaterials=new Set();
            for(const parts of batches.values())if(parts.length>1){
                const position=[],normal=[],colors=[],material=parts[0].material.clone();material.color.setHex(0xffffff);material.vertexColors=true;
                for(const mesh of parts){mesh.updateMatrix();const geometry=(mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone()).applyMatrix4(mesh.matrix),color=mesh.material.color,vc=geometry.attributes.color;position.push(...geometry.attributes.position.array);normal.push(...geometry.attributes.normal.array);for(let i=0;i<geometry.attributes.position.count;i++)colors.push(color.r*(vc?vc.getX(i):1),color.g*(vc?vc.getY(i):1),color.b*(vc?vc.getZ(i):1));geometry.dispose();group.remove(mesh);oldGeometries.add(mesh.geometry);oldMaterials.add(mesh.material);}
                const geometry=new this.THREE.BufferGeometry();geometry.setAttribute('position',new this.THREE.Float32BufferAttribute(position,3));geometry.setAttribute('normal',new this.THREE.Float32BufferAttribute(normal,3));geometry.setAttribute('color',new this.THREE.Float32BufferAttribute(colors,3));geometry.computeBoundingSphere();const merged=new this.THREE.Mesh(geometry,material);merged.matrixAutoUpdate=false;group.add(merged);
            }
            group.traverse(o=>{oldGeometries.delete(o.geometry);oldMaterials.delete(o.material);});for(const geometry of oldGeometries)geometry.dispose();for(const material of oldMaterials)material.dispose();
        }
        weaponModel(key){
            const w=GUNS[key],T=this.THREE,g=new T.Group(),kind=w.kind,compact=kind==='smg'||kind==='pistol',long=kind==='sniper'||kind==='dmr',metal=kind==='sniper'?0x3b5361:0x414b50,wood=['akm','sks','sniper'].includes(key)?0x8a6242:kind==='rifle'?0x9b987a:0x53616a;
            const add=(x,y,z,px,py,pz,c)=>{const m=this.box(x,y,z,c);m.position.set(px,py,pz);g.add(m);return m;};
            add(compact?18:28,6,7,0,2,0,metal);add(long?31:compact?10:22,2.5,2.5,long?27:compact?13:22,3,0,0x26343b);
            if(kind!=='pistol')add(long?16:compact?8:12,7,5,-(compact?12:21),2,0,wood);
            add(5,11,5,-4,-5,0,wood);
            if(key==='dp28'){const drum=new T.Mesh(new T.CylinderGeometry(12,12,4,16),new T.MeshStandardMaterial({color:0x535d40}));drum.position.set(0,7,0);g.add(drum);}
            else if(key==='m249')add(13,12,10,0,-7,0,0x7b8059);
            else if(kind!=='shotgun'&&kind!=='sniper')add(key==='vector'?8:5,kind==='smg'?15:12,4,key==='vector'?-1:5,-6,0,metal).rotation.z=key==='akm'?-.25:.05;
            if(w.scope>=3){const scope=new T.Mesh(new T.CylinderGeometry(3,3,17,10),new T.MeshStandardMaterial({color:0x263640}));scope.rotation.z=Math.PI/2;scope.position.set(1,10,0);g.add(scope);add(8,3,4,0,6,0,0x5b6670);}
            else if(w.scope)add(6,6,5,1,7,0,0x293f49);
            if(kind==='lmg')for(const sign of [-1,1])add(2,13,2,17,-4,sign*5,0x343d36).rotation.x=sign*.25;
            this.mergeOpaqueParts(g);
            return g;
        }
        makeLootMesh(l){
            const T=this.THREE,g=new T.Group();
            if(GUNS[l.key])g.add(this.weaponModel(l.key));
            else if(l.key==='deathCrate'){
                const floor=this.box(29,2,23,0x3c4937);floor.position.y=-7.5;g.add(floor);
                for(const x of [-13.5,13.5]){const wall=this.box(2,17,23,0x55644a);wall.position.x=x;g.add(wall);}
                for(const z of [-10.5,10.5]){const wall=this.box(25,17,2,0x55644a);wall.position.z=z;g.add(wall);}
                const lining=this.box(25,1,19,0x202d26);lining.position.y=-6;g.add(lining);
                const hinge=new T.Group();hinge.position.set(0,8.5,-12);g.add(hinge);
                const lid=this.box(31,4,25,l.airdrop?0xdd3948:0x758365);lid.position.set(0,1.5,12);hinge.add(lid);g.userData.crateLid=hinge;if(l.airdrop){const band=this.box(32,8,26,0x267aba);band.position.y=-4;g.add(band);g.scale.setScalar(1.5);}
                for(const x of [-9,9]){
                    for(const z of [-12,12]){const strap=this.box(3,17,1,0x3b4637);strap.position.set(x,0,z);g.add(strap);}
                    const lidStrap=this.box(3,4.5,26,0x3b4637);lidStrap.position.set(x,1.5,12);hinge.add(lidStrap);
                }
                const pulse=new T.Mesh(new T.RingGeometry(11,14,32),new T.MeshBasicMaterial({color:0xffe1a1,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));pulse.rotation.x=-Math.PI/2;pulse.position.y=10;g.add(pulse);g.userData.cratePulse=pulse;
                const buckle=this.box(8,5,3,0xcdb980);buckle.position.set(0,2,13);g.add(buckle);
                const glow=new T.Mesh(new T.CylinderGeometry(7,14,38,12,1,true),new T.MeshBasicMaterial({color:0x8adfa2,transparent:true,opacity:.17,side:T.DoubleSide,depthWrite:false}));glow.position.y=28;g.add(glow);g.userData.crateGlow=glow;
            }else if(l.key==='grenade'||l.key==='smoke'){const body=new T.Mesh(l.key==='grenade'?new T.SphereGeometry(7,10,8):new T.CylinderGeometry(5,5,16,10),new T.MeshStandardMaterial({color:l.key==='grenade'?0x5f713f:0xc5d0d7}));g.add(body);const pin=this.box(8,3,3,0x4c5052);pin.position.y=9;g.add(pin);}
            else if(l.key==='knife'){const blade=this.box(21,2,4,0xdde8ef),handle=this.box(8,4,5,0x5e5447);handle.position.x=-13;g.add(blade,handle);}
            else{const box=this.box(14,10,14,l.key==='med'?0xf1f4ed:l.key==='armor'?0x5487b6:l.key==='magnum'?0x91a3bc:0xd6b46c);g.add(box);if(l.key==='med'){const cross=this.box(10,2,3,0xe95656),cross2=this.box(3,2,10,0xe95656);cross.position.y=cross2.position.y=6;g.add(cross,cross2);}}
            this.mergeOpaqueParts(g);if(l.key==='deathCrate')this.mergeOpaqueParts(g.userData.crateLid);
            g.position.set(l.x,(l.height||0)+9,l.y);this.scene.add(g);this.lootMeshes.set(l,g);if(l.key==='deathCrate')this.updateCrateVisual(l,g);
        }
        bind() {
            this.on(this.root,'wheel',e=>this.onWeaponWheel(e),{passive:false});
            this.on(window,'resize',()=>this.resize());
            this.on(window,'keydown',e=>{if(!this.root.isConnected||this.host.settingsOpen())return;if(['INPUT','TEXTAREA'].includes(e.target.tagName))return;this.input.keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Digit1','Digit2','Digit3'].includes(e.code))e.preventDefault();if(e.repeat)return;const actions={KeyV:'view',Digit1:'gun',Numpad1:'gun',Digit2:'knife',Numpad2:'knife',Digit3:'throwable',Numpad3:'throwable',KeyC:'slide',KeyZ:'crouch',KeyH:'heavy',KeyR:'reload',KeyF:'pickup',KeyB:'bag',Escape:'pause',Space:'jump'};if(actions[e.code])this.action(actions[e.code]);});
            this.on(window,'keyup',e=>{this.input.keys[e.code]=false;});
            this.on(window,'blur',()=>this.pause());
            this.on(document,'visibilitychange',()=>{if(document.hidden)this.pause();});
            this.on(window,'devour:app-state',e=>{if(!e.detail.isActive)this.pause();});
            this.on(this.canvas,'pointermove',e=>{if(e.pointerType!=='mouse')return;if(this.firstPerson){if(document.pointerLockElement!==this.canvas&&e.buttons===1)this.look(e.movementX,e.movementY);}else this.aimAt(e.clientX,e.clientY);});
            this.on(document,'mousemove',e=>{if(this.firstPerson&&document.pointerLockElement===this.canvas&&!this.paused)this.look(e.movementX,e.movementY);});
            this.on(document,'pointerlockchange',()=>{if(document.pointerLockElement===this.canvas){if(this.paused||!this.firstPerson)document.exitPointerLock?.();return;}if(this.firstPerson&&!this.paused&&this.phase==='battle')this.pause();});
            this.on(this.root,'pointerdown',e=>{this.lastPointerType=e.pointerType;},{capture:true});
            this.on(this.canvas,'contextmenu',e=>e.preventDefault());
            this.on(this.canvas,'pointerdown',e=>{if(e.pointerType==='mouse'){if(e.button===2){e.preventDefault();this.action('scope');return;}if(e.button!==0)return;if(this.firstPerson){try{this.canvas.requestPointerLock?.()?.catch?.(()=>this.message('可按住鼠标左键拖动转向。'));}catch(_){}}else this.aimAt(e.clientX,e.clientY);this.input.fire=true;if(!this.firstPerson)this.canvas.setPointerCapture(e.pointerId);}});
            this.on(this.canvas,'pointerup',e=>{if(e.button===0)this.input.fire=false;});this.on(window,'pointerup',e=>{if(e.button===0)this.input.fire=false;});this.on(this.canvas,'pointercancel',()=>this.input.fire=false);
            this.on(this.root,'pointerdown',e=>{const b=e.target.closest('[data-action]');if(b&&!b.disabled&&['heavy','scope'].includes(b.dataset.action)){e.preventDefault();this.action(b.dataset.action);}});
            this.on(this.root,'click',e=>{const b=e.target.closest('[data-action]');if(b&&(!['heavy','scope'].includes(b.dataset.action)||e.detail===0))this.action(b.dataset.action);});
            const fire=this.root.querySelector('[data-action="fire"]');
            let fireTouchOrigin=null;
            this.on(fire,'pointerdown',e=>{e.preventDefault();this.input.fire=true;fireTouchOrigin=e.pointerType==='touch'?{x:e.clientX,y:e.clientY}:null;fire.setPointerCapture(e.pointerId);});
            this.on(fire,'pointermove',e=>{if(!fireTouchOrigin||!fire.hasPointerCapture(e.pointerId)||!this.player)return;const x=e.clientX-fireTouchOrigin.x,y=e.clientY-fireTouchOrigin.y;if(this.firstPerson){this.look(x,y);fireTouchOrigin={x:e.clientX,y:e.clientY};}else if(Math.hypot(x,y)>8)this.player.angle=Math.atan2(y/.85,x);});
            for(const event of ['pointerup','pointercancel','lostpointercapture'])this.on(fire,event,()=>this.input.fire=false);
            this.pad(this.root.querySelector('.br-stick'),false);this.pad(this.root.querySelector('.br-aim'),true);
        }
        aimAt(clientX,clientY){
            if(this.firstPerson)return;
            if(!this.player||!this.threeCamera)return;
            const T=this.THREE,r=this.canvas.getBoundingClientRect(),sx=clientX-r.left,sy=clientY-r.top;this.aimCursor={x:sx,y:sy};
            const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(sx/r.width*2-1,-sy/r.height*2+1),this.threeCamera);
            this.player.aimPitch=0;const point=new T.Vector3(),groundAim=this.player.vehicle?.kind==='heli'?8:(this.player.altitude||0)+17;if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-groundAim),point)){
                // 鼠标指在动物躯干上时按模型中心瞄准，匹配17高度的子弹轨迹。
                let closest=30,targetHeight=groundAim;for(const a of this.actors){if(a.player||a.hp<=0||a.air!=='ground')continue;const base=(a.altitude||0)+(a.jumpHeight||0),s=new T.Vector3(a.x,base+20,a.y).project(this.threeCamera);const d=Math.hypot((s.x*.5+.5)*r.width-sx,(-s.y*.5+.5)*r.height-sy);const head=new T.Vector3(a.x,base+34,a.y).project(this.threeCamera),hd=Math.hypot((head.x*.5+.5)*r.width-sx,(-head.y*.5+.5)*r.height-sy);if(Math.min(d,hd)<closest){closest=Math.min(d,hd);targetHeight=base+(hd<10&&hd<d?34:17);point.set(a.x,targetHeight,a.y);}}
                this.player.angle=Math.atan2(point.z-this.player.y,point.x-this.player.x);this.player.aimPitch=Math.atan2(targetHeight-this.eyeHeight(this.player),Math.hypot(point.z-this.player.y,point.x-this.player.x));
            }
        }
        look(dx,dy){if(!this.player||this.paused||this.host.settingsOpen())return;const sensitivity=this.player.scoped?.45:1;this.player.angle+=dx*.004*sensitivity;this.player.pitch=clamp((this.player.pitch||0)-dy*.003*sensitivity,-1.45,1.35);}
        movement(x,y){if(!this.firstPerson||!this.player)return {x,y};const a=this.player.angle;return {x:-Math.sin(a)*x-Math.cos(a)*y,y:Math.cos(a)*x-Math.sin(a)*y};}
        pad(pad,aim) {
            let pointer=null;const reset=()=>{pointer=null;pad.querySelector('i').style.transform='';if(!aim)this.input.x=this.input.y=0;else this.lookInput={x:0,y:0};};
            const move=e=>{const r=pad.getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const n=Math.hypot(x,y),m=r.width*.31;if(n>m){x*=m/n;y*=m/n;}pad.querySelector('i').style.transform=`translate(${x}px,${y}px)`;if(aim){if(this.firstPerson)this.lookInput={x:x/m,y:y/m};else if(n>5&&this.player)this.player.angle=Math.atan2(y,x);}else{this.input.x=x/m;this.input.y=y/m;}};
            this.on(pad,'pointerdown',e=>{if(pointer!==null)return;e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);move(e);});this.on(pad,'pointermove',e=>{if(pointer===e.pointerId)move(e);});for(const name of ['pointerup','pointercancel','lostpointercapture'])this.on(pad,name,e=>{if(pointer===e.pointerId)reset();});
        }
        action(key) {
            this.lastHudAt=-Infinity;
            if(key==='view'){this.firstPerson=!this.firstPerson;if(this.player)this.player.scoped=false;localStorage.setItem('royaleView',this.firstPerson?'first':'overhead');if(!this.firstPerson&&document.pointerLockElement===this.canvas)document.exitPointerLock?.();this.aimCursor=null;this.lookInput={x:0,y:0};this.message(this.firstPerson?'第一人称：电脑点击画面后移动鼠标转向，手机拖动右侧瞄准区。':'已切回俯视视角。');return;}
            if(key==='replayTutorial'){this.completeTutorial(true);return;}
            if(key==='tutorialDone'||key==='tutorialSkip'){this.completeTutorial();return;}
            if(key==='exit'){if(this.phase!=='ended'&&this.phase!=='select'&&!confirm('结束本局试验并返回大厅？'))return;this.destroy();return;}
            if(key==='settings'){this.graphicsSettings();return;}
            if(key==='soundSettings'){this.host.settings();return;}
            if(key.startsWith('quality:')){this.setQuality(key.slice(8));this.graphicsSettings();return;}
            if(key==='toggleFps'){this.showFps=!this.showFps;localStorage.setItem('royaleShowFps',this.showFps?'1':'0');this.graphicsSettings();return;}
            if(key==='resume'){if(this.phase==='select'){this.select();return;}if(this.phase==='ended'){this.dialog.innerHTML=this.settingsReturnMarkup||this.dialog.innerHTML;this.dialog.hidden=false;return;}this.activeCrate=null;this.dialog.classList.remove('br-looting');this.dialog.hidden=true;this.paused=false;this.last=null;this.input.fire=false;this.restoreMouseLook();return;}
            if(key==='pause'){this.pause();return;}
            if(!this.player||this.phase==='ended')return;
            if(key==='bag'){if(this.tutorial)this.tutorial.bagSeen=true;this.bag();return;}
            if(this.paused)return;
            const p=this.player;if(key==='hop')key='jump';if(key==='jump'&&this.phase==='plane')this.jump(p);
            if(this.phase!=='battle')return;
            if(p.vehicle){
                if(key==='pickup'){this.useVehicle(p);return;}
                if(p.vehicle.kind!=='heli'){if(key==='jump')p.vehicle.speed*=.4;if(key==='reload'&&p.vehicle.kind==='car')this.refillTurret(p);return;}
                if(key==='jump'&&!this.input.keys.Space)p.vehicle.lift=p.vehicle.lift===1?0:1;
                if(key==='crouch'&&!this.input.keys.KeyZ)p.vehicle.lift=p.vehicle.lift===-1?0:-1;
                if(key!=='gun'&&key!=='reload')return;
            }
            if(p.swimming){
                if(key==='crouch'){this.setDiving(p,!p.diving);return;}
                if(key==='jump'){this.setDiving(p,false);return;}
                if(['slide','scope','reload','heavy'].includes(key))return;
            }
            if(key==='jump'){if(p.hp>0&&!(p.jumpHeight>0)&&!p.slideLeft){p.crouched=false;p.jumpVelocity=260;p.jumpHeight=.01;}return;}
            if(key==='crouch'){if(!(p.jumpHeight>0)&&!p.slideLeft)p.crouched=!p.crouched;return;}
            if(key==='slide'){if(p.slideCooldown>0||p.jumpHeight>0||p.hp<=0)return;const k=this.input.keys,dir=this.movement(this.input.x+(k.KeyD?1:0)-(k.KeyA?1:0),this.input.y+(k.KeyS?1:0)-(k.KeyW?1:0)),n=Math.hypot(dir.x,dir.y);if(n<.1){this.message('先移动，再按 C 滑铲。');return;}p.crouched=false;p.scoped=false;p.slideLeft=.65;p.slideCooldown=2.2;p.slideDirection={x:dir.x/n,y:dir.y/n};return;}
            if(key==='scope'){this.toggleScope(p);return;}
            if(['knife','gun','throwable'].includes(key)){p.scoped=false;p.equipLeft=key==='throwable'?0:.42;p.swing=null;}
            if(key==='knife'){p.mode=p.knife?'knife':'fist';p.reload=0;}if(key==='gun'){if(p.guns.length){p.slot=(p.mode==='gun'?p.slot+1:p.slot)%p.guns.length;p.mode='gun';p.reload=0;}else this.message('还没有枪，先拾取地面物资。');}
            if(key==='throwable'){const kinds=['grenade','smoke'].filter(k=>p[k]>0);if(!kinds.length){this.message('没有投掷物，去房屋寻找手榴弹或烟雾弹。');return;}const i=kinds.indexOf(p.throwKind);p.throwKind=kinds[(p.mode==='throwable'?i+1:Math.max(0,i))%kinds.length];p.mode='throwable';p.reload=0;this.message(`已装备${this.label(p.throwKind)}，按攻击投出；再按 3 切换类型。`);}
            if(key==='reload')this.reload(p);if(key==='pickup')this.pickup(p);if(key==='heavy'&&p.mode==='knife')this.attack(p,true);
        }
        canCycleWeapon(){
            const p=this.player;
            return !!p&&p.hp>0&&p.air==='ground'&&this.phase==='battle'&&!this.paused&&this.dialog?.hidden!==false&&!this.host.settingsOpen()&&(!p.vehicle||p.vehicle.kind==='heli');
        }
        cycleWeapon(direction){
            if(!this.canCycleWeapon())return false;
            const p=this.player,options=p.guns.map((_,slot)=>({mode:'gun',slot}));
            if(!p.vehicle)options.push({mode:p.knife?'knife':'fist',slot:p.slot});
            if(options.length<2)return false;
            const current=options.findIndex(o=>o.mode===p.mode&&(o.mode!=='gun'||o.slot===p.slot));
            const next=current<0?(direction>0?0:options.length-1):(current+(direction>0?1:-1)+options.length)%options.length;
            Object.assign(p,options[next],{scoped:false,reload:0,equipLeft:.42,swing:null});
            this.lastHudAt=-Infinity;
            return true;
        }
        onWeaponWheel(e){
            if(e.ctrlKey||e.metaKey||!e.deltaY||Math.abs(e.deltaX||0)>Math.abs(e.deltaY)||!this.canCycleWeapon())return;
            e.preventDefault();
            const now=performance.now(),direction=Math.sign(e.deltaY);
            if(now-(this.wheelChangedAt??-Infinity)<90)return;
            if(this.wheelDirection!==direction)this.wheelDelta=0;
            this.wheelDirection=direction;
            this.wheelDelta=(this.wheelDelta||0)+Math.abs(e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?600:1);
            if(this.wheelDelta<35)return;
            this.wheelDelta=0;
            if(this.cycleWeapon(direction))this.wheelChangedAt=now;
        }
        restoreMouseLook(){
            if(!this.firstPerson||this.paused||!this.player||this.player.hp<=0||['select','ended'].includes(this.phase)||this.host.settingsOpen())return;
            if(this.lastPointerType==='touch'||this.lastPointerType==='pen'||typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches)return;
            if(document.pointerLockElement===this.canvas)return;
            // 必须在关闭按钮的点击回调内请求，才能保留浏览器要求的用户操作授权。
            const fallback=()=>{if(!this.paused&&this.dialog.hidden)this.message('点击游戏画面即可隐藏鼠标并继续转向。');};
            try{if(!this.canvas.requestPointerLock){fallback();return;}this.canvas.requestPointerLock()?.catch?.(fallback);}catch(_){fallback();}
        }
        message(text,seconds=3) {this.tip.textContent=text;this.tipUntil=performance.now()+seconds*1000;}
        setQuality(key){if(!QUALITY[key])return;this.quality=key;localStorage.setItem('royaleQuality',key);this.renderScale=Math.min(devicePixelRatio,QUALITY[key].start);this.frameCosts=[];this.scaleRecovery=0;this.lastHudAt=-Infinity;this.resize();}
        graphicsSettings(){
            if(!this.dialog.querySelector('.br-graphics-card'))this.settingsReturnMarkup=this.dialog.innerHTML;
            this.pause();this.dialog.hidden=false;
            this.dialog.innerHTML=`<div class="br-card br-graphics-card"><h2>⚙ 画面与声音</h2><p>频繁转向不顺畅时，先选“流畅”。画质只影响画面，不改变人数、伤害或地图。</p><div class="br-quality-options">${Object.entries(QUALITY).map(([key,q])=>`<button data-action="quality:${key}" aria-pressed="${this.quality===key}">${this.quality===key?'✓ ':''}${q.label}</button>`).join('')}</div><p>自动：根据帧耗时调节画面；流畅：降低像素负担；高清：优先画面清晰。</p><p><button data-action="toggleFps">${this.showFps?'✓ ':''}显示帧率</button> <button data-action="soundSettings">声音设置</button></p><p class="br-build-info">和平试验版 ${BUILD} · 当前渲染 ${Math.round((this.renderScale||1)*100)}%</p><button data-action="resume">返回游戏</button></div>`;
        }
        pause() {this.dialog.classList?.remove('br-looting');this.lookInput={x:0,y:0};if(document.pointerLockElement===this.canvas)document.exitPointerLock?.();this.input.fire=false;if(this.player)this.player.scoped=false;this.input.x=this.input.y=0;this.input.keys={};if(['select','ended'].includes(this.phase))return;this.paused=true;this.dialog.hidden=false;this.dialog.innerHTML='<div class="br-card"><h2>游戏已暂停</h2><p>试验模式不影响排位和进化存档。</p><button data-action="resume">继续游戏</button> <button data-action="replayTutorial">重看本模式教程</button> <button data-action="exit">返回大厅</button></div>';}
        bag() {this.pause();const p=this.player;this.dialog.innerHTML=`<div class="br-card"><h2>🎒 背包</h2><p>武器 ${p.guns.length}/2 · 刀：${p.knife?'已拥有':'未拾取'}</p>${p.guns.map((g,i)=>`<button data-slot="${i}">${p.slot===i&&p.mode==='gun'?'✓ ':''}${GUNS[g.key].name} · ${g.loaded}/${GUNS[g.key].clip}</button>`).join('')}<p>轻型弹 ${p.ammo.light} · 步枪弹 ${p.ammo.heavy} · 霰弹 ${p.ammo.shell} · 马格南弹 ${p.ammo.magnum||0}</p><p>手榴弹 ${p.grenade} · 烟雾弹 ${p.smoke}（按 3 装备，攻击投出）</p><p>生命 ${Math.ceil(p.hp)}/${MAX_HP} · 护甲 ${Math.ceil(p.armor)}/50 · 医疗包 ${p.meds}</p><button data-heal ${p.meds<1||p.hp>=MAX_HP?'disabled':''}>使用医疗包（回复 80）</button><p>靠近物资后按拾取；第三把枪会替换当前枪并把旧枪留在地面。</p><button data-action="resume">关闭背包</button></div>`;this.dialog.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{p.slot=+b.dataset.slot;p.mode='gun';p.equipLeft=.42;p.reload=0;this.bag();});this.dialog.querySelector('[data-heal]').onclick=()=>{if(p.meds>0&&p.hp<MAX_HP){p.meds--;p.hp=Math.min(MAX_HP,p.hp+80);this.host.sound('item');this.bag();}};}
        toggleScope(a){const gun=a.mode==='gun'&&a.guns[a.slot],weapon=gun&&GUNS[gun.key];if(!weapon?.scope||a.air!=='ground'){a.scoped=false;if(a.player)this.message('手枪、霰弹枪和近战不使用瞄准镜。');return false;}a.scoped=!a.scoped;if(a.player)this.message(a.scoped?`已开${weapon.scope>=2?weapon.scope+'倍':'红点'}镜，右键或“收镜”退出。`:'已收起瞄准镜。');return true;}
        settleLoot(l,a){const surface=this.supportsAt(l.x,l.y).filter(s=>s.height<=(a.altitude||0)+20).sort((a,b)=>b.height-a.height)[0];l.height=surface?.height||0;l.surface=surface?.structure||null;if(l.height>=40)l.house=null;return l;}
        dropGun(a,gun){const l=this.settleLoot({x:a.x+random(-14,14),y:a.y+random(-14,14),key:gun.key,weapon:{key:gun.key,loaded:gun.loaded},starterAmmo:0,house:a.inside},a);this.loot.push(l);return l;}
        packDeathLoot(a){
            if(a.deathCrate)return a.deathCrate;
            const active=a.mode==='gun'?a.guns[a.slot]:null,contents=[...a.guns].sort((x,y)=>(y===active?1:0)-(x===active?1:0)).map(g=>({key:g.key,weapon:{key:g.key,loaded:g.loaded},starterAmmo:0,equipped:g===active}));
            for(const [key,amount]of Object.entries(a.ammo))if(amount>0)contents.push({key,amount});
            for(const [field,key]of [['meds','med'],['grenade','grenade'],['smoke','smoke']])if(a[field]>0)contents.push({key,amount:a[field]});
            if(a.knife)contents.push({key:'knife'});if(a.armor>0)contents.push({key:'armor',armor:a.armor});
            const name=a.player?'玩家':this.host.heroes?.().find(h=>h.key===a.type)?.name||'对手';
            const crate=this.settleLoot({key:'deathCrate',x:a.x,y:a.y,house:a.inside,contents,ownerName:name,opened:false,openedAt:null},a);
            this.loot.push(crate);a.deathCrate=crate;a.guns=[];a.ammo={light:0,heavy:0,shell:0,magnum:0};a.meds=0;a.grenade=0;a.smoke=0;a.knife=false;a.armor=0;
            return crate;
        }
        wantsLoot(a,l){
            if(l.key==='deathCrate')return l.contents.some(item=>this.wantsLoot(a,item));
            if(GUNS[l.key])return !a.guns.length||((this.time-(a.lastShotAt??-100)>3)&&!a.guns[a.slot].loaded&&!a.ammo[GUNS[a.guns[a.slot].key].ammo]&&(l.weapon?.loaded??GUNS[l.key].clip)>0);
            if(!a.guns.length)return l.key==='knife'&&!a.knife;
            const gun=a.guns[a.slot];return l.key===GUNS[gun.key].ammo||l.key==='knife'&&!a.knife||l.key==='grenade'||l.key==='smoke'||l.key==='med'&&a.meds<2||l.key==='armor'&&(l.armor??50)>a.armor;
        }
        lootText(l){
            if(l.airdrop)return l.contents.length?'搜取空投':'空投已取空';
            if(GUNS[l.key])return GUNS[l.key].name+(l.equipped?' · 生前手持':'');
            if(l.key==='deathCrate')return l.contents.length?(l.opened?'查看战利品包':'打开战利品包'):'空战利品包';
            if(AMMO_NAMES[l.key])return AMMO_NAMES[l.key]+' ×'+(l.amount??(l.key==='shell'?12:40));
            return this.label(l.key)+(l.key==='armor'?` · 剩余 ${Math.ceil(l.armor??50)}/50`:l.amount>1?' ×'+l.amount:'');
        }
        takeLootItem(a,l,crate=null){
            if(Math.abs((a.altitude||0)-((crate||l).height||0))>=22)return false;
            if(!a.player&&(a.hp<=0||a.air!=='ground'||distance(a,crate||l)>45||(a.inside||null)!==((crate||l).house||null)||!this.lineClear(a,crate||l,false)||(!crate&&!this.loot.includes(l))))return false;
            const key=l.key;if(GUNS[key]){
                const fresh=!l.weapon,gun=l.weapon?{key,loaded:clamp(l.weapon.loaded||0,0,GUNS[key].clip)}:{key,loaded:GUNS[key].clip};
                gun.pickedUp=true;gun.acquiredAt=this.time;(a.pickupHistory||=[]).push({key,at:this.time,x:a.x,y:a.y});
                if(a.guns.length<2){a.guns.push(gun);a.slot=a.guns.length-1;}else{
                    const old=a.guns[a.slot];if(crate)crate.contents.push({key:old.key,weapon:{key:old.key,loaded:old.loaded},starterAmmo:0});else this.dropGun(a,old);a.guns[a.slot]=gun;
                }
                if(fresh)a.ammo[GUNS[key].ammo]=(a.ammo[GUNS[key].ammo]||0)+(l.starterAmmo??GUNS[key].clip);
                a.mode='gun';a.scoped=false;a.reload=0;
            }else if(key==='grenade'||key==='smoke')a[key]+=l.amount||1;
            else if(key==='knife'){if(a.knife)return false;a.knife=true;}
            else if(key==='med')a.meds+=l.amount||1;
            else if(key==='armor'){if(a.armor>=(l.armor??50))return false;a.armor=l.armor??50;}
            else if(AMMO_NAMES[key])a.ammo[key]=(a.ammo[key]||0)+(l.amount??(key==='shell'?12:40));
            else return false;
            if(a.player){this.message(`拾取：${this.lootText(l)}${l.weapon?' · 保留剩余弹匣，不赠送弹药':''}`);this.host.sound('pickup');}return true;
        }
        pickup(a,preferred=null) {
            if(a.diving){if(a.player)this.message('先浮出水面再交互。');return;}
            const nearby=this.nearbyLoot(a),l=preferred?(nearby.includes(preferred)?preferred:null):nearby.find(l=>a.player||this.wantsLoot(a,l));
            if(!l){const door=this.nearbyDoor(a);if(door)this.toggleDoor(a,door);else if(a.player&&!this.useVehicle(a))this.message('附近没有物资、房门或载具。');return;}
            if(l.key==='deathCrate'){
                if(a.player)this.openCrate(l);else{const i=l.contents.findIndex(item=>this.wantsLoot(a,item));if(i>=0)this.takeCrateItem(a,l,i);}return;
            }
            if(this.takeLootItem(a,l))this.loot.splice(this.loot.indexOf(l),1);
        }
        aiPickup(a,loot,dt){
            if(!loot||Math.abs((a.altitude||0)-(loot.height||0))>=22||distance(a,loot)>=45||(loot.house||null)!==(a.inside||null)||!this.lineClear(a,loot,false)){a.pickupTarget=null;a.pickupLeft=0;return false;}
            if(a.pickupTarget!==loot){a.pickupTarget=loot;a.pickupLeft=.65;}
            a.moving=false;a.pickPose=.15;a.pickupLeft-=dt;
            if(a.pickupLeft<=0){this.pickup(a,loot);a.pickupTarget=null;a.equipLeft=.5;a.think=0;}
            return true;
        }
        takeCrateItem(a,crate,index){
            if(a.hp<=0||Math.abs((a.altitude||0)-(crate.height||0))>=22||!this.loot.includes(crate)||crate.key!=='deathCrate'||(crate.house||null)!==(a.inside||null)||distance(a,crate)>85||!Number.isInteger(index)||!crate.contents[index])return false;
            this.markCrateOpened(crate);const [item]=crate.contents.splice(index,1);if(!this.takeLootItem(a,item,crate)){crate.contents.splice(index,0,item);return false;}return true;
        }
        markCrateOpened(crate,playSound=false){
            if(crate.opened)return false;crate.opened=true;crate.openedAt=performance.now();
            if(playSound)this.host.sound('item');return true;
        }
        updateCrateVisual(crate,model,now=performance.now()){
            // 菜单暂停对局，但开盖用独立的视觉时钟；不阻塞立即显示/拾取物资。
            const progress=crate.opened?(crate.openedAt==null?1:clamp((now-crate.openedAt)/380,0,1)):0,eased=1-(1-progress)**3;
            if(model.userData.crateLid)model.userData.crateLid.rotation.x=-Math.PI*.62*eased;
            const pulse=model.userData.cratePulse;if(pulse){pulse.visible=crate.opened&&progress<1;pulse.scale.setScalar(.6+progress*1.8);pulse.material.opacity=Math.sin(progress*Math.PI)*.6;}
            if(model.userData.crateGlow)model.userData.crateGlow.visible=crate.contents.length>0;
        }
        openCrate(crate){
            const p=this.player;if(!this.loot.includes(crate)||p.hp<=0||Math.abs((p.altitude||0)-(crate.height||0))>=22||crate.key!=='deathCrate'||(crate.house||null)!==(p.inside||null)||distance(p,crate)>85)return;
            this.markCrateOpened(crate,true);this.pause();this.dialog.classList.add('br-looting');this.activeCrate=crate;this.renderCrate();
        }
        renderCrate(){
            const c=this.activeCrate,p=this.player;if(!c||!this.loot.includes(c))return;
            this.dialog.hidden=false;this.dialog.innerHTML=`<div class="br-card br-crate-card"><div class="br-crate-toolbar"><h2>🎒 ${c.airdrop?'空投补给':c.ownerName+'的战利品包'}</h2><button data-action="resume">关闭</button></div><p>选择要拾取的装备；枪械栏已满时，替换当前枪，旧枪放回这个包。剩余弹匣、备用弹药和护甲均保留实际数量。</p><div class="br-crate-grid">${c.contents.map((l,i)=>{
                const w=GUNS[l.key],unneeded=l.key==='knife'&&p.knife||l.key==='armor'&&p.armor>=(l.armor??50);
                return `<button data-crate-item="${i}" ${unneeded?'disabled':''}><strong>${w?'🔫':AMMO_NAMES[l.key]?'▦':l.key==='armor'?'🛡':'🎒'} ${this.lootText(l)}</strong><span>${w?`${GUN_KINDS[w.kind]} · 弹匣 ${l.weapon?.loaded??w.clip}/${w.clip}<br>伤害 ${w.damage}${w.pellets>1?' ×'+w.pellets:''} · ${(1/w.interval).toFixed(1)}发/秒 · ${w.scope?this.scopeName(w):'无瞄准镜'}`:unneeded?'已拥有或当前护甲更好':'点击拾取'}</span></button>`;
            }).join('')||'<p>这个包已经空了。</p>'}</div></div>`;
            this.dialog.querySelectorAll('[data-crate-item]').forEach(b=>b.onclick=()=>{this.takeCrateItem(p,c,Number(b.dataset.crateItem));this.renderCrate();});
        }
        scopeName(w){return w.scope>=2?w.scope+'倍镜':'红点镜';}
        label(key){return GUNS[key]?.name||AMMO_NAMES[key]||({deathCrate:'战利品包',grenade:'手榴弹',smoke:'烟雾弹',knife:'战术刀',med:'医疗包',armor:'护甲'})[key]||key;}
        reload(a) {const g=a.guns[a.slot];if(a.mode!=='gun'||!g||a.reload>0||g.loaded>=GUNS[g.key].clip)return;if(!a.ammo[GUNS[g.key].ammo]){if(a.player)this.message('备用弹药不足。');return;}a.reload=GUNS[g.key].reload||1.6;}
        throwItem(a){
            if(a.swimming)return;
            const kind=a.throwKind||'grenade';if(!(a[kind]>0)){if(a.player)this.message('这个投掷物已经用完，按 3 切换其他投掷物。');return;}
            a[kind]--;a.cooldown=.9;const pitch=a.player&&this.firstPerson?clamp((a.pitch||0)+.42,.15,1):.55,speed=330;
            (this.throwables||=[]).push({kind,owner:a,x:a.x+Math.cos(a.angle)*24,y:a.y+Math.sin(a.angle)*24,height:(a.altitude||0)+(a.jumpHeight||0)+26,vx:Math.cos(a.angle)*Math.cos(pitch)*speed,vy:Math.sin(a.angle)*Math.cos(pitch)*speed,vh:Math.sin(pitch)*speed,fuse:kind==='grenade'?2.5:1.5});
            if(a.player){this.host.sound('attack');this.message(`${this.label(kind)}已投出${kind==='grenade'?'：2.5 秒后爆炸，注意避开！':'：烟雾可遮挡 AI 视线，不会造成伤害。'}`);}
        }
        updateThrowables(dt){
            this.throwables||=[];this.smokes||=[];this.blasts||=[];
            for(const g of this.throwables){g.fuse-=dt;const steps=Math.max(1,Math.ceil(Math.hypot(g.vx,g.vy)*dt/8));for(let i=0;i<steps;i++){const step=dt/steps,nx=g.x+g.vx*step,ny=g.y+g.vy*step;if(nx<10||nx>SIZE-10||ny<10||ny>SIZE-10||this.wallAt({x:nx,y:ny},g.height)){g.vx*=-.35;g.vy*=-.35;}else{g.x=nx;g.y=ny;}const previous=g.height;g.vh-=260*step;g.height+=g.vh*step;const floor=this.supportsAt(g.x,g.y).filter(s=>s.height+4<=previous+.01&&s.height+4>=g.height).sort((a,b)=>b.height-a.height)[0];if(floor||g.height<4){g.height=(floor?.height||0)+4;g.vh=Math.abs(g.vh)*.2;g.vx*=Math.exp(-5*step);g.vy*=Math.exp(-5*step);}}
                if(g.fuse>0)continue;
                if(g.kind==='smoke')this.smokes.push({x:g.x,y:g.y,height:g.height,r:180,life:15,total:15});
                else{this.blasts.push({x:g.x,y:g.y,height:g.height,life:.65,total:.65});for(const a of this.actors){const d=Math.hypot(a.x-g.x,a.y-g.y,this.collisionHeight(a)-g.height);if(a.hp>0&&a.air==='ground'&&d<160&&this.lineClear(g,a,false))this.damage(a,Math.max(20,150*(1-d/190)),g.owner);}this.host.sound('critical');}
            }
            this.throwables=this.throwables.filter(g=>g.fuse>0);for(const s of this.smokes)s.life-=dt;this.smokes=this.smokes.filter(s=>s.life>0);for(const b of this.blasts)b.life-=dt;this.blasts=this.blasts.filter(b=>b.life>0);
        }
        smokeBlocks(a,b){const dx=b.x-a.x,dy=b.y-a.y,length=dx*dx+dy*dy;return (this.smokes||[]).some(s=>{const t=length?clamp(((s.x-a.x)*dx+(s.y-a.y)*dy)/length,0,1):0,height=this.collisionHeight(a)+(this.collisionHeight(b)-this.collisionHeight(a))*t;return Math.abs(height-(s.height||0)-45)<150&&Math.hypot(s.x-a.x-t*dx,s.y-a.y-t*dy)<s.r*.85;});}
        attack(a,heavy=false) {
            if(!heavy&&a.vehicle?.kind==='car')return this.fireTurret(a);
            if(a.swimming||a.vehicle&&(a.vehicle.kind!=='heli'||a.mode!=='gun'||heavy)||a.cooldown>0||a.reload>0||a.equipLeft>0||a.hp<=0||a.air!=='ground')return false;
            if(heavy&&(a.mode!=='knife'||a.heavyCooldown>0))return false;
            if(a.mode==='throwable'){this.throwItem(a);return true;}
            if(a.mode==='gun') {
                const g=a.guns[a.slot];if(!g||(!a.player&&!g.pickedUp))return false;const w=GUNS[g.key];if(!g.loaded){this.reload(a);return false;}g.loaded--;a.cooldown=w.interval;
                a.lastShotAt=this.time;a.lastFiredGun=g.key;
                if(!a.player)a.cooldown=Math.max(w.interval*2.4,.32)+random(0,.2);
                const spread=this.shotSpread(a,w),aim=this.gunAim(a);
                for(let i=0;i<w.pellets;i++){const theta=random(0,Math.PI*2),radius=Math.sqrt(Math.random())*spread,angle=aim.angle+Math.cos(theta)*radius+(a.player?0:random(-.19,.19)),pitch=clamp(aim.pitch+Math.sin(theta)*radius,-1.5,1.5);this.bullets.push({x:a.x+Math.cos(angle)*12,y:a.y+Math.sin(angle)*12,height:a.player?this.eyeHeight(a):(a.altitude||0)+17+(a.jumpHeight||0),vh:Math.sin(pitch)*w.speed,vx:Math.cos(angle)*w.speed*Math.cos(pitch),vy:Math.sin(angle)*w.speed*Math.cos(pitch),left:BULLET_RANGE,owner:a,damage:w.damage*(a.player?1:.65),gunKey:g.key,color:w.color});}
                this.kickGun(a,w,g.key);
                const hearing=this.player&&distance(a,this.player);
                if(a.player||hearing<1200)this.host.sound('gunshot',{kind:w.kind,weapon:g.key,remote:!a.player,distance:hearing||0,pan:a.player?0:Math.sin(Math.atan2(a.y-this.player.y,a.x-this.player.x)-this.player.angle)});
            }else{
                const knife=a.mode==='knife',reach=knife?(heavy?95:75):52,total=heavy?.62:.32;
                a.cooldown=heavy?.66:.46;if(heavy)a.heavyCooldown=HEAVY_CD;
                a.swing={angle:a.angle,reach,knife,heavy,total,left:total,impact:heavy?.24:.10,hit:false};
                this.effects.push({owner:a,x:a.x,y:a.y,angle:a.angle,r:reach,time:total,total,heavy});
                if(a.player)this.host.sound(heavy?'critical':'attack');
            }return true;
        }
        gunAim(a,fromDraw=false){
            if(a.player&&['heli','car'].includes(a.vehicle?.kind)&&this.firstPerson&&this.firstCamera){
                const camera=this.firstCamera;if(!fromDraw)this.positionFlightCamera(camera,a);
                const ray=this.flightAimRay||=new this.THREE.Vector3();camera.getWorldDirection(ray);
                // 跟随镜头不在发射点，先找准星指向的地面，再从机身朝该点发射。
                const range=ray.y<-.02?clamp((camera.position.y-8)/-ray.y,135,1800):1200;
                const dx=camera.position.x+ray.x*range-a.x,dy=camera.position.z+ray.z*range-a.y,dz=camera.position.y+ray.y*range-this.eyeHeight(a);
                return {angle:Math.atan2(dy,dx),pitch:clamp(Math.atan2(dz,Math.hypot(dx,dy)),-1.49,1.35)};
            }
            const pitch=a.player?(this.firstPerson?(a.pitch||0):(a.aimPitch||0)):a.target?Math.atan2((a.target.altitude||0)+(a.target.jumpHeight||0)+17-((a.altitude||0)+(a.jumpHeight||0)+17),Math.max(1,distance(a,a.target))):0;
            return {angle:a.angle+(a.player?(a.recoilYaw||0):0),pitch:clamp(pitch+(a.player?(a.recoilPitch||0):0),-1.45,1.35)};
        }
        shotSpread(a,w){
            const ads=a.scoped&&w.scope,base=ads?w.scopedSpread:w.spread;
            let spread=base*(a.crouched?.65:1)+(a.bloom||0)*(ads?.45:1);
            if(a.moving||a.slideLeft>0)spread+=ads?(w.kind==='sniper'?.012:.024):base*.9+.018;
            if(a.vehicle?.kind==='heli')spread+=Math.min(1,Math.abs(a.vehicle.speed)/670)*.016;
            if(a.jumpHeight>1||a.fallVelocity>1)spread+=ads?.045:.09;
            return spread;
        }
        kickGun(a,w,key){
            const h=HANDLING[w.kind]||HANDLING.rifle,steady=(a.crouched?.72:1)*(a.scoped?.78:1),power=key==='akm'?1.25:key==='awm'?1.15:1;
            a.bloom=Math.min(.045,(a.bloom||0)+h.bloom*steady);
            a.gunKick=Math.min(1.5,(a.gunKick||0)+(w.kind==='sniper'?1.35:w.kind==='shotgun'?1:.48)*power);
            a.muzzleLeft=.045;a.handlingShotAge=0;
            this.emitGunSmoke(a,w);
            if(a.player){a.recoilTargetPitch=Math.min(.19,(a.recoilTargetPitch||0)+h.kick*steady*power);a.recoilTargetYaw=clamp((a.recoilTargetYaw||0)+random(-h.side,h.side)*steady,-.055,.055);}
        }
        updateGunHandling(a,dt){
            a.handlingShotAge=(a.handlingShotAge||0)+dt;a.muzzleLeft=Math.max(0,(a.muzzleLeft||0)-dt);
            a.bloom=(a.bloom||0)*Math.exp(-dt*5.5);a.gunKick=(a.gunKick||0)*Math.exp(-dt*11);
            if(!a.player)return;
            if(a.handlingShotAge>.07){const recovery=Math.exp(-dt*4.5);a.recoilTargetPitch=(a.recoilTargetPitch||0)*recovery;a.recoilTargetYaw=(a.recoilTargetYaw||0)*recovery;}
            const follow=1-Math.exp(-dt*38);a.recoilPitch=(a.recoilPitch||0)+((a.recoilTargetPitch||0)-(a.recoilPitch||0))*follow;a.recoilYaw=(a.recoilYaw||0)+((a.recoilTargetYaw||0)-(a.recoilYaw||0))*follow;
        }
        emitGunSmoke(a,w){
            if(!a.player&&(!this.player||distance(a,this.player)>650))return;
            const aim=this.gunAim(a),forward=a.player?43:27,side=a.player&&!a.scoped?10:0;
            const smoke={x:a.x+Math.cos(aim.angle)*forward-Math.sin(aim.angle)*side,y:a.y+Math.sin(aim.angle)*forward+Math.cos(aim.angle)*side,height:(a.player?this.eyeHeight(a):(a.altitude||0)+(a.jumpHeight||0)+23)+Math.sin(aim.pitch)*forward-(a.player?7:0),age:0,total:w.kind==='sniper'?1.25:.75,seed:((a.id||1)*2.399+(a.lastShotAt||0)*13.1)%6.28,sniper:w.kind==='sniper'};
            (this.gunSmoke||=[]).push(smoke);if(this.gunSmoke.length>32)this.gunSmoke.shift();
        }
        rememberSniperTrace(b){
            if(!b.traceStart)return;const from={...b.traceStart};
            const actualLength=Math.hypot(b.x-from.x,b.y-from.y,b.height-from.height);if(actualLength<25)return;
            if(b.owner.player&&!b.owner.vehicle&&this.firstPerson&&actualLength>70){const speed=Math.hypot(b.vx,b.vy,b.vh||0),side=b.owner.scoped?0:10,flat=Math.hypot(b.vx,b.vy)||1;from.x+=b.vx/speed*24-b.vy/flat*side;from.y+=b.vy/speed*24+b.vx/flat*side;from.height+=(b.vh||0)/speed*24-3;}
            const length=Math.hypot(b.x-from.x,b.y-from.y,b.height-from.height);
            // 只延长可见弹迹，不延迟伤害；终点取真实碰撞结果，不能越过墙或命中目标。
            (this.shotTraces||=[]).push({from,to:{x:b.x,y:b.y,height:b.height},length,age:0,total:clamp(length/90000,.075,.12),owner:b.owner});
            if(this.shotTraces.length>24)this.shotTraces.shift();
        }
        updateShotVisuals(dt){
            for(const t of this.shotTraces||[])t.age+=dt;this.shotTraces=(this.shotTraces||[]).filter(t=>t.age<t.total);
            for(const s of this.gunSmoke||[])s.age+=dt;this.gunSmoke=(this.gunSmoke||[]).filter(s=>s.age<s.total);
        }
        updateSwing(a,dt){
            const swing=a.swing;if(!swing)return;swing.left-=dt;
            if(!swing.hit&&swing.total-swing.left>=swing.impact){swing.hit=true;
                for(const b of this.actors){if(b===a||b.hp<=0||b.air!=='ground'||Math.abs((a.altitude||0)+(a.jumpHeight||0)-(b.altitude||0)-(b.jumpHeight||0))>42||distance(a,b)>swing.reach||!this.lineClear(a,b,false))continue;
                    const d=Math.atan2(Math.sin(Math.atan2(b.y-a.y,b.x-a.x)-swing.angle),Math.cos(Math.atan2(b.y-a.y,b.x-a.x)-swing.angle));
                    if(Math.abs(d)<1.1){this.damage(b,swing.knife?(swing.heavy?48:24):12,a);if(a.player&&swing.heavy&&this.tutorial)this.tutorial.heavyHit=true;}
                }
            }if(swing.left<=0)a.swing=null;
        }
        hitRegion(actor,bullet){
            // 与物种外观无关的统一竞技命中区：上方小区域为头部，下方为身体。
            const height=(bullet.height-this.bodyBase(actor))/this.stanceScale(actor);
            if(height<3||height>42||distance(actor,bullet)>actor.radius)return null;
            return height>=29?(distance(actor,bullet)<actor.radius*.68?'head':null):'body';
        }
        damage(a,amount,source,info={}) {
            if(this.tutorial&&a.player)return;
            if(a.hp<=0||a.air!=='ground')return;
            if(source&&source!==a){a.attacker=source;a.think=0;}
            const blocked=info.drowning?0:Math.min(a.armor,amount*.45);a.armor-=blocked;a.hp=Math.max(0,a.hp-amount+blocked);a.flash=.12;
            if(source?.player){(this.floaters||=[]).push({x:a.x,y:a.y,height:a.altitude||0,damage:Math.round(amount-blocked),headshot:!!info.headshot,until:performance.now()+850});this.hitUntil=performance.now()+200;this.hitText=info.headshot?'爆头 ×2':blocked?'命中 · 护甲减伤':'命中';if(this.tutorial){this.tutorial.hits++;if(a.training)a.hp=Math.max(100,a.hp);}}
            if(a.player&&!info.drowning){this.damageUntil=performance.now()+1200;this.damageReason=source?'遭到敌人攻击':'位于安全区外';this.damageAngle=source?Math.atan2(source.y-a.y,source.x-a.x):Math.atan2(this.zone.y-a.y,this.zone.x-a.x);}
            if(a.player&&!info.drowning)this.host.sound('hurt');
            if(a.hp<=0){(this.feed||=[]).unshift(info.drowning?'你因氧气耗尽而溺水。':`${source?.player?'你':source?'AI':'安全区'} 淘汰了 ${a.player?'你':'AI'}`);this.feed=this.feed.slice(0,3);this.packDeathLoot(a);a.scoped=false;a.swing=null;if(source){source.kills++;if(source.player)this.host.sound('defeat');}a.model.visible=false;if(a.player)this.finish(false);}
        }
        resolveRect(a,x1,x2,y1,y2){
            const x=clamp(a.x,x1,x2),y=clamp(a.y,y1,y2),dx=a.x-x,dy=a.y-y,d=Math.hypot(dx,dy),radius=a.radius+1;
            if(d>=radius)return;if(d>.001){a.x=x+dx/d*radius;a.y=y+dy/d*radius;return;}
            const options=[[Math.abs(a.x-x1),x1-radius,a.y],[Math.abs(x2-a.x),x2+radius,a.y],[Math.abs(a.y-y1),a.x,y1-radius],[Math.abs(y2-a.y),a.x,y2+radius]].sort((a,b)=>a[0]-b[0]);a.x=options[0][1];a.y=options[0][2];
        }
        doorLocal(p,b){const angle=-(b.doorOpen||0)*Math.PI*.53,c=Math.cos(angle),s=Math.sin(angle),dx=p.x-b.x+24,dy=p.y-b.y-b.halfD;return {x:c*dx-s*dy,y:s*dx+c*dy};}
        doorOverlap(a,b){if((a.altitude||0)>50)return false;const p=this.doorLocal(a,b);return Math.hypot(p.x-clamp(p.x,0,47),p.y-clamp(p.y,-2.5,2.5))<a.radius+2;}
        doorCrosses(a,p,b){const x=this.doorLocal(a,b),y=this.doorLocal(p,b);return this.segmentRect(x,y,0,47,-2.5,2.5);}
        resolveDoor(a,b){
            const p=this.doorLocal(a,b);p.radius=a.radius;this.resolveRect(p,0,47,-2.5,2.5);
            const angle=-(b.doorOpen||0)*Math.PI*.53,c=Math.cos(angle),s=Math.sin(angle);a.x=b.x-24+c*p.x+s*p.y;a.y=b.y+b.halfD-s*p.x+c*p.y;
        }
        nearBlocks(x1,y1,x2,y2){
            if(!this.blocks.length)return [];
            x1=clamp(x1,-400,SIZE+400);y1=clamp(y1,-400,SIZE+400);x2=clamp(x2,-400,SIZE+400);y2=clamp(y2,-400,SIZE+400);
            // 静态场景分桶；门旋转仍在房屋扩展包围盒内，不必每帧重建。
            if(this.blockIndexSource!==this.blocks||this.blockIndexSize!==this.blocks.length){
                this.blockIndexSource=this.blocks;this.blockIndexSize=this.blocks.length;this.blockIndex=new Map();
                for(const b of this.blocks){const {x:w,y:h}=this.blockExtent(b);for(let x=Math.floor((b.x-w)/400);x<=Math.floor((b.x+w)/400);x++)for(let y=Math.floor((b.y-h)/400);y<=Math.floor((b.y+h)/400);y++){const key=x+','+y;if(!this.blockIndex.has(key))this.blockIndex.set(key,[]);this.blockIndex.get(key).push(b);}}
            }
            const found=new Set();for(let x=Math.floor(x1/400);x<=Math.floor(x2/400);x++)for(let y=Math.floor(y1/400);y<=Math.floor(y2/400);y++)for(const b of this.blockIndex.get(x+','+y)||[])found.add(b);return [...found];
        }
        resolveAirObstacles(a){
            if(a.air!=='drop')return;
            // 已在屋顶上方的降落由承托面接住；低于屋顶的横向滑翔仍不能钻进墙里。
            const reach=a.radius+8;for(const b of this.nearBlocks(a.x-reach,a.y-reach,a.x+reach,a.y+reach)){
                if(b.house){if(a.altitude<(b.roofHeight??ROOF_HEIGHT))this.resolveRect(a,b.x-b.halfW-5,b.x+b.halfW+5,b.y-b.halfD-5,b.y+b.halfD+5);}
                else for(const c of [b,...(b.columns||[])])if(a.altitude<(c.height||75)){const d=distance(a,c),r=c.r+a.radius+1;if(d<r){const angle=d>.001?Math.atan2(a.y-c.y,a.x-c.x):0;a.x=c.x+Math.cos(angle)*r;a.y=c.y+Math.sin(angle)*r;}}
            }
            a.inside=null;
        }
        move(a,dx,dy,dt) {
            const old={x:a.x,y:a.y},steps=Math.max(1,Math.min(120,Math.ceil(Math.hypot(dx,dy)*dt/9)));
            const reach=Math.hypot(dx,dy)*dt+a.radius+80,obstacles=this.nearBlocks(a.x-reach,a.y-reach,a.x+reach,a.y+reach).filter(b=>{const e=this.blockExtent(b);return Math.abs(a.x-b.x)<e.x+reach&&Math.abs(a.y-b.y)<e.y+reach;});
            for(let i=0;i<steps;i++){
                const before={x:a.x,y:a.y};
                a.x=clamp(a.x+dx*dt/steps,20,SIZE-20);a.y=clamp(a.y+dy*dt/steps,20,SIZE-20);
                if(a.air!=='ground'){this.resolveAirObstacles(a);continue;}
                const foot=(a.altitude||0)+(a.jumpHeight||0);if(obstacles.some(b=>(b.stairs||[]).some(r=>{const h=this.rampHeight(r,a.x,a.y);return h!==null&&h>foot+10&&h<foot+42;}))){a.x=before.x;a.y=before.y;continue;}
                this.stepHeight(a,obstacles);
                for(const b of obstacles){if(b.house){
                    if((a.altitude||0)+(a.jumpHeight||0)>=(b.roofHeight??ROOF_HEIGHT)-.01)continue;
                    if(Math.abs(a.x-b.x)>b.halfW+a.radius+75||Math.abs(a.y-b.y)>b.halfD+a.radius+75)continue;
                    for(const r of this.wallRects(b))this.resolveRect(a,b.x+r[0],b.x+r[1],b.y+r[2],b.y+r[3]);
                    this.resolveDoor(a,b);
                    for(const f of b.furniture||[])this.resolveRect(a,b.x+f.x-f.halfW,b.x+f.x+f.halfW,b.y+f.y-f.halfD,b.y+f.y+f.halfD);
                }else{if((a.altitude||0)+(a.jumpHeight||0)>=(b.height||75))continue;for(const c of [b,...(b.columns||[])]){const d=distance(a,c),r=c.r+a.radius;if(d<r){const angle=d>.001?Math.atan2(a.y-c.y,a.x-c.x):(a.id||1)*2.4;a.x=c.x+Math.cos(angle)*r;a.y=c.y+Math.sin(angle)*r;}}}}
                // 位移与人群推挤的最终结果也必须检查墙体，不能被二次解算挤到另一侧。
                for(const b of obstacles)if(b.house&&(a.altitude||0)+(a.jumpHeight||0)<(b.roofHeight??ROOF_HEIGHT)-.01&&Math.abs(a.x-b.x)<b.halfW+95&&Math.abs(a.y-b.y)<b.halfD+95){
                    const start=this.doorLocal(before,b);if(!(start.x>=0&&start.x<=47&&Math.abs(start.y)<=2.5)&&this.doorCrosses(before,a,b)){a.x=before.x;a.y=before.y;break;}
                    if(this.wallRects(b).some(r=>{const x1=b.x+r[0],x2=b.x+r[1],y1=b.y+r[2],y2=b.y+r[3];return !(before.x>=x1&&before.x<=x2&&before.y>=y1&&before.y<=y2)&&this.segmentRect(before,a,x1,x2,y1,y2);})){a.x=before.x;a.y=before.y;break;}
                }
            }
            if(a.air==='ground')a.inside=(a.altitude||0)<40?obstacles.find(b=>b.house&&Math.abs(a.x-b.x)<b.halfW-2&&Math.abs(a.y-b.y)<b.halfD-2)||null:null;
            a.moving=distance(a,old)>.1;this.updateSwimming(a);
        }
        separateActors(){
            // 空间分桶只处理近邻；重复解算后仍走房屋碰撞，不能把角色挤穿墙。
            for(let pass=0;pass<2;pass++){const grid=new Map(),cell=64;
                for(const a of this.actors)if(a.hp>0&&a.air==='ground'){const key=Math.floor(a.x/cell)+','+Math.floor(a.y/cell);if(!grid.has(key))grid.set(key,[]);grid.get(key).push(a);}
                for(const a of this.actors)if(a.hp>0&&a.air==='ground'&&!a.vehicle){const cx=Math.floor(a.x/cell),cy=Math.floor(a.y/cell);for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(const b of grid.get((cx+x)+','+(cy+y))||[]){if(b.vehicle)continue;
                    if((b.id||0)<=(a.id||0)||a.inside!==b.inside||Math.abs((a.altitude||0)+(a.jumpHeight||0)-(b.altitude||0)-(b.jumpHeight||0))>40)continue;const d=distance(a,b),gap=a.radius+b.radius+4;if(d>=gap)continue;
                    const angle=d>.01?Math.atan2(b.y-a.y,b.x-a.x):(a.id+b.id)*2.399,amount=(gap-d)/2+.02,dx=Math.cos(angle)*amount,dy=Math.sin(angle)*amount;
                    this.move(a,-dx,-dy,1);this.move(b,dx,dy,1);
                }}
            }
        }
        aiGoal(a,goal){
            if(!goal)return goal;
            const goalHeight=goal.height??goal.altitude??0,destination=goal.surface||(goalHeight>35?this.supportsAt(goal.x,goal.y).find(s=>Math.abs(s.height-goalHeight)<12&&s.structure)?.structure:null),current=a.supportStructure;
            if(destination?.stairs?.length&&goalHeight>(a.altitude||0)+2)return this.stairGoal(a,destination,true,goalHeight)||goal;
            if(current?.stairs?.length&&(a.altitude||0)>12&&(!destination||current!==destination||goalHeight<(a.altitude||0)-25))return this.stairGoal(a,current,false,goalHeight)||goal;
            if(destination?.house&&(a.altitude||0)>=(destination.roofHeight??ROOF_HEIGHT)-2&&a.x>destination.x+destination.halfW-20)return {x:destination.x+destination.halfW-25,y:destination.stairs[0].y2};
            if(destination?.tower&&(a.altitude||0)>=destination.height-5&&Math.abs(a.y-destination.y)>38&&distance(a,destination.topBend)>18)return destination.topBend;
            const house=goal?.house||(goal?.inside||null);
            if(a.inside&&a.inside!==house){const b=a.inside;if((b.doorOpen||0)<.85){this.openDoor(b);return this.doorPoint(b,true);}return this.doorPoint(b);}
            if(house&&a.inside!==house){const door=this.doorPoint(house);if(Math.hypot(a.x-house.x,a.y-house.y-house.halfD)<90){if((house.doorOpen||0)<.85){this.openDoor(house);return door;}return this.doorPoint(house,true);}return door;}
            return goal;
        }
        stairGoal(a,b,up,targetHeight){
            if(!up&&b.tower&&(a.altitude||0)>=b.height-5&&Math.abs(a.y-b.topEntry.y)>55){if(Math.abs(a.x-b.x)<112)return b.topBend;return b.topEntry;}
            const r=up?b.stairs.find(r=>r.z2>(a.altitude||0)+1):b.stairs.slice().reverse().find(r=>r.z1<(a.altitude||0)-1);if(!r)return null;
            const start=up?{x:r.x1,y:r.y1}:{x:r.x2,y:r.y2},h=this.rampHeight(r,a.x,a.y),length=Math.hypot(r.x2-r.x1,r.y2-r.y1);
            if(h===null||Math.abs(h-(a.altitude||0))>16)return start;
            const progress=clamp(((a.x-r.x1)*(r.x2-r.x1)+(a.y-r.y1)*(r.y2-r.y1))/(length*length)+(up?1:-1)*60/length,0,1);return {x:r.x1+(r.x2-r.x1)*progress,y:r.y1+(r.y2-r.y1)*progress};
        }
        aiMove(a,goal,speed,dt){
            const angle=Math.atan2(goal.y-a.y,goal.x-a.x),obstacles=this.nearBlocks(a.x-110,a.y-110,a.x+110,a.y+110);let best=angle,score=Infinity;
            for(const turn of [0,.65,-.65,1.3,-1.3,2,-2,Math.PI]){const v={x:a.x+Math.cos(angle+turn)*65,y:a.y+Math.sin(angle+turn)*65};if(obstacles.some(b=>{if((a.altitude||0)>=(b.house?(b.roofHeight??ROOF_HEIGHT):(b.height||75))-.01)return false;return b.house?Math.abs(a.x-b.x)<b.halfW+100&&Math.abs(a.y-b.y)<b.halfD+100&&(this.doorCrosses(a,v,b)||this.wallRects(b).some(r=>v.x>b.x+r[0]-a.radius&&v.x<b.x+r[1]+a.radius&&v.y>b.y+r[2]-a.radius&&v.y<b.y+r[3]+a.radius||this.segmentRect(a,v,b.x+r[0],b.x+r[1],b.y+r[2],b.y+r[3]))):distance(v,b)<b.r+a.radius;}))continue;const value=distance(v,goal)+Math.abs(turn)*8;if(value<score){score=value;best=angle+turn;}}
            if(a.swimming)speed*=.58;this.move(a,Math.cos(best)*speed,Math.sin(best)*speed,dt);
        }
        stanceScale(a){return a.slideLeft>0?.45:a.crouched?.65:1;}
        bodyBase(a){return (a.altitude||0)+(a.jumpHeight||0)-(a.swimming?(a.diving?48:16):0);}
        eyeHeight(a){return a.vehicle?(a.altitude||0)+(a.vehicle.kind==='car'?47:40):this.bodyBase(a)+24*this.stanceScale(a)+(a.swimming&&a.moving?Math.sin(this.time*8)*.65:0);}
        walkSpeed(a){return a.swimming?112:(a.mode==='fist'?210:a.mode==='knife'?195:170)*(a.crouched?.55:1)*(a.scoped?.59:1);}
        updateLocomotion(a,dt){
            a.pickPose=Math.max(0,(a.pickPose||0)-dt);
            a.equipLeft=Math.max(0,(a.equipLeft||0)-dt);a.slideCooldown=Math.max(0,(a.slideCooldown||0)-dt);a.slideLeft=Math.max(0,(a.slideLeft||0)-dt);
            if(a.jumpHeight>0||a.jumpVelocity>0){const previous=(a.altitude||0)+(a.jumpHeight||0);a.jumpHeight=Math.max(0,(a.jumpHeight||0)+(a.jumpVelocity||0)*dt-350*dt*dt);a.jumpVelocity=(a.jumpVelocity||0)-700*dt;if(a.jumpVelocity<=0){const next=(a.altitude||0)+a.jumpHeight,landing=this.supportsAt(a.x,a.y).filter(s=>s.height>(a.altitude||0)+1&&s.height<=previous&&s.height>=next).sort((a,b)=>b.height-a.height)[0];if(landing){a.altitude=landing.height;a.supportStructure=landing.structure;a.jumpHeight=0;a.jumpVelocity=0;}}if(!a.jumpHeight)a.jumpVelocity=0;}
            if(!a.vehicle){this.updateGroundHeight(a,dt);this.updateSwimming(a);}
        }
        update(dt) {
            const p=this.player;if(!this.tutorial||p.air!=='ground')this.time+=dt;this.planeTime+=dt;this.updateDoors(dt);
            for(const a of this.actors)this.updateAir(a,dt);
            if(this.phase==='plane'&&this.planeTime>=14)this.action('jump');
            const k=this.input.keys;if(this.firstPerson&&this.lookInput)this.look(this.lookInput.x*dt*430,this.lookInput.y*dt*330);let x=this.input.x+(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0),y=this.input.y+(k.KeyS||k.ArrowDown?1:0)-(k.KeyW||k.ArrowUp?1:0);({x,y}=this.movement(x,y));const n=Math.max(1,Math.hypot(x,y));
            if(this.phase==='drop')this.move(p,x/n*200,y/n*200,dt);
            this.zone.r=this.tutorial?SIZE*.72:Math.max(110,SIZE*.72-Math.max(0,this.time-ZONE_START)*ZONE_SPEED);
            if(this.phase==='battle'){if(p.vehicle)this.drive(p,clamp(this.input.x+(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0),-1,1),clamp(-this.input.y+(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0),-1,1),k.Space&&p.vehicle.kind!=='heli',dt,(k.Space||k.KeyZ)?(+!!k.Space-+!!k.KeyZ):p.vehicle.lift||0);else{if(p.slideLeft>0)this.move(p,p.slideDirection.x*(220+180*p.slideLeft/.65),p.slideDirection.y*(220+180*p.slideLeft/.65),dt);else this.move(p,x/n*this.walkSpeed(p),y/n*this.walkSpeed(p),dt);}if(this.input.fire)this.attack(p);this.updateAirdrops(dt);}
            for(const a of this.actors){if(a.hp<=0||a.air!=='ground')continue;a.cooldown=Math.max(0,a.cooldown-dt);a.heavyCooldown=Math.max(0,(a.heavyCooldown||0)-dt);this.updateSwing(a,dt);this.updateGunHandling(a,dt);a.flash=Math.max(0,(a.flash||0)-dt);
                if(a.reload>0){a.reload-=dt;if(a.reload<=0){const g=a.guns[a.slot];if(g){const w=GUNS[g.key],count=Math.min(w.clip-g.loaded,a.ammo[w.ammo]);g.loaded+=count;a.ammo[w.ammo]-=count;if(a.player&&this.tutorial&&count>0)this.tutorial.reloaded=true;}}}
                if(!this.tutorial&&distance(a,this.zone)>this.zone.r)this.damage(a,dt*Math.min(5,1+Math.max(0,this.time-ZONE_START)/180),null);
                this.updateLocomotion(a,dt);if(a.player){if(a.hp>0)this.updateOxygen(a,dt);continue;}if(a.hp<=0)continue;
                if(this.tutorial)continue;
                if(a.hp<MAX_HP*.4&&a.meds>0){a.meds--;a.hp=Math.min(MAX_HP,a.hp+80);}
                // 每 0.6 秒重新决策，百人模式避免每帧排序全部角色和物资。
                a.think=(a.think||0)-dt;
                if(a.think<=0){a.think=.6;let best=Infinity;a.target=null;for(const b of this.actors){if(b===a||b.hp<=0||b.air!=='ground')continue;const d=distance(a,b),range=a.guns.length?700:180;if(d<best&&d<range&&this.lineClear(a,b)){best=d;a.target=b;}}
                    if(!a.target&&a.attacker?.hp>0&&distance(a,a.attacker)<900&&this.lineClear(a,a.attacker))a.target=a.attacker;
                    best=Infinity;a.lootTarget=null;for(const l of this.loot){if(!this.wantsLoot(a,l))continue;const d=distance(a,l)+(l.house&&l.house!==a.inside?90:0);if(d<best){best=d;a.lootTarget=l;}}}
                const target=a.target?.hp>0&&this.lineClear(a,a.target)?a.target:null;
                const loot=this.loot.includes(a.lootTarget)?a.lootTarget:null;
                if(this.aiPickup(a,loot,dt))continue;
                const gun=a.guns[a.slot];if(gun){a.mode='gun';if(!gun.loaded)this.reload(a);}else if(a.knife)a.mode='knife';
                const armed=gun&&(gun.loaded>0||a.ammo[GUNS[gun.key].ammo]>0),engage=target&&(armed||distance(a,target)<90||!loot);
                let goal=distance(a,this.zone)>this.zone.r-100?this.zone:(engage?target:loot||target||this.zone);
                goal=this.aiGoal(a,goal);if(goal){const d=target?distance(a,target):Infinity,desired=armed?260:a.mode==='knife'?62:45;if(!a.swimming&&engage&&goal===target&&d<desired+(armed?25:0)){if(armed){const theta=Math.atan2(a.y-target.y,a.x-target.x)+(a.id%2?1:-1)*.3;const strafe={x:target.x+Math.cos(theta)*desired,y:target.y+Math.sin(theta)*desired};this.aiMove(a,strafe,65,dt);}else a.moving=false;}else this.aiMove(a,goal,140,dt);}
                if(target){a.angle=Math.atan2(target.y-a.y,target.x-a.x);if(distance(a,target)<(a.mode==='gun'?600:a.mode==='knife'?70:52)&&this.lineClear(a,target))this.attack(a);if(a.grenade>0&&a.cooldown<=0&&distance(a,target)>200&&distance(a,target)<390&&Math.random()<dt*.08){a.throwKind='grenade';this.throwItem(a);}if(a.smoke>0&&a.hp<100&&a.cooldown<=0&&Math.random()<dt*.1){a.throwKind='smoke';this.throwItem(a);}}
            }
            this.separateActors();
            this.updateShotVisuals(dt);this.updateBullets(dt);
            this.updateThrowables(dt);
            for(const e of this.effects)e.time-=dt;this.effects=this.effects.filter(e=>e.time>0);
            this.tutorialProgress();
            if(!this.tutorial&&this.phase==='battle'&&this.actors.filter(a=>a.hp>0).length===1&&p.hp>0)this.finish(true);
        }
        updateBullets(dt){
            for(let i=this.bullets.length-1;i>=0;i--){
                const b=this.bullets[i],speed=Math.hypot(b.vx,b.vy,b.vh||0),flight=Math.min(dt,Math.max(0,b.left)/Math.max(1,speed)),length=speed*flight,steps=Math.max(1,Math.ceil(length/6));
                if(GUNS[b.gunKey]?.kind==='sniper'&&!b.traceStart)b.traceStart={x:b.x,y:b.y,height:b.height??17};
                const end={x:b.x+b.vx*flight,y:b.y+b.vy*flight},minX=Math.min(b.x,end.x),maxX=Math.max(b.x,end.x),minY=Math.min(b.y,end.y),maxY=Math.max(b.y,end.y);
                // 先筛选这一帧弹道附近的碰撞物，高速弹仍逐小段检测，不能穿人穿墙。
                const targets=this.actors.filter(a=>a!==b.owner&&a.hp>0&&a.air==='ground'&&a.x+a.radius>=minX&&a.x-a.radius<=maxX&&a.y+a.radius>=minY&&a.y-a.radius<=maxY);
                const walls=this.nearBlocks(minX-65,minY-65,maxX+65,maxY+65).filter(o=>{const {x,y}=this.blockExtent(o);return o.x+x>=minX&&o.x-x<=maxX&&o.y+y>=minY&&o.y-y<=maxY;});
                let hit=false;
                for(let s=0;s<steps;s++){
                    b.x+=b.vx*flight/steps;b.y+=b.vy*flight/steps;b.left-=length/steps;b.height=(b.height??17)+(b.vh||0)*flight/steps;
                    if(b.height<0||b.x<0||b.x>SIZE||b.y<0||b.y>SIZE||this.wallAt(b,b.height,walls)){hit=true;break;}
                    const a=targets.find(a=>this.hitRegion(a,b));
                    if(a){const headshot=this.hitRegion(a,b)==='head';this.damage(a,b.damage*(headshot?2:1),b.owner,{headshot});hit=true;break;}
                }
                if(hit||b.left<=.001){this.rememberSniperTrace(b);this.bullets.splice(i,1);}
            }
        }
        wallRects(b){
            const w=b.halfW||80,d=b.halfD||70,rects=[[-w-4,-w+4,-d-4,d+4],[w-4,w+4,-d-4,d+4],[-w,w,-d-4,-d+4],[-w,-24,d-4,d+4],[24,w,d-4,d+4]];
            if((b.doorOpen||0)<.85)rects.push([-24,24,d-4,d+4]);return rects;
        }
        segmentRect(a,b,x1,x2,y1,y2){let lo=0,hi=1;for(const [start,delta,min,max] of [[a.x,b.x-a.x,x1,x2],[a.y,b.y-a.y,y1,y2]]){if(Math.abs(delta)<.00001){if(start<min||start>max)return false;}else{const t1=(min-start)/delta,t2=(max-start)/delta;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)return false;}}return true;}
        collisionHeight(a){return a.key?(a.height||0)+8:a.height??(this.bodyBase(a)+(a.swimming?28:17));}
        segmentBox(a,b,x1,x2,y1,y2,z1,z2){if(Math.max(a.z,b.z)<z1||Math.min(a.z,b.z)>z2)return false;if(a.z===b.z||a.z>=z1&&a.z<=z2&&b.z>=z1&&b.z<=z2)return this.segmentRect(a,b,x1,x2,y1,y2);let lo=0,hi=1;for(const [start,delta,min,max]of [[a.x,b.x-a.x,x1,x2],[a.y,b.y-a.y,y1,y2],[a.z,b.z-a.z,z1,z2]]){if(Math.abs(delta)<1e-8){if(start<min||start>max)return false;}else{const p=(min-start)/delta,q=(max-start)/delta;lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));if(lo>hi)return false;}}return true;}
        segmentStructure(a,b,o){
            if((o.columns||[]).some(c=>this.segmentStructure(a,b,c)))return true;
            if(o.house){if(this.segmentBox(a,b,o.x-o.halfW-8,o.x+o.halfW+8,o.y-o.halfD-8,o.y+o.halfD+8,(o.roofHeight??ROOF_HEIGHT)-9,o.roofHeight??ROOF_HEIGHT))return true;if(this.wallRects(o).some(r=>this.segmentBox(a,b,o.x+r[0],o.x+r[1],o.y+r[2],o.y+r[3],0,74)))return true;const u=this.doorLocal(a,o),v=this.doorLocal(b,o);u.z=a.z;v.z=b.z;if(this.segmentBox(u,v,0,47,-2.5,2.5,0,50))return true;if((o.furniture||[]).some(f=>this.segmentBox(a,b,o.x+f.x-f.halfW,o.x+f.x+f.halfW,o.y+f.y-f.halfD,o.y+f.y+f.halfD,0,f.height)))return true;}
            else{const dx=b.x-a.x,dy=b.y-a.y,n=dx*dx+dy*dy,ox=a.x-o.x,oy=a.y-o.y;let lo=0,hi=1;if(n<1e-8){if(ox*ox+oy*oy>o.r*o.r)lo=2;}else{const dot=ox*dx+oy*dy,disc=dot*dot-n*(ox*ox+oy*oy-o.r*o.r);if(disc<0)lo=2;else{lo=Math.max(0,(-dot-Math.sqrt(disc))/n);hi=Math.min(1,(-dot+Math.sqrt(disc))/n);}}if(lo<=hi){const zA=a.z+(b.z-a.z)*lo,zB=a.z+(b.z-a.z)*hi;if(Math.min(zA,zB)<(o.height||75)&&Math.max(zA,zB)>=0)return true;}}
            if((o.decks||[]).some(d=>this.segmentBox(a,b,d.x-d.halfW,d.x+d.halfW,d.y-d.halfD,d.y+d.halfD,d.height-6,d.height)))return true;
            return (o.stairs||[]).some(r=>{if(Math.max(a.z,b.z)<r.z1-6||Math.min(a.z,b.z)>r.z2)return false;const dx=r.x2-r.x1,dy=r.y2-r.y1,length=Math.hypot(dx,dy),convert=p=>{const x=((p.x-r.x1)*dx+(p.y-r.y1)*dy)/length;return {x,y:((p.y-r.y1)*dx-(p.x-r.x1)*dy)/length,z:p.z-r.z1-x*(r.z2-r.z1)/length};};return this.segmentBox(convert(a),convert(b),0,length,-r.width/2,r.width/2,-6,0);});
        }
        lineClear(a,b,smoke=true){if(smoke&&this.smokeBlocks(a,b))return false;const from={x:a.x,y:a.y,z:this.collisionHeight(a)},to={x:b.x,y:b.y,z:this.collisionHeight(b)},minX=Math.min(a.x,b.x),maxX=Math.max(a.x,b.x),minY=Math.min(a.y,b.y),maxY=Math.max(a.y,b.y);return !this.nearBlocks(minX-65,minY-65,maxX+65,maxY+65).some(o=>{const e=this.blockExtent(o);return !(o.x+e.x<minX||o.x-e.x>maxX||o.y+e.y<minY||o.y-e.y>maxY)&&this.segmentStructure(from,to,o);});}
        finish(won){if(this.phase==='ended')return;this.phase='ended';if(document.pointerLockElement===this.canvas)document.exitPointerLock?.();this.input.fire=false;this.host.sound(won?'victory':'lose');this.dialog.hidden=false;this.dialog.innerHTML=`<div class="br-card"><h2>${won?'🏆 生存到最后！':'本局已结束'}</h2><p>排名 ${this.actors.filter(a=>a.hp>0).length+(won?0:1)}/${PARTICIPANTS} · 击败 ${this.player.kills}</p><p>试验版不结算账号奖励。</p><button data-action="exit">返回大厅</button></div>`;}
        resize(){this.w=this.root.clientWidth||innerWidth;this.h=this.root.clientHeight||innerHeight;const d=this.renderScale||Math.min(devicePixelRatio,1.5);this.canvas.width=this.w*d;this.canvas.height=this.h*d;this.ctx.setTransform(d,0,0,d,0,0);if(this.renderer){if(this.renderer.getPixelRatio()!==d)this.renderer.setPixelRatio(d);if(this.renderCssWidth!==this.w||this.renderCssHeight!==this.h){this.renderer.setSize(this.w,this.h);this.renderCssWidth=this.w;this.renderCssHeight=this.h;}}}
        adjustRenderScale(frameMs){
            // 卡顿时自动降低像素负担，不删动物、不降低百人玩法的模拟频率。
            if(!this.renderer||document.hidden||this.paused||this.host.settingsOpen()||this.quality&&this.quality!=='auto')return;
            this.frameCosts||=[];this.frameCosts.push(Math.min(100,frameMs));if(this.frameCosts.length<45)return;
            const average=this.frameCosts.reduce((sum,n)=>sum+n,0)/this.frameCosts.length;this.frameCosts.length=0;
            const max=Math.min(devicePixelRatio,QUALITY.auto.max),min=Math.min(max,.7),current=this.renderScale||max,refresh=this.refreshMs||1000/60;
            // 120Hz 约每 8.3ms 刷新一次，不能仍等到每帧24ms才判断为吃力。
            if(average>refresh*1.2&&current>min){this.renderScale=Math.max(min,Math.round((current-.15)*100)/100);this.scaleRecovery=0;this.resize();}
            else if(average<refresh*1.03&&current<max){this.scaleRecovery=(this.scaleRecovery||0)+1;if(this.scaleRecovery>=6){this.renderScale=Math.min(max,Math.round((current+.1)*100)/100);this.scaleRecovery=0;this.resize();}}
            else this.scaleRecovery=0;
        }
        control(action,icon,label,key='',detail=''){
            const button=this.root.querySelector(`[data-action="${action}"]`);
            const content=`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[icon]}</svg><span class="br-control-label">${label}</span>${detail?`<small class="br-control-detail">${detail}</small>`:''}${key?`<kbd>${key}</kbd>`:''}`;
            if(button._content!==content){button.innerHTML=content;button._content=content;}
            button.setAttribute('aria-label',`${label}${detail?'，'+detail:''}${key?'，快捷键 '+key:''}`);
            return button;
        }
        setMarkup(element,html){if(element._lastMarkup!==html){element.innerHTML=html;element._lastMarkup=html;}}
        draw() {
            if(!this.player)return;
            this.drawModels();this.drawFeedback();const now=performance.now();if(now-(this.lastHudAt??-Infinity)<100)return;this.lastHudAt=now;this.drawMini();this.drawTutorial();
            const p=this.player,g=p.guns[p.slot],gun=p.mode==='gun'&&g?GUNS[g.key]:null;
            this.root.querySelector('[data-action="view"]').textContent=this.firstPerson?(p.vehicle?.kind==='heli'?'飞行跟随':p.vehicle?.kind==='car'?'载具跟随':'第一人称'):'俯视 · V';
            const phase=p.air==='plane'?'运输机 · 等待跳伞':p.air==='drop'?'开伞滑翔':p.altitude>45?`${p.supportStructure?.tower?'高塔':'楼顶 / 楼梯'} · 高度 ${Math.round(p.altitude)}`:p.inside?'房屋内 · F拾取/开门':'自由搜集 / 战斗 · '+(this.regionAt(p)?.name||'荒野');
            const zone=this.tutorial?'新手训练 · 安全场':this.time<ZONE_START?'缩圈 '+Math.ceil(ZONE_START-this.time)+'s':'安全区 '+Math.round(this.zone.r)+'m';
            this.setMarkup(this.hud,`<div class="br-match-count"><b>存活 ${this.actors.filter(a=>a.hp>0).length}</b><span>击败 ${p.kills}</span></div><div>${phase}</div><div>${zone}</div>${this.showFps?`<div class="br-performance">${Math.round(1000/(this.smoothedFrameMs||this.refreshMs||16.67))} FPS · ${QUALITY[this.quality].label} · ${BUILD}</div>`:''}`);
            const oxygen=p.oxygen??BREATH_SECONDS;
            this.setMarkup(this.root.querySelector('.br-vitals'),`<div class="br-vitals-label"><span>生命 ${Math.ceil(p.hp)} / ${MAX_HP}</span><span>护甲 ${Math.ceil(p.armor)} / 50</span></div><div class="br-health-track"><i style="width:${clamp(p.hp/MAX_HP*100,0,100)}%"></i></div><div class="br-armor-track"><i style="width:${clamp(p.armor/50*100,0,100)}%"></i></div>${p.swimming||oxygen<BREATH_SECONDS?`<div class="br-oxygen ${p.diving&&oxygen<=5?'br-oxygen-low':''}"><span>${p.diving&&oxygen<=0?'⚠ 缺氧！按空格或点“上浮”':`氧气 ${Math.ceil(oxygen)} / ${BREATH_SECONDS}${p.diving?'':' · 水面恢复'}`}</span><div class="br-oxygen-track"><i style="width:${Math.round(oxygen/BREATH_SECONDS*100)}%"></i></div></div>`:''}`);
            const throwing=p.mode==='throwable';
            const flight=p.vehicle?.kind==='heli',turret=p.vehicle?.kind==='car';
            const fire=this.control('fire',flight||turret?'fire':throwing?'throwable':gun?'fire':p.mode==='knife'?'knife':'fist',turret?'炮台':flight?(gun?'开火':'需装备枪械'):throwing?'投掷':gun?'开火':p.mode==='knife'?'轻击':'拳击','左键',turret?p.vehicle.turretAmmo+' / '+TURRET_CAPACITY:'');
            fire.disabled=p.swimming||p.air!=='ground'||!!p.vehicle&&!(turret?p.vehicle.turretAmmo>0:flight&&gun);
            fire.title='按住攻击；手机上拖动可调整攻击方向';
            const heavy=this.control('heavy','heavy','重击','H',p.mode!=='knife'?'需持刀':p.heavyCooldown>0?p.heavyCooldown.toFixed(1)+'s':'2.5s CD');
            heavy.hidden=false;heavy.disabled=p.swimming||!!p.vehicle||p.mode!=='knife'||p.air!=='ground'||p.cooldown>0||p.heavyCooldown>0;
            heavy.title=p.knife?'切刀后点击重击，或按 H':'先拾取战术刀，再点击底部的近战槽';
            const scope=this.control('scope','scope',p.scoped?'收镜':'开镜','右键',gun?.scope?(this.scopeName(gun)):'此武器无镜');scope.disabled=p.swimming||!!p.vehicle||!gun?.scope||p.air!=='ground';scope.classList.toggle('br-equipped',!!p.scoped);
            const knife=this.control('knife',p.knife?'knife':'fist',p.knife?'战术刀':'徒手','2');
            knife.classList.toggle('br-equipped',p.mode==='knife'||p.mode==='fist');
            const selected=p.guns[p.slot],name=selected?GUNS[selected.key].name:'未装备枪械';
            const slot=this.control('gun','gun',name,'1',selected?`${selected.loaded} / ${p.ammo[GUNS[selected.key].ammo]}`:'拾取后装备');
            slot.classList.toggle('br-equipped',p.mode==='gun');slot.disabled=!p.guns.length;
            this.control('throwable','throwable',this.label(p.throwKind),'3',`${p.grenade||0} 雷 / ${p.smoke||0} 烟`).classList.toggle('br-equipped',throwing);
            this.control('reload','reload',turret?'补弹':p.reload>0?'换弹中':'换弹','R').disabled=turret?(p.vehicle.turretAmmo>=TURRET_CAPACITY||!p.ammo.heavy):p.swimming||!gun||p.reload>0||g.loaded>=gun.clip;
            this.control('bag','bag','背包','B');
            this.control('jump','parachute','跳伞','Space').hidden=this.phase!=='plane';
            this.control('hop','parachute',p.swimming?'上浮':p.vehicle?.kind==='heli'?(p.vehicle.lift===1?'停止上升':'上升'):p.vehicle?'刹车':'跳跃','Space').disabled=p.swimming?!p.diving:!p.vehicle&&(p.jumpHeight>0||p.slideLeft>0);
            this.control('slide','heavy','滑铲','C',p.slideCooldown>0?p.slideCooldown.toFixed(1)+'s':'移动时使用').disabled=p.swimming||p.slideCooldown>0;
            this.control('crouch','fist',p.swimming?(p.diving?'上浮':'潜水'):p.vehicle?.kind==='heli'?(p.vehicle.lift===-1?'停止下降':'下降'):p.crouched?'起立':'蹲下','Z').classList.toggle('br-equipped',!!p.crouched||!!p.diving);
            this.root.querySelector('.br-mobility').hidden=this.phase!=='battle';
            const l=this.nearbyLoot(p)[0],door=this.nearbyDoor(p),car=p.vehicle||this.nearbyVehicle(p);
            this.control('pickup',!l&&door?'door':l?.key==='deathCrate'?'bag':'pickup',p.vehicle?(p.vehicle.kind==='heli'?'离开直升机':p.vehicle.kind==='boat'?'下船':'下车'):l?this.lootText(l):door?(door.doorTarget?'关闭房门':'打开房门'):car?'驾驶'+(VEHICLE_NAMES[car.kind]||'载具'):'附近无物资','F').disabled=(!l&&!door&&!car)||p.air!=='ground';
            if(performance.now()>this.tipUntil){const stairs=this.nearBlocks(p.x-110,p.y-110,p.x+110,p.y+110).find(b=>b.stairs?.length&&distance(p,{x:b.stairs[0].x1,y:b.stairs[0].y1})<105);this.tip.textContent=p.vehicle?`${VEHICLE_NAMES[p.vehicle.kind]} · 速度 ${Math.round(Math.abs(p.vehicle.speed)*.22)}${p.vehicle.kind==='heli'?' · 高度 '+Math.round(p.altitude)+' · 空格上升 / Z 下降':p.vehicle.kind==='boat'?' · 靠岸按 F 下船':' · F 下车'}`:car&&!l&&!door?'按 F 或点击交互按钮驾驶'+VEHICLE_NAMES[car.kind]:l?`附近：${this.lootText(l)}`:door?`按 F ${door.doorTarget?'关门':'开门'}，走动进出房屋`:stairs?(stairs.tower?'高塔入口：沿环绕楼梯登顶，转角平台继续上楼。':'蓝牌楼梯：直接走上去可到房顶，不需要按 F。'):'';}
        }
        drawFeedback(){
            const now=performance.now(),T=this.THREE,p=this.player;
            const project=(x,y,height=45)=>{const v=new T.Vector3(x,height,y).project(this.threeCamera);return {x:(v.x*.5+.5)*this.w,y:(-v.y*.5+.5)*this.h,visible:v.z>=-1&&v.z<=1};};
            this.floaters=(this.floaters||[]).filter(f=>f.until>now);let html='';
            this.floaters.forEach((f,i)=>{const s=project(f.x,f.y,(f.height||0)+50+(850-f.until+now)*.04);if(s.visible)html+=`<b class="br-damage-number ${f.headshot?'br-headshot-number':''}" style="left:${s.x+(i%3-1)*16}px;top:${s.y-(i%2)*13}px">${f.headshot?'爆头 ':''}${f.damage}</b>`;});
            if(now<this.hitUntil){const s=this.firstPerson?{x:this.w/2,y:this.h/2}:this.aimCursor||project(p.x+Math.cos(p.angle)*120,p.y+Math.sin(p.angle)*120,17);html+=`<div class="br-hit-mark" style="left:${s.x}px;top:${s.y}px">✕<small>${this.hitText}</small></div>`;}
            const outside=!this.tutorial&&p.air==='ground'&&distance(p,this.zone)>this.zone.r;
            const hurt=now<this.damageUntil;this.root.classList.toggle('br-under-fire',hurt&&this.damageReason==='遭到敌人攻击');this.root.classList.toggle('br-outside-zone',outside);
            if(hurt||outside){const angle=outside?Math.atan2(this.zone.y-p.y,this.zone.x-p.x):this.damageAngle;const centre=this.firstPerson?{x:this.w/2,y:this.h/2}:project(p.x,p.y,17),to=project(p.x+Math.cos(angle)*100,p.y+Math.sin(angle)*100,17),screenAngle=this.firstPerson?Math.atan2(Math.sin(angle-p.angle),Math.cos(angle-p.angle))-Math.PI/2:Math.atan2(to.y-centre.y,to.x-centre.x);html+=`<div class="br-damage-reason">${outside?`⚠ 圈外持续掉血 · 距安全区 ${Math.ceil(distance(p,this.zone)-this.zone.r)}m，沿蓝色箭头进圈`:this.damageReason+' · 红色箭头指向攻击来源'}</div><b class="br-hit-direction" style="left:${centre.x+Math.cos(screenAngle)*75}px;top:${centre.y+Math.sin(screenAngle)*75}px;color:${outside?'#62d5ff':'#ff665e'};transform:translate(-50%,-50%) rotate(${screenAngle}rad)">➤</b>`;}
            if(this.tutorial){const t=this.tutorial,target=t.step===2?this.trainingLoot:t.step===3||t.step===5?t.dummy:null;if(target){const s=project(target.x,target.y,60);html+=`<div class="br-teaching-arrow" style="left:${s.x}px;top:${s.y}px">⬇<small>${t.step===2?'拾取步枪':'训练兔'}</small></div>`;}}
            if(this.feed?.length)html+=`<div class="br-elimination-feed">${this.feed.join('<br>')}</div>`;
            if(p.scoped)html+=`<div class="br-scope-overlay ${(GUNS[p.guns[p.slot]?.key]?.scope||0)>=3?'br-sniper-scope':'br-red-dot'}"><i></i><b></b><small>${this.scopeName(GUNS[p.guns[p.slot].key])} · 头部伤害 ×2</small></div>`;
            if(this.firstPerson&&!p.swimming&&(!p.vehicle||p.vehicle.kind==='car'||p.vehicle.kind==='heli'&&p.mode==='gun'&&p.guns[p.slot])){const w=p.mode==='gun'&&GUNS[p.guns[p.slot]?.key],size=w?Math.round(clamp(24+this.shotSpread(p,w)*230,24,66)):24;html+=`<div class="br-crosshair" style="width:${size}px;height:${size}px" aria-hidden="true"><i></i><i></i><i></i><i></i></div>`;}
            this.setMarkup(this.overlay,html);
        }
        positionFlightCamera(c,p){
            const altitude=p.altitude||0,heading=p.angle,pitch=p.pitch||0,fx=Math.cos(heading),fy=Math.sin(heading);
            const car=p.vehicle.kind==='car',orbit=clamp((car?.39:.52)-pitch*.83,.23,1.48),reach=(car?140:198)+Math.min(1,Math.abs(p.vehicle.speed||0)/670)*27;
            const back=reach*Math.cos(orbit),rise=reach*Math.sin(orbit),anchor={x:p.x,y:p.y,z:altitude+44};
            const desired={x:p.x-fx*back,y:p.y-fy*back,z:anchor.z+rise};
            const nearby=this.nearBlocks(Math.min(anchor.x,desired.x)-8,Math.min(anchor.y,desired.y)-8,Math.max(anchor.x,desired.x)+8,Math.max(anchor.y,desired.y)+8);
            const clear=t=>{const end={x:anchor.x-fx*back*t,y:anchor.y-fy*back*t,z:anchor.z+rise*t};return !nearby.some(b=>this.segmentStructure(anchor,end,b));};
            let arm=1;
            if(!clear(1)){let lo=0,hi=1;for(let i=0;i<7;i++){const mid=(lo+hi)/2;if(clear(mid))lo=mid;else hi=mid;}arm=Math.max(0,lo-.05);}
            c.position.set(anchor.x-fx*back*arm,anchor.z+rise*arm,anchor.y-fy*back*arm);
            const lead=clamp(70+pitch*48,12,100),lookOffset=clamp(pitch*165-altitude*.055,-285,112);
            c.lookAt(p.x+fx*lead,Math.max(4,altitude+24+lookOffset),p.y+fy*lead);
        }
        drawModels(){
            const T=this.THREE,p=this.player,c=this.firstPerson?this.firstCamera:this.overheadCamera,flight=p.vehicle?.kind==='heli';this.threeCamera=c;this.root.classList.toggle('br-first-person',!!this.firstPerson);
            // 斜俯视正交相机：地形和动物均由同一个 3D 场景绘制。
            const zoom=p.air==='ground'?(p.scoped?.5:1):1.9,halfW=this.firstPerson?1900:this.w/2*zoom,halfH=this.firstPerson?1500:this.h/2*zoom;
            if(!this.firstPerson){c.left=-halfW;c.right=halfW;c.top=halfH;c.bottom=-halfH;}
            const focusY=p.air==='ground'?p.altitude:p.altitude*.25;
            // 普通视野的雾外已经完全看不见，不再绘制整张地图；开镜仍能观察远方。
            const underwater=this.firstPerson&&p.diving;
            if(this.scene.background?.isColor)this.scene.background.setHex(underwater?0x234f60:0x91b6cf);
            if(this.scene.fog){this.scene.fog.color.setHex(underwater?0x234f60:0x91b6cf);this.scene.fog.near=underwater?22:flight&&this.firstPerson?1800:p.scoped?SIZE*.8:1200;this.scene.fog.far=underwater?240:flight&&this.firstPerson?5600:p.scoped?BULLET_RANGE+500:4200;}
            if(this.firstPerson)c.far=underwater?320:flight?5700:p.scoped?BULLET_RANGE+1000:p.air==='ground'?4250:BULLET_RANGE+1000;
            if(this.firstPerson&&(flight||p.vehicle?.kind==='car')){c.aspect=this.w/this.h;c.fov=72;this.positionFlightCamera(c,p);}
            else if(this.firstPerson){const scope=p.scoped&&p.mode==='gun'?GUNS[p.guns[p.slot]?.key]?.scope||1:1;c.fov=2*Math.atan(Math.tan(75*Math.PI/360)/scope)*180/Math.PI;c.aspect=this.w/this.h;const {angle,pitch}=p.mode==='gun'&&!p.vehicle?this.gunAim(p):{angle:p.angle,pitch:p.pitch||0};c.position.set(p.x,this.eyeHeight(p),p.y);c.lookAt(p.x+Math.cos(angle)*Math.cos(pitch)*200,this.eyeHeight(p)+Math.sin(pitch)*200,p.y+Math.sin(angle)*Math.cos(pitch)*200);}else{c.position.set(p.x,1800+focusY,p.y+1150);c.lookAt(p.x,focusY,p.y);}c.updateProjectionMatrix();c.updateMatrixWorld();this.updateViewWeapon();
            this.viewFrustum||=new T.Frustum();this.viewMatrix||=new T.Matrix4();this.viewSphere||=new T.Sphere(new T.Vector3(),70);this.viewFrustum.setFromProjectionMatrix(this.viewMatrix.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
            this.aimScreen=c; // 瞄准输入用地面射线换算，避免斜视后方向跑偏。
            for(const a of this.actors){
                this.viewSphere.center.set(a.x,a.altitude+30,a.y);
                const visible=a.hp>0&&a.air!=='plane'&&!a.vehicle&&!(a.player&&this.firstPerson)&&(a.player||this.viewFrustum.intersectsSphere(this.viewSphere))&&(a.player||!this.smokeBlocks(p,a));
                a.model.visible=visible;
                if(!visible){if(a.chute)a.chute.visible=false;if(a.health)a.health.group.visible=false;continue;}
                a.model.position.set(a.x,this.bodyBase(a),a.y);a.model.scale.y=this.stanceScale(a);this.syncActorWeapon(a);a.model.rotation.y=-a.angle-Math.PI/2;a.model.rotation.x=a.pickPose>0?-.3:0;
                for(let i=0;i<(a.model.userData.legs||[]).length;i++)a.model.userData.legs[i].rotation.x=a.moving&&a.air==='ground'?Math.sin(this.time*(a.swimming?8:13)+(i%2)*Math.PI)*(a.swimming?.85:.35):0;
                if(!a.chute&&a.air==='drop')a.chute=this.makeChute(a.player);
                if(a.chute){a.chute.visible=a.air==='drop';a.chute.position.set(a.x,a.altitude+55,a.y);}
                if(!a.health){
                    const bg=this.box(46,5,2,0x253630),bar=this.box(44,4,3,a.player?0x55ee99:0xff7070);
                    const group=new T.Group();group.add(bg,bar);bar.position.z=2;a.health={group,bar};this.scene.add(group);
                }
                a.health.group.visible=visible;a.health.group.position.set(a.x,this.bodyBase(a)+45,a.y);a.health.group.quaternion.copy(c.quaternion);
                a.health.bar.scale.x=a.hp/MAX_HP;
                a.health.bar.material.color.setHex(a.player?0x55ee99:0xff7070);
            }
            const planeX=200+Math.min(14,this.planeTime)/14*(SIZE-400);
            this.plane.visible=this.planeTime<17;this.plane.position.set(planeX,FLIGHT_HEIGHT+60,SIZE/2);
            this.playerRing.visible=!this.firstPerson;this.playerRing.position.set(p.x,p.altitude+3,p.y);this.playerRing.material.color.setHex(0xffe56d);
            this.aimLine.position.set(p.x,p.altitude+17,p.y);this.aimLine.rotation.y=-p.angle;this.aimLine.visible=p.air==='ground'&&!this.firstPerson;
            const activeLoot=new Set(this.loot);for(const [l,m]of this.lootMeshes)if(!activeLoot.has(l)){this.scene.remove(m);m.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});this.lootMeshes.delete(l);}for(const l of this.loot)if(!this.lootMeshes.has(l))this.makeLootMesh(l);
            for(const b of this.blocks)if(b.roof)b.roof.visible=this.firstPerson||p.inside!==b;
            for(const [l,m] of this.lootMeshes){m.visible=activeLoot.has(l)&&(!l.house||l.house===p.inside||this.firstPerson)&&Math.abs(l.x-p.x)<halfW+100&&Math.abs(l.y-p.y)<halfH*1.5+200;if(m.visible){m.rotation.y=l.key==='deathCrate'?0:this.time*.3;m.position.y=(l.height||0)+(l.key==='deathCrate'?9:8+Math.sin(this.time*2+l.x)*1.2);if(l.key==='deathCrate')this.updateCrateVisual(l,m);}}
            this.zoneMesh.scale.set(this.zone.r,this.zone.r,1);this.zoneMesh.position.set(this.zone.x,5,this.zone.y);
            this.zoneWall.scale.set(this.zone.r,1,this.zone.r);this.zoneWall.position.set(this.zone.x,90,this.zone.y);
            this.syncSwimWake(p);this.syncTransport();this.syncProjectiles();this.syncShotVisuals();this.syncThrowables();
            if(!this.scene.matrixWorldAutoUpdate)for(const object of this.scene.children)if(object.visible&&!object.userData.brStatic)object.updateMatrixWorld();
            this.renderer.render(this.scene,c);
        }
        box(x,y,z,color){return new this.THREE.Mesh(new this.THREE.BoxGeometry(x,y,z),new this.THREE.MeshStandardMaterial({color,roughness:.8}));}
        buildViewWeapon(){
            const T=this.THREE;this.viewWeapon=new T.Group();this.firstCamera.add(this.viewWeapon);
            this.viewGun=new T.Group();const body=this.box(4,4,12,0x394550),barrel=this.box(1.5,1.5,16,0x202a34),grip=this.box(2,6,3,0x806c52);barrel.position.z=-12;grip.position.set(0,-4,3);this.viewGun.add(body,barrel,grip);
            this.viewKnife=new T.Group();const blade=this.box(2,14,1,0xdce9ef),handle=this.box(3,7,2,0x554a40);handle.position.y=-10;this.viewKnife.add(blade,handle);this.viewKnife.rotation.z=-.3;
            this.viewFists=new T.Group();for(const x of [-7,7]){const fist=new T.Mesh(new T.SphereGeometry(3,8,6),new T.MeshStandardMaterial({color:0xc4ad88,roughness:.9}));fist.position.set(x,-2,0);this.viewFists.add(fist);}
            this.viewThrowable=new T.Group();const nade=new T.Mesh(new T.SphereGeometry(4,10,8),new T.MeshStandardMaterial({color:0x617645})),pin=this.box(4,2,2,0x454f53);pin.position.y=4;this.viewThrowable.add(nade,pin);this.viewWeapon.add(this.viewGun,this.viewKnife,this.viewFists,this.viewThrowable);
            this.muzzleFlash=new T.Group();for(let i=0;i<2;i++){const m=new T.Mesh(new T.ConeGeometry(i?1:2,i?4:7,5),new T.MeshBasicMaterial({color:i?0xffefbe:0xff9d39,transparent:true,opacity:i?.95:.65,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.z=i?1:0;this.muzzleFlash.add(m);}this.muzzleFlash.visible=false;this.viewWeapon.add(this.muzzleFlash);
            this.viewWeapon.traverse(o=>{if(o.isMesh){o.renderOrder=100;for(const m of Array.isArray(o.material)?o.material:[o.material]){m.depthTest=false;m.depthWrite=false;}}});
        }
        syncActorWeapon(a){
            const key=a.mode==='gun'?a.guns[a.slot]?.key:a.mode;
            if(a.heldKey===key)return;
            if(a.heldWeapon){a.model.remove(a.heldWeapon);a.heldWeapon.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});a.heldWeapon=null;}
            a.heldKey=key;if(!GUNS[key])return;
            const model=this.weaponModel(key);model.scale.setScalar(.48);model.rotation.y=Math.PI/2;model.position.set(15,19,-7);a.model.add(model);a.heldWeapon=model;
        }
        updateViewWeapon(){
            if(!this.viewWeapon)return;const p=this.player;this.viewWeapon.visible=this.firstPerson&&p.air==='ground'&&p.hp>0&&!p.vehicle&&!p.swimming;
            if(p.mode==='gun'&&p.guns[p.slot]&&this.viewGun.userData.gunKey!==p.guns[p.slot].key){for(const m of [...this.viewGun.children]){m.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});this.viewGun.remove(m);}const model=this.weaponModel(p.guns[p.slot].key);model.rotation.y=Math.PI/2;model.scale.setScalar(.45);model.traverse(o=>{if(o.isMesh){o.renderOrder=100;o.material.depthTest=false;o.material.depthWrite=false;}});this.viewGun.add(model);this.viewGun.userData.gunKey=p.guns[p.slot].key;}
            this.viewGun.visible=p.mode==='gun';this.viewKnife.visible=p.mode==='knife';this.viewFists.visible=p.mode==='fist';this.viewThrowable.visible=p.mode==='throwable';this.viewThrowable.children[0].material.color.setHex(p.throwKind==='smoke'?0xc5d0d7:0x617645);
            const sway=p.moving?Math.sin(this.time*10)*.35:0;
            const swing=p.swing,phase=swing?1-swing.left/swing.total:0,slash=swing?Math.sin(phase*Math.PI):0;
            const equip=p.equipLeft>0?Math.sin(p.equipLeft/.42*Math.PI):0;
            const kick=p.mode==='gun'?(p.gunKick||0):0;
            this.viewWeapon.position.set(p.scoped?0:p.mode==='fist'?0:10,-9+sway+slash*(swing?.heavy?4:1)-equip*15+kick*.9,-23+slash*(swing?.heavy?-7:-3)+equip*6+kick*4.5);
            this.viewWeapon.rotation.x=kick*.12;this.viewWeapon.rotation.y=kick*(p.recoilTargetYaw||0)*2;
            this.viewWeapon.rotation.z=(swing?Math.sin(phase*Math.PI*2)*(swing.heavy?.8:.4):0)+equip*.65;this.viewKnife.rotation.z=-.3+slash*(swing?.heavy?1.6:.8);this.viewWeapon.visible=this.viewWeapon.visible&&!(p.scoped&&(GUNS[p.guns[p.slot]?.key]?.scope||0)>=3);
            if(this.muzzleFlash){const w=GUNS[p.guns[p.slot]?.key],long=w&&['sniper','dmr'].includes(w.kind),compact=w&&['smg','pistol'].includes(w.kind);this.muzzleFlash.visible=p.mode==='gun'&&p.muzzleLeft>0;this.muzzleFlash.position.set(0,1.35,-(long?21:compact?11:17));this.muzzleFlash.scale.setScalar(w?.kind==='sniper'?1.6:1);}
        }
        makeChute(player){
            const T=this.THREE,g=new T.Group();
            const canopy=new T.Mesh(new T.SphereGeometry(43,12,6,0,Math.PI*2,0,Math.PI/2),new T.MeshStandardMaterial({color:player?0x49c8eb:0xe6a86d,side:T.DoubleSide,roughness:.7}));g.add(canopy);
            const pts=[];for(let i=0;i<8;i++){const a=i/8*Math.PI*2;pts.push(new T.Vector3(Math.cos(a)*39,0,Math.sin(a)*39),new T.Vector3(0,-52,0));}
            const geometry=new T.BufferGeometry().setFromPoints(pts);g.add(new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xe9edf2})));this.scene.add(g);return g;
        }
        syncSwimWake(p){
            if(!p.swimming||p.diving||p.hp<=0){if(this.swimWake)this.swimWake.visible=false;return;}
            if(this.swimWake?.parent!==this.scene){
                const T=this.THREE,m=new T.Mesh(new T.RingGeometry(16,21,28),new T.MeshBasicMaterial({color:0xc1f3ff,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide}));
                m.rotation.x=-Math.PI/2;this.swimWake=m;this.scene.add(m);
            }
            const wave=this.swimWake,phase=(this.time*1.9)%1;wave.position.set(p.x,1.1,p.y);wave.scale.setScalar(.8+phase*.65);wave.material.opacity=(p.moving?.42:.24)*(1-phase);wave.visible=true;
        }
        syncTransport(){
            const T=this.THREE;
            for(const v of this.vehicles||[]){
                if(!v.model){
                    const model=new T.Group(),add=(w,h,d,x,y,z,color)=>{const m=this.box(w,h,d,color);m.position.set(x,y,z);model.add(m);};
                    const paint=[0x3a6464,0xb77737,0x54633c][(this.vehicles.indexOf(v))%3];
                    if(v.kind==='boat'){
                        const hull=new T.Mesh(new T.ConeGeometry(19,54,4),new T.MeshStandardMaterial({color:0x155582}));hull.rotation.z=-Math.PI/2;hull.position.set(4,9,0);model.add(hull);
                        add(36,10,29,-8,8,0,0x2582a9);add(18,4,22,-7,15,0,0xeed2a0);add(4,18,24,8,19,0,0x283d4a);add(7,16,12,-28,10,0,0x252c34);
                    }else if(v.kind==='heli'){
                        const pad=new T.Group(),floor=this.box(102,1,102,0x45534f);floor.position.y=.7;pad.add(floor);
                        for(const [w,d,x] of [[4,33,-10],[4,33,10],[24,4,0]]){const stripe=this.box(w,.5,d,0xffd37a);stripe.position.set(x,1.4,0);pad.add(stripe);}
                        this.mergeOpaqueParts(pad);pad.position.set(v.x,0,v.y);this.scene.add(pad);pad.updateMatrixWorld();pad.userData.brStatic=true;pad.visible=!this.tutorial;
                        add(42,20,30,0,22,0,0xb77335);add(15,16,26,20,22,0,0x273c50);add(40,8,8,-32,23,0,0x90522d);add(6,19,8,-51,31,0,0xeea847);
                        for(const z of [-18,18]){add(45,4,4,0,3,z,0x323a40);add(4,14,4,9,10,z,0x323a40);add(4,14,4,-12,10,z,0x323a40);}
                        add(3,9,3,0,35,0,0x2b3438);
                        const rotor=new T.Group();rotor.add(this.box(89,1.7,4,0x30383b),this.box(4,1.7,89,0x30383b));rotor.position.y=40;v.rotor=rotor;
                    }else{
                    add(53,12,33,0,13,0,paint);add(26,14,29,-6,25,0,0x243742);add(29,4,32,-6,33,0,paint);
                    add(5,5,36,28,10,0,0x252b2c);add(4,5,36,-28,10,0,0x252b2c);
                    for(const z of [-12,12]){add(2,5,6,27.5,17,z,0xffe3ac);add(2,5,6,-27,17,z,0xe3463f);}
                    for(const x of [-17,17])for(const z of [-17,17]){const wheel=new T.Mesh(new T.CylinderGeometry(8,8,6,12),new T.MeshStandardMaterial({color:0x202726}));wheel.rotation.x=Math.PI/2;wheel.position.set(x,8,z);model.add(wheel);}
                    add(17,9,17,0,39,0,0x293d45);
                    const pivot=new T.Group(),barrel=new T.Group(),receiver=this.box(14,8,11,0x485c60),tube=this.box(25,4,5,0x2b343b);
                    receiver.position.x=3;tube.position.x=19;barrel.add(receiver,tube);pivot.add(barrel);pivot.position.y=47;
                    const flash=new T.Mesh(new T.ConeGeometry(3,8,5),new T.MeshBasicMaterial({color:0xffaa44}));flash.rotation.z=-Math.PI/2;flash.position.x=35;flash.visible=false;barrel.add(flash);
                    v.turret={pivot,barrel,flash};
                    }
                    this.mergeOpaqueParts(model);if(v.rotor)model.add(v.rotor);if(v.turret)model.add(v.turret.pivot);this.scene.add(model);v.model=model;
                }
                v.model.visible=!this.tutorial;v.model.position.set(v.x,v.height||0,v.y);v.model.rotation.y=-v.angle;
                if(v.rotor&&this.player?.vehicle===v)v.rotor.rotation.y=this.time*22;
                if(v.turret){
                    const active=this.player?.vehicle===v,aim=active?this.gunAim(this.player,true):null;
                    v.turret.pivot.rotation.y=aim?v.angle-aim.angle:0;v.turret.barrel.rotation.z=aim?aim.pitch:0;
                    v.turret.flash.visible=!!active&&v.turretFlash>0;
                }
            }
            for(const d of this.airdrops||[]){
                if(!d.model){
                    d.model=new T.Group();const canopy=this.makeChute(false);canopy.children[0].material.color.setHex(0xe44b55);d.model.add(canopy);canopy.position.y=72;
                    const cargo=this.box(48,32,40,0xd63745),top=this.box(49,7,41,0x267aba);cargo.position.y=16;top.position.y=33;d.model.add(cargo,top);
                    this.scene.add(d.model);
                    d.beacon=new T.Mesh(new T.CylinderGeometry(12,22,360,12,1,true),new T.MeshBasicMaterial({color:0xe276ff,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false}));d.beacon.position.set(d.x,180,d.y);this.scene.add(d.beacon);
                }
                d.model.visible=d.fall>0;d.model.position.set(d.x,FLIGHT_HEIGHT*d.fall/DROP_DESCENT,d.y);d.beacon.visible=d.fall===0&&d.crate.contents.length>0;
            }
        }
        syncThrowables(){
            const T=this.THREE;this.throwMeshes||=new Map();const active=new Set([...(this.throwables||[]),...(this.smokes||[]),...(this.blasts||[])]);
            for(const [object,mesh]of this.throwMeshes)if(!active.has(object)){this.scene.remove(mesh);mesh.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});this.throwMeshes.delete(object);}
            for(const object of active){let mesh=this.throwMeshes.get(object);if(!mesh){
                mesh=new T.Group();if(object.fuse!==undefined){const m=new T.Mesh(new T.SphereGeometry(6,8,6),new T.MeshStandardMaterial({color:object.kind==='smoke'?0xb6c4cd:0x5b703b}));mesh.add(m);}
                else if(object.r){for(let i=0;i<9;i++){const m=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({color:0xa8b2ba,transparent:true,opacity:.6,depthWrite:false}));m.position.set(Math.cos(i*2.4)*85,25+(i%3)*25,Math.sin(i*2.4)*85);m.scale.set(88,65,88);mesh.add(m);}}
                else{const m=new T.Mesh(new T.SphereGeometry(1,14,10),new T.MeshBasicMaterial({color:0xffb348,transparent:true,opacity:.7,depthWrite:false}));mesh.add(m);}
                this.scene.add(mesh);this.throwMeshes.set(object,mesh);
            }
                mesh.position.set(object.x,object.height||0,object.y);
                if(object.r){const growth=Math.min(1,(object.total-object.life)*2),fade=Math.min(1,object.life/2);mesh.scale.setScalar(.3+.7*growth);for(const m of mesh.children)m.material.opacity=.6*fade;}
                else if(object.life!==undefined){mesh.children[0].scale.setScalar(20+(1-object.life/object.total)*140);mesh.children[0].material.opacity=.7*object.life/object.total;}
            }
        }
        syncShotVisuals(){
            const T=this.THREE;
            this.traceMeshes||=[];this.gunSmokeMeshes||=[];
            const axis=this.projectileAxis||=new T.Vector3(0,1,0),direction=this.projectileDirection||=new T.Vector3();
            for(let i=0;i<Math.max(this.traceMeshes.length,(this.shotTraces||[]).length);i++){
                const t=this.shotTraces[i];let mesh=this.traceMeshes[i];if(!t){mesh.visible=false;continue;}
                if(!mesh){mesh=new T.Group();for(const [radius,color,opacity]of [[.95,0xff2606,.2],[.45,0xff641f,.85],[.18,0xff7820,1]]){const m=new T.Mesh(new T.CylinderGeometry(1,1,1,6),new T.MeshBasicMaterial({color,transparent:true,opacity,blending:radius>.9?T.AdditiveBlending:T.NormalBlending,depthWrite:false}));m.scale.set(radius,1,radius);m.userData.baseOpacity=opacity;mesh.add(m);}this.scene.add(mesh);this.traceMeshes.push(mesh);}
                const head=Math.min(t.length,40+t.age/(t.total*.8)*t.length),tail=Math.max(0,head-Math.min(180,t.length*.28)),visibleLength=head-tail;
                mesh.visible=visibleLength>1;const centre=(head+tail)/2/t.length;
                mesh.position.set(t.from.x+(t.to.x-t.from.x)*centre,t.from.height+(t.to.height-t.from.height)*centre,t.from.y+(t.to.y-t.from.y)*centre);
                direction.set(t.to.x-t.from.x,t.to.height-t.from.height,t.to.y-t.from.y).normalize();mesh.quaternion.setFromUnitVectors(axis,direction);mesh.scale.set(1,visibleLength,1);
                for(const m of mesh.children)m.material.opacity=m.userData.baseOpacity*Math.min(1,(1-t.age/t.total)*5);
            }
            if((this.gunSmoke||[]).length&&!this.gunSmokeTexture){
                const size=48,data=new Uint8Array(size*size*4);
                for(let y=0;y<size;y++)for(let x=0;x<size;x++){const dx=(x-size/2)/(size/2),dy=(y-size/2)/(size/2),r=Math.hypot(dx,dy),cloud=clamp((1-r)*1.6,0,1)*( .72+.14*Math.sin(x*.43+y*.19)+.14*Math.cos(y*.51-x*.17)),j=(y*size+x)*4;data[j]=data[j+1]=data[j+2]=255;data[j+3]=Math.round(Math.pow(cloud,1.5)*160);}
                this.gunSmokeTexture=new T.DataTexture(data,size,size,T.RGBAFormat);this.gunSmokeTexture.needsUpdate=true;
            }
            for(let i=0;i<Math.max(this.gunSmokeMeshes.length,(this.gunSmoke||[]).length);i++){
                const s=this.gunSmoke[i];let mesh=this.gunSmokeMeshes[i];if(!s){mesh.visible=false;continue;}
                if(!mesh){mesh=new T.Group();for(let j=0;j<4;j++)mesh.add(new T.Sprite(new T.SpriteMaterial({map:this.gunSmokeTexture,color:0xabb4ba,transparent:true,opacity:0,depthWrite:false})));this.scene.add(mesh);this.gunSmokeMeshes.push(mesh);}
                mesh.visible=true;mesh.position.set(s.x,s.height,s.y);
                mesh.children.forEach((m,j)=>{const age=s.age-.055-j*.04,life=s.total-.055-j*.04,t=clamp(age/life,0,1);m.visible=age>0&&t<1;if(!m.visible)return;const curl=s.seed+j*1.7+age*1.5;m.position.set(Math.sin(curl)*age*5,age*15+j*.4,Math.cos(curl)*age*4);const size=(s.sniper?3:2)+age*(s.sniper?9:7);m.scale.set(size*.65,size*1.45,1);m.material.rotation=s.seed*.15+Math.sin(curl)*.2;m.material.opacity=(s.sniper?.5:.32)*Math.min(1,age*16)*Math.pow(1-t,1.3);});
            }
        }
        syncProjectiles(){
            const T=this.THREE;
            if(!this.bulletMesh){this.bulletMesh=new T.InstancedMesh(new T.CylinderGeometry(.35,.35,12,4),new T.MeshBasicMaterial({color:0xffdf80}),800);this.bulletMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.bulletMesh.frustumCulled=false;this.scene.add(this.bulletMesh);}
            const dummy=this.projectileDummy||=new T.Object3D();this.bulletMesh.count=Math.min(800,this.bullets.length);
            const axis=this.projectileAxis||=new T.Vector3(0,1,0),direction=this.projectileDirection||=new T.Vector3();
            for(let i=0;i<this.bulletMesh.count;i++){const b=this.bullets[i];dummy.position.set(b.x,b.height??17,b.y);direction.set(b.vx,b.vh||0,b.vy).normalize();dummy.quaternion.setFromUnitVectors(axis,direction);dummy.scale.setScalar(this.firstPerson&&b.owner===this.player&&distance(b,this.player)<35?0:1);dummy.updateMatrix();this.bulletMesh.setMatrixAt(i,dummy.matrix);}this.bulletMesh.instanceMatrix.needsUpdate=true;
            // 挥击只更新位置、角度和透明度，不在每帧新建/销毁几何体。
            this.swingMeshes||=[];
            for(let i=0;i<Math.max(this.swingMeshes.length,this.effects.length);i++){
                const e=this.effects[i];let m=this.swingMeshes[i];if(!e){m.visible=false;continue;}
                this.swingGeometry||=new T.RingGeometry(.9,1,28,1,0,.7);this.heavySwingGeometry||=new T.RingGeometry(.8,1,28,1,0,1.4);
                if(!m){m=new T.Mesh(this.swingGeometry,new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide}));this.swingMeshes.push(m);this.scene.add(m);}
                const phase=1-e.time/(e.total||.32);m.visible=true;m.geometry=e.heavy?this.heavySwingGeometry:this.swingGeometry;m.material.color.setHex(e.heavy?0xff8565:0xecf8ff);m.material.opacity=Math.sin(phase*Math.PI)*.9;m.scale.setScalar(e.r);m.rotation.set(-Math.PI/2,0,-e.angle-1.1+phase*1.6);m.position.set(e.owner?.x??e.x,(e.owner?.altitude||0)+22,e.owner?.y??e.y);
            }
        }
        drawMini(){
            const c=this.root.querySelector('.br-minimap').getContext('2d'),s=160/SIZE;c.fillStyle='#315444';c.fillRect(0,0,160,160);
            for(const r of this.regions||[]){c.fillStyle='#'+r.ground.toString(16).padStart(6,'0');c.beginPath();c.ellipse(r.x*s,r.y*s,r.radius*s*1.15,r.radius*s*.95,0,0,Math.PI*2);c.fill();}
            for(const w of this.waters||[]){c.fillStyle='#4d9db6';c.beginPath();c.ellipse(w.x*s,w.y*s,w.rx*s,w.ry*s,0,0,Math.PI*2);c.fill();}
            c.strokeStyle='#c7bfa5';c.lineWidth=1;for(const road of this.roads||[]){c.beginPath();road.points.forEach((p,i)=>i?c.lineTo(p.x*s,p.y*s):c.moveTo(p.x*s,p.y*s));c.stroke();}
            for(const b of this.blocks)if(b.house){c.fillStyle='#e3c7a5';c.fillRect(b.x*s-1,b.y*s-1,2,2);}
            for(const [i,b]of (this.towers||[]).entries()){c.fillStyle='#65d8f6';c.beginPath();c.arc(b.x*s,b.y*s,3,0,Math.PI*2);c.fill();c.font='bold 9px Arial';c.fillStyle='#fff';c.fillText('T'+(i+1),b.x*s+4,b.y*s-3);}
            if(!this.tutorial){for(const v of this.vehicles||[]){c.fillStyle=v.kind==='heli'?'#ffc16e':v.kind==='boat'?'#2789ec':'#84f3ec';if(v.kind==='heli'){c.font='bold 8px Arial';c.fillText('H',v.x*s-2,v.y*s+3);}else c.fillRect(v.x*s-1.5,v.y*s-1.5,3,3);}for(const d of this.airdrops||[]){if(!d.crate.contents.length)continue;const x=d.x*s,y=d.y*s;c.fillStyle='#df83ff';c.strokeStyle='#422250';c.lineWidth=1;c.beginPath();c.moveTo(x,y-5);c.lineTo(x+5,y);c.lineTo(x,y+5);c.lineTo(x-5,y);c.closePath();c.fill();c.stroke();}}
            c.font='bold 7px sans-serif';c.textAlign='center';c.lineWidth=2;for(const r of this.regions||[]){c.strokeStyle='#263a32';c.strokeText(r.name,r.x*s,r.y*s);c.fillStyle='#fff7d4';c.fillText(r.name,r.x*s,r.y*s);}c.textAlign='start';
            c.strokeStyle='#9cdefd';c.lineWidth=1;c.beginPath();c.arc(this.zone.x*s,this.zone.y*s,this.zone.r*s,0,Math.PI*2);c.stroke();c.fillStyle='#ffef72';c.beginPath();c.arc(this.player.x*s,this.player.y*s,4,0,Math.PI*2);c.fill();
        }
        loop(t){if(!this.root.isConnected)return;const elapsed=this.last===null?0:t-this.last,dt=Math.min(.05,elapsed/1000);this.last=t;if(elapsed>=4&&elapsed<=22&&!document.hidden)this.refreshMs=Math.min(this.refreshMs||1000/60,Math.max(1000/120,elapsed));if(elapsed>0&&!document.hidden&&!this.paused)this.smoothedFrameMs=this.smoothedFrameMs?this.smoothedFrameMs*.9+elapsed*.1:elapsed;const start=performance.now();if(!this.paused&&!this.host.settingsOpen()&&this.player&&this.phase!=='ended')this.update(dt);this.draw();if(this.player&&this.phase!=='ended'&&elapsed>0)this.adjustRenderScale(Math.max(elapsed,performance.now()-start));this.frame=requestAnimationFrame(n=>this.loop(n));}
        disposeScene(){const geometries=new Set([this.swingGeometry,this.heavySwingGeometry].filter(Boolean)),materials=new Set();this.scene?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});for(const g of geometries)g.dispose();for(const m of materials)m.dispose();this.gunSmokeTexture?.dispose();this.renderer?.dispose();}
        destroy(){if(document.pointerLockElement===this.canvas)document.exitPointerLock?.();cancelAnimationFrame(this.frame);for(const off of this.listeners)off();this.disposeScene();this.root.remove();this.host.exit();current=null;}
    }
    window.DevourRoyale={weapons:GUNS,open(host){if(!current)current=new Royale(host);}};
})();
