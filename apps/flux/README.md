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
