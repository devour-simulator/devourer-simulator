import { readFile, writeFile } from 'node:fs/promises';

const path = 'ios/App/App/Info.plist';
let plist = await readFile(path, 'utf8');
for (const key of ['UISupportedInterfaceOrientations', 'UISupportedInterfaceOrientations~ipad']) {
  const pattern = new RegExp(`<key>${key}</key>\\s*<array>[\\s\\S]*?</array>`);
  plist = plist.replace(pattern, `<key>${key}</key>\n\t<array>\n\t\t<string>UIInterfaceOrientationLandscapeLeft</string>\n\t\t<string>UIInterfaceOrientationLandscapeRight</string>\n\t</array>`);
}
const values = { UIStatusBarHidden: '<true/>', UIViewControllerBasedStatusBarAppearance: '<false/>' };
for (const [key, value] of Object.entries(values)) {
  const pattern = new RegExp(`<key>${key}</key>\\s*<(?:true|false)\\s*/>`);
  if (pattern.test(plist)) plist = plist.replace(pattern, `<key>${key}</key>\n\t${value}`);
  else plist = plist.replace('</dict>\n</plist>', `\t<key>${key}</key>\n\t${value}\n</dict>\n</plist>`);
}
await writeFile(path, plist);
const projectPath = 'ios/App/App.xcodeproj/project.pbxproj';
const project = await readFile(projectPath, 'utf8');
await writeFile(projectPath, project.replace(/TARGETED_DEVICE_FAMILY = "1,2";/g, 'TARGETED_DEVICE_FAMILY = 1;'));
console.log('iPhone 横屏和状态栏配置已更新。');
