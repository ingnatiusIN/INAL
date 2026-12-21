// INAL Flux 2.1.0 — local bank ledger, schema 1 retained.
const DAY=86400000,ZONE=28800000;
const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function fmt(c){if(c==null)return "—";const a=Math.abs(c);return(c<0?"−":"")+"¥"+Math.floor(a/100).toLocaleString("en-US")+"."+String(a%100).padStart(2,"0");}
function day(t){return Math.floor((new Date(t).getTime()+ZONE)/DAY);}
function dateKey(d){return new Date(d*DAY).toISOString().slice(0,10);}
function monthKey(d){return dateKey(d).slice(0,7);}
function monthStart(k){const[y,m]=k.split("-").map(Number);return Date.UTC(y,m-1,1)/DAY;}
function shiftMonth(k,n){const[y,m]=k.split("-").map(Number);return new Date(Date.UTC(y,m-1+n,1)).toISOString().slice(0,7);}
function stamp(t){return new Date(new Date(t).getTime()+ZONE).toISOString().slice(0,16).replace("T"," ");}
function add(a,b){const v=a+b;if(!Number.isSafeInteger(v))throw Error("金额超出安全范围");return v;}
function validLedger(l){
 if(!l||l.dataVersion!==1||!Array.isArray(l.transactions))throw Error("账本格式异常");
 for(const t of l.transactions)if(!t||typeof t.id!=="string"||typeof t.time!=="string"||!Number.isFinite(Date.parse(t.time))||!["expense","income"].includes(t.type)||!Number.isSafeInteger(t.amountCents)||t.amountCents<0||(t.balanceCents!=null&&!Number.isSafeInteger(t.balanceCents)))throw Error("账本含无效记录");
 return l;
}
function storage(ctx){
 const fm=FileManager.local(),p=fm.joinPath(ctx.dataDir,"ledger.json"),has=x=>fm.fileExists(x),read=x=>validLedger(JSON.parse(fm.readString(x)));
 function load(){
  if(has(p)){try{return{ledger:read(p),warning:has(p+".tmp")?"存在未完成写入，暂停导入":""};}catch(e){if(has(p+".bak"))return{ledger:read(p+".bak"),warning:"主账本异常，正在显示备份"};throw Error("账本不可读，原文件已保留");}}
  if(has(p+".bak"))return{ledger:read(p+".bak"),warning:"主账本缺失，正在显示备份"};
  if(has(p+".tmp"))throw Error("账本需恢复，暂存文件已保留");
  return{ledger:{dataVersion:1,transactions:[]},warning:""};
 }
 function update(fn){
  if(has(p+".tmp")||(!has(p)&&has(p+".bak")))throw Error("账本需恢复，未写入");
  const original=has(p)?fm.readString(p):null,l=validLedger(original===null?{dataVersion:1,transactions:[]}:JSON.parse(original));
  const result=fn(l);if(!result.changed)return result.value;
  const serialized=JSON.stringify(validLedger(l),null,2),current=()=>has(p)?fm.readString(p):null;
  if(current()!==original||has(p+".tmp"))throw Error("账本同时更新，请重试");
  fm.writeString(p+".tmp",serialized);
  if(fm.readString(p+".tmp")!==serialized||current()!==original)throw Error("暂存校验或并发检查失败，已保留暂存");
  if(original!==null){
   if(has(p+".bak"))fm.remove(p+".bak");fm.copy(p,p+".bak");
   if(fm.readString(p+".bak")!==original||current()!==original)throw Error("备份校验失败");
   fm.remove(p);
  }
  try{fm.move(p+".tmp",p);}catch(e){if(!has(p)&&has(p+".bak"))fm.copy(p+".bak",p);throw Error("写入失败，已保留恢复文件");}
  if(fm.readString(p)!==serialized)throw Error("写入校验失败");
  return result.value;
 }
 return{load,update};
}
function bankCents(value,optional=false){
  if(value==null||String(value).trim()===""){if(optional)return null;throw Error("缺少金额");}
  const s=String(value).trim().replace(/^[¥￥]/,"").replace(/元$/,"").trim();
  if(!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(s))throw Error("金额格式无效");
  const [whole,decimal=""]=s.replace(/,/g,"").split(".");
  const cents=(Math.abs(Number(whole))*100+Number(decimal.padEnd(2,"0")))*(s.startsWith("-")?-1:1);
  if(!Number.isSafeInteger(cents)||(!optional&&cents<=0))throw Error("金额超出范围");
  return cents;
}
function bankTime(value,now=new Date()){
  const s=String(value||"").trim();
  // ISO timestamps with explicit offset retain that instant.
  if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(s)){
    const d=new Date(s);const parts=s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);const wall=new Date(Date.UTC(+parts[1],+parts[2]-1,+parts[3],+parts[4],+parts[5],+(parts[6]||0)));if(!isNaN(d)&&wall.getUTCFullYear()===+parts[1]&&wall.getUTCMonth()+1===+parts[2]&&wall.getUTCDate()===+parts[3]&&wall.getUTCHours()===+parts[4]&&wall.getUTCMinutes()===+parts[5]&&wall.getUTCSeconds()===+(parts[6]||0)&&d<=now.getTime()+300000)return d.toISOString();
    throw Error("交易时间无效");
  }
  const m=/^(?:(\d{4})[年/.-])?(\d{1,2})[月/.-](\d{1,2})(?:日\s*|[ T]+)(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);
  if(!m)throw Error("交易时间格式无效");
  const beijingYear=new Date(now.getTime()+8*3600000).getUTCFullYear();
  for(const y of m[1]?[Number(m[1])]:[beijingYear,beijingYear-1]){
    const parts=[y,+m[2],+m[3],+m[4],+m[5],+(m[6]||0)];
    const wall=new Date(Date.UTC(y,parts[1]-1,parts[2],parts[3],parts[4],parts[5]));
    if([wall.getUTCFullYear(),wall.getUTCMonth()+1,wall.getUTCDate(),wall.getUTCHours(),wall.getUTCMinutes(),wall.getUTCSeconds()].some((v,i)=>v!==parts[i]))continue;
    const d=new Date(wall.getTime()-8*3600000);
    if(d<=now.getTime()+300000)return d.toISOString();
  }
  throw Error("交易日期无效或在未来");
}
function normalizeBank(input,now=new Date()){
  if(typeof input==="string"){try{input=JSON.parse(input);}catch(e){throw Error("账单参数不是有效字典");}}
  if(!input||typeof input!=="object"||Array.isArray(input))throw Error("缺少账单字典");
  const account=String(input.account||"").trim(),raw=String(input.raw||"").trim(),typeRaw=String(input.type||"").trim();
  if(!/^\d{4}$/.test(account))throw Error("银行卡尾号无效");
  if(!raw)throw Error("缺少原始短信");
  let type;
  if(/^(退款|退货|冲正收入|收入|入账|存入|转入|收款|工资|income)$/.test(typeRaw))type="income";
  else if(/^(支出|消费|支付|转出|扣款|expense)$/.test(typeRaw))type="expense";
  else throw Error("未识别交易类型");
  return {time:bankTime(input.time,now),account,type,typeRaw,amountCents:bankCents(input.amount),balanceCents:bankCents(input.balance,true),detail:String(input.detail||"").trim(),category:"未分类",source:"cmb-shortcut",raw:String(input.raw)};
}


// --- Raw-text AI parsing (2.1.0): shortcut sends raw text, always queued for AI ---
function queuePath(ctx){return FileManager.local().joinPath(ctx.dataDir,"pending-raw.json");}
function loadQueue(ctx){
 const fm=FileManager.local(),p=queuePath(ctx);
 for(const f of [p,p+".bak"])if(fm.fileExists(f)){try{const q=JSON.parse(fm.readString(f));if(q&&q.schema===1&&Array.isArray(q.items))return q;}catch(e){}}
 return{schema:1,items:[]};
}
function saveQueue(ctx,q){
 const fm=FileManager.local(),p=queuePath(ctx),s=JSON.stringify(q,null,2);
 fm.writeString(p+".tmp",s);JSON.parse(fm.readString(p+".tmp"));
 if(fm.fileExists(p)){if(fm.fileExists(p+".bak"))fm.remove(p+".bak");fm.copy(p,p+".bak");fm.remove(p);}
 fm.move(p+".tmp",p);
}
function enqueueRaw(ctx,raw,error,now=new Date()){
 const q=loadQueue(ctx),text=String(raw).trim();
 const dup=q.items.find(i=>i.raw===text&&i.status!=="done");
 if(dup)return{status:"queued-duplicate",id:dup.id,pending:q.items.filter(i=>i.status!=="done").length};
 const item={id:"q"+now.getTime().toString(36)+Math.random().toString(36).slice(2,7),raw:text,receivedAt:now.toISOString(),status:"pending",error:String(error||""),preview:null};
 q.items.push(item);saveQueue(ctx,q);
 return{status:"queued",id:item.id,pending:q.items.filter(i=>i.status!=="done").length};
}
function importRaw(ctx,payload,now=new Date()){
 const raw=typeof payload==="string"?payload:String((payload&&payload.raw)||"");
 if(!raw.trim())throw Error("缺少原文");
 return enqueueRaw(ctx,raw,"",now);
}
function aiConfig(ctx){
 const fm=FileManager.local();
 const parent=ctx.dataDir.replace(/\/[^/]+$/,"");
 const p=fm.joinPath(parent,"intelligence/settings.json");
 let cfg=null;try{cfg=JSON.parse(fm.readString(p));}catch(e){}
 if(!cfg||!cfg.url||!cfg.model)return null;
 let key="";
 try{if(typeof Keychain!=="undefined"&&Keychain.contains("inal.intelligence.provider.v1")){const sec=JSON.parse(Keychain.get("inal.intelligence.provider.v1"));if(sec.url===cfg.url)key=sec.key||"";}}catch(e){}
 return{url:String(cfg.url).replace(/\/+$/,""),model:cfg.model,key};
}
const AI_CATEGORIES=["餐饮","交通","购物","娱乐","学习","医疗","居住","收入","其他","未分类"];
// Repair partial AI times: bank SMS often has only "12月22日" (no year, no HH:mm).
// Fill missing year with current year and missing HH:mm with the received time.
function repairAITime(value,receivedAt,now=new Date()){
 const recv=receivedAt&&Number.isFinite(Date.parse(receivedAt))?new Date(receivedAt):now;
 const recvStamp=stamp(recv); // Beijing "YYYY-MM-DD HH:mm"
 const s=String(value||"").trim();
 if(!s)return recvStamp;
 if(/^\d{1,2}:\d{2}(:\d{2})?$/.test(s))return recvStamp.slice(0,11)+s;
 let m=/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?$/.exec(s);
 if(m)return m[1]+"-"+m[2].padStart(2,"0")+"-"+m[3].padStart(2,"0")+" "+recvStamp.slice(11);
 m=/^(\d{1,2})[月/.-](\d{1,2})日?$/.exec(s);
 if(m)return m[1]+"月"+m[2]+"日 "+recvStamp.slice(11);
 return s;
}
function normalizeAI(item,raw,now=new Date(),receivedAt){
 if(!item||item.isBill!==true)throw Error("非账单");
 const account=/^\d{4}$/.test(String(item.account||""))?String(item.account):"0000";
 const typeRaw=String(item.type||"");
 const row=normalizeBank({time:repairAITime(item.time,receivedAt,now),account,type:typeRaw,amount:item.amount,balance:item.balance==null?"":item.balance,detail:String(item.detail||"").slice(0,80),raw},now);
 row.source="ai-raw";row.category=AI_CATEGORIES.includes(String(item.category||""))?String(item.category):"未分类";
 return row;
}
async function aiParseQueue(ctx,now=new Date()){
 const q=loadQueue(ctx);
 const batchItems=q.items.filter(i=>i.status==="pending"||i.status==="failed").slice(0,10);
 if(!batchItems.length)return{status:"empty",parsed:0};
 const cfg=aiConfig(ctx);
 if(!cfg)throw Error("未配置 AI：请先在 Intelligence 设置服务地址、模型和密钥");
 const prompt="你是账单抽取器。逐条判断是否为账单并抽取字段，只输出 JSON 数组，不要解释。每项格式：{\"index\":0,\"isBill\":true,\"time\":\"2026-12-20 10:46\",\"account\":\"1234\",\"type\":\"支出\",\"amount\":\"18.20\",\"balance\":\"1234.56\",\"detail\":\"商户或摘要\",\"category\":\"餐饮\"}。time 必须为 YYYY-MM-DD HH:mm：原文无年份用接收时间的年份，原文无时分用接收时间的时分。type 只能是 支出/收入/退款。category 只能是 餐饮/交通/购物/娱乐/学习/医疗/居住/收入/其他/未分类。amount/balance 为纯数字字符串（不带¥和千分位），balance 不明填 null，account 不明填空字符串。非账单 isBill=false，其余字段可省略。\n原文列表（每条附接收时间）：\n"+batchItems.map((it,i)=>i+". [接收时间 "+stamp(it.receivedAt||now)+"] "+it.raw).join("\n");
 const req=new Request(cfg.url+"/chat/completions");
 req.method="POST";req.timeoutInterval=60;
 req.headers={"Content-Type":"application/json",...(cfg.key?{Authorization:"Bearer "+cfg.key}:{})};
 req.body=JSON.stringify({model:cfg.model,temperature:0,stream:false,messages:[{role:"user",content:prompt}]});
 let text;try{text=await req.loadString();}catch(e){throw Error("AI 请求失败，请检查网络");}
 if(!req.response||req.response.statusCode!==200)throw Error("AI 接口返回 "+((req.response&&req.response.statusCode)||"异常"));
 let content;try{content=JSON.parse(text).choices[0].message.content;}catch(e){throw Error("AI 响应格式异常");}
 const jsonText=String(content).replace(/^```(?:json)?\s*/,"").replace(/\s*```$/,"");
 let arr;try{arr=JSON.parse(jsonText);}catch(e){throw Error("AI 未返回有效 JSON");}
 if(!Array.isArray(arr))throw Error("AI 未返回数组");
 let parsed=0,nonBill=0,failed=0;
 for(const item of arr){
  const target=batchItems[item&&item.index];if(!target)continue;
  if(item.isBill!==true){target.status="done";target.error="非账单，已丢弃";target.preview=null;nonBill++;continue;}
  try{target.preview=normalizeAI(item,target.raw,now,target.receivedAt);target.status="preview";target.error="";parsed++;}
  catch(e){target.status="failed";target.error="AI 结果校验失败："+e.message;failed++;}
 }
 for(const it of batchItems)if(it.status==="pending"){it.status="failed";it.error="AI 未返回该条结果";failed++;}
 saveQueue(ctx,q);
 return{status:"parsed",parsed,nonBill,failed,pending:q.items.filter(i=>i.status!=="done").length};
}
function confirmPreview(ctx,id){
 const q=loadQueue(ctx);let rows=[],targets=[];
 for(const it of q.items)if(it.status==="preview"&&it.preview&&(!id||it.id===id)){rows.push(it.preview);targets.push(it);}
 if(!rows.length)throw Error("没有可入账的预览");
 const r=importRows(ctx,rows);
 for(const it of targets){it.status="done";it.error="";it.preview=null;}
 saveQueue(ctx,q);
 return{...r,confirmed:targets.length};
}
function rejectPreview(ctx,id){
 const q=loadQueue(ctx);const it=q.items.find(i=>i.id===id);
 if(!it)throw Error("队列项不存在");
 it.status="done";it.error="已拒绝";it.preview=null;saveQueue(ctx,q);
 return{status:"rejected",id};
}
function importRows(ctx,rows){
 return storage(ctx).update(l=>{
  const keys=new Set(l.transactions.filter(t=>t.raw).map(t=>String(t.account||"")+"\u0000"+String(t.raw).trim())),ids=new Set(l.transactions.map(t=>t.id));
  let imported=0,duplicates=0,id=null;
  for(const t of rows){const key=t.account+"\u0000"+t.raw.trim();if(keys.has(key)){duplicates++;continue;}
   const stem="b"+Date.parse(t.time)+"-"+t.account+"-"+t.amountCents;id=stem;let n=1;while(ids.has(id))id=stem+"-"+n++;
   l.transactions.push({id,...t});keys.add(key);ids.add(id);imported++;
  }
  return{changed:imported>0,value:{status:imported?"imported":"duplicate",imported,duplicates,id}};
 });
}
function batch(input){if(typeof input==="string")input=JSON.parse(input);const a=Array.isArray(input)?input:input&&input.records;if(!Array.isArray(a)||!a.length||a.length>1000)throw Error("批量记录须为 1–1000 条");return a.map((t,i)=>{try{return normalizeBank(t);}catch(e){throw Error("第 "+(i+1)+" 条："+e.message);}});}
function validUI(u,now=new Date()){
 const current=monthKey(day(now)),mode=u&&["week","month","all"].includes(u.mode)?u.mode:"week";
 const month=u&&typeof u.month==="string"&&/^(19\d{2}|20\d{2}|21\d{2})-(0[1-9]|1[0-2])$/.test(u.month)&&u.month<=current?u.month:current;
 return{mode,month,page:u&&Number.isSafeInteger(u.page)&&u.page>=1&&u.page<=10000?u.page:1};
}
function getUI(ctx){const fm=FileManager.local(),p=fm.joinPath(ctx.dataDir,"ui-v2.json");try{return validUI(fm.fileExists(p)?JSON.parse(fm.readString(p)):null);}catch(e){return validUI(null);}}
function saveUI(ctx,u){const fm=FileManager.local();fm.writeString(fm.joinPath(ctx.dataDir,"ui-v2.json"),JSON.stringify(u));}
function bank(t){return t.source!=="manual"&&/^\d{4}$/.test(String(t.account||""));}
function calculate(ledger,ui,now=new Date()){
 const today=day(now),current=monthKey(today),u=validUI(ui,now);
 const sorted=ledger.transactions.map((t,i)=>({t,i,ms:Date.parse(t.time)})).filter(x=>x.ms<=now.getTime()).sort((a,b)=>a.ms-b.ms||a.i-b.i).map(x=>x.t);
 const banks=sorted.filter(bank),snapshots=banks.filter(t=>t.balanceCents!=null),latest=snapshots[snapshots.length-1]||null,account=latest?String(latest.account):banks.length?String(banks[banks.length-1].account):null;
 const accountCount=new Set(banks.map(t=>String(t.account))).size,byDay=new Map(),byMonth=new Map();
 // Income/refunds never touch spending stats: only expense records create spent points,
 // so adding income cannot change daily/monthly spent, averages, or todaySpent.
 for(const t of banks){if(t.type!=="expense")continue;const d=day(t.time),m=monthKey(d);byDay.set(d,add(byDay.get(d)||0,t.amountCents));byMonth.set(m,add(byMonth.get(m)||0,t.amountCents));}
 let start=today-6,end=today,monthly=false;
 if(u.mode==="month"){start=monthStart(u.month);end=Math.min(today,monthStart(shiftMonth(u.month,1))-1);}
 if(u.mode==="all"){start=monthStart(monthKey(sorted.length?day(sorted[0].time):today));monthly=true;}
 const points=[],balancePoints=snapshots.filter(t=>String(t.account)===account);let bi=0,last=null;
 function avg(k){let total=0,count=0;if(monthly){if(k===current)return null;for(let i=0;i<3;i++){const x=shiftMonth(k,-i);if(byMonth.has(x)){total=add(total,byMonth.get(x));count++;}}}else{if(k===today)return null;for(let i=0;i<7;i++)if(byDay.has(k-i)){total=add(total,byDay.get(k-i));count++;}}return count>=2?Math.round(total/count):null;}
 for(let d=start;d<=end;){const m=monthKey(d),stop=monthly?Math.min(end,monthStart(shiftMonth(m,1))-1):d;
  while(bi<balancePoints.length&&day(balancePoints[bi].time)<=stop)last=balancePoints[bi++];
  const key=monthly?m:d,map=monthly?byMonth:byDay;
  points.push({label:monthly?m:dateKey(d),balance:last?last.balanceCents:null,balanceTime:last?last.time:null,spent:map.has(key)?map.get(key):null,avg:avg(key),partial:stop===today});d=stop+1;
 }
 const txs=sorted.filter(t=>day(t.time)>=start&&day(t.time)<=end).reverse(),rangeBank=txs.filter(bank),lastPoint=points[points.length-1];
 return{u,points,txs,latest,account,accountCount,rangeSpent:rangeBank.some(t=>t.type==="expense")?rangeBank.reduce((s,t)=>add(s,t.type==="expense"?t.amountCents:0),0):null,todaySpent:byDay.has(today)?byDay.get(today):null,rangeBalance:lastPoint?lastPoint.balance:null,rangeBalanceTime:lastPoint?lastPoint.balanceTime:null,start,end,today,monthly,legacyCount:txs.filter(t=>!bank(t)).length};
}
function totals(ctx){const l=storage(ctx).load(),s=calculate(l.ledger,{mode:"week"});return{balance:s.latest?s.latest.balanceCents:null,spent:s.todaySpent,lastTime:s.latest?s.latest.time:null,account:s.account,accountCount:s.accountCount,warning:l.warning||null};}
function geometry(points,key){
 const keys=key==="balance"?["balance"]:["spent","avg"],values=[];for(const p of points)for(const k of keys)if(p[k]!=null)values.push(p[k]);
 let lo=key==="spent"?0:values.length?Math.min(...values):0,hi=values.length?Math.max(...values):0;
 if(hi===lo){const pad=Math.max(100,Math.abs(hi)*.05);hi+=pad;if(key==="balance")lo-=pad;}
 const x=i=>points.length===1?160:8+i*304/Math.max(1,points.length-1),y=v=>124-(v-lo)*112/(hi-lo);
 return{series:keys.map(k=>points.map((p,i)=>p[k]==null?null:{x:x(i),y:y(p[k]),partial:p.partial})),x};
}
function curve(a,b){const dx=(b.x-a.x)/3;return "C"+(a.x+dx).toFixed(2)+" "+a.y.toFixed(2)+" "+(b.x-dx).toFixed(2)+" "+b.y.toFixed(2)+" "+b.x.toFixed(2)+" "+b.y.toFixed(2);}
function chart(points,key,monthly){
 const g=geometry(points,key),primary=key==="balance"?"var(--blue)":"var(--mint)";let paths="";
 for(let j=g.series.length-1;j>=0;j--){const series=g.series[j],color=j?"var(--muted)":primary;series.forEach((p,i)=>{if(!p)return;const prev=series[i-1],next=series[i+1];
  if(prev)paths+='<path d="M'+prev.x+' '+prev.y+' '+curve(prev,p)+'" stroke="'+color+'" stroke-width="'+(j?1.35:2.2)+'"'+(j||p.partial?' stroke-dasharray="4 4"':'')+' fill="none" stroke-linecap="round"/>';
  if(!j&&(p.partial||(!prev&&!next)))paths+='<circle cx="'+p.x+'" cy="'+p.y+'" r="3" fill="'+(p.partial?"var(--paper)":color)+'" stroke="'+color+'" stroke-width="1.6"/>';
 });}
 const ticks=[0,Math.floor((points.length-1)/2),points.length-1].filter((v,i,a)=>v>=0&&a.indexOf(v)===i);
 const labels=ticks.map((i,j)=>'<text x="'+g.x(i)+'" y="141" text-anchor="'+(ticks.length===1?"middle":j===0?"start":j===ticks.length-1?"end":"middle")+'" fill="var(--muted)" font-size="10">'+esc(monthly?points[i].label:points[i].partial?"今天":points[i].label.slice(5))+'</text>').join("");
 const info=points.map((p,i)=>({label:p.label,value:fmt(p[key]),avg:fmt(p.avg),time:p.balanceTime?stamp(p.balanceTime):"",partial:p.partial,x:g.x(i),y:g.series[0][i]?g.series[0][i].y:null}));
 const grid=[12,49,86,124].map(y=>'<line x1="8" x2="312" y1="'+y+'" y2="'+y+'" stroke="var(--line)" stroke-dasharray="2 4"/>').join("");
 return '<div class="fx-graph" data-no-edge-back data-kind="'+key+'" data-points="'+esc(JSON.stringify(info))+'" tabindex="0" role="group" aria-label="曲线，滑动查看数据"><svg viewBox="0 0 320 146" aria-hidden="true">'+grid+paths+labels+(!g.series[0].some(Boolean)?'<text x="160" y="76" text-anchor="middle" fill="var(--muted)" font-size="12">暂无记录</text>':"")+'<g class="fx-cursor" visibility="hidden"><line x1="0" x2="0" y1="9" y2="124" stroke="var(--muted)" stroke-dasharray="3 3"/><circle r="4" fill="var(--paper)" stroke="'+primary+'" stroke-width="2"/></g></svg></div>';
}
function graphClient(){
 const root=document.currentScript.previousElementSibling;if(!root)return;
 root.querySelectorAll(".fx-graph").forEach(el=>{
  const data=JSON.parse(el.dataset.points),section=el.closest(".fx-section"),value=section.querySelector(".fx-value"),sub=section.querySelector(".fx-sub"),cursor=el.querySelector(".fx-cursor"),line=cursor.querySelector("line"),dot=cursor.querySelector("circle");
  const original=[value.textContent,sub.textContent];let active=null,index=-1,sx=0,sy=0;
  function reset(){active=null;index=-1;value.textContent=original[0];sub.textContent=original[1];cursor.setAttribute("visibility","hidden");}
  function select(i){if(!data.length)return;index=Math.max(0,Math.min(data.length-1,i));const p=data[index];value.textContent=p.value;sub.textContent=p.label+(p.partial?" · 未结束":"")+(el.dataset.kind==="balance"?(p.time?" · 报告 "+p.time:" · 无余额报告"):" · 均线 "+p.avg);cursor.setAttribute("visibility","visible");line.setAttribute("x1",p.x);line.setAttribute("x2",p.x);dot.setAttribute("visibility",p.y===null?"hidden":"visible");if(p.y!==null){dot.setAttribute("cx",p.x);dot.setAttribute("cy",p.y);}}
  function at(e){const r=el.querySelector("svg").getBoundingClientRect();if(r.width)select(Math.round(((e.clientX-r.left)*320/r.width-8)/304*(data.length-1)));}
  el.addEventListener("pointerdown",e=>{if(active!==null||e.button!==0)return;active=e.pointerId;sx=e.clientX;sy=e.clientY;at(e);try{el.setPointerCapture(e.pointerId);}catch(_){}});
  el.addEventListener("pointermove",e=>{if(e.pointerId!==active)return;if(Math.abs(e.clientY-sy)>12&&Math.abs(e.clientY-sy)>Math.abs(e.clientX-sx)){reset();return;}at(e);});
  ["pointerup","pointercancel","lostpointercapture","blur"].forEach(k=>el.addEventListener(k,reset));
  el.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();select(index<0?data.length-1:index+(e.key==="ArrowRight"?1:-1));}else if(e.key==="Escape")reset();});
 });
}
function btn(action,label,on=false,disabled=false){return '<button type="button" data-app-action="'+esc(action)+'"'+(on?' class="on" aria-pressed="true"':"")+(disabled?' disabled':'')+'>'+esc(label)+'</button>';}
function txList(txs,limit){
 if(!txs.length)return '<p class="fx-empty">此时间范围暂无流水</p>';let last="";
 return txs.slice(0,limit).map(t=>{const k=dateKey(day(t.time)),head=k!==last?'<div class="fx-date">'+esc(k)+'</div>':"";last=k;const kind=t.typeRaw||(t.type==="income"?"收入":"支出");return head+'<div class="fx-row"><div><b>'+esc(t.detail||kind)+'</b><small>'+esc(stamp(t.time).slice(11)+" · "+kind+(t.account?" · 尾号 "+t.account:"")+(bank(t)?"":" · 旧记录，不计入银行统计"))+'</small></div><div class="fx-amount">'+(t.type==="income"?"+":"−")+fmt(t.amountCents)+(t.balanceCents!=null?'<small>余额 '+fmt(t.balanceCents)+'</small>':"")+'</div></div>';}).join("");
}
const CSS='<style>.fx{--blue:#4576C5;--mint:#258C78;--ink:#17202C;--muted:#657181;--paper:#FAFAFC;--line:#DCE2EA;--soft:#E9EDF3;color:var(--ink);font:15px -apple-system,"PingFang SC",sans-serif;max-width:720px;margin:auto;min-width:0}@media(prefers-color-scheme:dark){.fx{--blue:#82AFFF;--mint:#65D6BF;--ink:#E9EFF6;--muted:#A0AABA;--paper:#17191E;--line:#343D49;--soft:#262C35}}.fx *{box-sizing:border-box}.fx button{font:inherit;color:var(--ink);background:none;border:0;min-height:44px;padding:8px 10px}.fx button:disabled{opacity:.35}.fx .fx-filter{display:flex;gap:3px;background:var(--soft);border-radius:13px;padding:3px}.fx-filter button{flex:1;border-radius:10px;font-weight:550}.fx-filter .on{background:var(--paper);box-shadow:0 1px 3px #00000012}.fx-meta,.fx-date,.fx small,.fx-sub{font-size:12px;color:var(--muted);line-height:1.5}.fx-meta,.fx-month{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px}.fx-month button{font-size:23px;min-width:44px}.fx-section{padding:17px 0;border-bottom:1px solid var(--line)}.fx-section h2,.fx-list h2{font-size:16px;margin:0 0 7px;font-weight:600;color:var(--ink)}.fx-value{font-size:clamp(29px,8vw,40px);line-height:1.2;font-weight:650;letter-spacing:-.8px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.fx-balance .fx-value{color:var(--blue)}.fx-spent .fx-value{color:var(--mint)}.fx-sub{min-height:18px;margin:4px 0 6px}.fx-graph{width:100%;touch-action:pan-y;user-select:none;-webkit-user-select:none;outline-offset:2px}.fx-graph svg{display:block;width:100%;height:auto}.fx-legend{display:flex;gap:12px;flex-wrap:wrap;font-size:11px;color:var(--muted)}.fx-legend i{display:inline-block;width:17px;border-top:2px solid var(--mint);vertical-align:middle;margin-right:5px}.fx-legend .avg{border-top:1.5px dashed var(--muted)}.fx-list{padding:21px 0 12px}.fx-listhead{display:flex;align-items:center;justify-content:space-between;gap:8px}.fx-date{padding:13px 0 4px;font-weight:600}.fx-row{display:flex;justify-content:space-between;gap:14px;align-items:flex-start;padding:12px 0;border-bottom:1px solid var(--line)}.fx-row>div:first-child{min-width:0;flex:1}.fx-row b{font-size:14px;font-weight:550;overflow-wrap:anywhere;white-space:pre-wrap}.fx-row small{display:block;margin-top:4px;overflow-wrap:anywhere}.fx-amount{text-align:right;font-weight:600;max-width:48%;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.fx-empty,.fx-warning{padding:14px;border-radius:12px;background:var(--soft);color:var(--muted);font-size:13px;line-height:1.6}.fx-warning{margin:10px 0}.fx-more button{width:100%;margin-top:10px;border-radius:12px;background:var(--soft)}.fx-note{color:var(--muted);font-size:11px;line-height:1.65;margin:12px 0 20px}</style>';

function pendingHTML(ctx){
 let q;try{q=loadQueue(ctx);}catch(e){return "";}
 const active=q.items.filter(i=>i.status!=="done");
 if(!active.length)return "";
 const previews=active.filter(i=>i.status==="preview"&&i.preview);
 let h='<section class="fx-section fx-pending"><h2>待 AI 解析 · '+active.length+' 条</h2>';
 if(active.some(i=>i.status==="pending"||i.status==="failed"))h+=btn("ai-parse","AI 解析");
 if(previews.length>1)h+=btn("ai-confirm-all","全部入账");
 for(const it of active){
  if(it.status==="preview"&&it.preview){const r=it.preview;
   h+='<div class="fx-row"><div><b>'+esc(r.detail||r.typeRaw)+'</b><small>'+esc(stamp(r.time)+" · "+r.typeRaw+" · 尾号 "+r.account+" · "+(r.category||""))+'</small></div><div class="fx-amount">'+(r.type==="income"?"+":"−")+fmt(r.amountCents)+'</div></div>'
     +'<div>'+btn("ai-confirm-"+it.id,"入账")+btn("ai-reject-"+it.id,"拒绝")+'</div>';
  }else{
   h+='<div class="fx-row"><div><b>'+esc(it.raw.slice(0,60))+'</b><small>'+esc(stamp(it.receivedAt)+(it.error?" · "+it.error:" · 待解析"))+'</small></div></div>'
     +'<div>'+btn("ai-reject-"+it.id,"丢弃")+'</div>';
  }
 }
 return h+'</section>';
}
async function handleAIAction(ctx,action){
 if(action==="ai-parse")return aiParseQueue(ctx);
 if(action==="ai-confirm-all")return confirmPreview(ctx,null);
 if(action.startsWith("ai-confirm-"))return confirmPreview(ctx,action.slice(11));
 if(action.startsWith("ai-reject-"))return rejectPreview(ctx,action.slice(10));
 return null;
}
function render(ctx,u=getUI(ctx),now=new Date()){
 let loaded;try{loaded=storage(ctx).load();}catch(e){return CSS+'<div class="fx"><p class="fx-warning">账本暂不可读，未修改任何数据。请保留主文件与备份。</p>'+btn("refresh","重试")+'</div>';}
 const s=calculate(loaded.ledger,u,now),m=s.u.mode,period=m==="week"?"近7天":m==="month"?s.u.month:"全部",range=dateKey(s.start)+" — "+dateKey(s.end),when=s.rangeBalanceTime;
 return CSS+'<div class="fx"><div class="fx-filter">'+btn("week","近7天",m==="week")+btn("month","按月",m==="month")+btn("all","全部",m==="all")+'</div>'
 +(m==="month"?'<div class="fx-month">'+btn("prev","‹",false,s.u.month==="1900-01")+'<b>'+esc(s.u.month.replace("-","年")+"月")+'</b>'+btn("next","›",false,s.u.month===monthKey(s.today))+'</div>':"")
 +'<div class="fx-meta"><span>'+esc(range)+'</span>'+btn("refresh","刷新")+'</div>'+(loaded.warning?'<p class="fx-warning">'+esc(loaded.warning)+'</p>':"")
 +pendingHTML(ctx)
 +'<section class="fx-section fx-balance"><h2>'+(s.end===s.today?"剩余余额":"期末最近报告余额")+(s.account?" · 尾号 "+esc(s.account):"")+'</h2><div class="fx-value">'+fmt(s.rangeBalance)+'</div><div class="fx-sub">'+(when?"银行报告 "+esc(stamp(when)):"暂无银行余额记录")+'</div>'+chart(s.points,"balance",s.monthly)+'</section>'
 +'<section class="fx-section fx-spent"><h2>'+esc(m==="week"?"近7天支出":m==="month"?"选定月份支出":"累计支出")+'</h2><div class="fx-value">'+fmt(s.rangeSpent)+'</div><div class="fx-sub">今日已记录支出 '+fmt(s.todaySpent)+'</div>'+chart(s.points,"spent",s.monthly)+'<div class="fx-legend"><span><i></i>已记录支出</span><span><i class="avg"></i>'+(s.monthly?"近3月":"近7日")+'有记录均值</span><span>空心 / 虚线：未结束</span></div></section>'
 +'<section class="fx-list"><div class="fx-listhead"><h2>流水</h2><small>'+s.txs.length+' 笔 · '+esc(period)+'</small></div>'+txList(s.txs,s.u.page*30)+(s.txs.length>s.u.page*30?'<div class="fx-more">'+btn("more","加载更多")+'</div>':"")+'</section>'
 +'<p class="fx-note">北京时间 · 仅统计已导入银行支出，退款按收入方向保留，不抵扣支出。无记录日期不补零；余额沿用最近银行报告。'+(s.legacyCount?"旧手动及无尾号记录仍保留在流水，不计入银行统计。":"")+(s.accountCount>1?"余额对应最新报告的卡片，支出包含全部已记录卡片。":"")+'</p></div><script>('+graphClient.toString()+')();</script>';
}
function changeUI(u,action,now=new Date()){
 if(action==="show"||action==="refresh")return u;
 if(["week","month","all"].includes(action))return validUI({...u,mode:action,page:1},now);
 if(action==="more")return validUI({...u,page:Math.min(10000,u.page+1)},now);
 if((action==="prev"||action==="next")&&u.mode==="month"){const m=shiftMonth(u.month,action==="prev"?-1:1);if(m<"1900-01"||m>monthKey(day(now)))return u;return validUI({...u,month:m,page:1},now);}
 throw Error("未知 Flux 操作");
}
async function run(ctx){
 const web=new WebView();let closed=false,wake=null,queued=null,busy=false;
 web.shouldAllowRequest=req=>{const url=String(req.url||"");if(!url.startsWith("https://inal.invalid/flux/"))return true;const m=/^https:\/\/inal\.invalid\/flux\/([a-z0-9-]+)$/.exec(url);if(m&&!busy&&!closed){busy=true;if(wake){const deliver=wake;wake=null;deliver(m[1]);}else queued=m[1];}return false;};
 function page(){return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light dark"><style>body{background:#fafafc;margin:0;padding:max(108px,calc(env(safe-area-inset-top,0px) + 66px)) 20px 32px}@media(prefers-color-scheme:dark){body{background:#17191e;color:#e9eff6}}h1{font:650 30px -apple-system,sans-serif;margin:0 0 20px}</style><body><h1>Flux</h1>'+render(ctx)+'<script>document.addEventListener("click",function(e){var b=e.target.closest("button[data-app-action]");if(b&&!b.disabled)location.href="https://inal.invalid/flux/"+b.dataset.appAction;});</script></body></html>';}
 await web.loadHTML(page());const dismissed=web.present(true).then(()=>{closed=true;return null;});
 while(!closed){const action=await Promise.race([dismissed,queued?Promise.resolve(queued):new Promise(r=>wake=r)]);queued=null;if(!action||closed)return;if(action.startsWith("ai-")){try{await handleAIAction(ctx,action);}catch(e){}}else{const u=changeUI(getUI(ctx),action);if(action!=="refresh")saveUI(ctx,u);}await web.loadHTML(page());busy=false;}
}
run.inline=async function(ctx,action){
 if(action.startsWith("ai-")){let notice="";try{await handleAIAction(ctx,action);}catch(e){notice=e.message;}
  const html=render(ctx,getUI(ctx));return notice?html.replace('<div class="fx">','<div class="fx"><p class="fx-warning">'+esc(notice)+'</p>'):html;}
 const u=changeUI(getUI(ctx),action);if(action!=="show"&&action!=="refresh")saveUI(ctx,u);return render(ctx,u);};
run.action=async function(ctx,action,payload){
 if(action==="validate"){normalizeBank(payload);return{status:"valid",written:false};}
 if(action==="import")return importRows(ctx,[normalizeBank(payload)]);
 if(action==="validate-batch")return{status:"valid",count:batch(payload).length,written:false};
 if(action==="import-batch")return importRows(ctx,batch(payload));
 if(action==="import-raw")return importRaw(ctx,payload);
 if(action==="pending")return{pending:loadQueue(ctx).items.filter(i=>i.status!=="done").length};
 if(action==="read")return totals(ctx);
 if(action==="widget-check"){const result={};for(const family of ["small","medium"]){try{const r=await renderWidget(ctx,family);result[family]=r.warning||"ok";}catch(e){result[family]=String(e).slice(0,180);}}return result;}
 throw Error("未知 Flux Action");
};
function nativeChart(points,key,color,muted,width,height){
 const g=geometry(points,key);if(!g.series[0].some(Boolean))return null;
 const dc=new DrawContext();dc.size=new Size(width,height);dc.opaque=false;dc.respectScreenScale=true;
 const X=x=>2+(x-8)/304*(width-4),Y=y=>2+(y-12)/112*(height-4);
 for(let j=g.series.length-1;j>=0;j--)g.series[j].forEach((p,i)=>{if(!p)return;const prev=g.series[j][i-1],next=g.series[j][i+1],col=j?muted:color;dc.setStrokeColor(col);dc.setLineWidth(j?1:1.5);
  if(prev){for(let k=0;k<12;k++){if((j||p.partial)&&k%4>=2)continue;const a=k/12,b=(k+1)/12,s=t=>t*t*(3-2*t),path=new Path();path.move(new Point(X(prev.x+(p.x-prev.x)*a),Y(prev.y+(p.y-prev.y)*s(a))));path.addLine(new Point(X(prev.x+(p.x-prev.x)*b),Y(prev.y+(p.y-prev.y)*s(b))));dc.addPath(path);dc.strokePath();}}
  if(!j&&(p.partial||(!prev&&!next)))dc.strokeEllipse(new Rect(X(p.x)-2,Y(p.y)-2,4,4));
 });
 return dc.getImage();
}
// Month daily-expense bars (iCost-style medium widget). Same口径 as in-app month
// spending: bank expenses only, refunds stay income and do not offset.
function monthBars(ledger,now=new Date()){
 const today=day(now),mk=monthKey(today),start=monthStart(mk),days=monthStart(shiftMonth(mk,1))-start;
 const daily=new Array(days).fill(0);let total=0,max=0;
 for(const t of ledger.transactions){
  if(!bank(t)||t.type!=="expense"||Date.parse(t.time)>now.getTime())continue;
  const d=day(t.time)-start;if(d<0||d>=days)continue;
  daily[d]=add(daily[d],t.amountCents);total=add(total,t.amountCents);if(daily[d]>max)max=daily[d];
 }
 return{mk,days,daily,total,max,todayIndex:today-start};
}
function barsImage(mb,width,height){
 const dc=new DrawContext();dc.size=new Size(width,height);dc.opaque=false;dc.respectScreenScale=true;
 const gap=width/mb.days,bw=Math.max(3,gap*0.52),base=height-6,top=4;
 // dashed baseline
 dc.setStrokeColor(new Color("#9A9AA0",0.55));dc.setLineWidth(1);
 for(let x=0;x<width;x+=7){const path=new Path();path.move(new Point(x,base+3));path.addLine(new Point(Math.min(x+3.5,width),base+3));dc.addPath(path);dc.strokePath();}
 mb.daily.forEach((v,i)=>{
  const x=i*gap+(gap-bw)/2;
  const h=v>0&&mb.max>0?Math.max(6,(base-top)*v/mb.max):base-top;
  const y=base-h;
  dc.setFillColor(v>0?new Color(i===mb.todayIndex?"#E05244":"#F0766B"):new Color("#C9C9CE",0.38));
  const path=new Path();path.addRoundedRect(new Rect(x,y,bw,h),bw/2,bw/2);dc.addPath(path);dc.fillPath();
 });
 return dc.getImage();
}
// Dynamic colors are resolved by the system, rather than sampling the widget process appearance.
function widgetPalette(){
 const c=(a,b)=>Color.dynamic(new Color(a),new Color(b));
 return{paper:c("#F4F4F5","#1C1C1E"),ink:c("#151515","#F5F5F7"),muted:c("#737373","#A1A1AA"),chip:c("#F0F0F2","#2C2C2E")};
}
async function renderWidget(ctx,family){
 const l=storage(ctx).load(),s=calculate(l.ledger,{mode:"week"}),w=new ListWidget(),{paper,ink,muted}=widgetPalette();
 w.backgroundColor=paper;w.setPadding(15,15,14,15);let warning="";
 function text(stack,t,size,col,bold=false){const x=stack.addText(t);x.font=bold?Font.boldSystemFont(size):Font.systemFont(size);x.textColor=col;x.lineLimit=1;x.minimumScaleFactor=.48;return x;}
 const report=s.rangeBalanceTime?stamp(s.rangeBalanceTime):null;
 const caption=l.warning?"账本需检查":report?Number(report.slice(5,7))+"月"+Number(report.slice(8,10))+"日 "+report.slice(11):"等待银行账单";
 const wide=["medium","large","extraLarge"].includes(family);
 if(wide){
  // iCost-style: 账本 chip + year/month, 本月支出 big, daily bars for the whole month.
  const mb=monthBars(l.ledger),big=family!=="medium";
  w.setPadding(big?20:16,big?22:18,big?18:14,big?22:18);
  const header=w.addStack();header.layoutHorizontally();header.centerAlignContent();
  const chip=header.addStack();chip.backgroundColor=widgetPalette().chip;chip.cornerRadius=7;chip.setPadding(3,8,3,8);
  text(chip,"账本",12,muted);
  header.addSpacer();
  text(header,mb.mk.replace("-","/"),big?19:16,ink,true);
  w.addSpacer(big?14:10);
  text(w,"本月支出 "+fmt(mb.total),big?32:25,ink,true);
  w.addSpacer(big?16:11);
  try{
   const bw=big?320:296,bh=big?120:62;
   const im=w.addImage(barsImage(mb,bw,bh));im.imageSize=new Size(bw,bh);
  }catch(e){warning="柱状图兼容模式";text(w,"今日支出 "+fmt(s.todaySpent),14,ink,true);}
  if(l.warning){w.addSpacer(4);text(w,caption,10,muted);}
  return{widget:w,warning};
 }
 const header=w.addStack();header.layoutHorizontally();text(header,"Flux",14,muted,true);
 w.addSpacer(10);
 text(w,"账户余额",12,muted);w.addSpacer(3);
 text(w,fmt(s.rangeBalance),36,ink,true);w.addSpacer(3);
 if(s.account)text(w,"储蓄卡 · "+s.account,11,muted);
 w.addSpacer(9);
 const row=w.addStack();row.layoutHorizontally();text(row,"今日支出",11,muted);row.addSpacer();text(row,fmt(s.todaySpent),14,ink,true);
 w.addSpacer(5);text(w,caption,10,muted);
 return{widget:w,warning};
}
run.widget=async function(ctx,family){
 try{return(await renderWidget(ctx,family)).widget;}
 catch(e){
  const w=new ListWidget();
  try{const p=widgetPalette();w.backgroundColor=p.paper;const title=w.addText("Flux");title.textColor=p.muted;w.addSpacer(5);const s=totals(ctx);const balance=w.addText(fmt(s.balance));balance.textColor=p.ink;balance.font=Font.boldSystemFont(25);const spent=w.addText("今日支出 "+fmt(s.spent));spent.textColor=p.ink;const note=w.addText(s.warning?"账本需检查":"兼容模式");note.textColor=p.muted;}
  catch(_){w.addText("账本或组件暂不可用");}
  return w;
 }
};
run._test={loadQueue,saveQueue,enqueueRaw,importRaw,aiConfig,normalizeAI,aiParseQueue,confirmPreview,rejectPreview,pendingHTML};
module.exports=run;
