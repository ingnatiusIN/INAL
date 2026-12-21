// INAL Nexus v0.3.10 runtime source. Bundled with hub/view.js and hub/style.css.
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
  if(fm.fileExists(p)){
    try{return JSON.parse(fm.readString(p));}
    catch(e){if(!fm.fileExists(p+".bak"))throw e;}
  }
  return fm.fileExists(p+".bak")?JSON.parse(fm.readString(p+".bak")):fallback;
}
function write(p, value) {
  const temp=p+".tmp",backup=p+".bak";
  fm.writeString(temp, JSON.stringify(value, null, 2));
  JSON.parse(fm.readString(temp));
  if(fm.fileExists(p)){
    if(fm.fileExists(backup))fm.remove(backup);
    fm.copy(p,backup);
    fm.remove(p);
  }
  fm.move(temp,p);
}
const validAppId=id=>typeof id==="string"&&(/^[a-z0-9-]+$/.test(id)||id==="Fliter");
function validate(a) {
  if (!a || !validAppId(a.id) ||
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
// Resolve overlays only when launching. Install and integrity checks always use the pinned file.
function overlay(a) {
  validate(a);
  if(a.id==="intelligence")return null;
  const dir=fm.joinPath(root,"local-versions/"+a.id);
  const state=read(fm.joinPath(dir,"active.json"),null);
  if(!state||state.enabled===false)return null;
  if(state.enabled!==true||state.base!==a.commit||!/^[a-z0-9]+-[a-z0-9]+$/.test(state.rev))
    throw Error("本地版本与上游不一致，请使用 Intelligence 恢复原版");
  const path=fm.joinPath(dir,state.rev+".js");
  if(!fm.fileExists(path))throw Error("本地版本缺失，请使用 Intelligence 恢复原版");
  return path;
}
function protectLocal(id) {
  if(Object.prototype.hasOwnProperty.call(installed,id)&&overlay(installed[id].current))
    throw Error("本地修改版已保留。若要切换、更新或卸载，请先在 Intelligence 的版本页恢复原版。");
}
async function fetchText(url) {
  const r = new Request(url);
  r.timeoutInterval = 15;
  const s = await r.loadString();
  if (!r.response || r.response.statusCode !== 200 || !s)
    throw new Error("下载失败");
  return s;
}
// Fresh channel for manifest/registry: GitHub API has no CDN cache, so a release is
// visible immediately. raw.githubusercontent.com caches ~5min ignoring query strings.
// Falls back to raw if the API is rate-limited or unreachable.
async function fetchFresh(path) {
  try {
    const r = new Request("https://api.github.com/repos/ingnatiusIN/INAL/contents/" + path + "?ref=main");
    r.timeoutInterval = 15;
    r.headers = {Accept: "application/vnd.github.raw"};
    const s = await r.loadString();
    if (r.response && r.response.statusCode === 200 && s) return s;
  } catch (_) {}
  return fetchText(BASE + "main/" + path + "?t=" + Date.now());
}
async function notify(title, message) {
  const a = new Alert();
  a.title = title;
  a.message = String(message);
  a.addAction("确定");
  await a.presentAlert();
}
async function refresh() {
  const r = JSON.parse(await fetchFresh("registry.json"));
  if (r.schema !== 1 || !Array.isArray(r.apps)) throw new Error("目录格式不支持");
  r.apps.forEach(validate);
  if (new Set(r.apps.map(a => a.id)).size !== r.apps.length) throw new Error("重复应用 ID");
  write(cachePath, r);
  return r;
}
const bundledRegistry = {
  "schema": 1,
  "apps": [
    {
      "id": "demo",
      "name": "INAL 测试工具",
      "description": "验证本地数据与应用安装",
      "version": "1.0.0",
      "commit": "99e4ddc2d5895ac3f6c723421eb907f920f91251",
      "entry": "apps/demo/main.js",
      "icon": "terminal",
      "publishedAt": "2026-12-20",
      "changelog": "首次发布：本地计数与数据持久化，用于验证安装及离线运行。",
      "packageSizeBytes": 614,
      "storageDescription": "计数保存在设备本地 data/demo/counter.json；卸载保留数据。",
      "networkDescription": "安装时需要网络；安装后可完全离线运行。"
    }
  ]
};
if(ctx.mode==="widget"||ctx.mode==="action"){
  const match=ctx.mode==="widget"?/^widget\/([a-z0-9-]+|Fliter)$/.exec(ctx.route):/^action\/([a-z0-9-]+|Fliter)\/([a-z0-9-]+)$/.exec(ctx.route);
  if(!match)throw Error("入口参数无效");
  const installed=read(statePath,{});
  const id=match[1];
  if(!Object.prototype.hasOwnProperty.call(installed,id))throw Error("应用尚未安装");
  const a=validate(installed[id].current);
  if(a.id!==id)throw Error("应用 ID 不匹配");
  const run=importModule(overlay(a)||modulePath(a));
  if(typeof run!=="function")throw Error("应用入口无效");
  const handler=ctx.mode==="widget"?run.widget:run.action;
  if(typeof handler!=="function")throw Error("应用尚未支持此入口");
  const dir=fm.joinPath(data,id);
  if(!fm.fileExists(dir))fm.createDirectory(dir,true);
  const appCtx={id,version:a.version,dataDir:dir};
  if(ctx.mode==="widget")return await handler(appCtx,ctx.widgetFamily);
  return await handler(appCtx,match[2],ctx.payload);
}
let registry = read(cachePath, bundledRegistry);
// Fill older cached metadata only for exactly the same pinned version.
registry.apps = registry.apps.map(a => Object.assign({},bundledRegistry.apps.find(b=>b.id===a.id&&b.commit===a.commit)||{},a));
let installed = read(statePath, {});
async function install(a, confirmed = false) {
  validate(a);
  protectLocal(a.id);
  if (!confirmed) {
  const confirm = new Alert();
  confirm.title = "安装 / 更新";
  confirm.message = a.name + " v" + a.version + "\n来源：ingnatiusIN/INAL\n仅安装你信任的代码。";
  confirm.addAction("确认下载");
  confirm.addCancelAction("取消");
  if (await confirm.presentAlert() !== 0) return false;
  }
  const source = await fetchText(BASE + a.commit + "/" + a.entry);
  const path = modulePath(a);
  const bytes = Array.from(source).reduce((n,c)=>{const v=c.codePointAt(0);return n+(v<128?1:v<2048?2:v<65536?3:4)},0);
  if(Number.isSafeInteger(a.packageSizeBytes)&&bytes!==a.packageSizeBytes)throw new Error("安装包大小校验失败");
  if(fm.fileExists(path)&&fm.readString(path)!==source)throw new Error("本地缓存与发布文件不同，请使用恢复入口处理");
  const stage = fm.joinPath(programs,"stage-"+a.id+"-"+Date.now()+".js");
  fm.writeString(stage,source);
  try {
    if(typeof importModule(stage)!=="function")throw new Error("应用入口无效");
    if(!fm.fileExists(path))fm.copy(stage,path);
    if(fm.readString(path)!==source)throw new Error("安装包写入校验失败");
  } finally {if(fm.fileExists(stage))fm.remove(stage);}
  protectLocal(a.id);
  const old = installed[a.id];
  const next = Object.assign({}, installed, {
    [a.id]: {current:a, previous:old && old.current.commit !== a.commit ? old.current : (old ? old.previous : null)}
  });
  write(statePath, next);
  installed = next;
  if (!confirmed) await notify("安装完成", a.name + " v" + a.version);
  return true;
}
async function launch(a) {
  const dir = fm.joinPath(data, a.id);
  if (!fm.fileExists(dir)) fm.createDirectory(dir, true);
  const run = importModule(overlay(a)||modulePath(a));
  if (typeof run !== "function") throw new Error("应用入口无效");
  await run({id:a.id, version:a.version, dataDir:dir, ...(a.id==="intelligence"?{localVersions:true}:{})});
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
  if (i >= 0) { if(i>0)protectLocal(id); await jobs[i](); }
}
if (ctx.route === "diagnostic") {
  const web = new WebView();
  await web.loadHTML('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="background:#fff;color:#111;font-family:-apple-system,sans-serif;padding:120px 24px"><h1>INAL 渲染测试</h1><p>如果能看到这段文字，最简静态 HTML 已成功显示。</p><p>无外部资源、无 JavaScript 通信。</p></body></html>');
  await web.present(true);
  return;
}
if (ctx.route !== "hub") {
  const match = /^app\/([a-z0-9-]+|Fliter)$/.exec(ctx.route);
  if (!match) throw new Error("暂不支持此入口：" + ctx.route);
  if (!Object.prototype.hasOwnProperty.call(installed, match[1])) throw new Error("应用尚未安装");
  await launch(installed[match[1]].current);
  return;
}

function model() {
  const ids=Array.from(new Set(registry.apps.map(a=>a.id).concat(Object.keys(installed))));
  return {version:ctx.version,apps:ids.map(id=>{
    const item=Object.prototype.hasOwnProperty.call(installed,id)?installed[id]:null;
    const remote=registry.apps.find(a=>a.id===id);
    const a=remote||(item&&item.current);
    if(!a)return null;
    return Object.assign({},a,{
      installed:!!item,
      installedVersion:item?item.current.version:"",
      update:!!(item&&remote&&item.current.commit!==remote.commit),
      previousVersion:item&&item.previous&&fm.fileExists(modulePath(item.previous))?item.previous.version:""
    });
  }).filter(Boolean)};
}
function getInstalled(id){
  if(!Object.prototype.hasOwnProperty.call(installed,id))throw new Error("应用未安装");
  return installed[id];
}
async function execute(action){
  const id=String(action.id||"");
  if(action.op==="refresh"){registry=await refresh();return "应用目录已刷新";}
  if(action.op==="sysupdate"){
    const system=fm.joinPath(root,"system");
    const validNexus=a=>{if(!a||a.schema!==1||!/^\d+\.\d+\.\d+$/.test(a.version)||!/^[a-f0-9]{40}$/.test(a.commit)||a.entry!=="nexus/main.js")throw new Error("Nexus 版本清单无效");return a;};
    const m=validNexus(JSON.parse(await fetchFresh("nexus/manifest.json")));
    if(m.version===ctx.version)return "已是最新版本 Nexus "+ctx.version;
    const source=await fetchText(BASE+m.commit+"/"+m.entry);
    const stage=fm.joinPath(system,"stage-"+m.commit+"-"+Date.now()+".js");
    fm.writeString(stage,source);
    try{
      if(typeof importModule(stage)!=="function")throw new Error("Nexus 入口无效");
      const path=fm.joinPath(system,"nexus-"+m.commit+".js");
      if(fm.fileExists(path)){if(fm.readString(path)!==source)fm.writeString(path,source);}
      else fm.copy(stage,path);
      if(fm.readString(path)!==source)throw new Error("本地写入校验失败");
      const stateFile=fm.joinPath(system,"nexus-state.json");
      let state=null;
      try{state=JSON.parse(fm.readString(stateFile));validNexus(state.current);}catch(e){state=null;}
      const next={current:m,previous:state&&state.current.commit!==m.commit?state.current:(state?state.previous:null)};
      write(stateFile,next);
    }finally{if(fm.fileExists(stage))fm.remove(stage);}
    return "已更新至 Nexus "+m.version+"，关闭并重新打开 INAL 后生效。";
  }
  if(!validAppId(id))throw new Error("应用 ID 无效");
  if(action.op==="install"){
    const a=registry.apps.find(x=>x.id===id);
    if(!a)throw new Error("目录中没有该应用");
    await install(a,true);return a.name+" 已安装";
  }
  const item=getInstalled(id);
  protectLocal(id);
  if(action.op==="uninstall"){
    const next=Object.assign({},installed);delete next[id];
    write(statePath,next);installed=next;return "已卸载，数据保留";
  }
  if(action.op==="rollback"){
    if(!item.previous||!fm.fileExists(modulePath(item.previous)))throw new Error("没有可用的上一版本");
    if(typeof importModule(modulePath(item.previous))!=="function")throw new Error("备用应用入口无效");
    const next=Object.assign({},installed,{[id]:{current:item.previous,previous:item.current}});
    write(statePath,next);installed=next;return "已回滚至 "+item.previous.version;
  }
  throw new Error("不支持此操作");
}
async function graphicHub(){
  const web=new WebView();
  let closed=false,busy=false,queued=null,wake=null;
  let page={tab:"store"},current=null,listenerBusy=false;
  function nextCommand(){
    if(queued){const q=queued;queued=null;return Promise.resolve(q);}
    return new Promise(resolve=>{wake=resolve;});
  }
  web.shouldAllowRequest = req => {
    const url=String(req.url||"");
    if(url==="https://inal.invalid/intelligence/stop"){
      if(busy&&current&&current.appContext.id==="intelligence")current.appContext.stopped=true;
      return false;
    }
    if(url===""||/^(about:|data:|blob:)/.test(url))return true;
    if(!url.startsWith("https://inal.invalid/"))return !(current&&current.appContext.id==="Fliter");
    const listener=/^https:\/\/inal\.invalid\/listener\/(\d+)\/(.+)$/.exec(url);
    if(listener&&current&&current.appContext.id==="Fliter"&&!busy&&!closed){
      busy=true;listenerBusy=true;
      const command={op:"listener",id:Number(listener[1]),message:listener[2],tab:page.tab};
      if(wake){const deliver=wake;wake=null;deliver(command);}else queued=command;
      return false;
    }
    const m=/^https:\/\/inal\.invalid\/command\/(refresh|install|uninstall|rollback|open|recovery|native|home|app-action|sysupdate)\/([a-z0-9_-]+|Fliter)\?n=\d+&tab=(store|library|settings)$/.exec(url);
    if(m&&!closed&&(!busy||(listenerBusy&&m[1]==="home"))){
      const id=m[2]==="_"?"":m[2],op=m[1];
      const noId=["refresh","recovery","native","home","sysupdate"].includes(op);
      if((noId&&!id)||(!noId&&validAppId(id))){
        busy=true;
        const command={op,id,tab:m[3]};
        if(wake){const deliver=wake;wake=null;deliver(command);}else queued=command;
      }
    }
    return false;
  };
  await web.loadHTML(hubDocument(model(),page));
  const dismissed=web.present(true).then(()=>{closed=true;return null;});
  while(!closed){
    const action=await Promise.race([dismissed,nextCommand()]);
    if(!action||closed)return null;
    if(action.op==="listener"){
      let result;try{result={ok:true,value:await current.run.listenerBridge(current.appContext,JSON.parse(decodeURIComponent(action.message)))};}
      catch(e){result={ok:false,error:String(e.message||e)};}
      try{if(!closed)await web.evaluateJavaScript("window.listenerReply("+action.id+","+JSON.stringify(result).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029")+");true");}catch(_){/* client timeout reports failure */}finally{listenerBusy=false;busy=!!queued;}
      continue;
    }
    page.tab=action.tab;
    page.message="";delete page.messageType;delete page.retryOp;delete page.retryId;
    delete page.returning;delete page.entering;
    try{
      if(action.op==="recovery"||action.op==="native"){
        await dismissed;
        return action;
      }
      if(action.op==="open"){
        const item=getInstalled(action.id),a=item.current;
        const run=importModule(overlay(a)||modulePath(a));
        if(typeof run!=="function")throw Error("应用入口无效");
        if(typeof run.inline!=="function"){
          page.message="该应用还是旧版，请刷新目录并更新至支持内嵌的版本。也可通过原生备用菜单启动。";
        }else{
          const dir=fm.joinPath(data,a.id);
          if(!fm.fileExists(dir))fm.createDirectory(dir,true);
          const appContext={id:a.id,version:a.version,dataDir:dir};
          if(a.id==="intelligence"){
            appContext.localVersions=true;
            appContext.cancelled=()=>closed||appContext.stopped;
          }
          const appHTML=await run.inline(appContext,"show");
          if(typeof appHTML!=="string")throw Error("内嵌页面返回无效");
          current={run,appContext};
          page.appHTML=appHTML;page.appId=a.id;page.appName=a.name;page.appVersion=a.version;page.entering=true;
        }
      }else if(action.op==="home"){
        current=null;delete page.appHTML;delete page.appId;delete page.appName;delete page.appVersion;
      }else if(action.op==="app-action"){
        if(!current)throw Error("没有正在运行的应用");
        if(current.appContext.id==="intelligence")current.appContext.stopped=false;
        const appHTML=await current.run.inline(current.appContext,action.id);
        if(typeof appHTML!=="string")throw Error("内嵌页面返回无效");
        page.appHTML=appHTML;
      }else{
        if(current)throw Error("请先返回应用中心");
        page.message=await execute(action);
      }
    }catch(e){page.message="操作失败："+String(e);page.messageType="error";if(["refresh","install","open"].includes(action.op)){page.retryOp=action.op;page.retryId=action.id;}}
    if(closed)return null;
    // Render into the existing presented WebView; never wait for a JS callback.
    await web.loadHTML(hubDocument(model(),page));
    busy=false;
  }
  return null;
}
async function nativeHub(){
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

}
while(true){
  let next;
  try{next=await graphicHub();}
  catch(e){await notify("Hub 图形界面异常",String(e)+"\n即将打开原生备用菜单。");await nativeHub();return;}
  if(!next)return;
  if(next.op==="recovery"){ctx.requestRecovery();return;}
  if(next.op==="native"){await nativeHub();return;}
  if(next.op==="open"){
    try{await launch(getInstalled(String(next.id)).current);}
    catch(e){await notify("应用启动失败",e);}
  }else{
    try{await notify("INAL Hub",await execute(next));}
    catch(e){await notify("操作失败",e);}
  }
}
};
