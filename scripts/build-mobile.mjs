import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { build } from 'esbuild';

await mkdir('mobile-dist', { recursive: true });
const html = await readFile('index.html', 'utf8');
await writeFile('mobile-dist/index.html', html.replace(/<script src="game\.js\?v=[^"]+"><\/script>/, '<script type="module" src="native.js"></script>'));
await copyFile('game.js', 'mobile-dist/game.js');
await copyFile('royale.js', 'mobile-dist/royale.js');
await copyFile('moba.js', 'mobile-dist/moba.js');
await copyFile('moba.css', 'mobile-dist/moba.css');
await build({
  entryPoints: ['mobile/native.js'],
  outfile: 'mobile-dist/native.js',
  bundle: true,
  format: 'esm',
  target: 'safari15',
  minify: true,
  legalComments: 'eof'
});
console.log('iPhone 游戏资源已打包到 mobile-dist（包含本地 3D 引擎）。');
