// Exercise real Origin + Nexus dispatch with synthetic Flux records, no real data.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const source=read("apps/flux/main.js"),origin=read("origin.js"),nexus=read("nexus/main.js"),manifest=JSON.parse(read("nexus/manifest.json")),registry=JSON.parse(read("registry.json"));
const flux=registry.apps.find(a=>a.id==="flux"),root="/docs/INAL-Hub",system=root+"/system",app=root+"/programs/"+flux.id+"-"+flux.commit+".js",ledger=root+"/data/flux/ledger.json";
const disk=new Map([[system+"/nexus-state.json",JSON.stringify({current:manifest})],[system+"/nexus-"+manifest.commit+".js",nexus],[root+"/installed.json",JSON.stringify({flux:{current:flux}})],[app,source],[root+"/registry.json","broken"]]),dirs=new Set(["/docs",root,system,root+"/programs",root+"/data",root+"/data/flux"]);
const fm={documentsDirectory:()=>"/docs",joinPath:(a,b)=>a+"/"+b,fileExists:p=>disk.has(p)||dirs.has(p),createDirectory:p=>dirs.add(p),readString:p=>{if(!disk.has(p))throw Error("missing "+p);return disk.get(p);},writeString:(p,v)=>disk.set(p,v),remove:p=>disk.delete(p),copy:(p,q)=>disk.set(q,disk.get(p)),move:(p,q)=>{disk.set(q,disk.get(p));disk.delete(p);}};
class W{constructor(){this.items=[];}addText(x){this.items.push(x);return{};}addSpacer(){}setPadding(){}addStack(){const w=new W();this.items.push(w);return w;}layoutHorizontally(){}layoutVertically(){}addImage(){return{};}}
class C{constructor(s){this.s=s;}static dynamic(light,dark){return{light:light.s,dark:dark.s};}}
const FileManager={local:()=>fm},Font={boldSystemFont:()=>({}),systemFont:()=>({})},Device={isUsingDarkAppearance:()=>{throw Error("Do not sample widget appearance");}},fail=()=>{throw Error("Unexpected network or UI");};
async function execute(parameter,widgetParameter){
 let result,widget,complete=false;
 const config={runsInWidget:!!widgetParameter,widgetFamily:"small"},args={shortcutParameter:parameter,widgetParameter},Script={setShortcutOutput:x=>result=x,setWidget:x=>widget=x,complete:()=>complete=true};
 const importModule=p=>{const mod={exports:null};new Function("module","FileManager","importModule","ListWidget","Color","Device","Font","config","Script","Request","Alert","WebView",disk.get(p))(mod,FileManager,importModule,W,C,Device,Font,config,Script,fail,fail,fail);return mod.exports;};
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 await new AsyncFunction("args","config","FileManager","Script","importModule","ListWidget","Request","Alert","WebView",origin)(args,config,FileManager,Script,importModule,W,fail,fail,fail);
 return{result,widget,complete};
}
(async()=>{
 const payload={time:"2020-01-01T12:00:00+08:00",account:"0001",type:"支出",amount:"12.34",balance:"100.00",detail:"Synthetic",raw:"Synthetic message"};
 let r=await execute({route:"action/flux/validate",payload});assert.equal(r.result.ok,true);assert.equal(r.result.result.written,false);assert.ok(!disk.has(ledger));
 r=await execute(JSON.stringify({route:"action/flux/import",payload:JSON.stringify(payload)}));assert.equal(r.result.result.status,"imported");
 r=await execute({route:"action/flux/import",payload});assert.equal(r.result.result.status,"duplicate");
 r=await execute("action/flux/read");assert.equal(r.result.result.balance,10000);assert.equal(r.complete,true);
 r=await execute(null,"widget/flux");assert.ok(r.widget.items.includes("¥100.00"));assert.ok(r.complete);
 assert.equal(JSON.parse(disk.get(ledger)).transactions.length,1);assert.equal(disk.get(root+"/registry.json"),"broken");
 console.log("Origin → Nexus → Flux integration passed with mocked Scriptable.");
})().catch(e=>{console.error(e);process.exitCode=1;});
