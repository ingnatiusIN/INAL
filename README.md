# INAL

运行于 iOS Scriptable 的个人本地优先应用中心，GitHub 分发程序，数据保存在本地。

## 安装与更新
在 Scriptable 新建脚本（例如 `INAL Origin`），复制 [origin.js](origin.js) 并运行。首次联网安装 Nexus；以后从 Hub 设置的系统更新与恢复进入 Origin（按提示关闭 Hub），检查更新/重新下载、确认版本并启动。黑屏或无法进入 Hub 时，可用快捷指令 Run Script 运行实际 Origin 脚本，Text 参数填写 `recovery`；也可回滚上一版本。已安装的 Origin 无需每次重复制。launcher.js 是历史兼容入口，不是推荐安装方式。

## 当前发布
截至 2026-12-20，系统为 Origin 0.2.0 和 Nexus 0.3.9。应用包括 Demo 1.2.0、Flux 2.0.3、Whisper 2.0.4 和 Intelligence 0.1.1。以 [系统清单](nexus/manifest.json) 和 [应用清单](registry.json) 为准。

[安装 Intelligence 开发预览版](apps/intelligence/README.md) 请先在「设置」检查系统更新，重新打开 INAL 后刷新应用目录，再到商店获取。文件管理可离线使用。应用代码修改先存为草稿，只启用已审查且可信的版本。真机与实际模型兼容性待验证。

## 开发入口
- [开发交接（先读）](docs/handoff.md)：当前状态、确认需求、待讨论事项、已知问题。
- [AGENTS.md](AGENTS.md)：所有开发者及 AI 助手规范。
- [架构](docs/architecture.md) · [UI](docs/design-system.md) · [应用接入](docs/app-standard.md) · [数据](docs/data-standard.md) · [发布](docs/release.md)
- origin.js：稳定引导与恢复。
- hub/view.js、hub/style.css、nexus/runtime.js：源码；nexus/main.js：生成产物。
- scripts/build-hub.js、tests/hub-smoke.js：构建与基础测试。
- apps/demo/main.js：测试应用；registry.json：固定版本应用目录。

开发时遵循「轻」设计理念，优先复用成熟开源实现，保留许可声明。当前只讨论下一步 UI，不修改运行代码，进入动画不采用横向推入。

## 数据与安全
Scriptable 本地 Documents/INAL-Hub 下分离程序和数据，卸载保留数据。原有记账系统不受影响。不要上传私人账单、短信、密钥或备份；只安装可信代码，固定 commit 不等于代码签名。模型对话为可选功能。自动更新与 iCloud 备份尚未开放。模拟测试与真机验收分开报告。
