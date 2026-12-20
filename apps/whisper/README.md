# Whisper — 情侣明信片

设计：留言是一张明信片——邮票、邮戳、纸面、叠放的旧明信片历史（见 DESIGN.md）。
在 INAL 应用里写一张，对方桌面小组件上就能看到；小组件断网时显示上一张，不空白。

## 同步方案与理由
- **选定：两人共用的私有 GitHub 仓库**。每人只写自己的文件 `whisper/<代号>.json`（GitHub Contents API），小组件读对方的文件。留言只在私有仓库里，令牌只存各自手机 Keychain，不进代码、不进公开仓库。
- 不选 iCloud：Scriptable 的 `FileManager.iCloud()` 只能访问自己的应用容器，iCloud Drive 共享文件夹从 Scriptable 里够不着，跨账号不成立。
- 不选秘密 Gist：拿到链接的人都能读，隐私弱于私有仓库。
- 不自建服务器：零运维、零费用，GitHub 可用性足够；代价是小组件刷新由 iOS 调度，约 15 分钟级，不是秒级推送。

## 双方安装步骤（每人一次）
1. 建一个**私有**仓库（例如 `whisper-notes`），把对方加为协作者（Settings → Collaborators）。
2. 各自生成细粒度令牌：GitHub Settings → Developer settings → Fine-grained tokens，只选这个仓库，权限只开 Contents: Read and write。
3. 在 INAL 里打开 Whisper，点「开始设置」，依次填：仓库 `owner/whisper-notes`、我的代号（如 `in`）、TA 的代号（如 `her`）、令牌。两人代号要互相对应。
4. 把 `Whisper小组件.js` 复制到 Scriptable，命名「Whisper小组件」；桌面长按添加 Scriptable 小组件，选择该脚本（小/中尺寸均可）。

## 真机验证清单
- [ ] A 在应用里发一句，B 小组件刷新后显示该句和时间
- [ ] 快捷留言按钮发送成功
- [ ] 断网打开应用有明确失败提示、不崩
- [ ] 令牌错误时提示同步失败
