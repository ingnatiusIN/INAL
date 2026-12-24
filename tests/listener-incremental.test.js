// Incremental export: watermark advance, failure, empty, repeat, format parity.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),host=require('./listener-host');
(async()=>{const h=host();try{
 const {ctx,api,run,fm}=h,db=api.listenerStorage(ctx),timestamp='2026-12-25T09:00:00+08:00';
 const recv=raw=>run.action(ctx,'receive',{raw,timestamp,name:'微信'});
 // Empty increment: explicit ok result, no file, no error.
 let r=await run.action(ctx,'receive',{action:'export-incremental'});
 assert.equal(r.ok,true);assert.equal(r.count,0);assert.equal(r.path,null);assert.equal(r.since,null);
 await recv('第一条');await recv('第二条');
 r=await run.action(ctx,'receive','{"action":"export-incremental"}');
 assert.equal(r.ok,true);assert.equal(r.count,2);assert.ok(r.path&&fs.existsSync(r.path));
 const inc=JSON.parse(fs.readFileSync(r.path,'utf8'));
 const full=db.exportAll();
 assert.deepEqual(Object.keys(inc).sort(),['app','count','exportedAt','records','schema','since','until']);
 assert.equal(inc.app,full.app);assert.equal(inc.schema,full.schema);assert.equal(inc.count,2);
 assert.deepEqual(inc.records.map(x=>x.id),full.records.map(x=>x.id));
 assert.equal(inc.since,null);assert.equal(inc.until,inc.records[1].receivedAt);
 const state=JSON.parse(fs.readFileSync(path.join(h.dir,'exports/state.json'),'utf8'));
 assert.equal(state.lastExportedAt,inc.until);assert.ok(state.lastIds.includes(inc.records[1].id));
 // Repeat call: nothing new, no duplicate export.
 r=await run.action(ctx,'receive',{action:'export-incremental'});
 assert.equal(r.ok,true);assert.equal(r.count,0);assert.equal(r.since,inc.until);
 // New record only.
 await recv('第三条');
 r=await run.action(ctx,'receive',{action:'export-incremental'});
 assert.equal(r.count,1);
 assert.equal(JSON.parse(fs.readFileSync(r.path,'utf8')).records[0].payload.raw,'第三条');
 // Full export does not move the watermark.
 await recv('第四条');db.exportAll();
 r=await run.action(ctx,'receive',{action:'export-incremental'});
 assert.equal(r.count,1);
 // Write failure: watermark must not advance, retry exports the same record.
 await recv('第五条');
 const before=fs.readFileSync(path.join(h.dir,'exports/state.json'),'utf8');
 const old=fm.writeString;fm.writeString=()=>{throw Error('Disk full')};
 r=await run.action(ctx,'receive',{action:'export-incremental'});
 fm.writeString=old;
 assert.equal(r.ok,false);
 assert.equal(fs.readFileSync(path.join(h.dir,'exports/state.json'),'utf8'),before);
 r=await run.action(ctx,'receive',{action:'export-incremental'});
 assert.equal(r.count,1);
 assert.equal(JSON.parse(fs.readFileSync(r.path,'utf8')).records[0].payload.raw,'第五条');
 // Test records are never exported incrementally.
 const session=api.listenerSession(ctx);
 assert.match(await session.bridge({op:'exportIncremental'}),/暂无新记录/);
 await session.bridge({op:'test'});
 r=await run.action(ctx,'receive',{action:'export-incremental'});
 assert.equal(r.count,0);
 // UI bridge exports and shares the incremental file.
 await recv('第六条');
 assert.match(await session.bridge({op:'exportIncremental'}),/1 条/);
 assert.ok(h.shared.length&&fs.existsSync(h.shared[h.shared.length-1][0]));
 // Unknown action still rejected, receive payload unchanged.
 assert.equal((await run.action(ctx,'receive',{action:'nope'})).ok,false);
 console.log('Listener incremental: watermark, failure hold, empty, repeat, format parity, test isolation and UI bridge passed.');
 }finally{h.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
