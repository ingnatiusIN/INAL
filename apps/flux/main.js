// INAL Flux 1.1 — personal finance: balance, daily flow chart, category analysis, ledger.
// Design references (information architecture only, no code copied):
//  - Actual Budget (actualbudget/actual, MIT): account balance first, budget-vs-actual bars.
//  - Firefly III (firefly-iii/firefly-iii, AGPL-3.0): category breakdown + transaction list.
//  - Maybe (maybe-finance/maybe, AGPL-3.0): net-worth hero number, clean daily chart.
// Data: data/flux/ledger.json {dataVersion, transactions:[{id,time,account,type,amountCents,balanceCents,detail,category,source}]}
// Amounts are integer cents. type: "expense" | "income". Import via 招行导入 script or manual entry.
const CATEGORIES = ["餐饮","交通","购物","娱乐","学习","生活","医疗","收入","其他"];
function esc(v){return String(v==null?"":v).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function fmt(cents){const s=cents<0?"-":"";const a=Math.abs(cents);return s+"¥"+Math.floor(a/100).toLocaleString("en-US")+"."+String(a%100).padStart(2,"0");}
function fmtShort(cents){const v=cents/100,a=Math.abs(v);return (v<0?"-":"")+"¥"+(a>=1000?(a/1000).toFixed(1)+"k":Math.round(a));}
function dayKey(t){const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function loadLedger(ctx){
  const fm=FileManager.local(),path=fm.joinPath(ctx.dataDir,"ledger.json");
  if(!fm.fileExists(path)){if(fm.fileExists(path+".bak"))return validImportLedger(JSON.parse(fm.readString(path+".bak")));if(fm.fileExists(path+".tmp"))throw Error("账本需恢复");return{dataVersion:1,transactions:[]};}
  try{const d=JSON.parse(fm.readString(path));if(!Array.isArray(d.transactions))throw 0;return d;}
  catch(e){const bak=path+".bak";if(fm.fileExists(bak))return JSON.parse(fm.readString(bak));throw Error("账本数据损坏，已保留原文件");}
}
function saveLedger(ctx,ledger){
  const fm=FileManager.local(),path=fm.joinPath(ctx.dataDir,"ledger.json"),tmp=path+".tmp",bak=path+".bak";
  fm.writeString(tmp,JSON.stringify(ledger,null,2));JSON.parse(fm.readString(tmp));
  if(fm.fileExists(path)){if(fm.fileExists(bak))fm.remove(bak);fm.copy(path,bak);fm.remove(path);}
  fm.move(tmp,path);
}
function loadUI(ctx){const fm=FileManager.local(),p=fm.joinPath(ctx.dataDir,"ui.json");
  try{return fm.fileExists(p)?JSON.parse(fm.readString(p)):{tab:"overview",range:30};}catch(e){return{tab:"overview",range:30};}}
function saveUI(ctx,ui){FileManager.local().writeString(FileManager.local().joinPath(ctx.dataDir,"ui.json"),JSON.stringify(ui));}
function categorize(detail,type){
  if(type==="income")return"收入";
  const rules=[["餐饮",/餐|饭|食|咖啡|奶茶|外卖|食堂|美团|饿了么/],["交通",/地铁|公交|打车|滴滴|高铁|火车|机票|加油/],
  ["购物",/淘宝|京东|拼多多|超市|商场|闲鱼/],["娱乐",/电影|游戏|音乐|视频|会员|演出/],
  ["学习",/书|课|培训|考试|文具/],["医疗",/药|医院|诊所/],["生活",/话费|水电|房租|物业|理发/]];
  for(const[c,re]of rules)if(re.test(detail||""))return c;
  return"其他";
}
function stats(ledger,rangeDays){
  const now=new Date(),start=new Date(now.getFullYear(),now.getMonth(),now.getDate()-rangeDays+1);
  const monthStart=new Date(now.getFullYear(),now.getMonth(),1);
  let balance=null,balanceTime=0,monthIn=0,monthOut=0,rangeOut=0,rangeIn=0,todayOut=0,maxTx=null;
  const todayStart=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const daily=new Map(),cats=new Map();
  for(let i=0;i<rangeDays;i++){const d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i);daily.set(dayKey(d),0);}
  const txs=[...ledger.transactions].sort((a,b)=>new Date(b.time)-new Date(a.time));
  for(const t of txs){
    const when=new Date(t.time);
    if(isNaN(when)||when>now)continue;
    if(t.balanceCents!=null&&when.getTime()>=balanceTime){balance=t.balanceCents;balanceTime=when.getTime();}
    if(when>=monthStart){if(t.type==="income")monthIn+=t.amountCents;else monthOut+=t.amountCents;}
    if(when>=todayStart&&t.type!=="income")todayOut+=t.amountCents;
    if(when>=start){
      if(t.type==="income")rangeIn+=t.amountCents;else{rangeOut+=t.amountCents;
        if(!maxTx||t.amountCents>maxTx.amountCents)maxTx=t;
        const k=dayKey(when);if(daily.has(k))daily.set(k,daily.get(k)+t.amountCents);
        const c=t.category||categorize(t.detail,t.type);cats.set(c,(cats.get(c)||0)+t.amountCents);}
    }
  }
  if(balance==null){balance=txs.reduce((s,t)=>s+(t.type==="income"?t.amountCents:-t.amountCents),0);}
  else{ // manual entries after the last bank balance must move the water level too
    for(const t of txs){const when=new Date(t.time);
      if(t.balanceCents==null&&when.getTime()>balanceTime)balance+=t.type==="income"?t.amountCents:-t.amountCents;}}
  return{balance,monthIn,monthOut,rangeIn,rangeOut,todayOut,maxTx,daily:[...daily.entries()],cats:[...cats.entries()].sort((a,b)=>b[1]-a[1]),txs};
}

function riverChart(daily,txs,rangeDays){
  const W=380,H=190,P=10,vals=daily.map(d=>d[1]),max=Math.max(...vals,100);
  const hasFlow=vals.some(v=>v>0);const x=i=>P+i*(W-2*P)/Math.max(daily.length-1,1),y=v=>hasFlow?52+(1-v/max)*86:150;
  // smooth river surface (catmull-rom -> bezier)
  let d="M"+x(0).toFixed(1)+","+y(vals[0]).toFixed(1);
  for(let i=0;i<vals.length-1;i++){
    const p0=vals[Math.max(i-1,0)],p1=vals[i],p2=vals[i+1],p3=vals[Math.min(i+2,vals.length-1)];
    const c1x=x(i)+(x(i+1)-x(i))/3,c1y=y(p1)+(y(p0)-y(p2))/6;
    const c2x=x(i+1)-(x(i+1)-x(i))/3,c2y=y(p2)+(y(p1)-y(p3))/6;
    d+=" C"+c1x.toFixed(1)+","+c1y.toFixed(1)+" "+c2x.toFixed(1)+","+c2y.toFixed(1)+" "+x(i+1).toFixed(1)+","+y(p2).toFixed(1);
  }
  const peak=vals.indexOf(max);
  const start=new Date();start.setDate(start.getDate()-rangeDays+1);start.setHours(0,0,0,0);
  let dots="";
  for(const t of txs){const when=new Date(t.time);if(when<start)continue;
    const di=Math.floor((when-start)/864e5);if(di<0||di>=daily.length)continue;
    if(t.type==="income")dots+='<circle cx="'+x(di).toFixed(1)+'" cy="'+(y(vals[di])-14).toFixed(1)+'" r="3" fill="#ffd166"><title>汇入 '+esc(fmt(t.amountCents))+'</title></circle>';
  }
  return '<svg class="fx-river" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="每日支出河面图">'
   +'<defs><linearGradient id="fxwater" x1="0" y1="0" x2="0" y2="1">'
   +'<stop offset="0" stop-color="#2ec4b6" stop-opacity=".85"/><stop offset="1" stop-color="#0b3b4f" stop-opacity=".95"/></linearGradient></defs>'
   +'<path d="'+d+' L'+x(vals.length-1)+','+H+' L'+x(0)+','+H+' Z" fill="url(#fxwater)"/>'
   +'<path class="fx-wave" d="'+d+'" fill="none" stroke="#bff3ec" stroke-width="2.2" stroke-linecap="round"/>'
   +dots
   +(hasFlow?'<circle cx="'+x(peak).toFixed(1)+'" cy="'+y(max).toFixed(1)+'" r="4" fill="#fff"/>'
   +'<text x="'+Math.min(Math.max(x(peak),40),W-40)+'" y="'+(y(max)-12)+'" text-anchor="middle" font-size="11.5" fill="#dff8f4">浪尖 '+esc(fmtShort(max))+'</text>'
   :'<text x="'+(W/2)+'" y="96" text-anchor="middle" font-size="12.5" fill="#9fd8d2">河面平静 · 暂无支出</text>')
   +'<text x="'+P+'" y="24" font-size="11" fill="#9fd8d2">'+esc(daily[0][0].slice(5))+' → '+esc(daily[daily.length-1][0].slice(5))+'</text>'
   +'<text x="'+(W-P)+'" y="24" text-anchor="end" font-size="11" fill="#ffd166">● 汇入</text></svg>';
}
function tributaries(cats,total){
  if(!cats.length)return '<p class="fx-empty">河道还很安静，这段时间没有支出。</p>';
  const max=cats[0][1];
  return cats.map(([c,v],i)=>{const pct=total?Math.round(v/total*100):0,w=Math.max(6,Math.round(v/max*100));
    return '<div class="fx-trib"><div class="fx-trib-head"><span>'+esc(c)+'</span><b>'+esc(fmt(v))+'</b><small>'+pct+'%</small></div>'
    +'<svg viewBox="0 0 100 14" preserveAspectRatio="none" class="fx-trib-svg"><path d="M0,7 C25,'+(1+i%4)+' 55,'+(12-i%4)+' 100,7 L100,14 L0,14 Z" fill="#2ec4b6" opacity="'+Math.max(0.38,0.95-i*0.11).toFixed(2)+'" transform="scale('+(w/100)+',1)"/></svg></div>';}).join("");
}
function txList(txs,limit){
  if(!txs.length)return '<div class="fx-empty-state"><div class="fx-empty-mark">∿</div><h3>河面平静</h3><p>招行短信会自动汇入，也可以手动记一笔。</p></div>';
  let lastDay="";
  return '<div class="fx-bank">'+txs.slice(0,limit).map(t=>{
    const d=new Date(t.time),sign=t.type==="income"?"+":"−",day=(d.getMonth()+1)+"月"+d.getDate()+"日";
    const head=day!==lastDay?'<div class="fx-day">'+esc(day)+'</div>':"";lastDay=day;
    return head+'<div class="fx-tx '+(t.type==="income"?"in":"out")+'"><span class="fx-dot"></span>'
      +'<div class="fx-tx-main"><b>'+esc(t.detail||t.category||"未命名")+'</b><small>'
      +esc((t.category||categorize(t.detail,t.type))+" · "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")+(t.account?" · 尾号"+t.account:"")+(t.source==="manual"?" · 手动":""))
      +'</small></div><div class="fx-tx-amt">'+sign+esc(fmt(t.amountCents))
      +(t.balanceCents!=null?'<small>水位 '+esc(fmt(t.balanceCents))+'</small>':"")+'</div></div>';}).join("")+'</div>';
}
const CSS='<style>'
+'.fx{--fx-ink:#12303a;--fx-muted:#6b7f86;--fx-paper:#f7f3ea;--fx-line:#ddd3bd;font-family:-apple-system,"PingFang SC",sans-serif;color:var(--fx-ink)}'
+'@media(prefers-color-scheme:dark){.fx{--fx-ink:#e8f1ef;--fx-muted:#93a8ad;--fx-paper:#10222b;--fx-line:#23404c}}'
+'.fx-scene{background:linear-gradient(180deg,#0b3b4f,#082a3a);border-radius:26px;padding:22px 20px 6px;color:#eafaf7;overflow:hidden;margin-bottom:6px}'
+'.fx-scene .kicker{font-size:11px;letter-spacing:3px;color:#9fd8d2}'
+'.fx-level{font-size:15px;color:#cfeeea;margin-top:10px}.fx-level b{display:block;font-size:42px;letter-spacing:-1.5px;color:#fff;line-height:1.15}'
+'.fx-flow{display:flex;gap:22px;margin:12px 0 4px;font-size:12.5px;color:#cfeeea}.fx-flow b{display:block;font-size:16px;color:#fff;margin-top:2px}'
+'.fx-flow .in b{color:#ffd166}'
+'.fx-river{width:100%;height:auto;display:block;margin-top:6px;border-radius:0 0 18px 18px}'
+'.fx-wave{stroke-dasharray:5 7;animation:fxdrift 14s linear infinite}'
+'@keyframes fxdrift{to{stroke-dashoffset:-240}}'
+'@media(prefers-reduced-motion:reduce){.fx-wave{animation:none}}'
+'.fx-nav{display:flex;gap:26px;padding:16px 4px 4px;border-bottom:1px solid var(--fx-line)}'
+'.fx-nav button{background:none;border:0;padding:6px 0 12px;font-size:16px;font-weight:600;color:var(--fx-muted);position:relative;min-height:44px}'
+'.fx-nav button.on{color:var(--fx-ink)}.fx-nav button.on:after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:3px;border-radius:3px;background:#2ec4b6}'
+'.fx-range{display:flex;gap:16px;margin-left:auto}.fx-range button{background:none;border:0;color:var(--fx-muted);font-size:13px;font-weight:600;padding:6px 2px;min-height:40px}'
+'.fx-range button.on{color:#0e7c72}.fx-range button.on:after{display:none}'
+'.fx-sec{padding:18px 4px 4px}.fx-sec h3{margin:0;font-size:17px}.fx-sec .sub{color:var(--fx-muted);font-size:12.5px;margin:4px 0 12px}'
+'.fx-trib{padding:9px 0}.fx-trib-head{display:flex;align-items:baseline;gap:10px;font-size:14px}.fx-trib-head b{margin-left:auto;font-size:14.5px}.fx-trib-head small{color:var(--fx-muted)}'
+'.fx-trib-svg{width:100%;height:14px;display:block;margin-top:5px}'
+'.fx-bank{position:relative;margin-left:7px;padding-left:22px;border-left:2px solid var(--fx-line)}'
+'.fx-day{font-size:12px;letter-spacing:2px;color:var(--fx-muted);margin:18px 0 4px -22px;padding-left:22px}'
+'.fx-tx{position:relative;display:flex;justify-content:space-between;gap:12px;padding:11px 0}'
+'.fx-dot{position:absolute;left:-28px;top:17px;width:10px;height:10px;border-radius:50%;background:var(--fx-paper);border:2.5px solid #2ec4b6}'
+'.fx-tx.in .fx-dot{border-color:#e9a13b;background:#ffd166}'
+'.fx-tx b{font-size:15px;font-weight:600}.fx-tx small{display:block;color:var(--fx-muted);font-size:12px;margin-top:3px}'
+'.fx-tx-amt{text-align:right;font-weight:700;font-size:15.5px;white-space:nowrap}.fx-tx.in .fx-tx-amt{color:#c47b12}'
+'@media(prefers-color-scheme:dark){.fx-tx.in .fx-tx-amt{color:#ffd166}}'
+'.fx-empty{color:var(--fx-muted);font-size:13.5px;line-height:1.7}'
+'.fx-empty-state{text-align:center;padding:48px 20px;color:var(--fx-muted)}.fx-empty-mark{font-size:46px;color:#2ec4b6}'
+'.fx-insight{font-size:15px;line-height:1.85;padding:6px 4px}.fx-insight b{color:#0e7c72}'
+'@media(prefers-color-scheme:dark){.fx-insight b{color:#2ec4b6}}'
+'.fx-add{display:block;width:100%;border:0;border-radius:100px;padding:16px;font-size:15.5px;font-weight:700;background:#0b3b4f;color:#eafaf7;min-height:52px;margin-top:20px}'
+'@media(prefers-color-scheme:dark){.fx-add{background:#2ec4b6;color:#06222e}}'
+'.fx-note{color:var(--fx-muted);font-size:12px;text-align:center;margin-top:12px;line-height:1.6}'
+'</style>';
function render(ctx){
  const ledger=loadLedger(ctx),ui=loadUI(ctx),s=stats(ledger,ui.range);
  const tabs=[["overview","河面"],["analysis","支流"],["list","河岸"]].map(([k,label])=>
    '<button class="'+(ui.tab===k?"on":"")+'" data-app-action="tab-'+k+'">'+label+'</button>').join("");
  const ranges=[[7,"7天"],[30,"30天"],[90,"90天"]].map(([d,label])=>
    '<button class="'+(ui.range===d?"on":"")+'" data-app-action="range-'+d+'">'+label+'</button>').join("");
  let body="";
  if(ui.tab==="overview"){
    body='<div class="fx-sec"><h3>最近汇入与分流</h3><div class="sub">今日流出 '+esc(fmt(s.todayOut))+' · 近 '+ui.range+' 天流出 '+esc(fmt(s.rangeOut))+'（日均 '+esc(fmt(Math.round(s.rangeOut/ui.range)))+'），汇入 '+esc(fmt(s.rangeIn))+'</div>'+txList(s.txs,6)+'</div>';
  }else if(ui.tab==="analysis"){
    const avg=s.rangeOut/ui.range,top=s.cats[0];
    body='<div class="fx-sec"><h3>支流分布</h3><div class="sub">哪条支流带走的水最多 · 近 '+ui.range+' 天</div>'+tributaries(s.cats,s.rangeOut)+'</div>'
      +'<p class="fx-insight">这条河平均每天流出 <b>'+esc(fmt(Math.round(avg)))+'</b>'
      +(top?'，最宽的支流是「'+esc(top[0])+'」，带走 <b>'+esc(fmt(top[1]))+'</b>':'')
      +(s.maxTx?'，最大一笔是「'+esc(s.maxTx.detail||s.maxTx.category||'未命名')+'」<b>'+esc(fmt(s.maxTx.amountCents))+'</b>':'')
      +'。本月汇入 '+esc(fmt(s.monthIn))+'、流出 '+esc(fmt(s.monthOut))+'，水位净变化 <b>'+esc(fmt(s.monthIn-s.monthOut))+'</b>。</p>';
  }else{
    body='<div class="fx-sec"><h3>河岸记录</h3><div class="sub">共 '+s.txs.length+' 笔，沿时间倒流而上</div>'+txList(s.txs,100)+'</div>';
  }
  return CSS+'<div class="fx">'
    +'<div class="fx-scene"><div class="kicker">FLUX · 钱河</div>'
    +'<div class="fx-level">当前水位（剩余金额）<b>'+esc(fmt(s.balance))+'</b></div>'
    +'<div class="fx-flow"><div class="in">本月汇入<b>+'+esc(fmt(s.monthIn))+'</b></div>'
    +'<div>本月流出<b>−'+esc(fmt(s.monthOut))+'</b></div>'
    +'<div>净变化<b>'+esc(fmt(s.monthIn-s.monthOut))+'</b></div></div>'
    +riverChart(s.daily,s.txs,ui.range)+'</div>'
    +'<div class="fx-nav">'+tabs+'<div class="fx-range">'+ranges+'</div></div>'+body
    +'<button class="fx-add" data-app-action="add-hint">记一笔流水</button>'
    +'<p class="fx-note">招行短信经快捷指令自动汇入 · 数据只存本机 data/flux/</p></div>';
}
async function manualAdd(ctx){
  const a=new Alert();a.title="Flux 手动记账";
  a.addTextField("金额，如 25.50");a.addTextField("说明，如 食堂午餐");
  a.addAction("支出");a.addAction("收入");a.addCancelAction("取消");
  const i=await a.presentAlert();if(i<0)return;
  const amount=parseFloat(String(a.textFieldValue(0)).replace(/[,¥￥\s]/g,""));
  if(!isFinite(amount)||amount<=0){const e=new Alert();e.title="金额无效";e.addAction("好");await e.presentAlert();return;}
  const type=i===1?"income":"expense",detail=a.textFieldValue(1)||"手动记录";
  const ledger=loadLedger(ctx);
  ledger.transactions.push({id:"m"+Date.now(),time:new Date().toISOString(),account:"",type,
    amountCents:Math.round(amount*100),balanceCents:null,detail,category:categorize(detail,type),source:"manual"});
  saveLedger(ctx,ledger);
}
async function run(ctx){
  while(true){
    const ledger=loadLedger(ctx),s=stats(ledger,30);
    const a=new Alert();a.title="Flux";
    a.message="余额 "+fmt(s.balance)+"\n本月收入 "+fmt(s.monthIn)+" · 支出 "+fmt(s.monthOut);
    a.addAction("手动记一笔");a.addCancelAction("退出");
    if(await a.presentAlert()!==0)return;
    await manualAdd(ctx);
  }
}
run.inline=async function(ctx,action){
  const ui=loadUI(ctx);
  if(action.startsWith("tab-")){ui.tab=action.slice(4);saveUI(ctx,ui);}
  else if(action.startsWith("range-")){ui.range=parseInt(action.slice(6),10)||30;saveUI(ctx,ui);}
  else if(action==="add-hint"){await manualAdd(ctx);}
  else if(action!=="show")throw Error("未知操作");
  return render(ctx);
};

// CMB import and native widget: no network, no UI, no classification.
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
    const d=new Date(s);if(!isNaN(d)&&d<=now.getTime()+300000)return d.toISOString();
    throw Error("交易时间无效");
  }
  const m=/^(?:(\d{4})[年/.-])?(\d{1,2})[月/.-](\d{1,2})日?[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);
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
  return {time:bankTime(input.time,now),account,type,typeRaw,amountCents:bankCents(input.amount),balanceCents:bankCents(input.balance,true),detail:String(input.detail||"").trim(),category:"未分类",source:"cmb-shortcut",raw};
}
function validImportLedger(ledger){
  if(!ledger||ledger.dataVersion!==1||!Array.isArray(ledger.transactions)||ledger.transactions.some(t=>!t||typeof t.id!=="string"||!Number.isSafeInteger(t.amountCents)||!["expense","income"].includes(t.type)))throw Error("账本格式异常，未写入");
  return ledger;
}
function importBank(ctx,input){
  const t=normalizeBank(input),fm=FileManager.local(),p=fm.joinPath(ctx.dataDir,"ledger.json");
  // Do not overwrite a damaged primary or recover by discarding newer transactions.
  if(!fm.fileExists(p)&&(fm.fileExists(p+".bak")||fm.fileExists(p+".tmp")))throw Error("账本需恢复，未写入");
  const old=fm.fileExists(p)?fm.readString(p):null;
  let ledger=validImportLedger(old===null?{dataVersion:1,transactions:[]}:JSON.parse(old));
  const duplicate=ledger.transactions.some(x=>x.raw&&String(x.raw).trim()===t.raw&&x.account===t.account);
  if(duplicate)return {status:"duplicate"};
  const stem="b"+new Date(t.time).getTime()+"-"+t.account+"-"+t.amountCents;
  let id=stem,n=1;const ids=new Set(ledger.transactions.map(x=>x.id));while(ids.has(id))id=stem+"-"+n++;
  ledger.transactions.push({id,...t});
  if((fm.fileExists(p)?fm.readString(p):null)!==old)throw Error("账本同时更新，请重试");
  saveLedger(ctx,ledger);
  return {status:"imported",id};
}
function widgetTotals(ctx,now=new Date()){
  const ledger=loadLedger(ctx),today=new Date(now.getTime()+28800000).toISOString().slice(0,10);
  let latest=null,spent=0;
  for(const t of ledger.transactions){
    const d=new Date(t.time);
    if(isNaN(d)||d>now)continue;
    if(t.type==="expense"&&Number.isSafeInteger(t.amountCents)&&new Date(d.getTime()+28800000).toISOString().slice(0,10)===today)spent+=t.amountCents;
    if(Number.isSafeInteger(t.balanceCents)&&(!latest||d>=new Date(latest.time)))latest=t;
  }
  return {balance:latest?latest.balanceCents:null,spent:ledger.transactions.length?spent:null,lastTime:latest?latest.time:null};
}
run.action=async function(ctx,action,payload){
  if(action==="validate"){normalizeBank(payload);return {status:"valid",written:false};}
  if(action==="import")return importBank(ctx,payload);
  if(action==="read")return widgetTotals(ctx);
  if(action==="widget-check"){
    const checks={};
    for(const family of ["small","medium"]){
      try{await renderFluxWidget(ctx,family);checks[family]="ok";}catch(e){checks[family]=String(e).slice(0,200);}
    }
    return checks;
  }
  throw Error("未知 Flux Action");
};
async function renderFluxWidget(ctx,family){
  const w=new ListWidget(),ink=Color.dynamic(new Color("#17202C"),new Color("#E9EFF6")),muted=Color.dynamic(new Color("#627080"),new Color("#A0AABA"));
  const blue=Color.dynamic(new Color("#4576C5"),new Color("#82AFFF")),mint=Color.dynamic(new Color("#258C78"),new Color("#65D6BF"));
  w.backgroundColor=Color.dynamic(new Color("#FAFAFC"),new Color("#17191E"));
  w.setPadding(14,14,14,14);
  const s=widgetTotals(ctx);
  function line(stack,label,value,color,size){
    const l=stack.addText(label);l.font=Font.systemFont(11);l.textColor=muted;
    const a=stack.addText(value===null?"—":fmt(value));a.font=Font.semiboldSystemFont(size);a.textColor=color;a.lineLimit=1;a.minimumScaleFactor=0.55;
  }
  const title=w.addText("Flux");title.font=Font.semiboldSystemFont(12);title.textColor=ink;
  w.addSpacer(8);
  if(family==="medium"||family==="large"||family==="extraLarge"){
    const row=w.addStack();row.layoutHorizontally();const a=row.addStack();a.layoutVertically();line(a,"剩余余额",s.balance,blue,26);row.addSpacer(12);const b=row.addStack();b.layoutVertically();line(b,"今日支出",s.spent,mint,26);
  }else{
    line(w,"剩余余额",s.balance,blue,24);w.addSpacer(7);line(w,"今日支出",s.spent,mint,19);
  }
  w.addSpacer(6);
  const footer=w.addText(s.lastTime?"余额截至 "+new Date(new Date(s.lastTime).getTime()+28800000).toISOString().slice(5,16).replace("T"," ")+" · 北京时间":"等待银行账单");
  footer.font=Font.systemFont(9);footer.textColor=muted;footer.lineLimit=1;footer.minimumScaleFactor=.6;
  return w;
}
run.widget=async function(ctx,family){
  try{return await renderFluxWidget(ctx,family);}
  catch(e){
    // Keep the basic data visible even when a native style API fails.
    const w=new ListWidget();
    w.addText("Flux");
    w.addSpacer(6);
    let totals;
    try{totals=widgetTotals(ctx);}catch(err){w.addText("账本暂不可读");return w;}
    w.addText("剩余余额");
    w.addText(totals.balance===null?"—":fmt(totals.balance)).font=Font.boldSystemFont(20);
    w.addSpacer(6);
    w.addText("今日支出");
    w.addText(totals.spent===null?"—":fmt(totals.spent)).font=Font.boldSystemFont(18);
    w.addText("兼容模式").font=Font.systemFont(9);
    // Diagnostic Action returns native exception; avoid exposing it on Home Screen.
    return w;
  }
};

module.exports=run;
