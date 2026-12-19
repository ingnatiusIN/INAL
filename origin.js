// INAL Origin v0.1.0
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
  const m=valid(JSON.parse(await get(BASE+"main/nexus/manifest.json?t="+Date.now())));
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
async function launch(route) {
  if(!state)throw new Error("尚未安装 Nexus");
  const path=localPath(state.current);
  if(!fm.fileExists(path))throw new Error("本地 Nexus 文件缺失");
  const run=importModule(path);
  if(typeof run!=="function")throw new Error("Nexus 入口无效");
  let recovery=false;
  await run({route,version:state.current.version,requestRecovery:()=>{recovery=true;},recoveryRequested:()=>recovery});
  return recovery;
}
async function recovery() {
  while(true) {
    const a=new Alert();a.title="INAL Origin";
    a.message="引导核心 0.1.0\nNexus："+(state?state.current.version:"未安装")+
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
const route=typeof args.shortcutParameter==="string"?args.shortcutParameter.trim()||"hub":"hub";
if(config.runsInWidget){
  const w=new ListWidget();w.addText("INAL");w.addText("暂未支持组件入口");Script.setWidget(w);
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
