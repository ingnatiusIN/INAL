# INAL 开发规范（所有开发者及 AI 助手）
本仓库是运行于 iOS Scriptable 的个人应用中心 INAL。开发前阅读 docs/architecture.md、docs/app-standard.md、docs/design-system.md、docs/data-standard.md 和 docs/release.md。
- 仅分发自己的可信应用；GitHub 只存程序及非私人资源。不得提交真实账单、短信、密钥、备份或个人导出数据。
- 应用安装后应可离线执行核心功能；联网及 AI 是可选能力。程序与数据分离，卸载默认保留数据。
- Hub 类似 App Store；同时支持 Hub 启动和独立桌面快捷指令。支持手动确认与可选自动更新。
- UI 仅共享必要技术基础，不强制统一色彩、字体、圆角、卡片、图标、导航或布局。浅色和深色模式必须支持，默认跟随系统。
- 首要真机为 **iPhone Air**，竖屏优先；参考视口 420×912 CSS px（标准显示倍率下的估算）。实际以 WebView 视口及真机测试为准。布局响应式，为以后其他 iPhone、iPad 留出空间。
- WebView 顶部必须避让状态栏、灵动岛和 Scriptable 原生关闭/分享等覆盖控件；底部避让 Home 指示条。详见设计规范。
- 优先小步修改、可回滚发布及真机验收。不能把浏览器测试通过描述为 iPhone 真机验证。
- 架构规范属于目标设计，不代表全部已实现。不得在未经确认时迁移现有记账数据或破坏现有快捷指令。
