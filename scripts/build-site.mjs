import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';

await mkdir('dist/server', { recursive: true });
await mkdir('dist/static', { recursive: true });
await copyFile('index.html', 'dist/static/index.html');
await copyFile('game.js', 'dist/static/game.js');
await copyFile('royale.js', 'dist/static/royale.js');
await copyFile('moba.js', 'dist/static/moba.js');
await copyFile('moba.css', 'dist/static/moba.css');
const [indexHtml, gameScript, royaleScript, workerSource] = await Promise.all([
    readFile('index.html', 'utf8'),
    readFile('game.js', 'utf8'),
    readFile('royale.js', 'utf8'),
    readFile('server/index.js', 'utf8')
]);
const mobaScript = await readFile('moba.js','utf8'), mobaStyle = await readFile('moba.css','utf8');
const embeddedAssets = `const __STATIC_INDEX_HTML__ = ${JSON.stringify(indexHtml)};\nconst __STATIC_GAME_JS__ = ${JSON.stringify(gameScript)};\nconst __STATIC_ROYALE_JS__ = ${JSON.stringify(royaleScript)};\nconst __STATIC_MOBA_JS__ = ${JSON.stringify(mobaScript)};\nconst __STATIC_MOBA_CSS__ = ${JSON.stringify(mobaStyle)};\n`;
await writeFile('dist/server/index.js', embeddedAssets + workerSource);
