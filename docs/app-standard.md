# 应用接入规范
## 应用目录
apps/<id>/，ID 为稳定小写字母、数字、连字符。简单应用可为 main.js；复杂应用可增加 manifest.json、ui/、core/、assets/、widgets/、tests/、README.md、CHANGELOG.md。
## 清单
当前 registry schema 1 包含 id、name、description、version、commit（40 位 Git SHA）、entry（apps/<id>/main.js）。保持现有启动器兼容，扩展前先升级运行时。未来可增加 icon、minHubVersion、dataVersion、actions、widgets、permissions（声明而非强制隔离）。
## 运行约定
当前入口通过 module.exports 暴露异步函数，接收 ctx（id、version、dataDir）。未来入口契约应版本化。应用不得在导入时产生不可控副作用，不应自行终止共享宿主脚本。
## 行为
离线核心功能可用；网络失败明确提示；AI 为可选服务，不得阻塞数据写入。只操作自己的数据目录，旧系统数据迁移须明确授权。桌面组件与自动化避免弹窗及耗时网络操作。
## UI
可自由选择设计风格，但必须符合 design-system.md 的主题、安全区、响应式与真机验收要求。
