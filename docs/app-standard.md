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

## 商店详情元数据（新发布必填）
在保持 schema 1 兼容的前提下，新增 icon、publishedAt（ISO 8601 日期或时间）、changelog（本版本更新说明）、packageSizeBytes（非负安全整数）、storageDescription（数据存储说明）；原有 name、description、version 继续必填。screenshots 可选，networkDescription 建议提供。
packageSizeBytes 为该版本固定 commit 对应的全部实际下载安装程序文件及必需资源的 UTF-8/二进制字节数总和；若发布为归档，使用实际下载归档大小。当前单文件分发即 entry 文件字节数。不计用户数据、备份、缓存或不下载的源码。Hub 按 B、KB、MB 格式化（1024 进位），不将安装包大小称为实际磁盘占用。旧版 registry 缺失字段时显示未提供，不影响旧版应用启动。

## 内嵌应用入口（Nexus 0.2.2）
保留 module.exports 的异步独立运行函数；可在该函数上定义 inline(ctx, action) 异步方法并在清单设置 hubMode: "inline"。首次打开传入 action="show"；方法返回可信本地 HTML 片段。使用 data-app-action 属性标记按钮，值限小写字母、数字和连字符；应用自行校验命令和参数。返回应用中心由 Hub 提供统一按钮，不自行 present/关闭 WebView，不执行 Script.complete()。内嵌页面不引入外部脚本、事件属性或远程资源，对不可信内容做 HTML 转义。直接启动仍调用原有函数。此为初版内嵌接口，后续复杂应用的隔离样式、表单及数据传输契约需单独设计。
