// INAL Nexus v0.1.0 — native compatibility UI
module.exports = async function(ctx) {
const BASE = "https://raw.githubusercontent.com/ingnatiusIN/INAL/";
const fm = FileManager.local();
const root = fm.joinPath(fm.documentsDirectory(), "INAL-Hub");
const programs = fm.joinPath(root, "programs");
const data = fm.joinPath(root, "data");
const statePath = fm.joinPath(root, "installed.json");
const cachePath = fm.joinPath(root, "registry.json");
for (const p of [root, programs, data]) {
  if (!fm.fileExists(p)) fm.createDirectory(p, true);
}
function read(p, fallback) {
  return fm.fileExists(p) ? JSON.parse(fm.readString(p)) : fallback;
}
function write(p, value) {
  fm.writeString(p, JSON.stringify(value, null, 2));
}
function validate(a) {
  if (!a || !/^[a-z0-9-]+$/.test(a.id) ||
      !/^\d+\.\d+\.\d+$/.test(a.version) ||
      !/^[a-f0-9]{40}$/.test(a.commit) ||
      a.entry !== "apps/" + a.id + "/main.js" ||
      typeof a.name !== "string") throw new Error("应用清单无效");
  return a;
}
function modulePath(a) {
  validate(a);
  return fm.joinPath(programs, a.id + "-" + a.commit + ".js");
}
async function fetchText(url) {
  const r = new Request(url);
  r.timeoutInterval = 15;
  const s = await r.loadString();
  if (!r.response || r.response.statusCode !== 200 || !s)
    throw new Error("下载失败");
  return s;
}
async function notify(title, message) {
  const a = new Alert();
  a.title = title;
  a.message = String(message);
  a.addAction("确定");
  await a.presentAlert();
}
async function refresh() {
  const r = JSON.parse(await fetchText(BASE + "main/registry.json?t=" + Date.now()));
  if (r.schema !== 1 || !Array.isArray(r.apps)) throw new Error("目录格式不支持");
  r.apps.forEach(validate);
  if (new Set(r.apps.map(a => a.id)).size !== r.apps.length) throw new Error("重复应用 ID");
  write(cachePath, r);
  return r;
}
let registry = read(cachePath, {schema:1,apps:[]});
let installed = read(statePath, {});
async function install(a) {
  validate(a);
  const confirm = new Alert();
  confirm.title = "安装 / 更新";
  confirm.message = a.name + " v" + a.version + "\n来源：ingnatiusIN/INAL\n仅安装你信任的代码。";
  confirm.addAction("确认下载");
  confirm.addCancelAction("取消");
  if (await confirm.presentAlert() !== 0) return;
  const source = await fetchText(BASE + a.commit + "/" + a.entry);
  const path = modulePath(a);
  if (!fm.fileExists(path)) fm.writeString(path, source);
  const old = installed[a.id];
  const next = Object.assign({}, installed, {
    [a.id]: {current:a, previous:old && old.current.commit !== a.commit ? old.current : (old ? old.previous : null)}
  });
  write(statePath, next);
  installed = next;
  await notify("安装完成", a.name + " v" + a.version);
}
async function launch(a) {
  const dir = fm.joinPath(data, a.id);
  if (!fm.fileExists(dir)) fm.createDirectory(dir, true);
  const run = importModule(modulePath(a));
  if (typeof run !== "function") throw new Error("应用入口无效");
  await run({id:a.id, version:a.version, dataDir:dir});
}
async function manage(id) {
  const item = installed[id];
  const remote = registry.apps.find(a => a.id === id);
  const a = new Alert();
  a.title = item.current.name;
  a.message = "已安装 v" + item.current.version;
  const jobs = [];
  function add(label, fn) { a.addAction(label); jobs.push(fn); }
  add("打开", () => launch(item.current));
  if (remote && remote.commit !== item.current.commit)
    add("更新 / 切换至 v" + remote.version, () => install(remote));
  if (item.previous && fm.fileExists(modulePath(item.previous)))
    add("回滚至 v" + item.previous.version, async () => {
      const next = Object.assign({}, installed, {[id]:{current:item.previous,previous:item.current}});
      write(statePath,next); installed=next;
    });
  add("卸载（保留数据）", async () => {
    const next = Object.assign({},installed); delete next[id];
    write(statePath,next); installed=next;
    // Program cache retained for recovery; user data is never deleted.
  });
  a.addCancelAction("返回");
  const i = await a.presentSheet();
  if (i >= 0) await jobs[i]();
}
if (ctx.route !== "hub") {
  const match = /^app\/([a-z0-9-]+)$/.exec(ctx.route);
  if (!match) throw new Error("暂不支持此入口：" + ctx.route);
  if (!Object.prototype.hasOwnProperty.call(installed, match[1])) throw new Error("应用尚未安装");
  await launch(installed[match[1]].current);
  return;
}
if (!registry.apps.length && !Object.keys(installed).length) {
  try { registry = await refresh(); }
  catch(e) { await notify("首次目录加载失败", e); }
}
while (true) {
  const a = new Alert();
  a.title = "INAL Hub";
  a.message = "Nexus " + ctx.version + " · 已安装 " + Object.keys(installed).length + " 个应用";
  const jobs = [];
  function add(label, fn) { a.addAction(label); jobs.push(fn); }
  add("系统更新与恢复（Origin）", async () => { ctx.requestRecovery(); });
  add("刷新应用目录", async () => {
    registry = await refresh();
    await notify("目录已更新", "共 " + registry.apps.length + " 个应用");
  });
  for (const id of Object.keys(installed)) {
    const item = installed[id];
    const remote = registry.apps.find(x => x.id === id);
    add(item.current.name + (remote && remote.commit !== item.current.commit ? " · 有新版本" : ""), () => manage(id));
  }
  for (const app of registry.apps) {
    if (!installed[app.id]) add("获取 · " + app.name, () => install(app));
  }
  a.addCancelAction("退出");
  const i = await a.presentSheet();
  if (i < 0) break;
  try { await jobs[i](); }
  catch(e) { await notify("操作失败", e); }
  if (ctx.recoveryRequested()) return;
}

};
