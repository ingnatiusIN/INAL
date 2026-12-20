# Whisper 2.0.1
Horizon × Paper。Origin 0.2.0 / Nexus 0.3.7；不需额外脚本。全屏覆盖内嵌容器，仍受 Scriptable 原生关闭按钮、安全区限制。也支持 app/whisper 独立入口。

## 配对
新建或沿用专用私有 GitHub 仓库，初始化默认分支。邀请对方，接受邀请。双方各自令牌，不共享令牌；A 使用 a/b，B 使用 b/a。已有 1.0 用户保持原有代号。配对原生安全表单一次提交，先检查仓库私有性、账号权限（若 API 返回）和文件读取，首次真实寄信确认 Contents 写权限，不写测试信。新配置验证成功后才保存到 Keychain；旧配置保留，重新打开设置可以预填旧值。
GitHub 官方说明 fine-grained PAT 对 outside/repository collaborator 仍有限制：https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens 。若对方为个人仓库外部协作者，可能需要 classic PAT 的 repo 权限，范围较广；优先考虑双方作为成员的专用组织仓库（各自仅授权指定仓库），或另行设计 GitHub App。不要将令牌发给他人、提交到仓库或写入链接。私有仓库不是端到端加密，双方仓库权限不强制隔离各自文件。

## 使用
- Hub 更新并打开 Whisper；可用 app/whisper 独立快捷指令。默认最新收到的信；若最新寄出晚于最新来信，可右滑查看。全部现存信件按时间逐封查看；来信左对齐、寄信右对齐。
- 上拖底部横条展开书写，不自动弹键盘；点输入框唤起。收起键盘后从横条向上拖，进度超过85%松手寄出，未达到取消；向下退出书写。辅助箭头支持点击操作，左边缘返回或顶部返回。动态光效遵循减少动态效果。
- 已发送表示 GitHub 写入确认，不等于对方已读。失败保留待寄草稿；重试相同文本沿用 ID，避免网络超时后的重复信件。普通草稿使用 WebView localStorage（持久性受宿主限制）；已开始发送的草稿保存在 Keychain。
- 小组件 Script=Origin, Parameter=widget/whisper，系统动态色、最近来信及时间；断网使用本地缓存。iOS 决定刷新节奏，暂未接入点击直达。
- Action: action/whisper/status, action/whisper/sync, action/whisper/send（payload 为文本或 {text}）。
- 当前 Nexus 内嵌命令只支持小写字母数字连字符；留言以 UTF-8 十六进制走本机拦截的 inal.invalid 命令，不是加密，也不经过远程 HTTP。没有把令牌传入 HTML。配对用原生安全输入。

## 数据与边界
继续使用 whisper/<代号>.json {notes:[{id,text,time,from}]}，不自动迁移/删除旧文件，不再截断为100条；1.0 已删除的旧记录无法恢复。远端格式异常、公开仓库、缺失且已有缓存时拒绝覆盖。SHA 冲突最多重试2次；每条200 Unicode码点，文件接近读取上限拒写，需要后续分卷。离线缓存和待寄草稿保存在设备，缓存按身份及仓库分开。缓存替换非跨进程事务锁。首次读取404可能是未建文件或权限不足，真正写入时以 GitHub 结果为准。
测试：node tests/whisper-smoke.js（合成数据与模拟网络）；未真实配对、未创建私有仓库、未访问真实令牌。WebView 全屏、键盘高度、拖动动效和实际 GitHub 授权需真机验收。旧独立小组件脚本保留，不再建议使用。

2.0.1：书写态底部提示区也可上拖寄信（顶部横条继续支持手势），键盘升起保留小段来信预览；设置可确认放弃待确认状态，不删除远端。新增客户端指针、取消及键盘防误触 DOM mock；不代表真机效果。
