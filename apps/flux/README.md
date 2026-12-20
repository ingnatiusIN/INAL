# Flux — 钱河记账

设计：余额是水位、每日支出是河面起伏、分类是支流、流水沿河岸排布（见 DESIGN.md）。
功能：剩余金额、本月汇入/流出/净变化、每日折线河面图（7/30/90 天）、支流分类分析、单笔流水、手动记账 + 招行短信自动导入。

## 借鉴（信息架构，未复制代码）
- Actual Budget（actualbudget/actual，30.9k★，MIT）：余额优先、类目预算条。
- Firefly III（firefly-iii/firefly-iii，25.5k★，AGPL-3.0）：分类汇总 + 流水列表。
- Maybe（maybe-finance/maybe，54.2k★，AGPL-3.0）：大号净值数字、干净的每日走势图。
图表为手写 SVG，无第三方依赖，遵循 INAL「轻」。

## 数据
- `data/flux/ledger.json`，金额整数分，写入带 .tmp/.bak 原子替换。
- 自动导入：把 `招行导入.js` 复制到 Scriptable 命名「招行导入」，现有快捷指令的字典
  {time, account, type, amount, balance, detail, raw} 直接兼容，含去重与自动分类。
- 不读取、不迁移现有真实账本；旧账本保持原位，是否迁移等用户决定。

## 真机验证清单
- [ ] 真实招行短信触发快捷指令后，Flux 流水出现该笔且余额正确
- [ ] 手动记账弹窗输入后列表更新
- [ ] 深浅色、7/30/90 天切换正常

## 1.1.0 统一入口（Origin 0.2.0 / Nexus 0.3.7）
Widget：选择 Origin，Parameter = widget/flux，小号和中号展示银行最新余额、北京时间今日支出。初版仅数字，不含趋势图或点击跳转；iOS 决定刷新频率。Action：字典 {route:"action/flux/import",payload:{time,account,type,amount,balance,detail,raw}}；action/flux/validate 使用同样 payload、仅校验不写入；action/flux/read 只读统计。输入时间按北京时间解析（含年份优先，缺年取最近非未来的匹配日期），退款作为收入方向并保留 typeRaw；新记录 category 为未分类；原短信和原始详情本地保留。旧主界面仍为 1.0 设计，后续单独重做。旧独立导入脚本不变，不应与新入口同时写 Flux 账本；原独立招行账本可继续保留。未迁移任何历史账单。暂存备份与损坏账本拒写，尚无跨进程事务锁；真机待验证。
