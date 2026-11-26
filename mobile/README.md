# 吞噬模拟器 iPhone 版

本工程把现有游戏资源装进 iPhone App，使用 Capacitor 8 和 WKWebView 运行。桌面图标、横屏、摇杆、后台暂停、本地存档备份、iOS 分享导出及本地 3D 引擎已接入。联网功能仍需可用的云账号服务。

## 当前完成范围

- Xcode 工程：`ios/App/App.xcodeproj`。
- 游戏资源随安装包内置；离线也可进入本地游戏。
- App 固定横屏，默认手机操作，不询问电脑或手机，不显示浏览器全屏按钮。
- 右上角暂停，可继续或返回大厅；排位、爬塔、进化试炼保存当前层和升级选择。
- 切后台时暂停，回到前台须点击继续。5v5 和皮肤试玩不提供关闭 App 后的对局恢复。
- 存档导出使用系统分享菜单，可以选择“存储到文件”；导入可在文件选择器选 JSON。
- 云账号在 App 里直接使用原生网络请求，不依赖网页弹窗。
- 提供图标、启动图、Preferences 与 Filesystem 使用理由声明。

这台 Windows 电脑无法执行 Xcode 编译，尚未签名、生成 IPA 或完成 iPhone 真机测试。也没有上传 TestFlight 或 App Store。

## 在 Mac 上安装到自己的 iPhone

需要 Mac、Xcode 26 或更新版本、Node.js 22 或更新版本和 iPhone。苹果开发工具要求以官方文档为准。

1. 在 Mac 上获取整个仓库，安装并打开 Xcode。
2. 在项目目录运行：

   ```sh
   npm install -g pnpm
   pnpm install --frozen-lockfile
   pnpm ios:sync
   pnpm ios:open
   ```

3. 在 Xcode 选择 App 项目 → App target → Signing & Capabilities。勾选 Automatically manage signing，用自己的 Apple Account 选择 Team。
4. Bundle Identifier 暂用 `io.github.devoursimulator.game`；若签名提示被占用，改成自己唯一的名称，并同步修改根目录 `capacitor.config.json` 的 `appId`。
5. 用数据线连接 iPhone，选择该手机作为运行设备，按 Xcode 的提示启用开发者模式，点击 ▶︎ Run。
6. 第一次运行会建立独立的本机记录。若要恢复网页进度，先在旧网站导出 JSON 到文件，再在 App 大厅选择“导入存档”；也可以登录原有云账号后恢复。

免费 Apple Account 可用于个人设备测试；若要让其他玩家通过 TestFlight 或 App Store 安装，需要对应的 Apple Developer Program 发布资格。不要把登录密码、签名证书或私钥提交到仓库。

## 后续游戏更新

在 Windows 或 Mac 修改 `game.js` / `index.html` 后，运行 `pnpm build` 更新网站资源。运行 `pnpm ios:sync` 更新 App 资源，再在 Mac 编译新版本。App 不会自动下载网站的新代码。

## 真机验收

依次检查：首次教程、摇杆与技能同时触控、刘海安全区、锁屏/来电后暂停、声音恢复、各模式存档、选技能时退出再恢复、存档导入导出、云账号登录恢复、离线冷启动和持续战斗时的流畅度。TestFlight/App Store 发布前还需完善隐私政策及云账号删除等发布要求，并完成真机测试。

官方资料：
- https://capacitorjs.com/docs/getting-started/environment-setup
- https://capacitorjs.com/docs/ios
- https://developer.apple.com/help/account/basics/about-your-developer-account
