// GitHub upload: watermark holds on failure, advances on success, empty no-op.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),host=require('./listener-host');
(async()=>{const h=host();try{
 const {ctx,run}=h,timestamp='2026-12-25T09:00:00+08:00';
 const recv=(raw,name='微信')=>run.action(ctx,'receive',{raw,timestamp,name});
 const storage=h.api.listenerStorage(ctx);
 const cfg={repo:'ingnatiusIN/whisper-private',token:'test-token'};
 // Empty: no request made, ok count 0.
 let calls=[];
 let r=await h.api.listenerUploadGithub(ctx,{storage,config:cfg,request:async(...a)=>{calls.push(a);return 201;}});
 assert.equal(r.ok,true);assert.equal(r.count,0);assert.equal(calls.length,0);
 await recv('校电赛决赛 13:00 签到','QQ');await recv('聊天一条');
 // Failure status: throws, watermark not created, retry sees same records.
 await assert.rejects(()=>h.api.listenerUploadGithub(ctx,{storage,config:cfg,request:async()=>403}),/水位未推进/);
 assert.equal(fs.existsSync(path.join(h.dir,'upload/state.json')),false);
 assert.equal(storage.pendingUpload().records.length,2);
 // Success: PUT path under notifications/, base64 decodes to both records.
 r=await h.api.listenerUploadGithub(ctx,{storage,config:cfg,request:async(c,p,b)=>{calls.push([c,p,b]);return 201;}});
 assert.equal(r.count,2);assert.ok(r.path.startsWith('notifications/upload-'));
 const [,p,b]=calls[0];assert.equal(p,r.path);
 const data=JSON.parse(Buffer.from(b.content,'base64').toString('utf8'));
 assert.equal(data.count,2);assert.equal(data.records[0].payload.name,'QQ');
 assert.equal(storage.pendingUpload().records.length,0);
 // Repeat: empty no-op, no second request.
 r=await h.api.listenerUploadGithub(ctx,{storage,config:cfg,request:async()=>{throw Error('should not call');}});
 assert.equal(r.count,0);
 // New record uploads alone; receiver action routes and reports missing config.
 await recv('新作业','学习通');
 r=await run.action(ctx,'receive',{action:'upload-github'});
 assert.equal(r.ok,false);assert.match(r.error,/Whisper 配对/);
 assert.equal(storage.pendingUpload().records.length,1);
 console.log('Listener GitHub upload: empty no-op, failure holds watermark, success advances, base64 payload passed.');
 }finally{h.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
