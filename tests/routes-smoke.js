// Node-only simulation of Origin -> Nexus -> installed app. No real data.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
const origin=read("origin.js"),nexus=read("nexus/main.js"),demo=read("apps/demo/main.js");
const pin="a".repeat(40),root="/docs/INAL-Hub",system=root+"/system",programs=root+"/programs";
async function simulate({widget=false,parameter=null,widgetParameter="",installed=true,old=false,malformedRegistry=false}={}){
  const data=new Map([[system+"/nexus-state.json",JSON.stringify({current:{schema:1,version:"0.3.7",commit:pin,entry:"nexus/main.js"}})],[system+"/nexus-"+pin+".js",nexus],[root+"/installed.json",JSON.stringify(installed?{demo:{current:{id:"demo",name:"Demo",version:"1.2.0",commit:pin,entry:"apps/demo/main.js"}}}:{})],[programs+"/demo-"+pin+".js",old?"module.exports=async()=>{}":demo],[root+"/data/demo/counter.json",'{"count":7}']]);
  if(malformedRegistry)data.set(root+"/registry.json","broken");
  const dirs=new Set(["/docs",root,system,programs,root+"/data",root+"/data/demo"]);
  const fm={documentsDirectory:()=>"/docs",joinPath:(a,b)=>a+"/"+b,fileExists:p=>dirs.has(p)||data.has(p),createDirectory:p=>dirs.add(p),readString:p=>{if(!data.has(p))throw Error("missing file");return data.get(p);}};
  let output,rendered,completed=false;
  const FileManager={local:()=>fm},args={shortcutParameter:parameter,widgetParameter},config={runsInWidget:widget,widgetFamily:"small"};
  class ListWidget{constructor(){this.text=[];}addText(s){this.text.push(s);return {};}addSpacer(){}}
  const Font={boldSystemFont:()=>{},systemFont:()=>{}};
  const Script={setWidget:w=>rendered=w,setShortcutOutput:r=>output=r,complete:()=>completed=true};
  const fail=()=>{throw Error("Unexpected network or UI");};
  const importModule=p=>{const m={exports:null};new Function("module","FileManager","importModule","ListWidget","Font","config","Script","Request","Alert","WebView",data.get(p))(m,FileManager,importModule,ListWidget,Font,config,Script,fail,fail,fail);return m.exports;};
  await new AsyncFunction("args","config","FileManager","Script","importModule","ListWidget","Request","Alert","WebView",origin)(args,config,FileManager,Script,importModule,ListWidget,fail,fail,fail);
  return {output,rendered,completed};
}
(async()=>{
  let x=await simulate({widget:true,widgetParameter:"widget/demo",malformedRegistry:true});
  assert.ok(x.rendered.text.includes("7")&&x.completed);
  x=await simulate({parameter:{route:"action/demo/ping",payload:{hello:"INAL"}},malformedRegistry:true});
  assert.deepEqual(x.output,{ok:true,result:{route:"action/demo/ping",payload:{hello:"INAL"}}});
  x=await simulate({parameter:"action/demo/read"});assert.equal(x.output.result.count,7);
  x=await simulate({parameter:'{"route":"action/demo/ping","payload":42}'});assert.equal(x.output.result.payload,42);
  x=await simulate({widget:true,widgetParameter:"widget/demo",installed:false});assert.ok(x.rendered.text.includes("组件暂不可用"));
  x=await simulate({widget:true,widgetParameter:"widget/demo",old:true});assert.ok(x.rendered.text.includes("组件暂不可用"));
  await assert.rejects(()=>simulate({parameter:"action/demo/invalid"}),/未知测试 Action/);
  await assert.rejects(()=>simulate({parameter:"action/demo/read",installed:false}),/应用尚未安装/);
  await assert.rejects(()=>simulate({parameter:"action/demo/read",old:true}),/尚未支持/);
  await assert.rejects(()=>simulate({parameter:"action/../read"}),/路由无效/);
  console.log("Unified route checks passed (mocked Scriptable, not a device test).");
})().catch(e=>{console.error(e);process.exitCode=1;});
