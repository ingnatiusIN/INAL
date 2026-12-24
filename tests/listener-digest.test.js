// Digest: watermark advance/hold, empty no-API, parse, reminder dedup, widget data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),host=require('./listener-host');
(async()=>{const h=host();try{
 const {ctx,api,run}=h,timestamp='2026-12-25T09:00:00+08:00';
 const recv=(raw,name='微信')=>run.action(ctx,'receive',{raw,timestamp,name});
 // Mock reminders: in-memory list with same-title dedup surface.
 const saved=[];
 class MockReminder{constructor(){this.title='';}async save(){saved.push({title:this.title,notes:this.notes||'',due:this.dueDate||null,list:this.calendar&&this.calendar.name});}}
 MockReminder.allIncomplete=async()=>saved.map(s=>({title:s.title}));
 const reminderApi=Object.assign(MockReminder,{list:{findOrCreate:async name=>({name})}});
 let apiCalls=0;
 const fakeAI=async records=>{apiCalls++;return api.listenerParseDigest(JSON.stringify({
   todo:[{title:'12月26日周六 校电赛决赛 天目湖校区',detail:'13:00签到',due:'2026-12-26T09:30:00+08:00'},
         {title:'支付闲鱼寄件快递费',detail:'验证码 123456 不要写',due:null}],
   school:['学期评教截止本周末'],money:['支出 18.20 元'],chat:[{name:'天宜',count:5}],noise:3,codes:1}));};
 // Empty increment: no API call, explicit zero result.
 let r=await api.listenerDigest(ctx,{fetchDigest:fakeAI,reminderApi});
 assert.equal(r.ok,true);assert.equal(r.count,0);assert.equal(apiCalls,0);
 await recv('校电赛决赛通知');await recv('快递费待支付','闲鱼');await recv('聊天','微信');
 r=await api.listenerDigest(ctx,{fetchDigest:fakeAI,reminderApi});
 assert.equal(r.count,3);assert.equal(r.todo,2);assert.equal(r.created,2);assert.equal(r.skipped,0);assert.equal(apiCalls,1);
 assert.equal(saved.length,2);assert.equal(saved[0].list,'提醒');assert.ok(saved[0].due instanceof Date);
 // Code digits scrubbed from stored digest and reminder notes.
 assert.ok(!JSON.stringify(r.digest).includes('123456'));
 assert.ok(!JSON.stringify(saved).includes('123456'));
 const latest=JSON.parse(fs.readFileSync(path.join(h.dir,'digest/latest.json'),'utf8'));
 assert.equal(latest.count,3);assert.equal(latest.chat[0].name,'天宜');assert.equal(latest.codes,1);
 // Watermark advanced: repeat run is empty and does not call API.
 r=await api.listenerDigest(ctx,{fetchDigest:fakeAI,reminderApi});
 assert.equal(r.count,0);assert.equal(apiCalls,1);
 // Export watermark untouched by digest.
 let e=await run.action(ctx,'receive',{action:'export-incremental'});
 assert.equal(e.count,3);
 // AI failure: watermark holds, retry processes the same records.
 await recv('新作业通知','学习通');
 const stateBefore=fs.readFileSync(path.join(h.dir,'digest/state.json'),'utf8');
 await assert.rejects(()=>api.listenerDigest(ctx,{fetchDigest:async()=>{throw Error('AI 请求失败');},reminderApi}),/AI 请求失败/);
 assert.equal(fs.readFileSync(path.join(h.dir,'digest/state.json'),'utf8'),stateBefore);
 // Retry succeeds; same-title todo deduped against existing reminders.
 r=await api.listenerDigest(ctx,{fetchDigest:fakeAI,reminderApi});
 assert.equal(r.count,1);assert.equal(r.created,0);assert.equal(r.skipped,2);assert.equal(saved.length,2);
 // Receiver action surface.
 await recv('又一条');
 r=await run.action(ctx,'receive',{action:'digest'});
 assert.equal(r.ok,false); // no Intelligence config in test env: fails clean, watermark holds
 const db=api.listenerStorage(ctx);
 assert.equal(db.pendingDigest().records.length,1);
 // Parse robustness: fenced JSON, bad shapes.
 assert.equal(api.listenerParseDigest('```json\n{"todo":[],"noise":"2"}\n```').noise,2);
 assert.throws(()=>api.listenerParseDigest('不是JSON'),/有效 JSON/);
 assert.deepEqual(api.listenerParseDigest('{"todo":"x","chat":[{"name":"a","count":"3"}]}').chat,[{name:'a',count:3}]);
 // Widget data: mock Scriptable classes, large family shows todo + counts.
 const texts=[];
 class MockText{constructor(t){this.text=t;}}
 class MockStack{layoutHorizontally(){}centerAlignContent(){}addSpacer(){}addStack(){return new MockStack();}addText(t){texts.push(t);return new MockText(t);}}
 class MockWidget extends MockStack{setPadding(){}}
 class MockColor{constructor(c){this.c=c;}static dynamic(a,b){return a;}}
 const deps={ListWidget:MockWidget,Font:{systemFont:s=>({s}),boldSystemFont:s=>({s})},Color:MockColor,storage:db};
 const w=api.listenerRenderWidget(ctx,'large',deps);
 assert.ok(w instanceof MockWidget);
 assert.ok(texts.some(t=>t.includes('校电赛决赛')));assert.ok(texts.some(t=>t.includes('2 项待办')));
 assert.ok(texts.some(t=>t.includes('更新')));
 // Empty-state widget.
 const h2=host();try{const t2=texts.length;
   api.listenerRenderWidget(h2.ctx,'large',{...deps,storage:api.listenerStorage(h2.ctx)});
   assert.ok(texts.slice(t2).some(t=>t.includes('暂无摘要')));
 }finally{h2.close();}
 console.log('Listener digest: watermark, empty no-API, failure hold, parse, reminder dedup, code scrub and widget passed.');
 }finally{h.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
