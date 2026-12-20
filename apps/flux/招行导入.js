// 招行导入 — 独立 Scriptable 脚本，供苹果快捷指令 Run Script 调用。
// 快捷指令把短信解析成字典后传入：{time, account, type, amount, balance, detail, raw}
// 写入 INAL-Hub/data/flux/ledger.json，与 Flux 应用共用同一账本。去重：同 time+amount+detail 视为重复。
// 安装：把本文件内容复制到 Scriptable，新建脚本命名为「招行导入」。
const fm = FileManager.local();
const dir = fm.joinPath(fm.documentsDirectory(), "INAL-Hub/data/flux");
if (!fm.fileExists(dir)) fm.createDirectory(dir, true);
const path = fm.joinPath(dir, "ledger.json");

function parseCents(v) {
  if (v == null || v === "") return null;
  const n = parseFloat(String(v).replace(/[,¥￥\s]/g, ""));
  return isFinite(n) ? Math.round(Math.abs(n) * 100) : null;
}
function categorize(detail, type) {
  if (type === "income") return "收入";
  const rules = [["餐饮",/餐|饭|食|咖啡|奶茶|外卖|食堂|美团|饿了么/],["交通",/地铁|公交|打车|滴滴|高铁|火车|机票|加油/],
    ["购物",/淘宝|京东|拼多多|超市|商场|闲鱼/],["娱乐",/电影|游戏|音乐|视频|会员|演出/],
    ["学习",/书|课|培训|考试|文具/],["医疗",/药|医院|诊所/],["生活",/话费|水电|房租|物业|理发/]];
  for (const [c, re] of rules) if (re.test(detail || "")) return c;
  return "其他";
}

let input = args.shortcutParameter;
if (typeof input === "string") { try { input = JSON.parse(input); } catch (e) { input = { raw: input }; } }
if (!input || typeof input !== "object") throw new Error("招行导入：没有收到字典参数");

const amountCents = parseCents(input.amount);
if (amountCents == null) throw new Error("招行导入：金额无法解析 " + input.amount);
const typeText = String(input.type || "");
const type = /收入|入账|存入|转入|收款|工资/.test(typeText) ? "income" : "expense";
const detail = String(input.detail || "").trim();
let time = input.time ? new Date(String(input.time).replace(" ", "T")) : new Date();
if (isNaN(time)) time = new Date();

let ledger = { dataVersion: 1, transactions: [] };
if (fm.fileExists(path)) {
  try { ledger = JSON.parse(fm.readString(path)); } catch (e) {
    if (fm.fileExists(path + ".bak")) ledger = JSON.parse(fm.readString(path + ".bak"));
    else throw new Error("招行导入：账本损坏，未写入");
  }
}
const dup = ledger.transactions.some(t =>
  t.time === time.toISOString() && t.amountCents === amountCents && (t.detail || "") === detail);
if (!dup) {
  ledger.transactions.push({
    id: "b" + time.getTime() + "-" + amountCents,
    time: time.toISOString(),
    account: String(input.account || ""),
    type, amountCents,
    balanceCents: parseCents(input.balance),
    detail, category: categorize(detail, type),
    source: "cmb-shortcut", raw: String(input.raw || "")
  });
  const tmp = path + ".tmp", bak = path + ".bak";
  fm.writeString(tmp, JSON.stringify(ledger, null, 2));
  JSON.parse(fm.readString(tmp));
  if (fm.fileExists(path)) { if (fm.fileExists(bak)) fm.remove(bak); fm.copy(path, bak); fm.remove(path); }
  fm.move(tmp, path);
}
Script.setShortcutOutput(dup ? "重复记录，已跳过" : "已入账 " + (type === "income" ? "+" : "-") + (amountCents / 100).toFixed(2));
Script.complete();
