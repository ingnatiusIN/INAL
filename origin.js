// INAL Origin v0.2.0
const BASE = "https://raw.githubusercontent.com/ingnatiusIN/INAL/";
const fm = FileManager.local();
const root = fm.joinPath(fm.documentsDirectory(), "INAL-Hub");
const system = fm.joinPath(root,"system");
for (const p of [root,system]) if (!fm.fileExists(p)) fm.createDirectory(p,true);
const statePath = fm.joinPath(system,"nexus-state.json");
const backupPath = statePath+".bak";
const tempPath = statePath+".tmp";
function valid(a) {
  if (!a || a.schema !== 1 || !/^\d+\.\d+\.\d+$/.test(a.version) ||
      !/^[a-f0-9]{40}$/.test(a.commit) || a.entry !== "nexus/main.js")
    throw new Error("Nexus 版本清单无效");
  return a;
}
function localPath(a) { return fm.joinPath(system,"nexus-"+valid(a).commit+".js"); }
function loadState() {
  let found=false;
  for (const path of [statePath,backupPath]) {
    if (!fm.fileExists(path)) continue;
    found=true;
    try {
      const s=JSON.parse(fm.readString(path));
      valid(s.current);
      if(s.previous)valid(s.previous);
      return s;
    } catch(e) { console.log("Origin: 状态读取异常"); }
  }
  if(found)throw new Error("版本状态损坏，请重新下载");
  return null;
}
function saveState(s) {
  fm.writeString(tempPath,JSON.stringify(s,null,2));
  valid(JSON.parse(fm.readString(tempPath)).current);
  if(fm.fileExists(statePath)) {
    let ok=false;
    try {valid(JSON.parse(fm.readString(statePath)).current);ok=true;} catch(e){}
    if(ok) {
      if(fm.fileExists(backupPath))fm.remove(backupPath);
      fm.copy(statePath,backupPath);
    }
    fm.remove(statePath);
  }
  fm.move(tempPath,statePath);
}
async function get(url) {
  const r=new Request(url);r.timeoutInterval=15;
  const s=await r.loadString();
  if(!r.response||r.response.statusCode!==200||!s.trim())throw new Error("下载失败");
  return s;
}
// Fresh channel: GitHub API has no CDN cache (raw caches ~5min ignoring query).
async function getFresh(path) {
  try {
    const r=new Request("https://api.github.com/repos/ingnatiusIN/INAL/contents/"+path+"?ref=main");
    r.timeoutInterval=15;r.headers={Accept:"application/vnd.github.raw"};
    const s=await r.loadString();
    if(r.response&&r.response.statusCode===200&&s.trim())return s;
  } catch(_) {}
  return get(BASE+"main/"+path+"?t="+Date.now());
}
async function say(title,message) {
  const a=new Alert();a.title=title;a.message=String(message);
  a.addAction("确定");await a.presentAlert();
}
async function confirm(title,message) {
  const a=new Alert();a.title=title;a.message=message;
  a.addAction("确认");a.addCancelAction("取消");
  return await a.presentAlert()===0;
}
let state=null,fault="";
try{state=loadState();}catch(e){fault=String(e);}
async function install() {
  const m=valid(JSON.parse(await getFresh("nexus/manifest.json")));
  if(!await confirm("安装 Nexus","版本 "+m.version+"\n来源：ingnatiusIN/INAL\n仅运行可信仓库代码。"))return;
  const path=localPath(m);
  const source=await get(BASE+m.commit+"/"+m.entry);
  const stage=fm.joinPath(system,"stage-"+m.commit+"-"+Date.now()+".js");
  fm.writeString(stage,source);
  try {
    if(typeof importModule(stage)!=="function")throw new Error("Nexus 入口无效");
    if(fm.fileExists(path)) {
      if(fm.readString(path)!==source)fm.writeString(path,source);
    } else fm.copy(stage,path);
    if(fm.readString(path)!==source)throw new Error("本地写入校验失败");
    const next={current:m,previous:state&&state.current.commit!==m.commit?state.current:(state?state.previous:null)};
    saveState(next);state=next;fault="";
  }finally{if(fm.fileExists(stage))fm.remove(stage);}
  await say("安装完成","Nexus "+m.version);
}
async function launch(route, mode = "app", payload = null) {
  if(!state)throw new Error("尚未安装 Nexus");
  const path=localPath(state.current);
  if(!fm.fileExists(path))throw new Error("本地 Nexus 文件缺失");
  const run=importModule(path);
  if(typeof run!=="function")throw new Error("Nexus 入口无效");
  let recovery=false;
  const result=await run({route,mode,payload,widgetFamily:mode==="widget"?config.widgetFamily:null,version:state.current.version,requestRecovery:()=>{recovery=true;},recoveryRequested:()=>recovery});
  return mode==="app"?recovery:result;
}
async function recovery() {
  while(true) {
    const a=new Alert();a.title="INAL Origin";
    a.message="引导核心 0.2.0\nNexus："+(state?state.current.version:"未安装")+
      "\n备用："+(state&&state.previous?state.previous.version:"无")+(fault?"\n最近错误："+fault:"");
    const jobs=[];
    function add(label,fn){a.addAction(label);jobs.push(fn);}
    add("检查更新 / 重新下载",install);
    if(state)add("启动 Nexus",async()=>{if(!await launch("hub"))return "exit";});
    if(state&&state.previous&&fm.fileExists(localPath(state.previous)))add("回滚上一版本",async()=>{
      if(!await confirm("回滚 Nexus","仅切换程序版本，不删除应用或数据。"))return;
      const next={current:state.previous,previous:state.current};
      if(typeof importModule(localPath(next.current))!=="function")throw new Error("备用入口无效");
      saveState(next);state=next;fault="";
    });
    a.addCancelAction("退出");
    const i=await a.presentSheet();if(i<0)return;
    try{if(await jobs[i]()==="exit")return;}
    catch(e){fault=String(e);await say("操作失败",fault);}
  }
}
// Widgets and actions never install, update, or open a recovery menu.
const parameter=config.runsInWidget?null:args.shortcutParameter;
let request=parameter;
if(typeof parameter==="string"&&parameter.trim().startsWith("{")){
  try{request=JSON.parse(parameter);}catch(e){throw new Error("快捷指令参数格式无效");}
}
const route=typeof request==="string"?request.trim()||"hub":
  request&&typeof request==="object"&&typeof request.route==="string"?request.route.trim():"hub";
if(config.runsInWidget){
  try{
    const widgetRoute=String(args.widgetParameter||"").trim();
    if(!/^widget\/[a-z0-9-]+$/.test(widgetRoute))throw new Error("请设置 Parameter：widget/应用ID");
    const widget=await launch(widgetRoute,"widget");
    if(!widget)throw new Error("应用未返回小组件，请更新 Nexus 与应用");
    Script.setWidget(widget);
  }catch(e){
    const w=new ListWidget();w.addText("INAL");w.addText("组件暂不可用");
    w.addText("检查参数、应用安装及版本");
    Script.setWidget(w);
  }
}else if(/^action\//.test(route)){
  if(!/^action\/[a-z0-9-]+\/[a-z0-9-]+$/.test(route))throw new Error("Action 路由无效");
  const result=await launch(route,"action",request&&typeof request==="object"?request.payload:null);
  if(result===undefined)throw new Error("Action 无返回值，请更新 Nexus 与应用");
  Script.setShortcutOutput({ok:true,result});
}else if(request&&typeof request==="object"){
  throw new Error("字典参数仅支持 Action");
}else if(/^widget\//.test(route)){
  throw new Error("Widget 路由仅支持小组件环境");
}else if(route==="recovery"){
  await recovery();
}else{
  try{
    if(!state){
      if(route!=="hub")throw new Error("请先打开 INAL 完成安装");
      if(fault)throw new Error(fault);
      await install();
    }
    if(state&&await launch(route))await recovery();
  }catch(e){
    fault=String(e);
    if(route==="hub")await recovery();else await say("启动失败",fault);
  }
}
Script.complete();
