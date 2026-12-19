# INAL 开发交接
更新：2026-12-20。此文件是当前交接入口；历史记录不代表当前状态。用户明确要求本次只更新文档，暂停运行代码修改。后续先讨论方案，得到确认再实施。

## 1. 当前可用基线
| 组件 | 版本 | 固定发布 commit |
| --- | --- | --- |
| Origin | 0.1.0 | ee687341cccc638fb0c082f970d47f4c69d8d573 |
| Nexus / Hub | 0.2.6 | ffa00c205ecb47d6ea760bcbb4c762c7682ede65 |
| Demo | 1.1.0 | 8c7368508535792a2b61136db155c85b263e154a |

仓库 ingnatiusIN/INAL，main 分支。以 nexus/manifest.json 与 registry.json 实际内容为发布权威，接手时重新读取；以上为本次核对的快照。用户在 iPhone Air 上确认 0.2.6 已安装且回退可以使用。当前反馈：打开应用会出现加载提示，页面瞬间打开、没有自然过渡。未要求更改现有返回手势。没有测量实际 RAM、帧率或启动耗时。

## 2. 已确认的产品决策
- 继续使用 iOS Scriptable，不迁移至 Scripting，不依赖 Mac 或独立 Swift 应用。
- 个人应用中心，GitHub 分发可信程序；本地优先，离线核心功能，程序和数据分离。
- Hub 黑白极简、商店/应用/设置三标签；独立应用可自由设计，深浅主题默认跟随系统。
- 「轻」：轻量、轻快、轻视觉、轻交互、轻资源。稳定性和响应速度优先于装饰性动效。
- 优先查找 GitHub 高 Star、成熟且维护良好的项目，阅读具体实现及许可证，尽量复用经过验证的源码/算法，只写必要的宿主适配。Star 只是筛选信号，不是质量或兼容性保证。不要盲目引入整个框架。
- iOS 单侧返回：屏幕左边缘向右滑；当前 Ionic 派生算法及 0.2.6 返回预览保留。不要重新引入双侧箭头式 Edge。
- **打开应用不要横向推入。** 进入动画尚未选定；用户未批准缩放、淡入或其他具体方案。先调研、提供可体验的参考和取舍、征得确认再改代码。不要把上一轮助手建议当成已批准需求。

## 3. 下一步：应用进入体验（待讨论，不是实施授权）
现象和定位：
- hub/view.js 的 hubClient.send(op,id) 对 home 已静默，open 仍进入通用「正在处理…」分支。
- nexus/runtime.js 的 graphicHub() 在 open 时读取已安装模块、调用 run.inline(ctx,"show")，随后 web.loadHTML(hubDocument(model(),page))；目前无专门的进入转场。应用详情是网页内部切换，与应用打开区分。
- 用户看到的加载提示可能是 INAL 自己的 status，也可能包含 Scriptable 宿主反馈；需通过真机区分，不能保证屏蔽宿主原生 UI。

调研候选（本次不重新查询 Star，不声称某方案已选定）：
- Ionic Framework：https://github.com/ionic-team/ionic-framework （现有手势来源；继续查 iOS transition / modal 实现，避免照搬横向进入）。
- Framework7：https://github.com/framework7io/framework7 （移动端 WebView、iOS 风格交互；查看非横向进入效果及依赖）。
- Motion：https://github.com/motiondivision/motion （查看轻量 DOM 动画或共享元素方案，勿默认引入 React 或整个包）。
- 亦可进一步搜索成熟的 iOS 应用启动、缩放展开、淡入或非横向过渡的独立 Web 实现。需要核实当前仓库 Star、维护情况、具体源码路径、版本/commit、许可证、依赖体积及离线可用性；有实际复用才添加第三方声明。
- 优先展示非横向方案的真实 demo/源码，不自行堆叠特效。比较是否需要额外 DOM、页面缓存、图片快照、跨 loadHTML 交接、长驻动画层；明确 Scriptable 限制。缩放/淡入只是调研候选，不代表用户已选。

建议验收指标（待用户确认具体方案）：本地打开无不必要的加载提示，必要的长操作仍可见反馈，进入自然且响应快，返回保持 0.2.6 行为，快速重复点击不重复执行，减少动态效果模式有效，深浅主题、离线和数据保持正常。不得以代码体积代替运行内存测量。

## 4. 技术地图与风险
- origin.js：稳定引导、恢复菜单、下载固定 Nexus commit、保存 current/previous、回滚。安装到 Scriptable 的 Origin 不需要每次重复制。
- nexus/runtime.js：安装/更新/卸载/回滚、目录、本地数据路径、单 WebView 命令循环。
- hub/view.js：hubMarkup、hubDocument、hubClient、ionicSwipeMotion；内联 HTML/JS；Ionic MIT 声明随源码及打包产物保留。
- hub/style.css：主题、布局、安全区和过渡样式。
- nexus/main.js：生成产物；不要单独修改；scripts/build-hub.js 按源码构建；tests/hub-smoke.js 做语法、清单、手势模拟等检查。
- apps/demo/main.js：异步入口及 inline(ctx, action)，动作 show / increment；数据仍为 data/demo/counter.json。
- registry.json：应用发布清单；nexus/manifest.json：系统发布清单；两者独立。
- Hub 使用 web.shouldAllowRequest 拦截 https://inal.invalid/command/... 本地命令，Promise.race 等待命令或宿主关闭，单 WebView 的 loadHTML 原位刷新。不要把拦截 URL 当成真实网站或网络服务。
- 0.2.0 真机黑屏（原生关闭/分享按钮可见）；0.2.1 移除 evaluateJavaScript 通信并改普通文档流后恢复显示。确切根因未证实。不要轻易恢复启动前 JS 求值或长时间 completion 回调等待。
- Scriptable 公共 WebView API 未开放底层 WKWebView 的 allowsBackForwardNavigationGestures 或主动 dismiss；以官方文档为准。现有滑动是 Web 实现而非系统原生。
- 0.2.2 单窗口解决应用打开/更新需点叉与返回失败，用户确认 OK。系统更新/恢复和原生备用菜单仍有关闭交接。
- 0.2.3–0.2.4 双侧和自制箭头体验欠佳，已淘汰；0.2.5 改 Ionic 派生单侧跟手；0.2.6 按需展示前一根标签的 DOM/HTML 模板，取消时清理，home 静默。不要回退成空白背景或重引入返回加载提示。当前实现并非任意深度导航栈。
- 顶部原生覆盖控件需留安全区；目前布局可用，未来可以真机微调。iPhone Air 参考 420×912 CSS px，不是实际测量值。

## 5. 数据与规划边界
本地 FileManager.local() Documents/INAL-Hub：system/nexus-state.json、system/nexus-<commit>.js、programs/、data/<id>/、installed.json、registry.json；状态备份采用 .bak/.tmp。更新不删除数据；卸载保留用户数据。已有独立招行账本及脚本保持原位，未经明确授权不读出、迁移、覆盖或上传真实数据。GitHub 不存个人记录、密钥或备份。
未来模块：Core 公共 SDK、Vault 数据/备份、Relay AI；Hub/Action/Widget 三类入口。现阶段完整 Action/Widget 服务、自动更新、iCloud 备份、AI、签名校验均未实现；app/<id> 独立路由已有基础支持。不要将规划宣传为完成。

## 6. 发布及真机验收
1. 读取 AGENTS.md、相关规范、当前源码和清单，避免基于过时聊天修改。
2. 用户确认变更后，小步修改 hub 源码/runtime 或对应应用；保留明确的开源出处与许可证。
3. 构建、运行 smoke 测试及相关场景模拟，先验证生成产物与源码完全对应。
4. 提交产物，读取固定 commit 确认可用；最后更新相应 manifest/registry。文档变更不增加运行版本号。
5. Origin 检查更新/重新下载；核对确认弹窗版本，安装并启动。若旧版本仍显示，先核对 GitHub manifest 与 raw 内容，缓存是可能原因而非既定事实。恢复入口可用快捷指令 Run Script 选择实际 Origin 脚本名称，Text 参数 recovery；不是桌面小组件参数。
6. 报告哪些是代码检查、模拟、用户真机确认；不可把模拟称为真机测试。用户负责 iPhone 上实际体验。保留回滚路径；若出现黑屏优先回滚和最小诊断，不修改账本。

## 7. 后续 UI 工作（未批准具体实施）
在进入动画方案确认后，可逐页讨论顶部留白、字体和间距、商店、详情、我的应用宫格、设置及深浅主题。之前提过这些候选方向，但未最终确认视觉方案。优先完成当前交互，不提前大规模重构。
