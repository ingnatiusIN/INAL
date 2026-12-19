# INAL

个人本地优先应用中心，运行于 iOS Scriptable。

## 安装
在 Scriptable 新建脚本 `INAL Hub`，复制根目录 `launcher.js`，在 App 内运行。首次联网获取 `registry.json`，安装测试工具后可以离线运行。

## 目录
- `launcher.js`：启动器 v0.1.0，安装、更新、打开、回滚及卸载入口。
- `registry.json`：应用目录，记录版本及固定 Git commit。
- `apps/demo/main.js`：本地计数测试应用。

## 本地数据
Scriptable 本地 Documents/INAL-Hub 下分离 programs 和 data。卸载保留数据及程序缓存。当前仅支持单文件应用入口；不包含自动构建、签名验证和自动更新启动器。现有记账系统不受影响。

仅从可信仓库安装代码。请勿提交真实账单、API 密钥或私人文件。固定 commit 不等同于代码签名。当前版本尚需 iPhone 真机验证。
