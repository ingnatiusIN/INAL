// Runtime uses FileManager.local(); raw records are append-only, index is derived.
function listenerStorage(ctx, fm=FileManager.local()) {
  const root=ctx.dataDir, join=(a,b)=>fm.joinPath(a,b), records=join(root,'records/notification'), index=join(root,'index');
  const mkdir=p=>{if(!fm.fileExists(p)){try{fm.createDirectory(p,true);}catch(e){if(!fm.fileExists(p))throw e;}}};
  const day=d=>{const t=new Date(d);return [t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-');};
  const idPattern=/^[a-z0-9-]{15,100}$/;
  const valid=r=>r&&r.schema===1&&idPattern.test(r.id)&&r.type==='notification'&&r.source==='shortcuts'&&typeof r.timestamp==='string'&&Number.isFinite(Date.parse(r.timestamp))&&Number.isFinite(Date.parse(r.receivedAt))&&r.payload&&typeof r.payload.raw==='string'&&(r.payload.name===undefined||(typeof r.payload.name==='string'&&!!r.payload.name.trim()));
  const read=p=>JSON.parse(fm.readString(p));
  function token(){return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2);}
  function writeNew(path,value){
    const temp=path+'.'+token()+'.tmp';
    try{const json=JSON.stringify(value);fm.writeString(temp,json);if(fm.readString(temp)!==json)throw Error('写入校验失败');if(fm.fileExists(path))throw Error('记录标识冲突');fm.move(temp,path);}
    finally{if(fm.fileExists(temp))try{fm.remove(temp);}catch(_){}}
  }
  function append(record,test=false){
    if(!valid(record))throw Error('记录格式无效');
    const dir=join(test?join(root,'tests'):records,day(record.receivedAt));mkdir(dir);
    const path=join(dir,record.id+'.json');writeNew(path,record);
    // A read-back failure is surfaced, never silently treated as a successful receipt.
    if(!valid(read(path)))throw Error('原始记录校验失败');return record.id;
  }
  const cached=new Map();let lastFingerprint=null,rows=[],byId=new Map(),issues=0,bytes=0,indexWarning=false;
  function scan(){
    const paths=[];
    if(fm.fileExists(records))for(const date of fm.listContents(records).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x))){const dir=join(records,date);if(!fm.isDirectory(dir))continue;for(const n of fm.listContents(dir))if(n.endsWith('.json')&&idPattern.test(n.slice(0,-5)))paths.push({path:join(dir,n),date,id:n.slice(0,-5)});}
    paths.sort((a,b)=>a.path.localeCompare(b.path));
    let totalBytes=0;for(const p of paths){try{p.size=fm.fileSize(p.path);p.modified=typeof fm.modificationDate==='function'?String(fm.modificationDate(p.path)):'';totalBytes+=p.size;}catch(_){p.size=-1;}}
    const fp=paths.map(p=>p.path+'|'+p.size+'|'+p.modified).join('\n');
    if(fp===lastFingerprint&&!indexWarning)return;
    lastFingerprint=fp;issues=0;bytes=totalBytes;rows=[];byId=new Map();const present=new Set(paths.map(p=>p.path));
    for(const p of cached.keys())if(!present.has(p))cached.delete(p);
    for(const p of paths){try{
      let meta=cached.get(p.path);if(!meta||meta.size!==p.size||meta.modified!==p.modified){const r=read(p.path);if(!valid(r)||r.id!==p.id||byId.has(r.id))throw Error('invalid');meta={id:r.id,source:r.source,name:r.payload.name||'',type:r.type,timestamp:r.timestamp,receivedAt:r.receivedAt,date:p.date,path:p.path,size:p.size,modified:p.modified};cached.set(p.path,meta);}
      if(byId.has(meta.id))throw Error('duplicate id');rows.push(meta);byId.set(meta.id,meta);
    }catch(_){cached.delete(p.path);issues++;}}
    rows.sort((a,b)=>Date.parse(b.receivedAt)-Date.parse(a.receivedAt)||b.id.localeCompare(a.id));
    // Persistent index is a disposable snapshot. Raw files are always enumerated and validated; a
    // failed or stale index can never hide a committed record. Do not mutate raw files on recovery.
    let temp;try{mkdir(index);const target=join(index,'sources.json'),snapshot={schema:1,count:rows.length,records:rows.map(({id,date,source,name,receivedAt,size})=>({id,date,source,name,receivedAt,size}))};
      temp=join(index,'sources-'+token()+'.tmp');fm.writeString(temp,JSON.stringify(snapshot));JSON.parse(fm.readString(temp));if(fm.fileExists(target))fm.remove(target);fm.move(temp,target);indexWarning=false;
    }catch(_){indexWarning=true;}finally{if(temp&&fm.fileExists(temp))try{fm.remove(temp);}catch(_){}}
  }
  function extraSize(dir){if(!fm.fileExists(dir))return 0;let n=0;for(const name of fm.listContents(dir)){const p=join(dir,name);try{n+=fm.isDirectory(p)?extraSize(p):fm.fileSize(p);}catch(_){}}return n;}
  function stats(now=Date.now()) {scan();const today=day(now),recent=rows.filter(m=>{const age=now-Date.parse(m.receivedAt);return age>=0&&age<3600000;}).slice(0,100);const apps=new Map();for(const r of rows){if(!r.name)continue;const a=apps.get(r.name)||{name:r.name,total:0,today:0};a.total++;if(day(r.receivedAt)===today)a.today++;apps.set(r.name,a);}return {todayDate:today,apps:[...apps.values()].sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name)),count:rows.length,today:rows.filter(r=>day(r.receivedAt)===today).length,last:rows[0]?.receivedAt||null,bytes:bytes+extraSize(index)+extraSize(join(root,"tests")),issues,indexWarning,recent:recent.map(({id,receivedAt})=>({id,receivedAt})),dates:[...new Set(rows.map(r=>day(r.receivedAt)))],sourceCount:rows.filter(r=>r.source==='shortcuts').length};}
  function detail(id){scan();const m=byId.get(id);if(!m)throw Error('记录不可用');const r=read(m.path);if(!valid(r)||r.id!==id)throw Error('原始记录损坏');return r;}
  function archive({query='',date='',source='',name='',offset=0}={}){scan();if(typeof query!=='string'||typeof date!=='string'||typeof source!=='string'||typeof name!=='string'||!Number.isSafeInteger(offset)||offset<0)throw Error('筛选参数无效');const q=query.toLocaleLowerCase();let matches=[];for(const m of rows){if(date&&day(m.receivedAt)!==date||source&&m.source!==source||name&&m.name!==name)continue;if(q){try{const r=read(m.path);if(!valid(r)||r.id!==m.id)continue;if(![r.payload.raw,r.timestamp,r.receivedAt,r.source,r.payload.name||'',r.id].some(s=>s.toLowerCase().includes(q)))continue;}catch(_){continue;}}matches.push(m);}
    return {total:matches.length,offset,items:matches.slice(offset,offset+50).map(({id,source,name,receivedAt})=>({id,source,name,receivedAt,date:day(receivedAt)}))};}
  function sortedRecords(){scan();return [...rows].sort((a,b)=>Date.parse(a.receivedAt)-Date.parse(b.receivedAt)||a.id.localeCompare(b.id)).map(m=>{const r=read(m.path);if(!valid(r)||r.id!==m.id)throw Error('原始记录损坏，导出中止');return r;});}
  function exportAll(){const records=sortedRecords();return {app:'Listener',schema:1,exportedAt:new Date().toISOString(),count:records.length,records};}
  // Incremental export watermark: exports/state.json {schema,lastExportedAt,lastIds}.
  // Only records after the watermark are exported; it advances only after the export
  // file is written and verified, so a failed export is retried in full next time.
  function exportIncremental(){
    const dir=join(root,'exports'),statePath=join(dir,'state.json');
    let state={schema:1,lastExportedAt:null,lastIds:[]};
    if(fm.fileExists(statePath)){try{state=read(statePath);}catch(_){throw Error('增量导出状态损坏，已中止以免重复或漏导');}
      if(!state||state.schema!==1||!(state.lastExportedAt===null||Number.isFinite(Date.parse(state.lastExportedAt)))||!Array.isArray(state.lastIds))throw Error('增量导出状态损坏，已中止以免重复或漏导');}
    const since=state.lastExportedAt,seen=new Set(state.lastIds);
    const records=sortedRecords().filter(r=>!since||Date.parse(r.receivedAt)>Date.parse(since)||(r.receivedAt===since&&!seen.has(r.id)));
    const exportedAt=new Date().toISOString(),until=records.length?records[records.length-1].receivedAt:since;
    if(!records.length)return {ok:true,count:0,path:null,since,until,exportedAt};
    mkdir(dir);
    const data={app:'Listener',schema:1,exportedAt,since,until,count:records.length,records};
    const stamp=exportedAt.replace(/[-:]/g,'').replace('T','-').slice(0,13);
    const path=join(dir,'listener-export-incremental-'+stamp+'-'+token()+'.json');
    writeNew(path,data);
    const lastIds=records.filter(r=>r.receivedAt===until).map(r=>r.id);
    const next={schema:1,lastExportedAt:until,lastIds};
    const temp=join(dir,'state-'+token()+'.tmp');
    try{const json=JSON.stringify(next);fm.writeString(temp,json);if(fm.readString(temp)!==json)throw Error('状态写入校验失败');if(fm.fileExists(statePath))fm.remove(statePath);fm.move(temp,statePath);}
    finally{if(fm.fileExists(temp))try{fm.remove(temp);}catch(_){}}
    return {ok:true,count:records.length,path,since,until,exportedAt};
  }
  // Digest watermark lives apart from the export watermark (digest/state.json)
  // so exporting and summarising never consume each other's records.
  function readWatermark(dir,name,label){
    const statePath=join(dir,name);let state={schema:1,lastAt:null,lastIds:[]};
    if(fm.fileExists(statePath)){try{state=read(statePath);}catch(_){throw Error(label+'状态损坏，已中止以免重复或漏处理');}
      if(!state||state.schema!==1||!(state.lastAt===null||Number.isFinite(Date.parse(state.lastAt)))||!Array.isArray(state.lastIds))throw Error(label+'状态损坏，已中止以免重复或漏处理');}
    return state;
  }
  function writeWatermark(dir,name,until,lastIds){
    mkdir(dir);const statePath=join(dir,name),temp=join(dir,name.replace('.json','')+'-'+token()+'.tmp');
    try{const json=JSON.stringify({schema:1,lastAt:until,lastIds});fm.writeString(temp,json);if(fm.readString(temp)!==json)throw Error('状态写入校验失败');if(fm.fileExists(statePath))fm.remove(statePath);fm.move(temp,statePath);}
    finally{if(fm.fileExists(temp))try{fm.remove(temp);}catch(_){}}
  }
  function afterWatermark(state){const since=state.lastAt,seen=new Set(state.lastIds);
    return sortedRecords().filter(r=>!since||Date.parse(r.receivedAt)>Date.parse(since)||(r.receivedAt===since&&!seen.has(r.id)));}
  function pendingDigest(limit=300){
    const state=readWatermark(join(root,'digest'),'state.json','摘要');
    const all=afterWatermark(state),records=all.slice(0,limit);
    return {since:state.lastAt,records,remaining:all.length-records.length};
  }
  function saveDigest(digest,records){
    const dir=join(root,'digest');mkdir(dir);
    const stamp=digest.generatedAt.replace(/[-:]/g,'').replace('T','-').slice(0,13);
    const path=join(dir,'digest-'+stamp+'-'+token()+'.json');writeNew(path,digest);
    const latest=join(dir,'latest.json'),temp=join(dir,'latest-'+token()+'.tmp');
    try{const json=JSON.stringify(digest);fm.writeString(temp,json);if(fm.readString(temp)!==json)throw Error('摘要写入校验失败');if(fm.fileExists(latest))fm.remove(latest);fm.move(temp,latest);}
    finally{if(fm.fileExists(temp))try{fm.remove(temp);}catch(_){}}
    // Watermark advances only after the digest is durably stored.
    const until=records.length?records[records.length-1].receivedAt:null;
    if(until)writeWatermark(dir,'state.json',until,records.filter(r=>r.receivedAt===until).map(r=>r.id));
    return path;
  }
  function latestDigest(){const p=join(join(root,'digest'),'latest.json');if(!fm.fileExists(p))return null;try{return read(p);}catch(_){return null;}}
  // Shortcut-driven digest: export hands pending records to Shortcuts without
  // advancing the watermark; import stores the summary Shortcuts got from the
  // AI API and only then advances the watermark to the exported `until`.
  // Re-importing the same `until` is a no-op (idempotent). Check-and-save is
  // fully synchronous, so two imports cannot interleave mid-write.
  function digestWatermark(){return readWatermark(join(root,'digest'),'state.json','摘要');}
  function importDigest(digest,until){
    if(typeof until!=='string'||!Number.isFinite(Date.parse(until)))throw Error('import-digest 需要 export-digest 返回的 until');
    const state=digestWatermark(),latest=latestDigest();
    if(state.lastAt&&Date.parse(until)<=Date.parse(state.lastAt))
      return {ok:true,duplicate:true,count:latest&&latest.until===until?latest.count:0,todo:latest&&latest.until===until?latest.todo.length:0,until,remaining:pendingDigest().records.length};
    const pending=afterWatermark(state),records=pending.filter(r=>Date.parse(r.receivedAt)<=Date.parse(until));
    if(!records.length)throw Error('until 之前没有待摘要记录，导入中止');
    const full={...digest,since:state.lastAt,until,count:records.length,remaining:pending.length-records.length};
    saveDigest(full,records);
    return {ok:true,duplicate:false,count:records.length,todo:full.todo.length,until,remaining:full.remaining};
  }
  // GitHub upload watermark (upload/state.json), independent from export/digest.
  function pendingUpload(limit=1000){
    const state=readWatermark(join(root,'upload'),'state.json','上传');
    const all=afterWatermark(state),records=all.slice(0,limit);
    return {since:state.lastAt,records,remaining:all.length-records.length};
  }
  function markUploaded(until,lastIds){writeWatermark(join(root,'upload'),'state.json',until,lastIds);}
  return {append,stats,archive,detail,token,exportAll,exportIncremental,pendingDigest,saveDigest,latestDigest,importDigest,pendingUpload,markUploaded};
}
