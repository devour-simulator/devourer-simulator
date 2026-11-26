import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

// 在不需要 iOS SDK 的环境验证 App 暂停/存档与网页启动兼容性。
function sandbox(native) {
  const values = new Map();
  const elements = new Map();
  const listeners = new Map();
  const node = id => {
    if (!elements.has(id)) elements.set(id, {
      style: {}, classList: { add(){}, remove(){}, toggle(){} },
      addEventListener(){}, append(){}, getContext: () => ({}),
      setAttribute(){}, getBoundingClientRect: () => ({ width:1000, height:700 }),
      querySelectorAll: () => [],
    });
    return elements.get(id);
  };
  const storage = {
    get length() { return values.size; }, key: i => [...values.keys()][i],
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key), clear: () => values.clear()
  };
  const window = {
    DevourNative: native ? { isNative:true, persist: async () => {} } : undefined,
    addEventListener(name, callback) { listeners.set(name, callback); },
    alert(){}, confirm: () => true
  };
  const context = vm.createContext({
    window, localStorage:storage, location:{hostname:'localhost'},
    document:{ readyState:'loading', getElementById:node, addEventListener(){}, querySelectorAll:() => [], body:node('body') },
    console, performance:{now:() => 1000},
    setInterval(){}, setTimeout(){}, clearTimeout(){},
    requestAnimationFrame(){}, URL, Blob, AbortController
  });
  return { context, storage, listeners };
}

const source = await readFile('game.js', 'utf8');
for (const native of [false, true]) {
  const { context, storage, listeners } = sandbox(native);
  vm.runInContext(source, context);
  assert.equal(vm.runInContext('controlMode', context), native ? 'mobile' : 'desktop');
  assert.equal(typeof listeners.get('load'), 'function', '网页启动入口保留');
  assert.equal(vm.runInContext('gameAudio.volume', context), 80);
  vm.runInContext('setGameVolume(36)', context);
  assert.equal(storage.getItem('soundVolume'), '36');
  vm.runInContext('setGameVolume(200)', context);
  assert.equal(vm.runInContext('gameAudio.volume', context), 100);
  vm.runInContext('setGameVolume(0)', context);
  assert.equal(vm.runInContext('gameAudio.volume', context), 0);
  vm.runInContext('openAudioSettings(); gameLoop(1000)', context);
  assert.equal(vm.runInContext('gameState.world.time', context), 0);
  vm.runInContext('closeAudioSettings()', context);
  assert.equal(vm.runInContext('audioSettingsOpen', context), false);
  if (native) {
    vm.runInContext(`
      gameState.mode = 'ranked';
      gameState.screen = 'levelup';
      gameState.world.level = 7;
      gameState.world.time = 43;
      gameState.player = new Character('cat');
      gameState.pendingLevelUpSkills = [SKILLS[0]];
      pauseNativeGame();
      gameLoop(1000);
    `, context);
    const save = JSON.parse(storage.getItem('rankedTowerRun'));
    assert.equal(save.level, 7);
    assert.equal(save.time, 43);
    assert.equal(save.awaitingLevelUp, true);
    assert.equal(save.pendingLevelUpSkills.length, 1);
    assert.equal(vm.runInContext('gameState.world.time', context), 43);
    assert.equal(vm.runInContext('nativeAppPaused', context), true);
    vm.runInContext('resumeNativeGame()', context);
    assert.equal(vm.runInContext('nativeAppPaused', context), false);
    assert.equal(vm.runInContext('lastFrameTime', context), null);
  }
}
const html = await readFile('mobile-dist/index.html', 'utf8');
assert.match(html, /type="module" src="native\.js"/);
assert.doesNotMatch(html, /src="game\.js\?v=/);
assert.equal(await readFile('mobile-dist/game.js', 'utf8'), source);
for (const file of ['moba.js','moba.css','royale.js']) {
  assert.equal(await readFile(`mobile-dist/${file}`,'utf8'),await readFile(file,'utf8'),`${file} 必须同步到离线版`);
}
assert.match(html,/moba\.css\?v=/);
assert.match(html,/moba\.js\?v=/);
console.log('通过：网页启动入口、App 默认摇杆、后台暂停、升级待选存档、继续游戏和本地资源同步。');
