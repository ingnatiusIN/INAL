// External payloads: {raw, timestamp, name} to receive,
// {action:'export-incremental'} to export a file,
// {action:'export-digest'} / {action:'import-digest',until,digest} for the
// Shortcuts-driven digest, {action:'upload-github'} push to the Whisper
// private repo, {action:'digest'} legacy in-app AI fallback.
async function listenerReceive(ctx,input,{test=false,storage=listenerStorage(ctx),digestDeps=null,uploadDeps=null}={}){
  try{
    if(typeof input==='string'){try{input=JSON.parse(input);}catch(_){throw Error('参数必须是字典或 JSON 文本');}}
    const keys=input&&typeof input==='object'&&!Array.isArray(input)?Object.keys(input).sort().join(','):'';
    if(keys==='action'&&input.action==='export-incremental')return storage.exportIncremental();
    if(keys==='action'&&input.action==='export-digest')return listenerExportDigest(ctx,{storage});
    if((keys==='action,digest,until'||keys==='action,digest')&&input.action==='import-digest')return listenerImportDigest(ctx,input,{storage});
    if(keys==='action'&&input.action==='upload-github')return await listenerUploadGithub(ctx,{storage,...(uploadDeps||{})});
    if(keys==='action'&&input.action==='digest'){const r=await listenerDigest(ctx,{storage,...(digestDeps||{})});return {ok:true,count:r.count,todo:r.todo,created:r.created,skipped:r.skipped,remaining:r.remaining};}
    if(keys!=='name,raw,timestamp')throw Error('只接受 name、raw 和 timestamp 三个参数');
    if(typeof input.raw!=='string'||!input.raw.trim())throw Error('raw 必须为非空原文文本');
    if(typeof input.name!=='string'||!input.name.trim())throw Error('name 必须为非空应用名称文本');
    let timestamp=input.timestamp;if(timestamp instanceof Date){if(!Number.isFinite(timestamp.getTime()))throw Error('时间无效');timestamp=timestamp.toISOString();}
    if(typeof timestamp!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp)||!Number.isFinite(Date.parse(timestamp)))throw Error('timestamp 必须是带时区的 ISO 8601 时间');
    const record={schema:1,id:storage.token(),type:'notification',source:'shortcuts',timestamp,receivedAt:new Date().toISOString(),payload:{raw:input.raw,name:input.name.trim()}};
    storage.append(record,test);return {ok:true,id:record.id,receivedAt:record.receivedAt,test};
  }catch(e){return {ok:false,error:String(e.message||e),test};}
}
