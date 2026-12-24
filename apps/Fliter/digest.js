// Local digest: summarise new notifications with the Intelligence AI config
// (same settings file + Keychain secret Flux uses), store the result under
// data/Fliter/digest/, and mirror action items into Apple Reminders.
// The digest watermark is independent from the incremental-export watermark.
function listenerAIConfig(ctx){
  const fm=FileManager.local();
  const parent=ctx.dataDir.replace(/\/[^/]+$/,'');
  let cfg=null;try{cfg=JSON.parse(fm.readString(fm.joinPath(parent,'intelligence/settings.json')));}catch(_){}
  if(!cfg||!cfg.url||!cfg.model)return null;
  let key='';
  try{if(typeof Keychain!=='undefined'&&Keychain.contains('inal.intelligence.provider.v1')){const sec=JSON.parse(Keychain.get('inal.intelligence.provider.v1'));if(sec.url===cfg.url)key=sec.key||'';}}catch(_){}
  return {url:String(cfg.url).replace(/\/+$/,''),model:cfg.model,key};
}
function listenerDigestPrompt(records,now){
  const lines=records.map((r,i)=>i+'. ['+r.receivedAt+'] ['+(r.payload.name||'未知应用')+'] '+String(r.payload.raw).replace(/\s+/g,' ').slice(0,300));
  return '你是通知摘要器。现在时间 '+now.toISOString()+'。把下面通知整理成结构化摘要，只输出 JSON 对象，不要解释。格式：'
    +'{"todo":[{"title":"待办标题","detail":"补充说明","due":"2026-12-26T09:30:00+08:00 或 null"}],'
    +'"school":["学校与活动事项"],"money":["钱相关汇总"],"chat":[{"name":"发送者","count":条数}],"noise":噪音条数,"codes":验证码条数}。'
    +'规则：todo 只放需要本人处理的事项（作业截止、比赛、缴费、取件、回复等），标题按「几月几日周几 什么事情 在哪里」命名，当日随机事情不加日期前缀；'
    +'school 放学校通知与活动信息（已进 todo 的不重复）；money 汇总支付/扣款/退款，只报金额与对象；'
    +'chat 只报聊天发送者与条数，绝不写聊天内容；营销、点赞、关注、系统推广计入 noise；'
    +'验证码只计入 codes，绝不写出验证码原文。没有的类别给空数组或 0。\n通知列表：\n'+lines.join('\n');
}
function listenerScrubCodes(text){
  return String(text||'').replace(/(验证码|校验码|动态码)([^\d]{0,12})\d{4,8}/g,'$1$2（已隐藏）');
}
function listenerParseDigest(content){
  const jsonText=String(content||'').replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,'');
  let d;try{d=JSON.parse(jsonText);}catch(_){throw Error('AI 未返回有效 JSON');}
  if(!d||typeof d!=='object'||Array.isArray(d))throw Error('AI 摘要结构无效');
  const strList=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'&&x.trim()).map(x=>listenerScrubCodes(x.trim()).slice(0,200)):[];
  const todo=(Array.isArray(d.todo)?d.todo:[]).filter(t=>t&&typeof t.title==='string'&&t.title.trim()).slice(0,30).map(t=>({
    title:listenerScrubCodes(t.title.trim()).slice(0,120),
    detail:typeof t.detail==='string'?listenerScrubCodes(t.detail.trim()).slice(0,300):'',
    due:typeof t.due==='string'&&Number.isFinite(Date.parse(t.due))?new Date(t.due).toISOString():null
  }));
  const chat=(Array.isArray(d.chat)?d.chat:[]).filter(c=>c&&typeof c.name==='string'&&c.name.trim()&&Number.isFinite(Number(c.count))).slice(0,30)
    .map(c=>({name:c.name.trim().slice(0,60),count:Math.max(0,Math.round(Number(c.count)))}));
  const num=v=>Number.isFinite(Number(v))?Math.max(0,Math.round(Number(v))):0;
  return {todo,school:strList(d.school),money:strList(d.money),chat,noise:num(d.noise),codes:num(d.codes)};
}
async function listenerFetchDigest(ctx,records,now){
  const cfg=listenerAIConfig(ctx);
  if(!cfg)throw Error('未配置 AI：请先在 Intelligence 设置服务地址、模型和密钥');
  const req=new Request(cfg.url+'/chat/completions');
  req.method='POST';req.timeoutInterval=90;
  req.headers={'Content-Type':'application/json',...(cfg.key?{Authorization:'Bearer '+cfg.key}:{})};
  req.body=JSON.stringify({model:cfg.model,temperature:0,stream:false,messages:[{role:'user',content:listenerDigestPrompt(records,now)}]});
  let text;try{text=await req.loadString();}catch(_){throw Error('AI 请求失败，请检查网络');}
  if(!req.response||req.response.statusCode!==200)throw Error('AI 接口返回 '+((req.response&&req.response.statusCode)||'异常'));
  let content;try{content=JSON.parse(text).choices[0].message.content;}catch(_){throw Error('AI 响应格式异常');}
  return listenerParseDigest(content);
}
// Mirror todo items into the Apple Reminders 「提醒」list. Same-title
// incomplete reminders are skipped, so re-running never duplicates.
async function listenerSyncReminders(todo,api){
  const R=api||(typeof Reminder!=='undefined'?Reminder:null);
  const RL=api&&api.list?api.list:(typeof ReminderList!=='undefined'?ReminderList:null);
  if(!R||!RL)return {created:0,skipped:todo.length,unavailable:true};
  const list=await RL.findOrCreate('提醒');
  let existing=[];try{existing=await R.allIncomplete(list);}catch(_){try{existing=await R.allIncomplete();}catch(_){}}
  const titles=new Set((existing||[]).map(r=>String(r.title||'').trim()));
  let created=0,skipped=0;
  for(const item of todo){
    if(titles.has(item.title)){skipped++;continue;}
    const r=new R();r.title=item.title;r.calendar=list;
    if(item.detail)r.notes=item.detail;
    if(item.due)r.dueDate=new Date(item.due);
    await r.save();titles.add(item.title);created++;
  }
  return {created,skipped};
}
// Shortcut-driven path (1.0.6): Shortcuts exports pending records, calls the
// AI API itself, creates Reminders natively, then imports the summary back.
// Export never advances the watermark; import does, idempotently.
function listenerExportDigest(ctx,{storage=listenerStorage(ctx)}={}){
  const {since,records,remaining}=storage.pendingDigest();
  return {ok:true,count:records.length,since,until:records.length?records[records.length-1].receivedAt:since,remaining,
    records:records.map(r=>({name:r.payload.name||'未知应用',raw:String(r.payload.raw).replace(/\s+/g,' ').slice(0,300),timestamp:r.receivedAt}))};
}
function listenerValidateDigest(d){
  if(!d||typeof d!=='object'||Array.isArray(d))throw Error('digest 必须是 JSON 对象');
  for(const k of ['todo','school','money','chat'])if(d[k]!==undefined&&!Array.isArray(d[k]))throw Error('digest.'+k+' 必须是数组');
  for(const k of ['noise','codes'])if(d[k]!==undefined&&!Number.isFinite(Number(d[k])))throw Error('digest.'+k+' 必须是数字');
  if(d.todo)for(const t of d.todo)if(!t||typeof t.title!=='string'||!t.title.trim())throw Error('digest.todo 每项需要非空 title');
  // Reuse the parser for normalisation + verification-code scrubbing.
  return listenerParseDigest(JSON.stringify(d));
}
function listenerImportDigest(ctx,input,{storage=listenerStorage(ctx),now=new Date()}={}){
  const until=input.until||(input.digest&&input.digest.until);
  const summary=listenerValidateDigest(input.digest);
  const digest={app:'Listener',schema:1,generatedAt:now.toISOString(),...summary};
  return storage.importDigest(digest,until);
}
// Legacy in-app path: kept as a receiver-only fallback ({action:'digest'}).
// The Sources page no longer calls it (page bridge + long AI wait hung).
async function listenerDigest(ctx,{storage=listenerStorage(ctx),fetchDigest=null,reminderApi=null,now=new Date()}={}){
  const {since,records,remaining}=storage.pendingDigest();
  if(!records.length)return {ok:true,count:0,todo:0,created:0,skipped:0,since,remaining:0,digest:storage.latestDigest()};
  const summary=fetchDigest?await fetchDigest(records,now):await listenerFetchDigest(ctx,records,now);
  const digest={app:'Listener',schema:1,generatedAt:now.toISOString(),since,until:records[records.length-1].receivedAt,count:records.length,remaining,...summary};
  storage.saveDigest(digest,records);
  let sync={created:0,skipped:0};
  try{sync=await listenerSyncReminders(digest.todo,reminderApi);}catch(e){sync={created:0,skipped:digest.todo.length,error:String(e.message||e)};}
  return {ok:true,count:records.length,todo:digest.todo.length,created:sync.created,skipped:sync.skipped,remaining,digest};
}
// Large home-screen widget: latest digest todo items, counts, update time.
// Dynamic colors follow the system appearance (same approach as Flux).
function listenerWidgetPalette(deps={}){
  const C=deps.Color||Color;
  const c=(a,b)=>C.dynamic(new C(a),new C(b));
  return {paper:c('#F7F8F4','#1C1C1E'),ink:c('#151515','#F5F5F7'),muted:c('#737373','#A1A1AA'),accent:c('#397C68','#7FB8A4')};
}
function listenerRenderWidget(ctx,family='large',deps={}){
  const LW=deps.ListWidget||ListWidget,F=deps.Font||Font;
  const storage=deps.storage||listenerStorage(ctx);
  const digest=storage.latestDigest();
  const {paper,ink,muted,accent}=listenerWidgetPalette(deps);
  const w=new LW();w.backgroundColor=paper;w.setPadding(16,18,14,18);
  const text=(stack,t,size,col,bold=false)=>{const x=stack.addText(t);x.font=bold?F.boldSystemFont(size):F.systemFont(size);x.textColor=col;x.lineLimit=1;x.minimumScaleFactor=.6;return x;};
  const head=w.addStack();head.layoutHorizontally();head.centerAlignContent();
  text(head,'通知摘要',13,muted,true);head.addSpacer();
  if(digest)text(head,digest.todo.length+' 项待办',13,accent,true);
  w.addSpacer(10);
  if(!digest){
    text(w,'暂无摘要',20,ink,true);w.addSpacer(6);
    text(w,'等快捷指令定时生成摘要',12,muted);
  }else{
    const max=family==='large'||family==='extraLarge'?6:family==='medium'?3:2;
    if(!digest.todo.length)text(w,'没有要处理的事',16,ink,true);
    for(const item of digest.todo.slice(0,max)){text(w,'• '+item.title,14,ink);w.addSpacer(5);}
    if(digest.todo.length>max)text(w,'还有 '+(digest.todo.length-max)+' 项…',12,muted);
    w.addSpacer();
    const t=new Date(digest.generatedAt);
    const stamp=(t.getMonth()+1)+'月'+t.getDate()+'日 '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0');
    text(w,stamp+' 更新 · '+digest.count+' 条通知',11,muted);
  }
  w.refreshAfterDate=new Date(Date.now()+15*60*1000);
  return w;
}
