// 独立 5v5 推塔：不读写排位存档，局内金币、装备和等级只在本局生效。
(() => {
    const W=2600,H=2000;
    const LANES=[[[180,1800],[260,1500],[260,300],[900,260],[2050,260],[2420,200]],[[180,1800],[650,1450],[1300,1000],[1950,550],[2420,200]],[[180,1800],[550,1740],[1700,1740],[2340,1700],[2340,600],[2420,200]]].map(l=>l.map(([x,y])=>({x,y})));
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),enemy=s=>s==='blue'?'red':'blue';
    const ROLE={fighter:{name:'战士',hp:780,attack:55,speed:122,range:100},assassin:{name:'刺客',hp:660,attack:62,speed:139,range:95},tank:{name:'坦克',hp:1040,attack:43,speed:108,range:95},marksman:{name:'射手',hp:640,attack:52,speed:126,range:205},mage:{name:'法师',hp:670,attack:48,speed:122,range:180},support:{name:'辅助',hp:760,attack:39,speed:124,range:135}};
    const POSTS={clash:{name:'对抗路',lane:0,role:'fighter'},mid:{name:'中路',lane:1,role:'mage'},farm:{name:'发育路',lane:2,role:'marksman'},jungle:{name:'打野',lane:1,role:'assassin'},support:{name:'游走辅助',lane:2,role:'support'}};
    const ITEM_CATEGORIES={all:'全部',attack:'攻击',skill:'技能',defense:'防御',move:'移动',sustain:'续航'};
    const ITEMS=[
        {id:'claw',name:'利爪护符',category:'attack',cost:180,desc:'攻击 +20',attack:20,stack:true},
        {id:'hide',name:'坚韧护甲',category:'defense',cost:180,desc:'生命 +240，减伤 +6%',hp:240,armor:.06,stack:true},
        {id:'boots',name:'轻足战靴',category:'move',cost:130,desc:'移速 +16',speed:16},
        {id:'fang',name:'猎食獠牙',category:'sustain',cost:240,desc:'攻击 +10，普攻吸血 +10%',attack:10,steal:.1},
        {id:'focus',name:'灵息宝石',category:'skill',cost:220,desc:'冷却缩减 +12%，生命 +100',cdr:.12,hp:100},
        {id:'thorn',name:'荆棘护符',category:'defense',cost:230,desc:'减伤 +8%，反伤 +10%',armor:.08,reflect:.1},
        {id:'blade',name:'巨兽战刃',category:'attack',cost:520,desc:'攻击 +65',attack:65},
        {id:'talons',name:'疾猎双爪',category:'attack',cost:430,desc:'攻击 +38，移速 +8',attack:38,speed:8},
        {id:'spear',name:'破阵长矛',category:'attack',cost:650,desc:'攻击 +68，生命 +180',attack:68,hp:180},
        {id:'orb',name:'星火法珠',category:'skill',cost:360,desc:'技能伤害 +20%，攻击 +12',skillAmp:.2,attack:12},
        {id:'codex',name:'潮汐秘典',category:'skill',cost:480,desc:'技能伤害 +25%，冷却缩减 +10%',skillAmp:.25,cdr:.1},
        {id:'crystal',name:'霜灵结晶',category:'skill',cost:420,desc:'技能伤害 +18%，生命 +260',skillAmp:.18,hp:260},
        {id:'crown',name:'万灵王冠',category:'skill',cost:760,desc:'技能伤害 +45%，攻击 +25',skillAmp:.45,attack:25},
        {id:'heart',name:'巨木之心',category:'defense',cost:440,desc:'生命 +650',hp:650},
        {id:'bulwark',name:'岩山壁垒',category:'defense',cost:580,desc:'生命 +400，减伤 +16%',hp:400,armor:.16},
        {id:'shell',name:'玄甲战壳',category:'defense',cost:520,desc:'生命 +280，减伤 +10%，反伤 +15%',hp:280,armor:.1,reflect:.15},
        {id:'mantle',name:'寒霜披风',category:'defense',cost:390,desc:'生命 +240，减伤 +10%，冷却缩减 +8%',hp:240,armor:.1,cdr:.08},
        {id:'warBoots',name:'铁卫战靴',category:'move',cost:280,desc:'移速 +16，减伤 +8%',speed:16,armor:.08},
        {id:'arcaneBoots',name:'灵风之靴',category:'move',cost:280,desc:'移速 +16，冷却缩减 +10%',speed:16,cdr:.1},
        {id:'bloodfang',name:'赤月獠牙',category:'sustain',cost:540,desc:'攻击 +42，普攻吸血 +18%',attack:42,steal:.18},
        {id:'lifefang',name:'不屈猎心',category:'sustain',cost:510,desc:'生命 +400，攻击 +22，普攻吸血 +12%',hp:400,attack:22,steal:.12},
        {id:'charm',name:'灵泉护符',category:'sustain',cost:370,desc:'生命 +360，冷却缩减 +12%',hp:360,cdr:.12},
        {id:'standard',name:'勇武战旗',category:'attack',cost:570,desc:'攻击 +42，生命 +300，减伤 +6%',attack:42,hp:300,armor:.06},
        {id:'stormguard',name:'风暴护腕',category:'skill',cost:550,desc:'技能伤害 +20%，生命 +300，冷却缩减 +10%',skillAmp:.2,hp:300,cdr:.1}
    ];
    const ANNOUNCEMENTS={
        welcome:{zh:'欢迎来到万兽峡谷！',en:'Welcome to the Beast Arena!',priority:40},
        march:{zh:'全军出击！',en:'Minions have deployed!',priority:40},
        firstBlood:{zh:'第一滴血！',en:'First Blood!',priority:85},
        doubleKill:{zh:'双杀！',en:'Double Kill!',priority:65,context:true,family:'multi'},
        tripleKill:{zh:'三杀！',en:'Triple Kill!',priority:66,context:true,family:'multi'},
        quadraKill:{zh:'四杀！',en:'Quadra Kill!',priority:67,context:true,family:'multi'},
        pentaKill:{zh:'五杀！',en:'Penta Kill!',priority:68,context:true,family:'multi'},
        killingSpree:{zh:'大杀特杀！',en:'Killing Spree!',priority:60,context:true,family:'streak'},
        rampage:{zh:'无坚不摧！',en:'Rampage!',priority:61,context:true,family:'streak'},
        unstoppable:{zh:'势不可挡！',en:'Unstoppable!',priority:62,context:true,family:'streak'},
        godlike:{zh:'横扫千军！',en:'Godlike!',priority:63,context:true,family:'streak'},
        legendary:{zh:'天下无双，超神！',en:'Legendary!',priority:64,context:true,family:'streak'},
        aceEnemy:{zh:'团灭！敌方全员阵亡！',en:'Ace! The enemy team has been wiped out!',priority:80},
        aceAlly:{zh:'我方团灭！',en:'Ace! Your team has been wiped out!',priority:80},
        shutdown:{zh:'终结！',en:'Shut down!',priority:75,context:true},
        enemySlain:{zh:'我方击杀了一名敌人！',en:'An enemy has been slain!',priority:30},
        playerKill:{zh:'你击杀了一名敌人！',en:'You have slain an enemy!',priority:32},
        allySlain:{zh:'我方队友被击杀！',en:'An ally has been slain!',priority:30},
        playerSlain:{zh:'你被击杀了！',en:'You have been slain!',priority:77},
        executed:{zh:'被小兵或防御塔击杀！',en:'Executed!',priority:36,context:true},
        enemyTower:{zh:'摧毁敌方防御塔！',en:'Your team has destroyed the turret!',priority:70},
        allyTower:{zh:'我方防御塔被摧毁！',en:'Our tower has been destroyed!',priority:70},
        baseAttack:{zh:'我方基地正在被攻击，请立即回防！',en:'Our base is under attack! Defend the base!',priority:72},
        victory:{zh:'胜利！',en:'Victory!',priority:100},defeat:{zh:'失败！',en:'Defeat!',priority:100},
        respawn:{zh:'你已复活，重返战场！',en:'You have respawned!',priority:25},
        niceKilling:{zh:'瞬杀高光！',en:'Nice killing!',priority:45,context:true},
        fabulous:{zh:'关键表现！',en:'Fabulous!',priority:46,context:true},
        marvelous:{zh:'完美团战输出！',en:'Marvelous!',priority:47,context:true},
        tyrantKill:{zh:'暴君已被击败！',en:'The Tyrant has been slain!',priority:70,context:true},
        overlordKill:{zh:'主宰已被击败，主宰先锋出击！',en:'The Overlord has been slain! Siege reinforcements incoming!',priority:71,context:true},
        crucialKill:{zh:'抢夺成功！',en:'Your team has reclaimed the crucial kill!',priority:78,context:true}
    };
    // 每个条目包含独立的被动名与三个主动名；行为由相应动物特征决定。
    const NAMES={
        cat:['软垫轻步','利爪连抓','敏捷扑跃','炸毛震慑'],rabbit:['警觉长耳','后腿蹬击','折返跳跃','疾奔脱险'],fox:['灵敏嗅觉','弱点扑咬','折线疾走','尖鸣扰敌'],bear:['厚皮御伤','熊掌重拍','直立防御','震地咆哮'],tiger:['伏击猎手','裂伤爪击','猛虎扑食','虎啸山林'],eagle:['锐利目光','鹰爪撕击','收翼俯冲','展翼压制'],leopard:['潜踪捕猎','豹爪连袭','疾速扑杀','猎杀突围'],phoenix:['余烬复苏','炎羽扫击','烈焰掠行','涅槃火域'],wolf:['群猎呼应','追猎撕咬','迅捷奔袭','长嚎集结'],deer:['机警步伐','鹿角挑击','纵跃突围','群鹿鼓舞'],panda:['厚实皮毛','熊掌推击','团身防守','大地震击'],monkey:['灵巧攀跃','双掌拍击','蹬地跳跃','群猴威吓'],otter:['柔韧皮毛','灵巧抓咬','滑行突进','水獭互助'],owl:['无声飞羽','夜枭抓击','无声俯冲','夜猎威慑'],boar:['坚硬鬃毛','獠牙挑击','野蛮冲撞','群蹄震地'],elephant:['厚重皮肤','长鼻横扫','重踏震地','象群冲阵'],hedgehog:['针刺反伤','蜷缩御敌','刺团滚动','展开震退'],crane:['修长步幅','长喙突刺','振翅跃步','亮翅威慑'],giraffe:['高处警戒','长颈横扫','后蹄重踢','群体警觉'],lion:['协同围猎','狮爪横扫','扑袭猎物','雄狮咆哮'],dog:['群体警戒','扑咬','疾跑包抄','吠叫集结'],raccoon:['灵巧前掌','前掌连抓','敏捷闪避','警戒尖叫'],koala:['厚密绒毛','前爪抓挠','抱紧防守','守护同伴'],sloth:['节能恢复','长爪挥击','蜷身守势','缓息恢复'],kangaroo:['强韧后腿','拳击连打','弹跳飞踢','双足重蹬'],zebra:['群体警觉','后蹄踢击','疾驰突进','斑纹集结'],hippo:['厚皮守护','巨口咬合','重踏','领地怒吼'],rhino:['厚皮犀角','犀角上挑','犀牛冲撞','重踏震慑'],crocodile:['潜伏猎手','巨颚撕咬','低身突进','死亡翻滚'],turtle:['坚硬背甲','探头啃咬','缩壳防御','龟甲震退'],penguin:['密羽保温','尖喙啄击','腹部滑行','群企鹅守护'],dolphin:['声呐定位','吻部撞击','破浪跃冲','群豚声浪'],shark:['猎食嗅觉','锯齿撕咬','摆尾冲击','狂猎突袭'],bat:['回声定位','尖牙噬咬','转翼闪避','回声扰敌'],parrot:['群体示警','钩喙啄击','灵巧振翅','高鸣集结'],llama:['高原耐力','唾液干扰','稳步防守','群体警戒'],goat:['稳固蹄足','羊角顶撞','攀跃突进','后蹄重击'],squirrel:['灵敏反应','门齿啃咬','枝间跳跃','急鸣示警'],africanElephant:['厚皮巨兽','长鼻横扫','象足重踏','象群冲阵'],northeastTiger:['雪林潜猎','裂甲虎爪','伏身扑食','震林虎啸'],seal:['皮下脂肪','前鳍拍击','腹部滑行','群体应答'],whale:['厚脂屏障','巨尾拍击','体躯守护','鲸歌共鸣'],orca:['协作围猎','巨颚扑咬','侧身摆尾','鲸群围攻'],octopus:['软体适应','腕足缠绕','喷墨脱身','八腕擒抱'],jellyfish:['刺细胞','触须蜇刺','毒伞张开','触须毒域'],falcon:['远距视野','利爪抓击','高速俯冲','急转猎袭'],albatross:['滑翔耐力','长喙啄击','借风滑翔','展翼驱敌'],hummingbird:['悬停灵巧','长喙连啄','急停转向','振翼扰敌'],swan:['群体守望','长颈啄击','双翼防守','展翼驱离'],condor:['广域视野','钩喙撕击','高空俯冲','巨翼压迫'],pelican:['宽阔喙囊','巨喙夹击','展翅滑行','群飞护航'],flamingo:['群体警觉','长喙啄击','长腿疾走','展翼威慑'],raven:['敏锐观察','利喙啄击','折翼急转','群鸦扰敌'],pigeon:['归巢本能','啄击','疾速振翅','群飞示警'],goose:['领地守卫','雁喙啄击','展翼冲锋','群雁高鸣'],cockatoo:['羽冠示警','钩喙啄击','展翼回避','羽冠威吓'],kitebird:['巡空视野','鹰爪撕击','盘旋俯冲','展翼截击'],polarBear:['厚脂御寒','熊掌重拍','直立守势','冰原怒吼'],arcticFox:['雪地轻步','突袭扑咬','侧跃闪避','尖鸣扰敌'],walrus:['厚脂护体','长牙顶撞','体躯坚守','群体震慑'],snowOwl:['无声白羽','雪鸮抓击','雪地俯冲','振翼威慑'],muskOx:['密毛护身','角击','群体列阵','冲阵重踏'],arcticHare:['雪地警觉','后腿蹬击','远距跳跃','疾跑脱险'],arcticWolf:['狼群呼应','裂伤撕咬','绕行追猎','冰原长嚎'],puffin:['灵巧潜游','彩喙啄击','振翅滑行','群鸟示警'],narwhal:['深潜耐力','长牙穿刺','破浪冲刺','甩尾震退'],emperorPenguin:['密羽御寒','尖喙啄击','腹部滑行','集群保温'],reindeer:['群体警戒','鹿角挑击','长途奔袭','鹿群集结'],seasonStag:['群鹿引路','星角横扫','纵跃冲锋','万兽呼应'],abyssSwordfish:['流线身躯','长吻刺击','破浪穿刺','旋身摆尾']
    };
    const GROUPS={shell:['hedgehog','turtle'],ink:['octopus'],venom:['jellyfish'],healer:['deer','otter','sloth','penguin','emperorPenguin','reindeer','seasonStag','swan','pigeon','albatross','parrot','cockatoo','pelican'],tank:['bear','polarBear','panda','koala','hippo','elephant','africanElephant','whale','walrus','muskOx'],charge:['rhino','boar','goat','zebra','giraffe','kangaroo','narwhal','abyssSwordfish'],bird:['eagle','owl','snowOwl','falcon','bat','hummingbird','condor','flamingo','raven','goose','kitebird','crane','puffin'],swift:['rabbit','arcticHare','fox','arcticFox','squirrel','monkey','raccoon'],predator:['lion','wolf','arcticWolf','dog','tiger','northeastTiger','leopard','crocodile','shark','orca','dolphin','seal','llama'],fire:['phoenix']};
    const PACKS={
        predator:{role:'fighter',passive:'普攻吸血 6%；附近有友方英雄时伤害提高 8%。',skills:[['cone',1.5,8,140,'前方爪击/撕咬，造成 150% 攻击伤害'],['dash',1.25,10,190,'向前突进，沿途造成 125% 攻击伤害'],['roar',2.2,24,240,'范围咆哮，造成 220% 攻击伤害并减速 1.8 秒']]},
        swift:{role:'assassin',passive:'移动速度提高 6%，脱战后每秒回复 1% 最大生命。',skills:[['cone',1.7,7,125,'前方连续攻击，造成 170% 攻击伤害'],['dash',1,8,230,'敏捷跳跃，沿途造成 100% 攻击伤害'],['haste',1.9,22,210,'周围造成 190% 攻击伤害，自己加速 30% 持续 4 秒']]},
        tank:{role:'tank',passive:'受到的伤害减少 10%。',skills:[['cone',1.6,8,150,'重拍前方，造成 160% 攻击伤害并减速'],['guard',0,12,0,'获得 25% 最大生命护盾，持续 5 秒'],['stomp',2.4,25,210,'重踏范围造成 240% 攻击伤害，并眩晕 1 秒']]},
        shell:{role:'tank',passive:'受到普攻时反弹 20% 实际伤害（反伤不会再次反弹）。',skills:[['reflect',0,11,0,'蜷缩获得 20% 生命护盾，4 秒内反伤提升至 50%'],['dash',1.5,10,180,'翻滚突进，沿途造成 150% 攻击伤害'],['stomp',2,24,210,'展开震退周围敌人，造成 200% 攻击伤害并眩晕 1 秒']]},
        healer:{role:'support',passive:'周围友方英雄每秒回复 0.5% 最大生命，不能叠加。',skills:[['cone',1.6,7,180,'前方攻击，造成 160% 攻击伤害并减速'],['heal',0,12,220,'回复范围友军 14% 最大生命'],['rally',0,28,280,'范围友军回复 20% 生命并获得 15% 生命护盾，持续 5 秒']]},
        charge:{role:'fighter',passive:'移动时受到伤害减少 8%。',skills:[['cone',1.7,8,150,'角击/踢击，造成 170% 攻击伤害'],['dash',1.7,11,240,'冲撞路径敌人，造成 170% 攻击伤害并减速'],['stomp',2.5,26,220,'范围重击，造成 250% 攻击伤害并眩晕 1 秒']]},
        bird:{role:'marksman',passive:'远程普攻，移动速度提高 5%。',skills:[['cone',1.65,7,230,'朝前抓啄，造成 165% 攻击伤害'],['dash',1.2,9,230,'俯冲/疾走突进，造成 120% 攻击伤害'],['roar',2.3,24,270,'展翼扰敌，范围造成 230% 攻击伤害并减速 1.8 秒']]},
        ink:{role:'mage',passive:'触腕普攻造成伤害后回复自身 4 点生命。',skills:[['pull',1.6,8,220,'腕足缠绕，造成 160% 攻击伤害，拉近并定身 0.8 秒'],['ink',1,12,240,'留下墨汁区域 5 秒，敌人减速 40%，自身加速 30%'],['stomp',2.7,25,210,'八腕范围擒抱，造成 270% 攻击伤害并眩晕 1 秒']]},
        venom:{role:'mage',passive:'普攻附带 3 秒毒伤，每秒造成 12% 攻击伤害（刷新不叠层）。',skills:[['poison',1.5,8,240,'触须蜇刺，造成 150% 攻击伤害并中毒'],['guard',0,12,0,'张伞获得 25% 最大生命护盾，持续 5 秒'],['venom',2.1,26,270,'释放 5 秒毒域，造成 210% 攻击伤害，持续触发毒伤并减速']]},
        fire:{role:'mage',passive:'脱战后每秒回复 1% 最大生命。',skills:[['wave',1.8,8,360,'发射火羽波，对路径敌人造成 180% 攻击伤害'],['dash',1.2,10,220,'烈焰掠行，沿途造成 120% 攻击伤害'],['rally',0,30,250,'涅槃火域，范围友军回复 20% 生命并获得 15% 生命护盾']]}
    };
    function kit(key){const group=Object.keys(GROUPS).find(g=>GROUPS[g].includes(key))||'predator',p=PACKS[group],names=NAMES[key]||['生存本能','本能攻击','敏捷行动','领地守护'];const result={group,role:['owl','snowOwl','raven'].includes(key)?'mage':key==='bat'?'assassin':p.role,passive:{name:names[0],desc:p.passive},skills:p.skills.map(([effect,scale,cd,range,desc],i)=>({name:names[i+1],effect,scale,cd,range,desc,unlock:i===2?4:1,icon:['Ⅰ','Ⅱ','Ⅲ'][i]}))};
        const change=(i,effect,scale,range,desc)=>Object.assign(result.skills[i],{effect,scale,range,desc});
        if(['elephant','africanElephant','hippo'].includes(key))change(1,'stomp',1.5,170,'原地重踏，造成 150% 攻击伤害并眩晕 1 秒');
        if(['elephant','africanElephant'].includes(key))change(2,'dash',2.5,300,'象群冲锋，沿途造成 250% 攻击伤害并减速');
        if(key==='hippo')change(2,'roar',2.4,230,'领地怒吼，范围造成 240% 攻击伤害并减速');
        if(key==='giraffe')change(1,'cone',2,160,'后蹄重踢，朝瞄准方向造成 200% 攻击伤害并减速');
        if(['koala','whale'].includes(key))change(2,'rally',0,270,'守护范围同伴，回复 20% 生命并获得 15% 生命护盾');
        if(['parrot','cockatoo','albatross','pelican','pigeon','otter','penguin','emperorPenguin','deer','reindeer','seasonStag'].includes(key))change(1,'dash',1,210,'滑行/纵跃突进，沿途造成 100% 攻击伤害并减速');
        return result;
    }
    function lanePoint(index,t){const l=LANES[index],lengths=l.slice(1).map((p,i)=>dist(p,l[i])),total=lengths.reduce((a,b)=>a+b,0);let n=clamp(t,0,1)*total;for(let i=0;i<lengths.length;i++){if(n<=lengths[i])return {x:l[i].x+(l[i+1].x-l[i].x)*n/lengths[i],y:l[i].y+(l[i+1].y-l[i].y)*n/lengths[i]};n-=lengths[i];}return {...l[l.length-1]};}
    let current;
    class Moba {
        constructor(host){
            this.host=host;this.catalog=host.heroes().map(h=>({...h,kit:kit(h.key)}));this.root=document.createElement('section');this.root.id='mobaRoot';
            this.root.innerHTML='<canvas class="mb-view"></canvas><div class="mb-score"></div><canvas class="mb-map" width="180" height="140"></canvas><div class="mb-banner" aria-live="polite"></div><div class="mb-top"><button data-action="voice">播报</button><button data-action="help">规则</button><button data-action="pause">暂停</button></div><div class="mb-stats"></div><div class="mb-stick"><i></i><span>移动</span></div><div class="mb-fight"><button data-action="skill0" class="mb-skill s0">Ⅰ</button><button data-action="skill1" class="mb-skill s1">Ⅱ</button><button data-action="skill2" class="mb-skill s2">Ⅲ</button><button data-action="attack" class="mb-attack">普攻</button></div><div class="mb-tools"><button data-action="shop">装备</button><button data-action="recall">回城 B</button><button data-action="details">技能 I</button></div><div class="mb-labels"></div><div class="mb-modal"></div>';
            document.getElementById('gameContainer').append(this.root);this.canvas=this.root.querySelector('.mb-view');this.modal=this.root.querySelector('.mb-modal');this.root.querySelector('.mb-top').insertAdjacentHTML('afterbegin','<button data-action="settings">设置</button>');this.root.querySelector('.mb-fight').insertAdjacentHTML('beforeend',[0,1,2].map(i=>`<button data-action="learn${i}" class="mb-learn l${i}" aria-label="升级${i+1}技能">+</button>`).join(''));this.listeners=[];this.root.querySelector('.mb-tools').insertAdjacentHTML('beforeend','<button data-action="roster">阵容</button>');this.input={x:0,y:0,keys:{},attack:false};this.voice=localStorage.getItem('mobaVoice')!=='off';this.voiceLanguage='en';localStorage.setItem('mobaVoiceLanguage','en');this.phase='select';this.paused=false;this.last=null;this.bind();this.resize();this.select();this.frame=requestAnimationFrame(t=>this.loop(t));
        }
        on(el,event,fn){el.addEventListener(event,fn);this.listeners.push(()=>el.removeEventListener(event,fn));}
        select(selected=this.catalog.find(h=>h.owned)?.key||this.catalog[0].key){
            const changed=this.selected!==selected;this.selected=selected;const h=this.catalog.find(h=>h.key===selected);
            if(changed||!this.selectedPost)this.selectedPost={mage:'mid',marksman:'farm',assassin:'jungle',support:'support'}[h.kit.role]||'clash';
            this.modal.hidden=false;this.modal.innerHTML=`<div class="mb-card"><h2>5v5 · 万兽峡谷</h2><p class="mb-muted">三路推塔，摧毁基地获胜。六大职业、五个分路；局外战力不带入。</p><div class="mb-pick-layout"><div class="mb-hero-list">${this.catalog.map(x=>`<button data-hero="${x.key}" class="${x.key===selected?'selected':''}"><span class="mb-hero-icon">${x.icon}</span><span class="mb-hero-name">${x.name}</span><small>${ROLE[x.kit.role].name}${x.owned?'':' · 未拥有'}</small></button>`).join('')}</div><div class="mb-preview"><h3><span class="mb-hero-icon">${h.icon}</span> ${h.name} · ${ROLE[h.kit.role].name}</h3><p>选择你的分路（AI会补齐其余位置）：</p><div class="mb-posts">${Object.entries(POSTS).map(([id,p])=>`<button data-post="${id}" class="${id===this.selectedPost?'selected':''}">${p.name}</button>`).join('')}</div>${this.kitMarkup(h.kit)}<p class="mb-muted">Q/E/R施法，1/2/3加点；手机点技能旁的“+”。开局只有1点，可选一技能或二技能，4级可学大招。WASD/摇杆移动，空格普攻，B回城，I说明。</p><button data-action="start" ${h.owned?'':'disabled'}>选择并开战</button><button data-action="exit">返回大厅</button></div></div></div>`;
            this.modal.querySelectorAll('[data-hero]').forEach(b=>b.onclick=()=>this.select(b.dataset.hero));
            this.modal.querySelectorAll('[data-post]').forEach(b=>b.onclick=()=>{this.selectedPost=b.dataset.post;this.select(selected);});
        }
        kitMarkup(k){return `<p class="mb-muted">一个被动 · 三个主动技能，升级获得技能点。</p><div class="mb-ability"><b>被动 · ${k.passive.name}</b><p>${k.passive.desc}</p></div>`+k.skills.map((s,i)=>`<div class="mb-ability"><b>${['Q','E','R'][i]} · ${s.name}</b><p>${s.desc} · 冷却 ${s.cd} 秒 · ${s.unlock}级可加点</p></div>`).join('');}
        start(){
            if(!this.host.ready()){this.toast('3D资源还在加载，请稍后再试。');return;}
            this.THREE=this.host.three();const T=this.THREE;this.scene=new T.Scene();this.scene.background=new T.Color(0x31594a);this.scene.add(new T.HemisphereLight(0xf4ffff,0x27403a,2.3));const sun=new T.DirectionalLight(0xfff1d1,2.2);sun.position.set(-400,1000,200);this.scene.add(sun);
            this.renderer=new T.WebGLRenderer({canvas:this.canvas,antialias:true});this.renderer.setPixelRatio(Math.min(2.5,Math.max(1.5,devicePixelRatio||1)));this.camera=new T.OrthographicCamera(-1,1,1,-1,1,6000);this.camera.up.set(0,0,-1);
            this.units=[];this.structures=[];this.projectiles=[];this.effects=[];this.zones=[];this.floaters=[];this.kills={blue:0,red:0};this.firstBlood=false;this.time=0;this.wave=0;this.nextWave=8;this.paid=false;this.announcementQueue=[];this.announcementHistory=[];this.currentAnnouncement=null;this.combatLog=[];
            this.siegeWaves={blue:0,red:0};this.buildMap();this.buildJungle();this.spawnRosters();this.host.start?.(this.selected);this.phase='battle';this.modal.hidden=true;this.resize();this.announceEvent('welcome');
            if(localStorage.getItem('mobaTutorialV2')!=='1')this.help(true);
        }
        hero(type,side,slot,player=false){
            const h=this.catalog.find(h=>h.key===type),k=h.kit,r=ROLE[k.role],home=this.home(side);const u={kind:'hero',type,name:h.name,kit:k,side,player,lane:[1,0,0,2,2][slot],x:home.x+(slot%3-1)*35,y:home.y+(Math.floor(slot/3)-1)*35,r:20,angle:side==='blue'?-Math.PI/4:Math.PI*.75,level:1,xp:0,maxHp:r.hp,hp:r.hp,attack:r.attack,speed:r.speed,range:r.range,armor:0,cdr:0,steal:k.group==='predator'?.06:0,reflect:k.group==='shell'?.2:0,gold:300,items:[],cooldown:0,cd:[0,0,0],ranks:[0,0,0],skillPoints:1,post:'clash',laneProgress:side==='blue'?0:1,redBuff:0,blueBuff:0,tyrantBuff:0,kills:0,deaths:0,assists:0,respawn:0,shield:0,shieldTime:0,stun:0,slow:0,slowTime:0,haste:0,recall:0,combatAt:-10,buff:0,think:0,hitters:new Map()};
            if(k.group==='swift')u.speed*=1.06;if(k.group==='bird')u.speed*=1.05;
            u.model=this.host.createModel(type,player);const size=new TSize(this.THREE,u.model);u.model.scale.multiplyScalar(40/Math.max(size.max,1));this.scene.add(u.model);this.units.push(u);return u;
        }
        home(side){return side==='blue'?{x:180,y:1800}:{x:2420,y:200};}
        spawnRosters(){
            const selected=this.catalog.find(h=>h.key===this.selected),post=this.selectedPost||({mage:'mid',marksman:'farm',assassin:'jungle',support:'support'}[selected.kit.role]||'clash');
            const pick=role=>{const pool=this.catalog.filter(h=>h.kit.role===role);return (pool.length?pool:this.catalog)[Math.floor(Math.random()*(pool.length||this.catalog.length))].key;};
            Object.entries(POSTS).forEach(([id,p],i)=>{for(const side of ['blue','red']){
                const player=side==='blue'&&id===post,type=player?selected.key:pick(id===post?selected.kit.role:p.role),u=this.hero(type,side,i,player);
                u.post=id;u.lane=p.lane;u.laneProgress=side==='blue'?0:1;if(player)this.player=u;else this.autoLearn(u);
            }});
        }
        buildJungle(){
            this.siegeWaves||={blue:0,red:0};
            for(const side of ['blue','red'])for(const [type,x,y]of [['red',800,1350],['blue',650,850],['small',450,1100],['small',1000,1500]]){
                this.createMonster(type,side==='blue'?x:W-x,side==='blue'?y:H-y,side,12);
            }
            this.createMonster('tyrant',1000,650,null,120);this.createMonster('overlord',1600,1350,null,180);
        }
        createMonster(type,x,y,homeSide,spawnAt){
            const boss=['tyrant','overlord'].includes(type),hp=type==='overlord'?9000:type==='tyrant'?6500:type==='small'?650:1100;
            const u={kind:'monster',campType:type,name:{red:'赤焰兽 · 红buff',blue:'灵泉兽 · 蓝buff',small:'林地野兽',tyrant:'暴君',overlord:'主宰'}[type],side:'neutral',homeSide,x,y,homeX:x,homeY:y,r:boss?45:25,maxHp:hp,hp:0,attack:boss?105:24,range:boss?125:70,speed:boss?62:78,cooldown:0,angle:0,spawnAt,respawnAt:spawnAt,boss,damageBySide:{blue:0,red:0}};
            const T=this.THREE,color={red:0xe45b43,blue:0x4e9eff,small:0x9a9570,tyrant:0xe9b747,overlord:0x9d6cff}[type],g=new T.Group();
            const body=new T.Mesh(new T.SphereGeometry(boss?48:27,14,10),new T.MeshStandardMaterial({color,roughness:.6}));body.scale.set(1,boss?1.1:.8,1.3);body.position.y=boss?48:25;g.add(body);
            for(const dx of [-1,1]){const horn=new T.Mesh(new T.ConeGeometry(boss?12:6,boss?65:25,8),new T.MeshStandardMaterial({color:0xdde6de,emissive:color,emissiveIntensity:.25}));horn.position.set(dx*(boss?29:18),boss?100:51,0);horn.rotation.z=-dx*.35;g.add(horn);}
            for(const dx of [-1,1]){for(const z of [-1,1]){const leg=this.box(boss?22:12,boss?36:18,boss?26:14,color);leg.position.set(dx*(boss?35:20),boss?18:9,z*(boss?32:18));g.add(leg);}const eye=new T.Mesh(new T.SphereGeometry(boss?6:3,8,6),new T.MeshBasicMaterial({color:0xfff3c5}));eye.position.set(dx*(boss?20:12),boss?63:32,boss?55:33);g.add(eye);}const jaw=this.box(boss?49:27,boss?20:10,boss?40:20,color);jaw.position.set(0,boss?36:19,boss?57:31);g.add(jaw);
            if(boss)for(let i=0;i<4;i++){const spike=new T.Mesh(new T.OctahedronGeometry(12),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.8}));spike.position.set(0,80-i*6,20+i*14);g.add(spike);}
            u.model=g;g.visible=false;g.position.set(x,0,y);this.scene.add(g);this.units.push(u);
            const pit=new T.Mesh(new T.RingGeometry(boss?85:46,boss?100:54,48),new T.MeshBasicMaterial({color,transparent:true,opacity:.45,side:T.DoubleSide}));pit.rotation.x=-Math.PI/2;pit.position.set(x,4,y);this.scene.add(pit);return u;
        }
        updateJungle(dt){
            for(const m of this.units.filter(u=>u.kind==='monster'))if(m.hp<=0&&this.time>=m.respawnAt){
                m.hp=m.maxHp;m.x=m.homeX;m.y=m.homeY;m.cooldown=1;m.target=null;m.damageBySide={blue:0,red:0};m.poison=null;m.stun=0;m.slowTime=0;m.warning=0;m.lastHitAt=-100;m.model.visible=true;
                if(m.boss)this.toast(`${m.name}已刷新，河道野区可争夺！`);
            }
        }
        monsterAI(m,dt){
            const target=m.target,home={x:m.homeX,y:m.homeY};
            if(!target||target.hp<=0||dist(target,home)>310||this.time-m.lastHitAt>6){
                m.target=null;m.warning=0;m.damageBySide={blue:0,red:0};this.heal(m,m.maxHp*.16*dt);
                if(dist(m,home)>5){const a=Math.atan2(home.y-m.y,home.x-m.x);this.move(m,Math.cos(a)*m.speed,Math.sin(a)*m.speed,dt);}return;
            }
            const d=dist(m,target),a=Math.atan2(target.y-m.y,target.x-m.x);
            if(m.warning>0){m.warning-=dt;if(m.warning<=0){for(const h of this.units)if(h.kind==='hero'&&h.hp>0&&dist(h,m)<190)this.hurt(h,m.attack+h.maxHp*.045,m);this.effect('stomp',m.x,m.y,190,'neutral',.65);m.abilityAt=this.time+7;}return;}
            if(m.boss&&this.time>=(m.abilityAt||0)){m.warning=1;this.effect('bossWarning',m.x,m.y,190,'neutral',1);return;}
            if(d>m.range){this.move(m,Math.cos(a)*m.speed,Math.sin(a)*m.speed,dt);}
            else if(m.cooldown<=0){m.cooldown=1.35;m.swing=.3;this.hurt(target,m.attack*(this.time<120&&m.homeSide&&target.side!==m.homeSide?1.5:1),m);this.effect('slash',target.x,target.y,45,'neutral',.35,a);}
        }
        defeatMonster(m,source){
            m.hp=0;m.target=null;m.respawnAt=this.time+(m.boss?180:m.campType==='small'?55:90);m.model.visible=false;this.effect('burst',m.x,m.y,m.boss?130:65,'neutral',.8);
            if(source?.kind!=='hero')return;
            if(!m.boss){this.gain(source,m.campType==='small'?180:320,m.campType==='small'?75:120);if(m.campType==='red'||m.campType==='blue'){source[m.campType+'Buff']=70;if(source.player)this.toast(`获得${m.campType==='red'?'红buff：普攻增伤、减速':'蓝buff：冷却缩减20%、持续回复'}，持续70秒`);}return;}
            const side=source.side;for(const h of this.units)if(h.kind==='hero'&&h.side===side){this.gain(h,180,150);if(m.campType==='tyrant'){h.tyrantBuff=60;h.shield=Math.max(h.shield||0,h.maxHp*.15);h.shieldTime=15;}}
            if(m.campType==='overlord'){this.siegeWaves||={blue:0,red:0};this.siegeWaves[side]=3;}
            this.announceEvent(m.campType==='tyrant'?'tyrantKill':'overlordKill',{actor:source,side});
            if((m.damageBySide[enemy(side)]||0)>=m.maxHp*.25&&(m.damageBySide[enemy(side)]||0)>(m.damageBySide[side]||0))this.announceEvent('crucialKill',{actor:source,side,detail:`抢下${m.name}`});
        }
        laneProjection(u){
            const path=LANES[u.lane],lengths=path.slice(1).map((p,i)=>dist(p,path[i])),total=lengths.reduce((a,b)=>a+b,0);let best={distance:Infinity,t:0},offset=0;
            for(let i=0;i<lengths.length;i++){const a=path[i],b=path[i+1],dx=b.x-a.x,dy=b.y-a.y,k=clamp(((u.x-a.x)*dx+(u.y-a.y)*dy)/(lengths[i]**2),0,1),p={x:a.x+k*dx,y:a.y+k*dy},d=dist(u,p);if(d<best.distance)best={distance:d,t:(offset+k*lengths[i])/total};offset+=lengths[i];}return best;
        }
        laneGoal(u,retreat=false){
            const sign=u.side==='blue'?1:-1,projection=this.laneProjection(u),path=LANES[u.lane];
            if(retreat)return this.laneWaypoint(u,clamp(projection.t-sign*.025,0,1),-sign);
            const tower=this.pushTarget(u),front=tower?this.laneProjection({...tower,lane:u.lane}).t:u.side==='blue'?1:0;
            const safe=!tower||tower.kind==='base'||this.units.some(m=>m.kind==='minion'&&m.side===u.side&&m.hp>0&&dist(m,tower)<tower.range);
            const limit=clamp(front-sign*(safe?0:.07),0,1),next=projection.t+sign*.018,t=sign>0?Math.min(next,limit):Math.max(next,limit);
            // 远离路线时先回到本路，不直穿敌方野区。
            return this.laneWaypoint(u,projection.distance>110?projection.t:t,sign);
        }
        laneWaypoint(u,t,direction){
            // 路线中心有己方塔时，目标要落在塔的另一侧，不能落进塔身。
            let p=lanePoint(u.lane,t);
            for(let i=0;i<20&&this.structures.some(s=>s.hp>0&&s.side===u.side&&s.kind==='tower'&&dist(p,s)<u.r+s.r+14);i++){
                t=clamp(t+direction*.008,0,1);p=lanePoint(u.lane,t);
            }
            return p;
        }
        jungleGoal(u){
            const own=this.units.filter(m=>m.kind==='monster'&&m.homeSide===u.side&&m.hp>0).sort((a,b)=>dist(u,a)-dist(u,b));
            const objective=this.time>200&&u.level>=5&&u.hp/u.maxHp>.7?this.units.find(m=>m.kind==='monster'&&m.boss&&m.hp>0&&this.units.filter(h=>h.kind==='hero'&&h.side===u.side&&h.hp>0&&dist(h,m)<600).length>=2):null;
            if(objective)return objective;
            if(own.length)return own[0];
            if(this.time<120){const waiting=this.units.filter(m=>m.kind==='monster'&&m.homeSide===u.side).sort((a,b)=>a.respawnAt-b.respawnAt||dist(u,a)-dist(u,b))[0];if(waiting)return {x:waiting.homeX,y:waiting.homeY};}
            return this.laneGoal(u);
        }
        tower(side,lane,t,outer){const p=lanePoint(lane,t),u={kind:'tower',side,lane,outer,x:p.x,y:p.y,r:27,maxHp:1800,hp:1800,attack:145,range:280,cooldown:0};this.structures.push(u);return u;}
        buildMap(){
            const T=this.THREE,ground=this.box(W,6,H,0x436e50);ground.position.set(W/2,-5,H/2);this.scene.add(ground);
            for(const path of LANES)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],road=this.box(dist(a,b)+35,2,105,0x9d9d77);road.position.set((a.x+b.x)/2,0,(a.y+b.y)/2);road.rotation.y=-Math.atan2(b.y-a.y,b.x-a.x);this.scene.add(road);}
            const river=new T.Mesh(new T.PlaneGeometry(2600,130),new T.MeshStandardMaterial({color:0x438d9d,roughness:.25,metalness:.15,transparent:true,opacity:.65}));river.rotation.set(-Math.PI/2,0,-.64);river.position.set(1300,2,1000);this.scene.add(river);
            for(let i=0;i<72;i++){const x=100+Math.random()*(W-200),y=100+Math.random()*(H-200);if([[800,1350],[650,850],[450,1100],[1000,1500],[1800,650],[1950,1150],[2150,900],[1600,500],[1000,650],[1600,1350]].some(([a,b])=>Math.hypot(x-a,y-b)<145))continue;if(LANES.some((l,n)=>Array.from({length:35},(_,j)=>lanePoint(n,j/34)).some(p=>dist(p,{x,y})<125)))continue;const trunk=this.box(7,26,7,0x6a5641);trunk.position.set(x,13,y);const crown=new T.Mesh(new T.ConeGeometry(29,72,7),new T.MeshStandardMaterial({color:0x244e3c}));crown.position.set(x,54,y);this.scene.add(trunk,crown);}
            for(const side of ['blue','red']){const c=side==='blue'?0x52caff:0xff6b70,p=this.home(side),pad=new T.Mesh(new T.CircleGeometry(125,40),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.2}));pad.rotation.x=-Math.PI/2;pad.position.set(p.x,3,p.y);this.scene.add(pad);
                const core={kind:'base',side,x:p.x,y:p.y,r:40,maxHp:4200,hp:4200,range:0};this.structures.push(core);
                for(let lane=0;lane<3;lane++){this.tower(side,lane,side==='blue'?.18:.82,false);this.tower(side,lane,side==='blue'?.38:.62,true);}
            }
            for(const u of this.structures){const g=new T.Group(),color=u.side==='blue'?0x47aee8:0xe66774;const pedestal=this.box(u.kind==='base'?80:50,16,u.kind==='base'?80:50,0x8d968e);pedestal.position.y=8;g.add(pedestal);const body=this.box(u.kind==='base'?45:27,u.kind==='base'?60:90,u.kind==='base'?45:27,color);body.position.y=u.kind==='base'?46:60;g.add(body);const crystal=new T.Mesh(new T.OctahedronGeometry(u.kind==='base'?33:19),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.6}));crystal.position.y=u.kind==='base'?92:119;g.add(crystal);g.position.set(u.x,0,u.y);this.scene.add(g);u.model=g;}
        }
        box(w,h,d,c){return new this.THREE.Mesh(new this.THREE.BoxGeometry(w,h,d),new this.THREE.MeshStandardMaterial({color:c,roughness:.8}));}
        spawnWave(){this.wave++;for(const side of ['blue','red'])for(let lane=0;lane<3;lane++)for(let i=0;i<3;i++){
            const p=lanePoint(lane,side==='blue'?0:1),siege=(this.siegeWaves?.[side]||0)>0,cannon=i===2&&(this.wave%3===0||siege),growth=(1+Math.floor(this.wave/5)*.12)*((this.siegeWaves?.[side]||0)>0?1.4:1),hp=(cannon?460:260)*growth,u={kind:'minion',siege:siege&&i===2,side,lane,x:p.x+(i-1)*17,y:p.y+(i-1)*17,r:cannon?15:11,hp,maxHp:hp,attack:(cannon?38:24)*growth,speed:72,range:cannon?160:i===2?145:58,cooldown:i*.25,progress:side==='blue'?0:1,level:1};
            const g=new this.THREE.Group(),body=this.box(cannon?24:16,cannon?23:19,cannon?30:16,side==='blue'?0x66bcef:0xf57a85);body.position.y=12;g.add(body);if(u.siege){body.scale.set(1.35,1.5,1.35);const crest=new this.THREE.Mesh(new this.THREE.OctahedronGeometry(12),new this.THREE.MeshStandardMaterial({color:0xbc88ff,emissive:0x7c4aff,emissiveIntensity:.7}));crest.position.y=40;g.add(crest);}u.model=g;this.scene.add(g);this.units.push(u);
        }for(const side of ['blue','red'])if(this.siegeWaves?.[side]>0)this.siegeWaves[side]--;if(this.wave===1)this.announceEvent('march');}
        structuresOpen(u){if(u.kind==='base')return [0,1,2].some(lane=>!this.structures.some(t=>t.kind==='tower'&&t.side===u.side&&t.lane===lane&&t.hp>0));if(!u.outer)return !this.structures.some(t=>t.kind==='tower'&&t.side===u.side&&t.lane===u.lane&&t.outer&&t.hp>0);return true;}
        enemies(a,range,heroesOnly=false,neutral=false){return this.units.filter(b=>b.side!==a.side&&b.hp>0&&(b.kind!=='monster'||neutral)&&(!heroesOnly||b.kind==='hero')&&dist(a,b)<range);}
        nearest(a,range){return this.enemies(a,range).sort((b,c)=>dist(a,b)-dist(a,c))[0];}
        attack(a,target){if(a.hp<=0||a.cooldown>0||a.stun>0||a.recall>0)return;target=target||this.nearest(a,a.range+20)||(a.kind==='hero'?this.enemies(a,a.range+35,false,true).filter(b=>b.kind==='monster').sort((b,c)=>dist(a,b)-dist(a,c))[0]:null)||this.structures.filter(b=>b.side!==a.side&&b.hp>0&&this.structuresOpen(b)&&dist(a,b)<a.range+b.r).sort((b,c)=>dist(a,b)-dist(a,c))[0];if(!target||dist(a,target)>a.range+(target.r||0))return;
            a.angle=Math.atan2(target.y-a.y,target.x-a.x);a.cooldown=a.kind==='hero'?.7:.9;a.swing=.25;const coordinated=a.kind==='hero'&&a.kit.group==='predator'&&this.units.some(u=>u!==a&&u.kind==='hero'&&u.side===a.side&&u.hp>0&&dist(u,a)<180);const power=a.attack*(a.buff>0?1.15:1)*(a.tyrantBuff>0?1.1:1)*(coordinated?1.08:1);this.hurt(target,power*(a.redBuff>0?1.08:1),a,{basic:true});if(a.redBuff>0){target.slow=Math.max(target.slow||0,.15);target.slowTime=2;}this.effect('slash',target.x,target.y,32,a.side,.3,a.angle);
            if(a.kind==='hero'&&target.kind!=='tower'&&target.kind!=='base'){this.heal(a,power*(a.steal||0));if(a.kit.group==='ink')this.heal(a,4);if(a.kit.group==='venom')this.poison(target,a);}
            if(target.kind==='hero'&&a.kind==='hero')for(const tower of this.structures)if(tower.kind==='tower'&&tower.side===target.side&&tower.hp>0&&dist(tower,a)<tower.range)tower.aggro=a;
            if(a.player)this.host.sound('attack');
        }
        poison(v,source){if(v.kind==='base'||v.kind==='tower')return;v.poison={source,left:3,tick:1};}
        heal(u,value){if(u.hp<=0||value<=0)return;u.hp=Math.min(u.maxHp,u.hp+value);}
        hurt(v,value,source,flags={}){
            if(v.hp<=0||this.phase==='ended')return;if((v.kind==='base'||v.kind==='tower')&&!this.structuresOpen(v))return;
            if(source?.side===v.side)return;
            if(v.kind==='base'&&v.side==='blue'&&this.time-(this.baseWarnAt??-100)>10){this.baseWarnAt=this.time;this.announceEvent('baseAttack');}
            if(v.kind==='monster'&&source?.kind==='hero'){v.target=source;v.lastHitAt=this.time;v.damageBySide||={blue:0,red:0};if(this.time<120&&v.homeSide&&source.side!==v.homeSide)value*=.5;v.damageBySide[source.side]=(v.damageBySide[source.side]||0)+Math.min(v.hp,value);}
            let armor=v.armor||0;if(v.kind==='hero'){if(v.kit.group==='tank')armor+=.1;if(v.kit.group==='charge'&&v.moving)armor+=.08;v.recall=0;v.combatAt=this.time;if(source?.kind==='hero')v.hitters.set(source,this.time);}
            let amount=Math.max(1,value*(1-clamp(armor,0,.65)));const shield=Math.min(v.shield||0,amount);v.shield=(v.shield||0)-shield;amount-=shield;const actual=Math.min(v.hp,amount);v.hp=Math.max(0,v.hp-amount);v.flash=.12;
            if(v.kind==='hero'&&source?.kind==='hero'&&actual>0){this.combatLog=(this.combatLog||[]).filter(e=>this.time-e.at<=10);this.combatLog.push({at:this.time,source,target:v,damage:actual});if(this.combatLog.length>800)this.combatLog.splice(0,this.combatLog.length-800);}
            if(source?.player&&v.kind==='hero'&&amount>0)this.host.hit?.(amount);if(source?.player&&amount>0)this.floaters.push({x:v.x,y:v.y,value:Math.round(amount),life:.7});
            if(source?.kind==='hero')source.combatAt=this.time;
            if(v.kind==='hero'&&flags.basic&&!flags.reflected&&source?.hp>0){const reflect=v.reflectTime>0?.5:v.reflect||0;if(reflect)this.hurt(source,amount*reflect,v,{reflected:true});}
            if(v.kind==='hero'&&source?.kind==='hero')this.evaluateTankHighlight(v);
            if(v.hp<=0)this.defeat(v,source);
        }
        canLearn(u,i){return u.skillPoints>0&&u.hp>0&&u.level>=u.kit.skills[i].unlock&&u.ranks[i]<(i===2?Math.min(3,1+Math.floor((u.level-4)/4)):Math.min(6,Math.ceil(u.level/2)));}
        learn(u,i){if(!this.canLearn(u,i))return false;u.ranks[i]++;u.skillPoints--;if(u.player)this.toast(`${u.kit.skills[i].name} 已升至 ${u.ranks[i]}级`);return true;}
        autoLearn(u){for(let n=0;n<15&&u.skillPoints>0;n++){const i=[2,0,1].find(i=>this.canLearn(u,i));if(i===undefined)break;this.learn(u,i);}}
        gain(u,xp,gold){if(u.kind!=='hero')return;u.gold+=gold;u.xp+=xp;while(u.level<15&&u.xp>=100+u.level*55){u.xp-=100+u.level*55;u.level++;u.skillPoints++;u.maxHp+=80;u.hp=Math.min(u.maxHp,u.hp+100);u.attack+=5;this.effect('heal',u.x,u.y,65,u.side,.7);if(u.player)this.toast(`升至 Lv.${u.level} · 获得1技能点，请点“+”加点`);else this.autoLearn(u);}}
        defeat(v,source){
            if(v.kind==='monster'){this.defeatMonster(v,source);return;}
            if(v.kind==='hero'){
                const endedStreak=v.streak||0,killer=source?.kind==='hero'&&source.side!==v.side?source:null;
                v.navigation=null;v.deaths++;v.streak=0;v.chain=0;v.chainVictims=new Set();v.lastKill=-Infinity;v.respawn=5+v.level*1.2;v.redBuff=0;v.blueBuff=0;v.tyrantBuff=0;v.recall=0;v.shield=0;
                if(killer){
                    this.kills[killer.side]++;killer.kills++;const previousStreak=killer.streak||0;killer.streak=killer.hp>0?previousStreak+1:0;
                    if(this.time-(killer.lastKill??-Infinity)>10)killer.chainVictims=new Set();killer.chainVictims||=new Set();const previousChain=killer.chainVictims.size;killer.chainVictims.add(v);killer.chain=killer.chainVictims.size;killer.lastKill=this.time;
                    if(killer.player)this.host.kill?.();this.gain(killer,100,220);for(const [helper,t]of v.hitters)if(helper!==killer&&helper.side!==v.side&&this.time-t<8){helper.assists++;this.gain(helper,45,90);}
                    const context={actor:killer,side:killer.side};let special=false;
                    if(!this.firstBlood){this.firstBlood=true;this.announceEvent('firstBlood',context);special=true;}
                    if(killer.chain>=2&&killer.chain>previousChain){this.announceEvent(['doubleKill','tripleKill','quadraKill','pentaKill'][Math.min(5,killer.chain)-2],context);special=true;}
                    if(killer.streak>=3){this.announceEvent(['killingSpree','rampage','unstoppable','godlike','legendary'][Math.min(7,killer.streak)-3],context);special=true;}
                    if(endedStreak>=3){this.announceEvent('shutdown',{...context,detail:`终结 ${v.name} 的 ${endedStreak} 连杀`});special=true;}
                    if(v.player||!special)this.announceEvent(v.player?'playerSlain':killer.player?'playerKill':v.side==='red'?'enemySlain':'allySlain',context);
                    this.evaluateHighlights(killer,v);
                }else this.announceEvent('executed',{actor:v,side:v.side,detail:source?.kind==='tower'?'防御塔':'小兵'});
                if(!this.units.some(u=>u.kind==='hero'&&u.side===v.side&&u.hp>0))this.announceEvent(v.side==='blue'?'aceAlly':'aceEnemy');
            }else if(v.kind==='tower'||v.kind==='base'){this.announceEvent(v.kind==='base'?(v.side==='red'?'victory':'defeat'):v.side==='red'?'enemyTower':'allyTower');for(const u of this.units)if(u.kind==='hero'&&u.side!==v.side)this.gain(u,80,140);if(v.kind==='base')this.finish(v.side==='red');}
            else{for(const u of this.units)if(u.kind==='hero'&&u.side!==v.side&&dist(u,v)<360)this.gain(u,40,source===u?55:20);}
            this.effect('burst',v.x,v.y,65,v.side,.7);v.model.visible=false;
        }
        cast(u,index){
            const s=u.kit.skills[index];if(!s||u.hp<=0||u.stun>0||u.cd[index]>0||u.level<s.unlock||!u.ranks?.[index])return false;u.recall=0;u.swing=.3;u.cd[index]=s.cd*(1-clamp(u.cdr+(u.blueBuff>0?.2:0),0,.4));u.combatAt=this.time;
            const controlledHeroes=new Set();
            const target=this.nearest(u,s.range+100);let angle=target?Math.atan2(target.y-u.y,target.x-u.x):u.angle;if(u.player&&this.aimAngle!==undefined)angle=this.aimAngle;u.angle=angle;const power=u.attack*s.scale*(1+(u.ranks[index]-1)*.12)*(u.tyrantBuff>0?1.1:1)*(1+(u.skillAmp||0));
            const hit=(b,amount=power)=>{this.hurt(b,amount,u);if(['stomp','pull'].includes(s.effect)&&b.hp>0){b.stun=s.effect==='pull'?.8:1;if(b.kind==='hero')controlledHeroes.add(b);}if(['roar','cone','dash','haste','poison'].includes(s.effect)){b.slow=.35;b.slowTime=1.8;}if(s.effect==='poison'||s.effect==='venom')this.poison(b,u);};
            if(s.effect==='dash'){const start={x:u.x,y:u.y};u.dash={left:.28,vx:Math.cos(angle)*s.range/.28,vy:Math.sin(angle)*s.range/.28,hit:new Set(),power};this.effect('trail',start.x,start.y,50,u.side,.45,angle);}
            else if(['guard','reflect'].includes(s.effect)){u.shield=u.maxHp*(s.effect==='reflect'?.2:.25);u.shieldTime=5;if(s.effect==='reflect')u.reflectTime=4;this.effect('guard',u.x,u.y,50,u.side,.7);}
            else if(['heal','rally'].includes(s.effect)){for(const a of this.units)if(a.side===u.side&&a.kind==='hero'&&dist(a,u)<s.range){this.heal(a,a.maxHp*(s.effect==='rally'?.2:.14));if(s.effect==='rally'){a.shield=a.maxHp*.15;a.shieldTime=5;}this.effect('heal',a.x,a.y,55,u.side,.7);}}
            else if(s.effect==='ink'||s.effect==='venom'){this.zones.push({x:u.x,y:u.y,side:u.side,source:u,kind:s.effect,r:s.range,life:5,tick:0});if(s.effect==='ink')u.haste=5;else for(const b of this.enemies(u,s.range,false,true))hit(b);this.effect(s.effect,u.x,u.y,s.range,u.side,.8);}
            else if(s.effect==='wave'){this.projectiles.push({x:u.x,y:u.y,vx:Math.cos(angle)*500,vy:Math.sin(angle)*500,left:s.range,source:u,power,hit:new Set()});}
            else{for(const b of this.enemies(u,s.range,false,true)){const d=Math.atan2(Math.sin(Math.atan2(b.y-u.y,b.x-u.x)-angle),Math.cos(Math.atan2(b.y-u.y,b.x-u.x)-angle));if(['cone','pull','poison'].includes(s.effect)&&Math.abs(d)>1.1)continue;hit(b);if(s.effect==='pull'){b.x+=Math.cos(Math.atan2(u.y-b.y,u.x-b.x))*65;b.y+=Math.sin(Math.atan2(u.y-b.y,u.x-b.x))*65;}if(s.effect==='stomp'){const a=Math.atan2(b.y-u.y,b.x-u.x);b.x=clamp(b.x+Math.cos(a)*45,30,W-30);b.y=clamp(b.y+Math.sin(a)*45,30,H-30);}}if(s.effect==='haste')u.haste=4;this.effect(s.effect,u.x,u.y,s.range,u.side,.5,angle);}
            
            if(u.player)this.host.sound(index===2?'critical':'attack');return true;
        }
        navigationClear(a,b,obstacles,r){
            const dx=b.x-a.x,dy=b.y-a.y,length2=dx*dx+dy*dy;
            if(length2<.001)return true;
            for(const s of obstacles){
                const radius=r+s.r+3,ax=a.x-s.x,ay=a.y-s.y,start2=ax*ax+ay*ay;
                // 出生或被击退到塔边时允许向外离开，不能把单位困在膨胀碰撞圈里。
                if(start2<radius*radius&&ax*dx+ay*dy>=0&&dist(b,s)>=Math.sqrt(start2))continue;
                const k=clamp(-(ax*dx+ay*dy)/length2,0,1);
                if((ax+k*dx)**2+(ay+k*dy)**2<radius*radius-.01)return false;
            }
            return true;
        }
        navigationMesh(r){
            const obstacles=this.structures.filter(s=>s.hp>0),key=r+':'+obstacles.map(s=>`${s.x},${s.y},${s.r}`).join(';');
            this.navMeshes||=new Map();
            if(this.navMeshes.has(key))return this.navMeshes.get(key);
            const points=[];
            // 环形路点的弦也必须在碰撞圈外；图可被同体型单位共享。
            for(const s of obstacles)for(let i=0;i<12;i++){
                const a=i*Math.PI/6,radius=(r+s.r+9)/Math.cos(Math.PI/12),p={x:s.x+Math.cos(a)*radius,y:s.y+Math.sin(a)*radius};
                if(p.x>=35&&p.x<=W-35&&p.y>=35&&p.y<=H-35&&!obstacles.some(o=>dist(p,o)<r+o.r+4))points.push(p);
            }
            const edges=points.map(()=>[]);
            for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)if(this.navigationClear(points[i],points[j],obstacles,r)){
                const cost=dist(points[i],points[j]);edges[i].push([j,cost]);edges[j].push([i,cost]);
            }
            const mesh={key,obstacles,points,edges};
            // 塔被摧毁后丢弃旧图，避免长局不断保留失效路线。
            for(const [k] of this.navMeshes)if(k.startsWith(r+':'))this.navMeshes.delete(k);
            this.navMeshes.set(key,mesh);return mesh;
        }
        navigationPath(u,goal,mesh,avoid){
            const {points,edges,obstacles}=mesh,n=points.length,cost=new Array(n).fill(Infinity),prev=new Array(n).fill(-1),visited=new Set();
            for(let i=0;i<n;i++)if(this.navigationClear(u,points[i],obstacles,u.r))cost[i]=dist(u,points[i])+(i===avoid?120:0);
            let best=Infinity,end=-1;
            for(let count=0;count<n;count++){
                let current=-1;
                for(let i=0;i<n;i++)if(!visited.has(i)&&(current<0||cost[i]<cost[current]))current=i;
                if(current<0||!Number.isFinite(cost[current])||cost[current]>=best)break;
                visited.add(current);
                if(this.navigationClear(points[current],goal,obstacles,u.r)){
                    const total=cost[current]+dist(points[current],goal);if(total<best){best=total;end=current;}
                }
                for(const [next,length] of edges[current])if(cost[current]+length<cost[next]){cost[next]=cost[current]+length;prev[next]=current;}
            }
            if(end<0)return [];
            const route=[{...goal}];
            for(let i=end;i>=0;i=prev[i])route.unshift({...points[i],node:i});
            return route;
        }
        moveTo(u,destination,dt){
            if(u.hp<=0||u.stun>0){u.moving=false;return;}
            const obstacles=this.structures.filter(s=>s.hp>0),goal={x:destination.x,y:destination.y};
            // 追击/回城的目标可能在塔或基地中心，实际走到可站立的近侧边缘。
            for(const s of obstacles)if(dist(goal,s)<u.r+s.r+5){
                const a=dist(u,s)>.01?Math.atan2(u.y-s.y,u.x-s.x):u.angle||0,radius=u.r+s.r+6;
                goal.x=s.x+Math.cos(a)*radius;goal.y=s.y+Math.sin(a)*radius;
            }
            let nav=u.navigation,waypoint=goal;
            const direct=this.navigationClear(u,goal,obstacles,u.r);
            if(direct){u.navigation=null;}
            else{
                const mesh=this.navigationMesh(u.r);
                if(!nav||nav.key!==mesh.key||dist(nav.goal,goal)>90||dist(nav.last,u)>160||nav.stalled>.7||!nav.route.length){
                    const avoid=nav?.stalled>.7?nav.route[0]?.node:undefined;
                    nav=u.navigation={key:mesh.key,goal:{...goal},route:this.navigationPath(u,goal,mesh,avoid),last:{x:u.x,y:u.y},stalled:0};
                }
                while(nav.route.length&&dist(u,nav.route[0])<5)nav.route.shift();
                waypoint=nav.route[0];
                if(!waypoint){u.moving=false;return;}
            }
            const before={x:u.x,y:u.y},d=dist(u,waypoint),speed=this.speed(u);
            if(d<.1){u.moving=false;return;}
            const step=Math.min(speed,d/Math.max(dt,.001));
            this.move(u,(waypoint.x-u.x)/d*step,(waypoint.y-u.y)/d*step,dt);
            if(u.navigation){u.navigation.stalled=dist(before,u)<speed*dt*.08?u.navigation.stalled+dt:0;u.navigation.last={x:u.x,y:u.y};}
        }
        move(u,dx,dy,dt){if(u.hp<=0||u.stun>0)return;const old={x:u.x,y:u.y};u.x=clamp(u.x+dx*dt,35,W-35);u.y=clamp(u.y+dy*dt,35,H-35);for(const t of this.structures)if(t.hp>0){const d=dist(u,t),r=u.r+t.r;if(d<r){const a=Math.atan2(u.y-t.y,u.x-t.x);u.x=t.x+Math.cos(a)*r;u.y=t.y+Math.sin(a)*r;}}u.moving=dist(u,old)>.1;if(u.moving){u.angle=Math.atan2(dy,dx);u.recall=0;}}
        update(dt){
            this.time+=dt;this.updateJungle(dt);this.pumpAnnouncements();this.host.tick?.(dt);if(this.time>=this.nextWave){this.spawnWave();this.nextWave+=20;}
            const p=this.player,k=this.input.keys;let x=this.input.x+(k.KeyD?1:0)-(k.KeyA?1:0),y=this.input.y+(k.KeyS?1:0)-(k.KeyW?1:0),n=Math.max(1,Math.hypot(x,y));if(!p.dash)this.move(p,x/n*this.speed(p),y/n*this.speed(p),dt);if(this.input.attack||k.Space)this.attack(p);
            for(const u of this.units){if(u.hp<=0){if(u.kind==='hero'){u.respawn-=dt;if(u.respawn<=0){const h=this.home(u.side);u.x=h.x;u.y=h.y;u.hp=u.maxHp;u.navigation=null;u.cd=[0,0,0];u.poison=null;u.stun=0;u.slowTime=0;u.haste=0;u.dash=null;u.shield=0;u.shieldTime=0;u.reflectTime=0;u.recall=0;u.hitters.clear();if(u.player)this.announceEvent('respawn');}}continue;}
                u.cooldown=Math.max(0,u.cooldown-dt);u.stun=Math.max(0,(u.stun||0)-dt);u.swing=Math.max(0,(u.swing||0)-dt);u.flash=Math.max(0,(u.flash||0)-dt);if(u.kind!=='hero')u.slowTime=Math.max(0,(u.slowTime||0)-dt);
                if(u.poison){u.poison.left-=dt;u.poison.tick-=dt;if(u.poison.tick<=0){u.poison.tick+=1;this.hurt(u,u.poison.source.attack*.12*(1+(u.poison.source.skillAmp||0)),u.poison.source);}if(u.poison&&u.poison.left<=0)u.poison=null;if(u.hp<=0)continue;}
                if(u.kind==='hero'){u.gold+=dt*2;u.cd=u.cd.map(c=>Math.max(0,c-dt));for(const field of ['shieldTime','slowTime','haste','reflectTime','buff','redBuff','blueBuff','tyrantBuff'])u[field]=Math.max(0,(u[field]||0)-dt);if(!u.shieldTime)u.shield=0;
                    if(u.blueBuff>0)this.heal(u,u.maxHp*.004*dt);
                    if(dist(u,this.home(u.side))<125)this.heal(u,u.maxHp*.18*dt);else if(this.time-u.combatAt>5&&['swift','fire'].includes(u.kit.group))this.heal(u,u.maxHp*.01*dt);
                    if(this.units.some(a=>a.kind==='hero'&&a.side===u.side&&a.hp>0&&a.kit.group==='healer'&&dist(a,u)<220))this.heal(u,u.maxHp*.005*dt);
                    if(u.recall>0){u.recall-=dt;if(u.recall<=0){Object.assign(u,this.home(u.side));u.navigation=null;u.hp=u.maxHp;u.poison=null;if(u.player)this.toast('已返回泉水，生命已恢复。');}}
                    if(u.dash){const d=u.dash;this.move(u,d.vx,d.vy,Math.min(dt,d.left));d.left-=dt;for(const b of this.enemies(u,65,false,true))if(!d.hit.has(b)){d.hit.add(b);this.hurt(b,d.power,u);b.slow=.35;b.slowTime=1.5;}if(d.left<=0)u.dash=null;}
                    if(!u.player&&!u.dash)this.heroAI(u,dt);
                }else if(u.kind==='monster')this.monsterAI(u,dt);else this.minionAI(u,dt);
            }
            for(const tower of this.structures)if(tower.kind==='tower'&&tower.hp>0){tower.cooldown-=dt;if(tower.cooldown<=0){const aggro=tower.aggro?.hp>0&&dist(tower,tower.aggro)<tower.range?tower.aggro:null,near=this.enemies(tower,tower.range).sort((a,b)=>(a.kind==='minion'?0:1)-(b.kind==='minion'?0:1)||dist(tower,a)-dist(tower,b)),target=aggro||near[0];if(target){tower.cooldown=1.2;this.hurt(target,tower.attack*(this.time>600?1.4:1),tower);this.effect('beam',tower.x,tower.y,dist(tower,target),tower.side,.25,Math.atan2(target.y-tower.y,target.x-tower.x));}}}
            for(const z of this.zones){z.life-=dt;z.tick-=dt;if(z.tick<=0){z.tick=.5;for(const b of this.enemies(z,z.r,false,true)){b.slow=.4;b.slowTime=.7;if(z.kind==='venom')this.poison(b,z.source);}}}this.zones=this.zones.filter(z=>z.life>0);
            for(const b of this.projectiles){const step=Math.hypot(b.vx,b.vy)*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.left-=step;for(const u of this.enemies(b.source,500,false,true))if(!b.hit.has(u)&&dist(b,u)<u.r+25){b.hit.add(u);this.hurt(u,b.power,b.source);}this.effect('wave',b.x,b.y,26,b.source.side,.16);}this.projectiles=this.projectiles.filter(b=>b.left>0);
            for(const e of this.effects)e.life-=dt;this.effects=this.effects.filter(e=>e.life>0);for(const f of this.floaters)f.life-=dt;this.floaters=this.floaters.filter(f=>f.life>0);this.units=this.units.filter(u=>u.kind==='hero'||u.kind==='monster'||u.hp>0||this.removeModel(u));
        }
        speed(u){return u.speed*(u.haste>0?1.3:1)*(u.slowTime>0?1-u.slow:1);}
        removeModel(u){this.scene.remove(u.model);u.model.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();});return false;}
        pushTarget(u){return this.structures.filter(t=>t.side!==u.side&&t.hp>0&&this.structuresOpen(t)&&(t.kind==='base'||t.lane===u.lane)).sort((a,b)=>dist(u,a)-dist(u,b))[0];}
        heroAI(u,dt){
            u.think-=dt;if(u.think<=0){u.think=.35;this.autoLearn(u);
                u.target=this.enemies(u,310).filter(v=>u.post==='jungle'||(this.laneProjection({...v,lane:u.lane}).distance<230)).sort((a,b)=>dist(u,a)-dist(u,b))[0];
                if(u.post==='jungle'&&this.time<120)u.target=null;
                u.objective=this.time>=120?this.units.find(m=>m.kind==='monster'&&m.boss&&m.hp>0&&m.target?.kind==='hero'&&m.target.side===u.side&&dist(m,u)<650):null;
                if(u.gold>=180&&u.items.length<6){const choices=ITEMS.filter(i=>this.canBuy(u,i.id)),preferred=choices.filter(i=>u.kit.role==='tank'?['defense','move'].includes(i.category):['support','mage'].includes(u.kit.role)?['skill','sustain','move'].includes(i.category):['attack','sustain','move'].includes(i.category)).sort((a,b)=>b.cost-a.cost);if(preferred.length)this.buy(u,preferred[0].id);}
            }
            const retreat=u.hp/u.maxHp<.23||(u.retreat&&u.hp/u.maxHp<.88);u.retreat=retreat;
            let target=u.target?.hp>0?u.target:null,goal;
            if(retreat){goal=u.post==='jungle'?this.home(u.side):this.laneGoal(u,true);}
            else if(u.objective?.hp>0&&(!target||dist(u,target)>u.range)){goal=u.objective;target=goal;}
            else if(u.post==='jungle'){goal=this.jungleGoal(u);if(goal.kind==='monster')target=goal;else if(target)goal=target;}
            else if(u.post==='support'){const carry=this.units.find(h=>h.kind==='hero'&&h.side===u.side&&h.post==='farm'&&h.hp>0);if(carry){const back=this.laneGoal({...carry,lane:2},true);goal=dist(u,carry)>190?carry:dist(u,carry)<65?back:{x:u.x,y:u.y};target=target&&dist(target,carry)<330?target:null;}else goal=this.laneGoal(u);if(target&&dist(u,target)>u.range)goal=target;}
            else goal=target||this.laneGoal(u);
            if(!goal)return;
            if(target?.boss&&target.warning>0&&dist(u,target)<210){const a=Math.atan2(u.y-target.y,u.x-target.x);goal={x:target.x+Math.cos(a)*230,y:target.y+Math.sin(a)*230};target=null;}
            const danger=this.structures.find(t=>t.kind==='tower'&&t.side!==u.side&&t.hp>0&&dist(u,t)<t.range+15&&!this.units.some(c=>c.kind==='minion'&&c.side===u.side&&c.hp>0&&dist(c,t)<t.range));
            if(danger&&!retreat){goal=this.laneGoal(u,true);target=null;}
            const range=retreat||!target?18:u.range*.8;
            if(dist(u,goal)>range)this.moveTo(u,goal,dt);else{u.moving=false;u.navigation=null;}
            if(!retreat&&!danger){this.attack(u,target||this.structures.filter(t=>t.side!==u.side&&t.hp>0&&this.structuresOpen(t)&&dist(u,t)<u.range+t.r)[0]);for(let i=0;i<3;i++){const skill=u.kit.skills[i],defensive=['guard','reflect','heal','rally','ink'].includes(skill.effect);if(defensive?u.hp/u.maxHp<.7:target&&dist(u,target)<skill.range+30)this.cast(u,i);}}
        }
        minionAI(u,dt){const target=this.nearest(u,190)||this.pushTarget(u);if(!target)return;if(dist(u,target)<=u.range+(target.r||0)){this.attack(u,target);u.moving=false;u.navigation=null;return;}const path=LANES[u.lane],step=u.side==='blue'?1:-1;if(u.nextPoint===undefined)u.nextPoint=u.side==='blue'?1:path.length-2;let goal=path[clamp(u.nextPoint,0,path.length-1)];if(dist(u,goal)<40){u.nextPoint+=step;goal=path[clamp(u.nextPoint,0,path.length-1)];}if(target.kind==='hero'||target.kind==='minion')goal=target;this.moveTo(u,goal,dt);}
        canBuy(u,id){const item=ITEMS.find(i=>i.id===id);return !!item&&u.items.length<6&&u.gold>=item.cost&&(item.stack||!u.items.includes(id))&&!(item.category==='move'&&u.items.some(key=>ITEMS.find(i=>i.id===key)?.category==='move'));}
        equipStats(u,item,sign){const alive=u.hp>0,ratio=u.maxHp>0?u.hp/u.maxHp:0;for(const key of ['attack','speed','armor','steal','cdr','reflect','skillAmp'])u[key]=(u[key]||0)+(item[key]||0)*sign;u.maxHp+=(item.hp||0)*sign;u.hp=alive?Math.min(u.maxHp,Math.max(1,ratio*u.maxHp)):0;}
        buy(u,id){if(!this.canBuy(u,id))return false;const item=ITEMS.find(i=>i.id===id);u.gold-=item.cost;u.items.push(id);this.equipStats(u,item,1);return true;}
        sell(u,index){if(!Number.isInteger(index)||index<0||index>=u.items.length)return false;const item=ITEMS.find(i=>i.id===u.items[index]);if(!item)return false;u.items.splice(index,1);this.equipStats(u,item,-1);u.gold+=Math.floor(item.cost*70/100);return true;}
        effect(kind,x,y,r,side,life,angle=0){this.effects.push({kind,x,y,r,side,life,total:life,angle});}
        toast(text){this.notice=text;this.noticeUntil=performance.now()+4000;}
        highlight(actor,key,detail){if(this.time<(actor.highlightUntil||0))return false;actor.highlightUntil=this.time+45;this.announceEvent(key,{actor,side:actor.side,detail});return true;}
        evaluateHighlights(actor,victim){
            const hits=(this.combatLog||[]).filter(e=>this.time-e.at<=8&&e.source.side===actor.side&&dist(e.target,victim)<500),targets=new Set(hits.map(e=>e.target)),sources=new Set(hits.map(e=>e.source)),total=hits.reduce((n,e)=>n+e.damage,0),own=hits.filter(e=>e.source===actor).reduce((n,e)=>n+e.damage,0);
            if(targets.size>=3&&sources.size>=2&&total>=600){const share=own/total;if(share>.9){this.highlight(actor,'marvelous',`完美团战输出：近8秒团队伤害占比 ${Math.round(share*100)}%`);return;}if(share>=.5){this.highlight(actor,'fabulous',`关键输出：近8秒团队伤害占比 ${Math.round(share*100)}%`);return;}}
            const burst=(this.combatLog||[]).filter(e=>e.source===actor&&e.target===victim&&this.time-e.at<=2).reduce((n,e)=>n+e.damage,0);if(burst>=victim.maxHp*.8)this.highlight(actor,'niceKilling','瞬杀：2秒内对目标造成至少80%最大生命的实际伤害');
        }
        evaluateTankHighlight(actor){
            const hits=(this.combatLog||[]).filter(e=>this.time-e.at<=8&&e.target.side===actor.side&&dist(e.target,actor)<500),total=hits.reduce((n,e)=>n+e.damage,0),own=hits.filter(e=>e.target===actor).reduce((n,e)=>n+e.damage,0);
            if(new Set(hits.map(e=>e.source)).size>=3&&new Set(hits.map(e=>e.target)).size>=2&&total>=600&&own/total>=.5)this.highlight(actor,'fabulous',`关键承伤：近8秒团队承伤占比 ${Math.round(own/total*100)}%`);
        }
        announce(text,important=false){this.queueAnnouncement({key:'custom',zh:text,en:text,priority:important?70:25});}
        announceEvent(key,context={}){
            const entry=ANNOUNCEMENTS[key];if(!entry)return null;
            const event={...entry,...context,key,at:this.time||0};
            const prefix=entry.context?(context.actor?.player?'你 · ':context.side==='blue'?'我方 · ':context.side==='red'?'敌方 · ':''):'';
            event.caption=prefix+entry.zh;event.voiceZh=prefix.replace(' · ','，')+entry.zh;event.voiceEn=entry.context&&context.side==='red'&&!context.actor?.player?'Enemy '+entry.en.charAt(0).toLowerCase()+entry.en.slice(1):entry.en;
            if(context.actor)event.caption+=`（${context.actor.player?'你':context.side==='blue'?'我方':'敌方'} · ${context.actor.name}）`;
            if(context.detail)event.caption+=` · ${context.detail}`;
            this.queueAnnouncement(event);return event;
        }
        queueAnnouncement(event){
            event.at??=this.time||0;event.caption??=event.zh;
            this.announcementQueue||=[];this.announcementHistory||=[];this.announcementHistory.push(event);if(this.announcementHistory.length>80)this.announcementHistory.shift();
            // 连续事件保留首杀、终结与团灭；尚未播放的低阶双/三杀、连杀会合并为最新阶。
            if(event.family)this.announcementQueue=this.announcementQueue.filter(e=>!(e.family===event.family&&e.actor===event.actor));
            if(event.priority>=100){this.announcementQueue=[];this.currentAnnouncement=null;globalThis.speechSynthesis?.cancel();}
            this.announcementQueue.push(event);this.announcementQueue.sort((a,b)=>b.priority-a.priority||a.at-b.at);if(this.announcementQueue.length>12)this.announcementQueue.length=12;
            this.pumpAnnouncements();
        }
        pumpAnnouncements(){
            const now=this.time||0;if(this.currentAnnouncement&&now<this.currentAnnouncement.until)return;
            // 团战发生大量事件时不播几十秒前的旧消息；计时跟随对局，暂停时不消耗。
            this.announcementQueue=(this.announcementQueue||[]).filter(e=>now-e.at<=(e.priority>=75?12:e.priority>=60?8:5));
            const event=this.announcementQueue?.shift();if(!event){this.currentAnnouncement=null;return;}
            const lang='en',text=lang==='en'?(event.voiceEn||event.en):(event.voiceZh||event.zh);
            event.until=now+Math.max(1.8,Math.min(4,text.length*(lang==='en'?.055:.13)));this.currentAnnouncement=event;this.speakAnnouncement(text,lang);
        }
        speakAnnouncement(text,lang='en'){
            if(!this.voice||!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance)return;
            // 由游戏时间控制串行播放，不向系统语音队列无限追加旧消息。
            globalThis.speechSynthesis.cancel();const speech=new SpeechSynthesisUtterance(text);speech.lang=lang==='en'?'en-US':'zh-CN';speech.rate=1.03;speech.volume=clamp(this.host.volume(),0,1);
            const voices=globalThis.speechSynthesis.getVoices?.()||[],voice=voices.find(v=>v.lang.toLowerCase().startsWith(lang==='en'?'en':'zh'));if(voice)speech.voice=voice;
            globalThis.speechSynthesis.speak(speech);
        }
        announcerSettings(){this.paused=true;this.modal.hidden=false;const lang=this.voiceLanguage||'zh';this.modal.innerHTML=`<div class="mb-card"><h2>战场播报设置</h2><p>文字始终显示中文与英文名。语音使用设备系统声音，不是原游戏的录音；音量跟随游戏设置。</p><div class="mb-ability"><b>语音状态：${this.voice?'开启':'关闭'}</b><p><button data-action="voiceToggle">${this.voice?'关闭语音':'开启语音'}</button></p></div><div class="mb-ability"><b>播报语言</b><p><button data-action="langEn" disabled>English · 统一英语播报</button><button data-action="voicePreview" ${this.voice?'':'disabled'}>试听双杀</button></p></div><p>双杀至五杀：相邻两次击杀间隔不超过10秒，要求不同英雄；连续击杀称号：不阵亡累计3/4/5/6/7次。击败3连杀及以上的敌人触发“终结”。</p><p>高光标准：2秒内造成目标至少80%最大生命的实际伤害，判为瞬杀。近8秒同区域团战至少有3名敌人、2名我方输出者，且团队实际伤害达到600；个人输出占比达到50%判为关键输出，超过90%判为完美输出。团战至少3名敌方输出者、2名我方承伤者，实际承伤达到600，个人承伤占比达到50%也会触发Fabulous。同一英雄45秒内最多一次高光。抢下由敌方造成至少25%最大生命且伤害领先的主宰/暴君会触发抢夺成功。</p><button data-action="resume">返回战场</button></div>`;}
        finish(won){if(this.phase==='ended')return;this.phase='ended';this.paused=true;this.input.attack=false;let reward='';if(!this.paid){this.paid=true;reward=this.host.reward({won,kills:this.player.kills,time:this.time,type:this.selected})||'';}this.host.sound(won?'victory':'lose');this.modal.hidden=false;this.modal.innerHTML=`<div class="mb-card mb-end"><h2>${won?'胜利':'失败'}</h2><p>${this.kills.blue} : ${this.kills.red} · ${Math.floor(this.time/60)}分${Math.floor(this.time%60)}秒</p><p>你的战绩 ${this.player.kills} / ${this.player.deaths} / ${this.player.assists}（击败 / 阵亡 / 助攻）</p><p>${reward}</p><p>娱乐模式不加减段位星数，局内装备与金币不会带出。</p><button data-action="exit">返回大厅</button></div>`;}
        help(first=false){this.paused=true;this.modal.hidden=false;this.modal.innerHTML=`<div class="mb-card"><h2>${first?'首次入场指引':'万兽峡谷规则'}</h2><div class="mb-ability"><b>① 跟兵推塔，不是抢据点</b><p>蓝方为我方，红方为敌方。上中下三路各有两座防御塔；外塔倒下后才能打内塔，一路两塔全毁后可攻击基地。只有摧毁基地才获胜。</p></div><div class="mb-ability"><b>② 等级、金币与装备</b><p>8 秒出第一波兵，此后每 20 秒一波。附近小兵阵亡可以分到经验与金币，击败英雄和拆塔也有奖励。局内最高 15 级，在装备商店购买增强道具，最多 6 件。</p></div><div class="mb-ability"><b>③ 四个技能与安全操作</b><p>每位英雄一个被动、三个主动。开局1技能点，可自行选一或二技能，每次升级再获得1点，4级可加大招。电脑1/2/3加点、Q/E/R施法，手机点技能旁“+”加点，再点技能施法；会优先瞄准最近敌人，电脑可用鼠标指向施法。空格/按住普攻攻击，I查看技能。</p></div><div class="mb-ability"><b>④ 泉水、回城与防御塔</b><p>不要独自越塔，塔优先打兵，但你在塔下攻击英雄会吸引塔的仇恨。B/回城按钮读条 5 秒，移动、受伤、施法会中断。泉水快速恢复；阵亡后等待复活，不代表整队输掉。</p></div><div class="mb-ability"><b>⑤ 播报与暂停</b><p>播报包含第一滴血、双杀至五杀、不阵亡连杀称号、终结、团灭、拆塔、复活和胜败；右上角“播报”可开关统一英语系统语音，配中文提示，音量跟随设置。不是王者原版录音；设备没有英语语音时仍会显示文字。菜单、商店和技能说明会暂停本地 AI 对局。</p></div><div class="mb-ability"><b>⑥ 分路、野区和Boss</b><p>射手与辅助走发育路，法师走中路，对抗路单独对线，打野先清自己的野区。12秒刷新红蓝buff与野怪；前120秒，入侵者对敌方野怪伤害降低50%，敌方野怪对入侵者伤害提高50%。红buff持续70秒，普攻伤害+8%并减速15%；蓝buff持续70秒，冷却缩减20%、每秒回复0.4%生命。阵亡时失去buff，重复获得只刷新持续时间，不叠加数值。</p><p>暴君2分钟刷新：团队获得经验金币、60秒攻击+10%与短时护盾。主宰3分钟刷新：团队获得经验金币，后续3波全路小兵生命和攻击提升40%，每路派出主宰先锋。击败后3分钟刷新。Boss技能有红圈预警，走出范围可避开；小地图金点是暴君、紫点是主宰。这里是本游戏试验规则，不是原游戏数值照搬。</p></div><button data-action="resume">我知道了，开始对战</button><button data-action="exit">返回大厅</button></div>`;if(first)localStorage.setItem('mobaTutorialV2','1');}
        shop(){
            this.paused=true;this.modal.hidden=false;const p=this.player,category=ITEM_CATEGORIES[this.shopCategory]?this.shopCategory:'all';
            this.modal.innerHTML=`<div class="mb-card mb-shop-card"><div class="mb-shop-header"><h2>战场装备 · 金币 ${Math.floor(p.gold)}</h2><button data-action="resume">关闭商店</button></div><p>仅本局使用，不消耗账号金币 · 已装备 ${p.items.length}/6 件 · 出售返还原价70%</p><h3>已装备 · 点击出售可换装</h3><div class="mb-inventory">${p.items.map((id,index)=>{const i=ITEMS.find(item=>item.id===id);return `<div><b>${i.name}</b><small>${i.desc}</small><button data-sell="${index}">出售 +${Math.floor(i.cost*70/100)} 金币</button></div>`;}).join('')||'<p>暂无装备，在下方挑选购买。</p>'}</div><div class="mb-shop-tabs">${Object.entries(ITEM_CATEGORIES).map(([key,name])=>`<button data-category="${key}" aria-pressed="${key===category}">${name}</button>`).join('')}</div><p>鞋类共限1件；除基础护符和护甲外，同名装备限1件。冷却缩减最高40%。</p><div class="mb-shop">${ITEMS.filter(i=>category==='all'||i.category===category).map(i=>`<button data-buy="${i.id}" ${this.canBuy(p,i.id)?'':'disabled'}><b>${i.name}</b><span>${i.desc}</span><strong>${i.cost} 金币</strong><small>${!i.stack&&p.items.includes(i.id)?'已装备':i.category==='move'&&p.items.some(id=>ITEMS.find(v=>v.id===id)?.category==='move')?'请先出售已有鞋类':p.items.length>=6?'装备已满':p.gold<i.cost?'金币不足':'点击购买'}</small></button>`).join('')}</div></div>`;
            this.modal.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{if(this.buy(p,b.dataset.buy))this.host.sound('purchase');this.shop();});
            this.modal.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>{if(this.sell(p,Number(b.dataset.sell)))this.host.sound('item');this.shop();});
            this.modal.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{this.shopCategory=b.dataset.category;this.shop();});
        }
        roster(){this.paused=true;this.modal.hidden=false;this.modal.innerHTML=`<div class="mb-card"><h2>双方阵容与战绩</h2><div class="mb-shop">${['blue','red'].map(side=>`<div class="mb-ability"><h3 class="mb-${side}">${side==='blue'?'我方 · 蓝方':'敌方 · 红方'}</h3>${this.units.filter(u=>u.kind==='hero'&&u.side===side).map(u=>`<p><b>${u.player?'你 · ':''}${u.name}</b> · ${ROLE[u.kit.role].name} · ${POSTS[u.post].name}<br>Lv.${u.level} · ${u.kills}/${u.deaths}/${u.assists}${u.streak>=3?` · ${u.streak>=7?'超神':u.streak+'连杀'}`:''}${u.hp<=0?' · 复活 '+Math.ceil(u.respawn)+'秒':''}</p>`).join('')}</div>`).join('')}</div><button data-action="resume">返回战场</button></div>`;}
        action(key){if(key==='exit'){if(this.phase==='battle'&&!confirm('结束这场本地对战并返回大厅？中途退出不获得结算奖励。'))return;this.destroy();return;}if(key==='start'){this.start();return;}if(key==='voice'){this.announcerSettings();return;}if(key==='voiceToggle'){this.voice=!this.voice;localStorage.setItem('mobaVoice',this.voice?'on':'off');globalThis.speechSynthesis?.cancel();this.announcerSettings();return;}if(key==='langZh'||key==='langEn'){this.voiceLanguage='en';localStorage.setItem('mobaVoiceLanguage',this.voiceLanguage);globalThis.speechSynthesis?.cancel();this.announcerSettings();return;}if(key==='voicePreview'){this.speakAnnouncement(this.voiceLanguage==='en'?ANNOUNCEMENTS.doubleKill.en:ANNOUNCEMENTS.doubleKill.zh);return;}if(this.phase!=='battle')return;if(key==='resume'){this.paused=false;this.modal.hidden=true;this.last=null;return;}if(key==='help'){this.help();return;}if(key==='settings'){this.pause();this.host.settings();return;}if(key==='pause'){this.pause();return;}if(key==='details'){this.paused=true;this.modal.hidden=false;this.modal.innerHTML=`<div class="mb-card"><h2>${this.player.name} · 技能</h2>${this.kitMarkup(this.player.kit)}<button data-action="resume">返回对战</button></div>`;return;}if(key==='roster'){this.roster();return;}if(key==='shop'){this.shop();return;}if(this.paused)return;if(key==='recall'){if(this.player.hp>0){this.player.recall=5;this.toast('正在回城：5 秒，移动或受伤会中断。');}return;}if(key.startsWith('learn')){this.learn(this.player,Number(key.slice(-1)));return;}if(key.startsWith('skill'))this.cast(this.player,Number(key.slice(-1)));}
        pause(){if(this.phase!=='battle')return;this.paused=true;this.input.attack=false;this.input.x=this.input.y=0;this.input.keys={};this.modal.hidden=false;this.modal.innerHTML='<div class="mb-card"><h2>对战已暂停</h2><p>本地 AI 对战，离开页面时自动暂停；本模式暂不提供中途存档。</p><button data-action="resume">继续</button><button data-action="help">玩法规则</button><button data-action="exit">返回大厅</button></div>';globalThis.speechSynthesis?.cancel();}
        bind(){
            this.on(window,'resize',()=>this.resize());this.on(window,'blur',()=>this.pause());this.on(document,'visibilitychange',()=>{if(document.hidden)this.pause();});this.on(window,'devour:app-state',e=>{if(!e.detail.isActive)this.pause();});
            // 技能用独立指针按下触发，不能依赖只对第一根手指合成的 click。
            this.on(this.root,'pointerdown',e=>{if(e.pointerType==='touch')this.aimAngle=undefined;const button=e.target.closest('button[data-action]');if(button&&!button.disabled&&(button.dataset.action.startsWith('skill')||button.dataset.action.startsWith('learn'))){e.preventDefault();this.action(button.dataset.action);}});
            this.on(window,'keydown',e=>{if(this.host.settingsOpen()||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;this.input.keys[e.code]=true;if(['Space','KeyQ','KeyE','KeyR','KeyB','KeyI','Tab'].includes(e.code))e.preventDefault();if(!e.repeat){const action={KeyQ:'skill0',KeyE:'skill1',KeyR:'skill2',KeyB:'recall',KeyI:'details',Digit1:'learn0',Digit2:'learn1',Digit3:'learn2',Escape:'pause'}[e.code];if(action)this.action(action);}});this.on(window,'keyup',e=>{this.input.keys[e.code]=false;});
            this.on(this.root,'click',e=>{const b=e.target.closest('[data-action]');if(b&&((!b.dataset.action.startsWith('skill')&&!b.dataset.action.startsWith('learn'))||e.detail===0))this.action(b.dataset.action);});
            const attack=this.root.querySelector('[data-action="attack"]');this.on(attack,'pointerdown',e=>{e.preventDefault();this.input.attack=true;attack.setPointerCapture(e.pointerId);});for(const event of ['pointerup','pointercancel','lostpointercapture'])this.on(attack,event,()=>this.input.attack=false);
            const pad=this.root.querySelector('.mb-stick');let pointer=null;const reset=()=>{pointer=null;this.input.x=this.input.y=0;pad.querySelector('i').style.transform='';};const move=e=>{const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,n=Math.max(1,Math.hypot(dx,dy)/(r.width*.3));this.input.x=dx/n/(r.width*.3);this.input.y=dy/n/(r.width*.3);pad.querySelector('i').style.transform=`translate(${dx/n}px,${dy/n}px)`;};this.on(pad,'pointerdown',e=>{if(pointer!==null)return;e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);move(e);});this.on(pad,'pointermove',e=>{if(pointer===e.pointerId)move(e);});for(const event of ['pointerup','pointercancel','lostpointercapture'])this.on(pad,event,e=>{if(pointer===e.pointerId)reset();});
            this.on(this.canvas,'pointermove',e=>{if(e.pointerType!=='mouse'||!this.player||!this.camera)return;const r=this.canvas.getBoundingClientRect(),T=this.THREE,ray=new T.Raycaster(),point=new T.Vector3();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),this.camera);if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),point))this.aimAngle=Math.atan2(point.z-this.player.y,point.x-this.player.x);});
        }
        resize(){this.w=this.root.clientWidth||innerWidth;this.h=this.root.clientHeight||innerHeight;if(this.renderer){this.renderer.setPixelRatio(Math.min(2.5,Math.max(1.5,devicePixelRatio||1)));this.renderer.setSize(this.w,this.h);}}
        label(u){const p=new this.THREE.Vector3(u.x,u.kind==='hero'?58:u.kind==='monster'?(u.boss?140:85):u.kind==='minion'?35:u.kind==='base'?135:154,u.y).project(this.camera);return {x:(p.x*.5+.5)*this.w,y:(-p.y*.5+.5)*this.h,visible:p.z>=-1&&p.z<=1&&Math.abs(p.x)<1.1&&Math.abs(p.y)<1.1};}
        draw(){if(!this.player)return;const T=this.THREE,p=this.player,zoom=this.w<600?1.3:1.02;this.camera.left=-this.w*.5*zoom;this.camera.right=this.w*.5*zoom;this.camera.top=this.h*.5*zoom;this.camera.bottom=-this.h*.5*zoom;this.camera.position.set(p.x,1600,p.y+850);this.camera.lookAt(p.x,0,p.y);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
            let labels='';for(const u of [...this.units,...this.structures]){u.model.visible=u.hp>0;if(u.hp<=0)continue;if(u.kind!=='tower'&&u.kind!=='base'){u.model.position.set(u.x,0,u.y);u.model.rotation.y=-u.angle-Math.PI/2;const legs=u.model.userData.legs||[];legs.forEach((leg,i)=>leg.rotation.x=u.moving?Math.sin(this.time*12+(i%2)*Math.PI)*.35:0);if(u.model.userData.flying)(u.model.userData.wings||[]).forEach((wing,i)=>wing.rotation.z=(i?1:-1)*(1+Math.sin(this.time*12)*.35));u.model.rotation.z=u.swing>0?Math.sin(u.swing*16)*.12:0;}const s=this.label(u);if(s.visible){const name=u.kind==='hero'?`${u.player?'▼ 你 · ':''}${u.name} Lv.${u.level}`:u.kind==='monster'?u.name:u.kind==='base'?'基地':u.kind==='tower'?`${['上','中','下'][u.lane]}路${u.outer?'外':'内'}塔`:u.siege?'主宰先锋':'';labels+=`<div class="mb-health ${u.side}" style="left:${s.x}px;top:${s.y}px"><span>${name}</span><i><b style="width:${clamp(u.hp/u.maxHp*100,0,100)}%"></b></i>${u.shield>0?'<small>护盾 '+Math.ceil(u.shield)+'</small>':''}</div>`;}}
            for(const f of this.floaters){const s=this.label({...f,kind:'hero'});if(s.visible)labels+=`<b class="mb-damage" style="left:${s.x}px;top:${s.y-(1-f.life)*25}px">${f.value}</b>`;}
            this.root.querySelector('.mb-labels').innerHTML=labels;this.drawEffects();this.renderer.render(this.scene,this.camera);this.drawMini();
            this.root.querySelector('.mb-score').innerHTML=`<b class="mb-blue">${this.kills.blue}</b> <span>${Math.floor(this.time/60)}:${String(Math.floor(this.time%60)).padStart(2,'0')}</span> <b class="mb-red">${this.kills.red}</b><small>拆塔 ${this.structures.filter(u=>u.kind==='tower'&&u.side==='red'&&u.hp<=0).length} : ${this.structures.filter(u=>u.kind==='tower'&&u.side==='blue'&&u.hp<=0).length}</small>`;
            this.root.querySelector('.mb-stats').innerHTML=`<b>${p.name} Lv.${p.level} · ${POSTS[p.post].name}</b><span>${p.kills}/${p.deaths}/${p.assists} · 金币 ${Math.floor(p.gold)}${p.streak>=3?` · ${p.streak>=7?'超神':p.streak+'连杀'}`:''}</span><div class="mb-hp-track"><i style="width:${p.hp/p.maxHp*100}%"></i></div><small>生命 ${Math.ceil(p.hp)}/${p.maxHp} · 攻击 ${Math.round(p.attack*(p.tyrantBuff>0?1.1:1))}</small><small>${p.skillPoints?'可用技能点 '+p.skillPoints+' · 1/2/3加点':''}${p.redBuff>0?' 🔴红buff '+Math.ceil(p.redBuff)+'s':''}${p.blueBuff>0?' 🔵蓝buff '+Math.ceil(p.blueBuff)+'s':''}${p.tyrantBuff>0?' 暴君之力 '+Math.ceil(p.tyrantBuff)+'s':''}</small>${p.hp<=0?`<strong>复活倒计时 ${Math.ceil(p.respawn)} 秒</strong>`:p.recall>0?`<strong>回城 ${p.recall.toFixed(1)} 秒</strong>`:''}`;
            const event=this.currentAnnouncement,showEvent=event&&(this.time||0)<event.until;this.root.querySelector('.mb-banner').innerHTML=showEvent?`<strong>${event.caption||event.zh}</strong>${event.key!=='custom'?`<small>${event.en}</small>`:''}`:performance.now()<this.noticeUntil?this.notice:'';this.root.querySelector('[data-action="voice"]').textContent=this.voice?'播报 EN':'播报：关';for(let i=0;i<3;i++){const s=p.kit.skills[i],b=this.root.querySelector(`[data-action="skill${i}"]`);b.innerHTML=`<b>${s.icon}</b><span>${s.name}</span><small>${p.level<s.unlock?`${s.unlock}级解锁`:!p.ranks[i]?'未学习':p.cd[i]>0?p.cd[i].toFixed(1)+'s':'Lv.'+p.ranks[i]+' '+['Q','E','R'][i]}</small>`;b.disabled=p.hp<=0||p.cd[i]>0||p.level<s.unlock||!p.ranks[i];b.classList.toggle('ultimate',i===2);const plus=this.root.querySelector(`[data-action="learn${i}"]`);plus.hidden=!this.canLearn(p,i);}
        }
        drawEffects(){const T=this.THREE;this.fxMeshes||=new Map();const all=new Set([...this.effects,...this.zones,...this.units.filter(u=>u.kind==='hero'&&u.hp>0&&u.shield>0)]);for(const [e,m]of this.fxMeshes)if(!all.has(e)){this.scene.remove(m);m.geometry.dispose();m.material.dispose();this.fxMeshes.delete(e);}for(const e of all){let m=this.fxMeshes.get(e);const shield=e.kind==='hero',color=shield?0x8bd6ff:e.kind==='ink'?0x221e48:e.kind==='venom'?0x9ad444:e.kind==='bossWarning'?0xff3322:e.side==='neutral'?0xc393ff:e.side==='blue'?0x69d3ff:0xff7d86;if(!m){const beam=e.kind==='beam',g=shield?new T.SphereGeometry(32,12,10):beam?new T.BoxGeometry(1,1,1):new T.RingGeometry(.78,1,36,1,['cone','slash','poison','pull'].includes(e.kind)?-1.1:0,['cone','slash','poison','pull'].includes(e.kind)?2.2:Math.PI*2);m=new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity:.7,side:T.DoubleSide,depthWrite:false}));if(!shield&&!beam)m.rotation.x=-Math.PI/2;this.scene.add(m);this.fxMeshes.set(e,m);}m.position.set(e.x,shield?23:e.kind==='beam'?40:6,e.y);if(shield){m.scale.set(1,1.15,1);m.material.opacity=.22;}else if(e.kind==='beam'){m.position.x+=Math.cos(e.angle)*e.r/2;m.position.z+=Math.sin(e.angle)*e.r/2;m.scale.set(e.r,5,5);m.rotation.y=-e.angle;}else{m.rotation.z=-e.angle;m.scale.setScalar(e.r*(e.total?.7+.3*(1-e.life/e.total):1));m.material.opacity=e.total?.7*e.life/e.total:.3;}}
        }
        drawMini(){const canvas=this.root.querySelector('.mb-map'),c=canvas.getContext('2d'),sx=180/W,sy=140/H,dpr=Math.min(2.5,Math.max(1.5,devicePixelRatio||1));if(canvas.width!==Math.round(180*dpr)||canvas.height!==Math.round(140*dpr)){canvas.width=Math.round(180*dpr);canvas.height=Math.round(140*dpr);}c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#183c36';c.fillRect(0,0,180,140);c.strokeStyle='#8a9475';c.lineWidth=6;for(const path of LANES){c.beginPath();path.forEach((p,i)=>i?c.lineTo(p.x*sx,p.y*sy):c.moveTo(p.x*sx,p.y*sy));c.stroke();}for(const u of [...this.structures,...this.units.filter(u=>u.kind==='hero'||u.kind==='monster')])if(u.hp>0){c.fillStyle=u.kind==='monster'?({red:'#ff784e',blue:'#6fa6ff',tyrant:'#ffe081',overlord:'#be88ff',small:'#b9b395'}[u.campType]):u.player?'#fff49b':u.side==='blue'?'#4ac4ff':'#ff677c';c.beginPath();c.arc(u.x*sx,u.y*sy,u.kind==='base'?5:u.player?4:2.5,0,Math.PI*2);c.fill();if(u.kind==='monster'&&u.boss){c.font='bold 9px sans-serif';c.fillStyle='#ffffff';c.fillText(u.campType==='tyrant'?'暴':'主',u.x*sx+4,u.y*sy-3);}}}
        loop(t){if(!this.root.isConnected)return;const dt=this.last===null?0:Math.min(.05,(t-this.last)/1000);this.last=t;if(this.phase==='battle'&&!this.paused&&!this.host.settingsOpen())this.update(dt);this.draw();this.frame=requestAnimationFrame(n=>this.loop(n));}
        destroy(){cancelAnimationFrame(this.frame);for(const off of this.listeners)off();globalThis.speechSynthesis?.cancel();const geometry=new Set(),materials=new Set();this.scene?.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});for(const g of geometry)g.dispose();for(const m of materials)m.dispose();this.renderer?.dispose();this.root.remove();this.host.exit();current=null;}
    }
    function TSize(T,model){const d=new T.Box3().setFromObject(model).getSize(new T.Vector3());this.max=Math.max(d.x,d.y,d.z);}
    window.DevourMoba={announcements:ANNOUNCEMENTS,open(host){if(!current)current=new Moba(host);},kit};
})();
