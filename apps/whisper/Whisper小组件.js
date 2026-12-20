// Whisper 小组件 2.0 — 独立 Scriptable 脚本，添加到桌面小组件使用。
// 读取私有 GitHub 仓库中对方的留言文件 whisper/<partner>.json 并显示最新一条。
// 配置与 Whisper 应用共用 Keychain：whisper.repo / whisper.me / whisper.partner / whisper.token。
// 安装：把本文件复制到 Scriptable 命名为「Whisper小组件」，桌面长按添加 Scriptable 小组件并选择它。
const get = k => Keychain.contains(k) ? Keychain.get(k) : "";
const repo = get("whisper.repo"), partner = get("whisper.partner") || "partner", token = get("whisper.token");

function ago(iso) {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return "刚刚";
  if (s < 3600) return Math.floor(s / 60) + " 分钟前";
  if (s < 86400) return Math.floor(s / 3600) + " 小时前";
  return Math.floor(s / 86400) + " 天前";
}

async function latestNote() {
  if (!repo || !token) return { text: "先打开 Whisper 完成设置", time: null };
  const r = new Request("https://api.github.com/repos/" + repo + "/contents/whisper/" + partner + ".json");
  r.timeoutInterval = 10;
  r.headers = { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" };
  const s = await r.loadString();
  if (r.response.statusCode === 404) return { text: "等 TA 写下第一句", time: null };
  if (r.response.statusCode !== 200) throw new Error("GitHub " + r.response.statusCode);
  const f = JSON.parse(s);
  const d = JSON.parse(Data.fromBase64String(f.content.replace(/\n/g, "")).toRawString());
  const n = (d.notes || [])[0];
  return n ? { text: n.text, time: n.time } : { text: "等 TA 写下第一句", time: null };
}

const w = new ListWidget();
// Postcard: cream paper, stamp corner, postmark date. Dark mode keeps paper warm-dark.
const dark = Device.isUsingDarkAppearance();
w.backgroundColor = new Color(dark ? "#241a12" : "#fdf6e9");
w.setPadding(16, 18, 16, 18);

let note;
try { note = await latestNote(); if (note.time) Keychain.set("whisper.cache", JSON.stringify(note)); }
catch (e) {
  // Never go blank: show the last received postcard offline.
  try { note = JSON.parse(Keychain.get("whisper.cache")); }
  catch (e2) { note = { text: "同步失败，点开 Whisper 看看", time: null }; }
}

const top = w.addStack(); top.layoutHorizontally(); top.centerAlignContent();
const from = top.addText("TA 寄来的明信片");
from.font = Font.systemFont(11); from.textColor = new Color(dark ? "#b89a76" : "#9a7f63");
top.addSpacer();
const stamp = top.addStack(); stamp.backgroundColor = new Color("#c4503c");
stamp.cornerRadius = 3; stamp.setPadding(4, 7, 4, 7);
const st = stamp.addText("✉"); st.font = Font.systemFont(13); st.textColor = new Color("#fff8ec");
w.addSpacer(10);

const fam = config.widgetFamily || "medium";
const lockScreen = fam.startsWith("accessory");
function fontSize(text, family) {
  const base = { small: 19, medium: 23, large: 26, accessoryRectangular: 15, accessoryInline: 13, accessoryCircular: 12 }[family] || 20;
  const len = (text || "").length;
  if (len > 60) return Math.max(12, base - 6);
  if (len > 30) return Math.max(13, base - 3);
  return base;
}
const msg = w.addText(note.text);
msg.font = new Font("Songti SC", fontSize(note.text, fam));
msg.textColor = new Color(dark ? "#f3e7d3" : "#3d2c1e");
msg.lineLimit = { small: 5, medium: 4, large: 8, accessoryRectangular: 3, accessoryInline: 1, accessoryCircular: 3 }[fam] || 4;
msg.minimumScaleFactor = 0.7;
w.addSpacer();

const sign = w.addStack(); sign.layoutHorizontally(); sign.addSpacer();
const meta = sign.addText(note.time ? "— TA · " + ago(note.time) : "— Whisper");
meta.font = Font.systemFont(12); meta.textColor = new Color(dark ? "#b89a76" : "#9a7f63");

// Refresh roughly every 15 minutes (iOS decides actual cadence).
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

if (config.runsInWidget) Script.setWidget(w);
else if (fam === "small") await w.presentSmall();
else if (fam === "large") await w.presentLarge();
else await w.presentMedium();
Script.complete();
