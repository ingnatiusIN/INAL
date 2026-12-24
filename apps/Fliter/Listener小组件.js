// Listener 通知摘要小组件 — 独立 Scriptable 脚本，添加到桌面大号小组件使用。
// 显示最新摘要的待办事项、待办条数与更新时间；深浅主题跟随系统。
// 安装：把本文件复制到 Scriptable 命名为「Listener小组件」，桌面长按添加
// Scriptable 大号小组件并选择它。也可用 Origin 脚本 Parameter=widget/Fliter。
const fm = FileManager.local();
const root = fm.joinPath(fm.documentsDirectory(), 'INAL-Hub');
let w;
try {
  const statePath = fm.joinPath(root, 'installed.json');
  let installed; try { installed = JSON.parse(fm.readString(statePath)); } catch (e) { installed = JSON.parse(fm.readString(statePath + '.bak')); }
  const a = installed.Fliter && installed.Fliter.current;
  if (!a || a.id !== 'Fliter' || a.entry !== 'apps/Fliter/main.js' || !(/^[a-f0-9]{40}$/.test(a.commit))) throw Error('请先在 INAL 安装 Listener(Ⅰ)');
  const run = importModule(fm.joinPath(root, 'programs/Fliter-' + a.commit + '.js'));
  if (typeof run.widget !== 'function') throw Error('小组件入口不可用，请更新 Listener');
  w = await run.widget({ id: 'Fliter', version: a.version, dataDir: fm.joinPath(root, 'data/Fliter') }, config.widgetFamily || 'large');
} catch (e) {
  w = new ListWidget();
  w.addText('通知摘要暂不可用');
  const hint = w.addText(String(e.message || e));
  hint.font = Font.systemFont(11);
}
if (config.runsInWidget) Script.setWidget(w);
else await w.presentLarge();
Script.complete();
