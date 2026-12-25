# Listener(Ⅰ) · 数据收集器

固定 ID：`Fliter`（保留指定拼写）；显示版本 `Ⅰ`，Nexus 内部使用 `1.0.0` 以兼容现有 SemVer 安装协议。本分支是开发候选，不是已通过真机验收的发布。

## 接入
1. 安装支持 `Fliter` 的 Nexus 0.3.10 候选及 Listener 候选。旧版 Nexus 的 ID 验证不接受大写字母。正式发布之前不要手工替换既有系统状态文件。
2. Sources 中复制接收器脚本；Scriptable 新建 `INAL Listener Receiver`，粘贴完整脚本并保存。也可从本目录 `shortcut.js` 复制。该脚本从本地 installed.json 加载已安装的固定发布包，不需要 Origin 路由和额外参数。已有脚本不必随每次 Listener 更新重复制。
3. 快捷指令自动化中选择通知触发器（若当前系统提供），将实际可获取的信息原文和带时区的 ISO 8601 原始事件时间组成字典；在 Scriptable 的「运行脚本」动作中选择接收器并填入 Parameter：

```json
{"raw":"信息原文", "timestamp":"2026-12-21T12:00:00+08:00", "name":"微信"}
```

仅传入上述三个键。name 使用通知 App 属性的应用名称文本。时间字段须为真实可获得的事件时间；若不可获取，不伪造。保留原文完整的换行、空格、Unicode，不去重、不解析；接收时间由程序生成。返回 `{ok:true,id,receivedAt,test:false}` 或 `{ok:false,error}`，调用方应检查 `ok`。重复手动重试可能因上次提交后反馈丢失而形成独立记录，符合不自动去重原则。内置测试通过同一接收逻辑写入隔离 `tests` 目录，不计入正式统计；测试不是通知自动化端到端真机验收。

Apple 的 [通知事件触发器](https://support.apple.com/zh-hans/guide/shortcuts/apd932ff833f/ios) 文档列出 App 和通知字段筛选；实际可传出的完整通知内容、锁屏/后台运行、连续与并发接收、重启后可用性必须使用目标 iOS + Scriptable 真机验证。不要把通知触发器可用等同于能读取所有通知。

## 本地结构
`FileManager.local().documentsDirectory()/INAL-Hub/data/Fliter/`

- `records/notification/YYYY-MM-DD/<id>.json`：原始事件，包括 `schema,id,type,source,timestamp,receivedAt,payload.raw,payload.name`；目录按本机接收日期；原始文件通过独立临时文件验证后移入最终路径，重复 ID 拒绝写入。
- `index/sources.json`：可重建的衍生索引；每个会话扫描原始文件并缓存元数据，检测文件变化后重建，损坏/遗失不遮蔽原记录。
- `tests/YYYY-MM-DD/<id>.json`：隔离的显式接收测试。永久保留，正式记录统计排除测试。

Nexus 程序安装路径与数据分离，更新不覆盖 `data/Fliter`。接收、索引和展示均不联网（摘要分析除外，见下），无修改、删除或云端同步入口；Sources 页可将全部正式记录导出为单个 JSON 文件并经系统分享，也可「导出增量」只导出上次增量导出之后的新正式记录（均写在 data/Fliter/exports/，不含测试记录）。增量水位存于 exports/state.json（lastExportedAt + 最后一批记录 id），导出文件写成功后才推进水位，失败不推进、下次重试不漏；无新记录时明确返回 count 0、不生成文件。全量导出不推进增量水位。增量文件结构与全量一致（app/schema/exportedAt/count/records），另含 since/until 区间字段。

快捷指令定时邮件用法：自动化（每天 9:00/13:00/19:00/23:00）中用 Scriptable「运行脚本」选择接收器脚本，Parameter 传 `{"action":"export-incremental"}`；返回 `{ok,count,path,since,until,exportedAt}`。count 大于 0 时把 path 指向的文件作为邮件附件发送（主题如 `Fliter通知 2026-12-25 09:00`），count 为 0 时跳过发送。接收通知的参数格式不变。

## 上传 GitHub 私人仓库（1.0.7，现行摘要通道）
通知原文上传到 Whisper 已配对的私人仓库 `notifications/` 目录，由助手定期读取做摘要。复用 Whisper 存在 Keychain 的仓库与令牌（`whisper.v2.config`，兼容旧键），Listener 不单独存令牌。上传水位存 `data/Fliter/upload/state.json`，与导出、摘要水位互不干扰；单次最多 1000 条，GitHub 接受后才推进水位，失败不推进、下次重试不漏；无新通知返回 count 0、不发请求。文件结构与增量导出一致（app/schema/exportedAt/since/until/count/records，records 为原始记录）。注意：仓库的其他协作者也能看到上传的通知原文。

接收器动作（Parameter 传字典）：`{"action":"upload-github"}` → `{ok,count,path,since,until,remaining}`。Sources 页也有「上传到 GitHub」按钮可手动触发。

快捷指令搭建（一次性，替代 1.0.6 的 AI 摘要串）：
1. 新建快捷指令「通知上传」，只加两个动作：**文本**内容 `{"action":"upload-github"}`；**运行脚本**（Scriptable）选 `INAL Listener Receiver`，Parameter 选上一步文本。
2. 自动化 → 新建个人自动化 → 特定时间，分别建 9:00、13:00、19:00、23:00 四个，运行「通知上传」，关闭「运行前询问」。
3. 先手动跑一次验证：返回 `ok` 为真且 count 大于 0，仓库 `notifications/` 出现新文件；再跑一次应返回 count 0。

## 通知摘要（1.0.6，快捷指令驱动，备用）
摘要链路由快捷指令驱动，不再在 Listener 页面内调用 AI（页面桥长等待会卡在「正在处理」）：快捷指令定时导出增量通知 → 自己请求 AI API → 原生动作建提醒事项 → 把摘要导回 Listener 存 `data/Fliter/digest/latest.json` 供页面与大号小组件显示。摘要水位存 `data/Fliter/digest/state.json`，与增量导出水位互不干扰；单次最多 300 条、每条原文截断 300 字，超出下次继续。export 不推进水位，import 成功才推进到 export 返回的 `until`；同一 `until` 重复 import 幂等无操作。API 失败时不要 import，下次重试不漏。验证码在导入时本地打码（提示词禁写 + 正则隐藏双保险）。通知原文会发送到快捷指令里配置的 AI 服务。

接收器两个动作（Parameter 传字典）：
- `{"action":"export-digest"}` → `{ok,count,since,until,remaining,records:[{name,raw,timestamp}]}`，无新通知 count 为 0。
- `{"action":"import-digest","until":"<export 返回的 until>","digest":{...AI 返回的结构化摘要...}}` → `{ok,duplicate,count,todo,until,remaining}`。

旧的 `{"action":"digest"}`（Listener 内调 AI + 写提醒事项）保留为备用，页面按钮已改为「刷新摘要」只展示最新一份，不再走它。

### 快捷指令搭建教程（一次性）
准备：AI 服务地址、密钥、模型与 Intelligence 里配置的同一套（地址填到 `/v1` 为止，如 `https://api.example.com/v1`；密钥即 Intelligence 里填的那个）。下面占位符 `<API地址>`、`<密钥>`、`<模型>` 替换成自己的，不要把密钥发给任何人。

新建快捷指令「通知摘要」，动作依次添加：
1. **文本**：内容 `{"action":"export-digest"}`。
2. **运行脚本**（Scriptable）：脚本选 `INAL Listener Receiver`，Parameter 选上一步的文本。结果存为变量「导出」。
3. **获取字典值**：字典选「导出」，键 `count`。
4. **如果**：上一步「大于 0」时执行下面全部，否则直接结束（无新通知不花 API 钱）。
5. **获取字典值**：键 `records`（存变量「通知列表」）；再取键 `until`（存变量「until」）。
6. **文本**（提示词，把「通知列表」变量插到最后一行）：

```
你是通知摘要器。把下面通知整理成结构化摘要，只输出 JSON 对象，不要解释、不要代码围栏。格式：
{"todo":[{"title":"待办标题","detail":"补充说明","due":"2026-12-26T09:30:00+08:00 或 null"}],"school":["学校与活动事项"],"money":["钱相关汇总"],"chat":[{"name":"发送者","count":条数}],"noise":噪音条数,"codes":验证码条数}
规则：todo 只放需要本人处理的事项（作业截止、比赛、缴费、取件、回复等），标题按「几月几日周几 什么事情 在哪里」命名，当日随机事情不加日期前缀；school 放学校通知与活动信息（已进 todo 的不重复）；money 汇总支付/扣款/退款，只报金额与对象；chat 只报聊天发送者与条数，绝不写聊天内容；营销、点赞、关注、系统推广计入 noise；验证码只计入 codes，绝不写出验证码原文。没有的类别给空数组或 0。
通知列表（JSON）：
[在此插入变量「通知列表」]
```

7. **获取 URL 内容**：URL 填 `<API地址>/chat/completions`，方法 POST；请求头加 `Content-Type: application/json` 与 `Authorization: Bearer <密钥>`；请求正文选 JSON，添加字段：`model`（文本，填 `<模型>`）、`temperature`（数字 0）、`messages`（数组，含一个字典：`role`=`user`、`content`=上一步提示词文本）。
8. **获取字典值**：对上一步结果依次取 `choices` → 第一项 → `message` → `content`，得到 AI 返回的摘要 JSON 文本，存变量「摘要文本」。（快捷指令里用「获取字典值」逐层取；choices 是列表，先「从列表中获取项目」取第一项。）
9. **从输入获取字典**：输入选「摘要文本」，得到字典存变量「摘要」。
10. **获取字典值**：键 `todo`；**重复**（对每一项）：取该项 `title` → **添加提醒事项**：标题选 title，列表选「提醒」，备注选该项 `detail`，有 `due` 时提醒时间选 due。（同标题重复建的风险由你勾掉旧的控制；AI 每次只分析新通知，正常不重复。）
11. **字典**：新建字典三键——`action`=`import-digest`、`until`=变量「until」、`digest`=变量「摘要」。
12. **运行脚本**（Scriptable）：脚本选 `INAL Listener Receiver`，Parameter 选上一步字典。检查返回 `ok` 为真；`duplicate` 为真说明这批已导入过，无需处理。

自动化定时：快捷指令 App → 自动化 → 新建个人自动化 → 特定时间，分别建 9:00、13:00、19:00、23:00 四个（或一个自动化选多个时间如系统支持），运行「通知摘要」，关闭「运行前询问」。

大号小组件：显示最新摘要的待办事项、待办条数与更新时间，深浅主题跟随系统，无摘要时显示空状态。添加方法二选一：把本目录 `Listener小组件.js` 复制到 Scriptable 命名为「Listener小组件」，桌面长按添加 Scriptable 大号小组件并选择它；或用 Origin 脚本添加小组件、Parameter 传 `widget/Fliter`。刷新由 iOS 决定（约 15 分钟级）。应用未提供操作系统级沙盒权限隔离；Scriptable 宿主本身对其本地文件有访问权。

## 源码与构建
`receiver.js`、`storage.js`、`digest.js`、`github.js`、`ui.js`、`ui.css`、`app.js`、`shortcut.js`、`Listener小组件.js` → `node scripts/build-listener.js` → `main.js`。

Nexus 仅增加精确 `Fliter` ID 特例、Listener 全屏内嵌入口与本地查询桥（仅已打开 Listener 才处理）。沿用现有 Ionic 派生左边缘返回和进入转场；内部普通区域横向滑动。桥使用已有 `shouldAllowRequest` 拦截保留域名、页面加载后一次性 JS 回复（无启动前调用及长驻 callback），仅在 Listener 生效；设备兼容性待验收。应用包含无新增运行时依赖的 SVG 环形统计图、应用名称搜索与筛选、原文只读展示；3 秒前台刷新，50 条分页，今日/累计以本机接收日期统计。页面不可见暂停，无持续绘图循环。按用户确认采用固定浅色 Overview 方案；旧记录保留原文，不迁移，不纳入按应用统计。设计过程参考 Anthropic `frontend-design` 指南（仅阅读，未引入运行代码/依赖）。

## 测试记录（开发机）
- `node tests/listener.test.js`：PASS，108 次独立写入、原文保留、异常参数、分页与搜索、索引重建、损坏文件、测试隔离、写入失败、独立接收脚本模拟。
- `node tests/listener-incremental.test.js`：PASS，水位推进、写入失败不推进、空增量、重复调用不重复导出、增量与全量格式一致、测试记录隔离、UI 桥增量分享。
- `node tests/listener-digest.test.js`：PASS，摘要水位推进/失败不推进、空增量不调 AI、结构解析、验证码打码、提醒事项同标题去重（mock）、小组件数据与空状态（mock）。
- `node tests/listener-github-upload.test.js`：PASS，空增量不发请求、上传失败水位不推进、成功推进、base64 载荷可解回原始记录、未配对时明确报错。
- `node tests/listener-shortcut-digest.test.js`：PASS，export-digest 不推进水位、import-digest 校验/打码/推进、重复 import 幂等、空增量、页面桥不再跑页内摘要、小组件读导入摘要。
- `node tests/hub-smoke.js`, `node tests/routes-smoke.js`, `node tests/flux-smoke.js`, `node tests/flux-integration.js`, `node tests/whisper-smoke.js`, `node tests/intelligence.test.js`：PASS。
- `node tests/intelligence-integration.test.js`：3 PASS / 1 FAIL，现有 main 的 registry 固定 0.1.1 安装包大小 61083 B，main 工作树 Intelligence 0.1.2 产物 64719 B；该测试将两版本直接比较。与 Listener 变更无关；不修改其他应用。
- `node tests/listener-browser.js`：已编写真实构建产物的 420×912 / 375×812 浏览器测试（使用模拟本地桥），当前执行器缺少 Chromium 二进制，官方 CDN 下载 403，远程浏览器不能连接本地服务；尚未通过截图、排版量测、手势与视觉确认。可指定 `CHROME_PATH`、`LISTENER_SCREENSHOTS` 重跑。
- 真机验收待执行：通知字段、锁屏/后台、重启、实际同时写入、WebView 桥、手势、屏幕安全区域、性能与升级持久化。模拟接收并非真实 iOS 并发验证。

**未经浏览器截图预检及真机验证，不应把候选发布到正式 main 清单。**
