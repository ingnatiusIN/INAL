# Flux 2.0.1
轻量银行流水看板。Origin 0.2.0 / Nexus 0.3.7，无额外脚本。

## 接入
- Widget：Script=Origin，Parameter=widget/flux。小号数字，中号附7日微图；图形API失败回退数字，iOS控制刷新。暂未实现点击直达。
- App：Hub 内嵌或 app/flux。
- Action：Parameter 为字典 {route,payload}，payload 为原账单字典或 JSON 文本，字段 time/account/type/amount/balance/detail/raw。先 action/flux/validate（只校验）再 action/flux/import。action/flux/read 只读；action/flux/widget-check 诊断。
- 可选历史导入：action/flux/validate-batch、action/flux/import-batch，payload 为数组或 {records:[...]}，最多1000条。全部先校验，历史数据建议明确年份；不自动读取旧账本。

## 统计与数据
北京时间、整数分。无年日期取最近非未来有效日期（允许5分钟误差）。退款保留 typeRaw，收入方向，不抵扣已记录总支出。无记录日期不补零，余额沿用最近银行报告；多卡余额取最新报告卡片，支出汇总全部有效尾号记录。旧手动及无尾号记录仍显示，不计入银行统计。近7天含今日，按自然月，全部按自然月汇总；均线取近7日/3月有记录周期均值（至少2个，不含未结束周期）。不分类、不分析、不手动新增。原短信不上传。

schema 1、ledger.json 路径不变，旧 ui.json 不动，新 ui-v2.json 保存筛选。原短信+尾号去重。损坏账本拒写，可只读有效备份；暂存及乐观检查不是跨进程事务锁。旧招行脚本保持原样，不得与新入口同时写同一个 Flux 账本。未自动迁移原记账系统。

## 验证
node tests/flux-smoke.js 为合成数据模拟；发布前验证固定 commit 和实际字节数。新版 UI、手势、原生绘图、真实短信仍待 iPhone 测试；回滚不回滚账本，旧版本统计口径不同。

2.0.1 修复全历史旧记录范围、整数分格式及独立 WebView 非命令请求放行；node tests/flux-integration.js 可模拟真实 Origin/Nexus 对 Flux 的字典、JSON、读取及组件调用。新增独立指针与兼容绘图模拟，仍不代替真机。

## 原文 AI 入账（2.1.0）
快捷指令只传原文，不解析字段；原文全部进待处理队列，进 Flux 点「AI 解析」攒批抽取（10 条/请求，复用 Intelligence 的模型配置与 Keychain 密钥），预览确认后入账。非账单自动丢弃，失败保留队列标原因。旧字段字典通道（import/import-batch）保留兼容。

### 快捷指令改造教程
1. 先在 Intelligence 里配好服务地址、模型、API Key（Flux 直接复用，不用重复填）。
2. 打开「快捷指令」App → 自动化 → 新建个人自动化 → 收到信息（或 App 通知）时触发，发送方选银行/微信等，设为立即运行、不询问。
3. 自动化动作只加两步：
   - 「运行 Scriptable 脚本」：Script 选 Origin，Parameter 填字典 {route: "action/flux/import-raw", payload: 原文}。原文就是触发时收到的信息内容变量，原样传，不加任何额外内容、不做字段拆分。
   - 不需要其他动作。运行后原文进入 Flux 待处理队列，不会直接入账。
4. 打开 Flux，首页顶部显示「待 AI 解析 · N 条」，点「AI 解析」，等几秒出预览：逐条核对金额/商家/分类，点「入账」或「全部入账」；不对的点「拒绝」。
5. 想先试：手动运行一次自动化或直接在快捷指令里把一条短信原文传给 import-raw，再进 Flux 看队列。

注意：原文会发给 Intelligence 配置的 AI 服务抽取；没配 AI 时点按钮会提示先去 Intelligence 配置。AI 结果必须经预览确认才入账，金额校验不过的留在队列标原因。
