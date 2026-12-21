// Synthetic test: raw queue + AI mock. No real data/network. node tests/flux-raw.test.js
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const code=fs.readFileSync(path.join(__dirname,"../apps/flux/main.js"),"utf8");
const disk=new Map(),fm={joinPath:(a,b)=>a+"/"+b,fileExists:p=>disk.has(p),readString:p=>{if(!disk.has(p))throw Error("missing");return disk.get(p);},writeString:(p,v)=>disk.set(p,v),remove:p=>disk.delete(p),copy:(p,q)=>disk.set(q,disk.get(p)),move:(p,q)=>{disk.set(q,disk.get(p));disk.delete(p);},documentsDirectory:()=>"/docs",createDirectory:()=>{}};
let aiResponse=null,lastBody=null;
class Request{constructor(url){this.url=url;this.headers={};}async loadString(){lastBody=JSON.parse(this.body);return JSON.stringify({choices:[{message:{content:aiResponse}}]});}get response(){return{statusCode:200};}}
const keychain=new Map([["inal.intelligence.provider.v1",JSON.stringify({url:"https://api.example.com/v1",key:"test-key"})]]);
const Keychain={contains:k=>keychain.has(k),get:k=>keychain.get(k)};
class W{addText(){return{};}addSpacer(){}setPadding(){}addStack(){return new W();}layoutHorizontally(){}centerAlignContent(){}addImage(){return{};}}
class C{static dynamic(a,b){return{light:a,dark:b};}}
const m={exports:null};
new Function("module","FileManager","ListWidget","Color","Font","DrawContext","Size","Point","Rect","Path","Request","Keychain",code)(m,{local:()=>fm},W,C,{boldSystemFont:()=>({}),systemFont:()=>({})},class{setFillColor(){}fillPath(){}setStrokeColor(){}setLineWidth(){}addPath(){}strokePath(){}strokeEllipse(){}getImage(){return{};}},class{},class{},class{},class{move(){}addLine(){}addRoundedRect(){}},Request,Keychain);
const run=m.exports,ctx={dataDir:"/data/flux"};
(async()=>{
// raw always queues, even CMB format (no local parsing)
let r=await run.action(ctx,"import-raw","您账户0001于12月20日10:46在测试食堂消费人民币18.20元，余额1,234.56元。");
assert.equal(r.status,"queued");assert.equal(r.pending,1);
r=await run.action(ctx,"import-raw",{raw:"微信支付：向便利店付款 ¥9.90"});
assert.equal(r.pending,2);
r=await run.action(ctx,"import-raw","您账户0001于12月20日10:46在测试食堂消费人民币18.20元，余额1,234.56元。");
assert.equal(r.status,"queued-duplicate");
assert.equal((await run.action(ctx,"pending")).pending,2);
assert.ok(!disk.has("/data/flux/ledger.json")); // nothing imported yet
// no AI config -> clear error, queue retained
await assert.rejects(()=>run._test.aiParseQueue(ctx),/未配置 AI/);
assert.equal((await run.action(ctx,"pending")).pending,2);
// configure Intelligence settings (read-only reuse)
disk.set("/data/intelligence/settings.json",JSON.stringify({url:"https://api.example.com/v1",model:"cheap-model"}));
assert.equal(run._test.aiConfig(ctx).key,"test-key");
aiResponse=JSON.stringify([
{index:0,isBill:true,time:"2026-12-20 10:46",account:"0001",type:"支出",amount:"18.20",balance:"1234.56",detail:"测试食堂",category:"餐饮"},
{index:1,isBill:true,time:"2026-12-20 11:00",account:"",type:"支出",amount:"9.90",balance:null,detail:"便利店",category:"购物"}]);
r=await run._test.aiParseQueue(ctx,new Date("2026-12-20T12:00:00+08:00"));
assert.equal(r.parsed,2);assert.equal(lastBody.model,"cheap-model");
const html=run._test.pendingHTML(ctx);
assert.ok(html.includes("待 AI 解析 · 2 条")&&html.includes("测试食堂")&&html.includes("全部入账"));
// confirm all -> ledger, queue done, dedupe on re-import same raw via preview again
r=run._test.confirmPreview(ctx,null);assert.equal(r.imported,2);
const ledger=JSON.parse(disk.get("/data/flux/ledger.json"));
assert.equal(ledger.transactions.length,2);
assert.equal(ledger.transactions[0].amountCents,1820);
assert.equal(ledger.transactions[1].account,"0000");
assert.equal(ledger.transactions[0].source,"ai-raw");
assert.equal((await run.action(ctx,"pending")).pending,0);
// non-bill discarded, invalid AI result retained as failed
await run.action(ctx,"import-raw","快递已到达驿站");
await run.action(ctx,"import-raw","某条异格式账单 ¥5");
aiResponse=JSON.stringify([{index:0,isBill:false},{index:1,isBill:true,time:"bad",type:"支出",amount:"x"}]);
r=await run._test.aiParseQueue(ctx);
assert.equal(r.nonBill,1);assert.equal(r.failed,1);
assert.equal((await run.action(ctx,"pending")).pending,1);
const q=run._test.loadQueue(ctx);
assert.ok(q.items.find(i=>i.status==="failed").error.includes("校验失败"));
// reject clears it
const failed=q.items.find(i=>i.status==="failed");
run._test.rejectPreview(ctx,failed.id);
assert.equal((await run.action(ctx,"pending")).pending,0);
// old dict channel still works
r=await run.action(ctx,"import",{time:"2026年12月20日12:00",account:"0001",type:"支出",amount:"1.00",balance:"",detail:"旧通道",raw:"old-channel"});
assert.equal(r.status,"imported");
// partial AI time repair: CMB SMS with only month/day, no year or HH:mm
await run.action(ctx,"import-raw","【招商银行】您账户0001于12月22日收到本行转入人民币100.00，余额1,100.00，付方测试");
await run.action(ctx,"import-raw","【招商银行】您账户0001于12月22日消费人民币20.00，余额1,080.00");
aiResponse=JSON.stringify([
{index:0,isBill:true,time:"12月22日",account:"0001",type:"收入",amount:"100.00",balance:"1100.00",detail:"转入",category:"乱写分类"},
{index:1,isBill:true,time:"2026-12-22",account:"0001",type:"支出",amount:"20.00",balance:"1080.00",detail:"消费",category:"餐饮"}]);
r=await run._test.aiParseQueue(ctx,new Date("2026-12-22T01:59:00+08:00"));
assert.equal(r.parsed,2);assert.equal(r.failed,0);
assert.ok(lastBody.messages[0].content.includes("接收时间"));
let previews=run._test.loadQueue(ctx).items.filter(i=>i.status==="preview");
assert.equal(previews.length,2);
assert.equal(previews[0].preview.category,"未分类");
r=run._test.confirmPreview(ctx,null);assert.equal(r.imported,2);
console.log("Flux raw AI queue checks passed; device test required.");
})().catch(e=>{console.error(e);process.exitCode=1;});
