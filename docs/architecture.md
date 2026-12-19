# INAL 架构
## 定位
个人应用中心，仅自己的应用；GitHub 分发，Scriptable 运行，本地优先。Hub 采用类似 App Store 的商店、我的应用、设置三类入口。
## 分层
- Origin（原点）：最小稳定引导入口及独立恢复菜单；负责 Nexus 安装、启动、更新与回滚。
- Nexus（中枢）：可更新的运行时，负责应用管理及路由；后续承载公共服务。
- Hub：目录、安装、更新、打开、回滚、卸载、全局设置。
- Apps：各自版本、数据、入口与 UI。支持交互界面、脚本任务、自动化、小组件。
- SDK：按需复用存储、网络、WebView 桥、AI、主题机制、备份、日志；不要求应用依赖所有公共模块。构建时固定依赖版本。
## 目标仓库
```text
origin.js
nexus/
launcher.js  # 旧版兼容入口
registry.json
hub/
apps/<app-id>/
shared/
dist/
tests/
docs/
.github/
```
源代码模块化；发布可打包为 Scriptable 兼容的单入口文件，避免 WebView 多文件加载风险。简单应用可保持单文件源代码。
## 运行与更新
规划统一 Hub、Action、Widget 入口；动作参数如 finance/record，桌面入口首次手动添加。支持手动与自动更新（自动由用户开启，默认手动）；检查失败不阻塞离线启动。更新采用固定 commit、暂存、验证、切换、回滚；保留数据。Hub 更新与应用更新分离。自动化、小组件运行时不得强制联网更新。
## 数据
沿用 INAL-Hub 本地根目录，programs/、data/<id>/、config/、backups/、cache/、logs/、temp/、system/ 按需创建。Keychain 保存密钥。iCloud 初期仅可选备份/恢复，不做实时双向同步。
## 当前状态（2026-12-20）
Origin 0.1.0、Nexus 0.2.6、Demo 1.1.0 已发布，具体固定 commit 见 [交接](handoff.md) 与发布清单。当前 Hub 支持商店、应用、设置、搜索、详情、应用管理、内嵌应用和 app/<id> 独立入口。单 WebView 原位 loadHTML 刷新，shouldAllowRequest 拦截本地命令。用户已确认 0.2.2 的打开/更新/返回交互改善及 0.2.6 回退可用。打开应用仍有加载提示及瞬间切换问题；未批准新的进入动画，禁止横向推入。系统更新/恢复和原生备用菜单仍需关闭交接。自动更新、完整 Action/Widget 服务、Vault、Relay、Core 完整 SDK 与 iCloud 备份为规划，不是已实现能力。旧启动器保留，原有记账系统不变。
## 安全边界
只接受本仓库可信代码。Scriptable 模块共用宿主权限，应用清单不能强制沙盒隔离；固定 commit 也不是签名验证。

## Hub 构建
界面源文件 hub/view.js、hub/style.css 与运行逻辑 nexus/runtime.js 分离；node scripts/build-hub.js 生成 nexus/main.js，node tests/hub-smoke.js 进行基本检查。生成文件不得手动修改。固定版本 manifest 最后更新。当前未部署自动构建工作流。

## v0.2.1 兼容性修复
用户报告 v0.2.0 真机仅显示原生关闭/分享按钮、网页黑屏。原因尚待验证。v0.2.1 改为普通文档流布局，完全移除 WebView evaluateJavaScript 回调，使用 shouldAllowRequest 拦截内部命令；选定操作后需关闭网页，原生脚本执行并重新显示 Hub。增加 diagnostic 路由用于最简静态 HTML 渲染验证。语法及模拟导航拦截、卸载、数据保留、离线测试通过，真机待测。Origin 和账本不变。需注意原有 v0.2.0 可能成为回滚目标，如需 v0.1.0 可由固定旧发布重新部署。

## v0.2.2 单窗口交互
用户确认 v0.2.1 在 iPhone Air 可渲染，深浅主题、详情、离线等完成测试，但应用打开和更新依赖关闭窗口，返回 Hub 不可靠。v0.2.2 使用 shouldAllowRequest 将命令交给原生运行循环，在同一个 WebView 中通过 loadHTML 更新页面，不使用 evaluateJavaScript；应用 demo v1.1.0 支持内嵌页面及直接返回，数据路径不变。旧应用可用原生备用菜单。Origin 核心升级与原生备用菜单仍需关闭 Hub，避免修改 Origin 稳定入口。模拟单窗口刷新、更新、启动、计数、返回及数据保留通过，真机验证待完成。

## 后续交互版本
0.2.3–0.2.4 双侧/箭头返回体验不佳，已被替代。0.2.5 移植 Ionic 核心算法，仅左边缘向右跟手返回；0.2.6 增加上一级根标签临时预览及静默 home，用户确认可用。保留现有单窗口和安全机制，详细状态与下一步见 docs/handoff.md。以上早期版本章节为历史记录，不是当前实现。
