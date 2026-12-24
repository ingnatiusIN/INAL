// Shortcut-driven digest: export holds watermark, import advances idempotently.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),host=require('./listener-host');
(async()=>{const h=host();try{
 const {ctx,api,run}=h,timestamp='2026-12-25T09:00:00+08:00';
 const recv=(raw,name='微信')=>run.action(ctx,'receive',{raw,timestamp,name});
 const act=p=>run.action(ctx,'receive',p);
 // Empty export: count 0, no records, no watermark file created.
 let e=await act({action:'export-digest'});
 assert.equal(e.ok,true);assert.equal(e.count,0);assert.deepEqual(e.records,[]);
 assert.equal(fs.existsSync(path.join(h.dir,'digest/state.json')),false);
 await recv('校电赛决赛 13:00 签到','QQ');await recv('验证码 654321 请勿泄露','信息');await recv('聊天一条');
 // Export returns shaped, truncated records and does NOT advance watermark.
 e=await act({action:'export-digest'});
 assert.equal(e.count,3);assert.ok(e.until);assert.equal(e.remaining,0);
 assert.deepEqual(Object.keys(e.records[0]).sort(),['name','raw','timestamp']);
 assert.equal(e.records[0].name,'QQ');
 const e2=await act({action:'export-digest'});
 assert.equal(e2.count,3);assert.equal(e2.until,e.until); // repeat export identical
 // Invalid digest structures rejected, watermark still held.
 let r=await act({action:'import-digest',until:e.until,digest:{todo:'x'}});
 assert.equal(r.ok,false);
 r=await act({action:'import-digest',until:e.until,digest:{todo:[{title:''}]}});
 assert.equal(r.ok,false);
 r=await act({action:'import-digest',digest:{todo:[]}});
 assert.equal(r.ok,false); // missing until
 assert.equal((await act({action:'export-digest'})).count,3);
 // Valid import: stored, codes scrubbed, watermark advances.
 const digest={todo:[{title:'12月26日周六 校电赛决赛 天目湖校区',detail:'验证码 654321',due:'2026-12-26T09:30:00+08:00'}],
   school:[],money:[],chat:[{name:'天宜',count:1}],noise:0,codes:1};
 r=await act({action:'import-digest',until:e.until,digest});
 assert.equal(r.ok,true);assert.equal(r.duplicate,false);assert.equal(r.count,3);assert.equal(r.todo,1);
 const latest=JSON.parse(fs.readFileSync(path.join(h.dir,'digest/latest.json'),'utf8'));
 assert.equal(latest.until,e.until);assert.equal(latest.count,3);
 assert.ok(!JSON.stringify(latest).includes('654321'));
 assert.equal((await act({action:'export-digest'})).count,0);
 // Repeat import same until: idempotent no-op, latest unchanged.
 const before=fs.readFileSync(path.join(h.dir,'digest/latest.json'),'utf8');
 r=await act({action:'import-digest',until:e.until,digest:{todo:[{title:'不该写入'}]}});
 assert.equal(r.ok,true);assert.equal(r.duplicate,true);
 assert.equal(fs.readFileSync(path.join(h.dir,'digest/latest.json'),'utf8'),before);
 // New record after import exports alone; widget reads imported digest.
 await recv('新作业','学习通');
 e=await act({action:'export-digest'});assert.equal(e.count,1);assert.equal(e.records[0].name,'学习通');
 const texts=[];
 class MockText{constructor(t){this.text=t;}}
 class MockStack{layoutHorizontally(){}centerAlignContent(){}addSpacer(){}addStack(){return new MockStack();}addText(t){texts.push(t);return new MockText(t);}}
 class MockWidget extends MockStack{setPadding(){}}
 class MockColor{constructor(c){this.c=c;}static dynamic(a){return a;}}
 api.listenerRenderWidget(ctx,'large',{ListWidget:MockWidget,Font:{systemFont:s=>({s}),boldSystemFont:s=>({s})},Color:MockColor,storage:api.listenerStorage(ctx)});
 assert.ok(texts.some(t=>t.includes('校电赛决赛')));
 // Page bridge no longer runs in-page digest.
 const session=api.listenerSession(ctx);
 await assert.rejects(()=>session.bridge({op:'digest'}),/未知操作/);
 assert.equal((await session.bridge({op:'latestDigest'})).count,3);
 console.log('Listener shortcut digest: export hold, import advance, idempotent, validation, scrub, widget passed.');
 }finally{h.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
