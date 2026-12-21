// Synthetic test; no real data or network. Run node tests/flux-smoke.js.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const code=fs.readFileSync(path.join(__dirname,"../apps/flux/main.js"),"utf8");
const disk=new Map(),fm={joinPath:(a,b)=>a+"/"+b,fileExists:p=>disk.has(p),readString:p=>{if(!disk.has(p))throw Error("missing");return disk.get(p);},writeString:(p,v)=>disk.set(p,v),remove:p=>disk.delete(p),copy:(p,q)=>disk.set(q,disk.get(p)),move:(p,q)=>{disk.set(q,disk.get(p));disk.delete(p);}};
class W{constructor(){this.items=[];}addText(s){this.items.push(s);const t={text:s};(this.texts||(this.texts=[])).push(t);return t;}addSpacer(n){assert.ok(n===undefined||typeof n==="number");}setPadding(){}addStack(){const a=new W();this.items.push(a);return a;}layoutHorizontally(){}layoutVertically(){}centerAlignContent(){}addImage(){return{};}}
class C{constructor(x){this.x=x;}static dynamic(light,dark){return{light:light.x,dark:dark.x};}}
let strokes=0,failDraw=false;class D{setFillColor(){}fillPath(){strokes++;}setStrokeColor(){if(failDraw)throw Error("native drawing failed");}setLineWidth(){}addPath(){}strokePath(){strokes++;}strokeEllipse(){strokes++;}getImage(){return{};}}
class P{move(){}addLine(){}addRoundedRect(){}}
class S{constructor(...a){this.args=a;}}
const m={exports:null},api=new Function("module","FileManager","ListWidget","Color","Device","Font","DrawContext","Size","Point","Rect","Path",code+"\nreturn {normalizeBank,bankTime,bankCents,calculate,chart,geometry,render,storage,changeUI,graphClient,fmt,monthBars};")(m,{local:()=>fm},W,C,{isUsingDarkAppearance:()=>{throw Error("Do not sample appearance in widgets");}},{boldSystemFont:()=>({}),systemFont:()=>({})},D,S,S,S,P);
const run=m.exports,ctx={dataDir:"/flux"},p="/flux/ledger.json",now=new Date("2026-12-20T10:00:00Z"),sample={time:"2026年12月20日10:46",account:"0001",type:"支出",amount:"18.20",balance:"1,234.56",detail:"<script>alert(1)</script>",raw:"synthetic A"};
const n=api.normalizeBank(sample,now);assert.equal(n.time,"2026-12-20T02:46:00.000Z");assert.equal(n.amountCents,1820);assert.equal(n.balanceCents,123456);assert.equal(n.category,"未分类");
assert.equal(api.normalizeBank({...sample,type:"退款"},now).type,"income");assert.equal(api.bankTime("12月31日23:59",new Date("2027-01-01T01:00:00Z")),"2026-12-31T15:59:00.000Z");
for(const patch of [{time:"2月30日 12:00"},{time:"2026-02-30T10:00:00+08:00"},{time:"12月20日 25:00"},{amount:"1,23.00"},{amount:"0"},{amount:"-1"},{amount:"10abc"},{account:"1"},{type:"未知"},{raw:""}])assert.throws(()=>api.normalizeBank({...sample,...patch},now));
assert.equal(api.fmt(9007199254740991),"¥90,071,992,547,409.91");
const tx=(patch,i)=>({id:"t"+i,...n,...patch}),ledger={dataVersion:1,transactions:[tx({time:"2026-12-14T04:00:00Z",amountCents:1000,balanceCents:150000},1),tx({time:"2026-12-17T04:00:00Z",amountCents:2000,balanceCents:148000},2),tx({time:"2026-12-17T05:00:00Z",type:"income",typeRaw:"退款",amountCents:300,balanceCents:148300},3),tx({},4),tx({time:"2026-12-20T03:00:00Z",source:"manual",account:"",amountCents:500,balanceCents:null},5),tx({time:"2026-12-21T00:00:00Z",amountCents:99999},6)]};
let s=api.calculate(ledger,{mode:"week"},now);assert.equal(s.points.length,7);assert.equal(s.points[0].label,"2026-12-14");assert.equal(s.points[1].spent,null);assert.equal(s.points[1].balance,150000);assert.equal(s.rangeSpent,4820);assert.equal(s.todaySpent,1820);assert.equal(s.rangeBalance,123456);assert.equal(s.points[3].avg,1500);assert.equal(s.points[6].avg,null);assert.equal(s.points[6].partial,true);assert.equal(s.legacyCount,1);
s=api.calculate(ledger,{mode:"month",month:"2026-11"},now);assert.equal(s.points.length,30);assert.equal(s.rangeSpent,null);assert.equal(s.rangeBalance,null);
s=api.calculate(ledger,{mode:"month",month:"2026-12"},now);assert.equal(s.points.length,20);s=api.calculate(ledger,{mode:"all"},now);assert.equal(s.points.length,1);assert.equal(s.points[0].spent,4820);
s=api.calculate({dataVersion:1,transactions:[]},{mode:"week"},now);assert.equal(s.rangeBalance,null);assert.equal(s.todaySpent,null);
// Income must not change spending: income-only ledger has no spent points/totals,
// and adding income to an expense ledger leaves every spent figure identical.
const incomeOnly={dataVersion:1,transactions:[tx({time:"2026-12-20T04:00:00Z",type:"income",typeRaw:"收入",amountCents:109254,balanceCents:124851},20)]};
s=api.calculate(incomeOnly,{mode:"week"},now);assert.equal(s.rangeSpent,null);assert.equal(s.todaySpent,null);assert.equal(s.points[6].spent,null);
const before=api.calculate(ledger,{mode:"week"},now),after=api.calculate({...ledger,transactions:[...ledger.transactions,tx({time:"2026-12-18T04:00:00Z",type:"income",typeRaw:"转入",amountCents:500000,balanceCents:999999},21),tx({time:"2026-12-20T05:00:00Z",type:"income",typeRaw:"退款",amountCents:8888,balanceCents:888888},22)]},{mode:"week"},now);
assert.equal(after.rangeSpent,before.rangeSpent);assert.equal(after.todaySpent,before.todaySpent);
assert.deepEqual(after.points.map(p=>[p.spent,p.avg]),before.points.map(p=>[p.spent,p.avg]));
assert.equal(api.monthBars(incomeOnly,now).total,0);
s=api.calculate({...ledger,transactions:[...ledger.transactions,tx({time:"2026-12-20T04:00:00Z",account:"0002",balanceCents:700,amountCents:100},7)]},{mode:"week"},now);assert.equal(s.account,"0002");assert.equal(s.rangeBalance,700);assert.equal(s.todaySpent,1920);
s=api.calculate({...ledger,transactions:[...ledger.transactions,tx({time:"2026-10-01T04:00:00Z",source:"manual",account:"",balanceCents:null},8)]},{mode:"all"},now);assert.equal(s.points.length,3);assert.equal(s.txs.length,6);assert.equal(s.points[0].spent,null);
assert.equal(api.changeUI({mode:"month",month:"2026-01",page:1},"prev",now).month,"2025-12");assert.equal(api.changeUI({mode:"month",month:"2026-12",page:1},"next",now).month,"2026-12");
(async()=>{
 const input={...sample,time:"2020-01-01T12:00:00+08:00"};assert.equal((await run.action(ctx,"validate",JSON.stringify(input))).written,false);assert.equal(disk.size,0);
 assert.equal((await run.action(ctx,"import",input)).status,"imported");const first=disk.get(p);assert.equal((await run.action(ctx,"import",input)).status,"duplicate");assert.equal(disk.get(p),first);
 assert.equal((await run.action(ctx,"import-batch",{records:[input,{...input,raw:"synthetic B"}]})).imported,1);assert.equal(JSON.parse(disk.get(p)).transactions.length,2);assert.equal(disk.get(p+".bak"),first);
 const saved=disk.get(p);await assert.rejects(()=>run.action(ctx,"import-batch",[{...input,raw:"C"},{...input,amount:"bad"}]));assert.equal(disk.get(p),saved);
 disk.set(p,JSON.stringify(ledger));const html=api.render(ctx,{mode:"week"},now);assert.ok(html.includes("近7天支出")&&html.includes("data-no-edge-back")&&html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));assert.ok(!html.includes("<script>alert(1)</script>")&&!html.includes("手动记一笔")&&!html.includes("NaN"));new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
 // Use dates relative to actual test clock so native drawing is exercised.
 const recent={dataVersion:1,transactions:[tx({time:new Date(Date.now()-2*86400000).toISOString(),balanceCents:1000},1),tx({time:new Date(Date.now()-86400000).toISOString(),balanceCents:800},2)]};disk.set(p,JSON.stringify(recent));
 const small=await run.widget(ctx,"small");assert.equal(small.backgroundColor.light,"#F4F4F5");assert.equal(small.backgroundColor.dark,"#1C1C1E");assert.ok(small.items.includes("账户余额"));assert.ok(small.items.includes("储蓄卡 · 0001"));assert.equal(small.texts.find(t=>t.text==="¥8.00").textColor.light,"#151515");assert.equal(small.texts.find(t=>t.text==="¥8.00").textColor.dark,"#F5F5F7");const med=await run.widget(ctx,"medium");assert.ok(med);assert.ok(strokes>0);const medTexts=JSON.stringify(med.items);assert.ok(medTexts.includes("账本"));assert.ok(medTexts.includes("本月支出"));assert.equal((await run.action(ctx,"widget-check")).medium,"ok");
 failDraw=true;assert.equal((await run.action(ctx,"widget-check")).medium,"柱状图兼容模式");assert.ok(await run.widget(ctx,"medium"));failDraw=false;
 // Pointer and keyboard interaction mock: selecting one graph never changes the other.
 function graph(kind){const listeners={},value={textContent:"initial "+kind},sub={textContent:"subtitle"},attrs={},dot={setAttribute:(k,v)=>attrs["dot-"+k]=v},line={setAttribute:(k,v)=>attrs["line-"+k]=v},cursor={setAttribute:(k,v)=>attrs[k]=v,querySelector:k=>k==="line"?line:dot},el={dataset:{kind,points:JSON.stringify([{label:"2026-12-19",value:"¥1.00",avg:"—",x:8,y:100},{label:"2026-12-20",value:"¥2.00",avg:"¥1.00",partial:true,x:312,y:50}])},closest:()=>({querySelector:k=>k===".fx-value"?value:sub}),querySelector:k=>k===".fx-cursor"?cursor:{getBoundingClientRect:()=>({left:0,width:320})},addEventListener:(k,fn)=>listeners[k]=fn,setPointerCapture:()=>{}};
 return{el,listeners,value,sub,attrs};}
 const g1=graph("balance"),g2=graph("spent"),document={currentScript:{previousElementSibling:{querySelectorAll:()=>[g1.el,g2.el]}}};
 new Function("document","("+api.graphClient.toString()+")();")(document);
 g1.listeners.pointerdown({button:0,pointerId:1,clientX:312,clientY:10});assert.equal(g1.value.textContent,"¥2.00");assert.equal(g2.value.textContent,"initial spent");g1.listeners.pointermove({pointerId:1,clientX:8,clientY:10});assert.equal(g1.value.textContent,"¥1.00");g1.listeners.pointerup();assert.equal(g1.value.textContent,"initial balance");g2.listeners.keydown({key:"ArrowLeft",preventDefault(){}});assert.equal(g2.value.textContent,"¥2.00");g2.listeners.keydown({key:"Escape"});assert.equal(g2.value.textContent,"initial spent");
 // monthBars: cross-month excluded, empty ledger, single big day normalization data.
 let mb=api.monthBars(ledger,new Date("2026-12-20T10:00:00Z"));assert.equal(mb.days,31);assert.equal(mb.total,4820);assert.equal(mb.max,2000);assert.equal(mb.daily[19],1820);assert.equal(mb.todayIndex,19);
 mb=api.monthBars({dataVersion:1,transactions:[]},now);assert.equal(mb.total,0);assert.equal(mb.max,0);assert.equal(mb.daily.length,31);
 mb=api.monthBars({dataVersion:1,transactions:[tx({time:"2026-11-30T15:30:00Z",amountCents:99900},9),tx({time:"2026-12-01T02:00:00Z",amountCents:100},10)]},now);assert.equal(mb.total,100);assert.equal(mb.daily[0],100);
 disk.set(p,"bad");await assert.rejects(()=>run.action(ctx,"import",input));assert.equal(disk.get(p),"bad");assert.ok(api.storage(ctx).load().warning.includes("备份"));
 disk.delete(p);await assert.rejects(()=>run.action(ctx,"import",input));assert.ok(api.storage(ctx).load().warning.includes("缺失"));
 disk.clear();disk.set(p+".tmp","partial");await assert.rejects(()=>run.action(ctx,"import",input));assert.ok(!disk.has(p));
 console.log("Flux 2.0 synthetic checks passed; device test required.");
})().catch(e=>{console.error(e);process.exitCode=1;});
