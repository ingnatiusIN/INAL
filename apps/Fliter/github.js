// GitHub upload (1.0.7): push pending notifications as one JSON file to the
// private repo already paired in Whisper (same Keychain config), under
// notifications/. Watermark advances only after GitHub accepts the file;
// failures leave it untouched so the next run retries in full.
function listenerGithubConfig(){
  const validRepo=x=>typeof x==='string'&&/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(x)&&!x.split('/').some(v=>v==='.'||v==='..');
  try{
    if(typeof Keychain==='undefined')return null;
    let c=null;try{c=JSON.parse(Keychain.get('whisper.v2.config'));}catch(_){}
    if(!c||!validRepo(c.repo)||!c.token){
      const get=k=>Keychain.contains(k)?Keychain.get(k):'';
      c={repo:get('whisper.repo'),token:get('whisper.token')};
    }
    if(!validRepo(c.repo)||typeof c.token!=='string'||!c.token||/\s/.test(c.token))return null;
    return {repo:c.repo,token:c.token};
  }catch(_){return null;}
}
function listenerBase64(text){
  if(typeof Data!=='undefined'&&Data.fromString)return Data.fromString(text).toBase64String();
  return Buffer.from(text,'utf8').toString('base64');
}
async function listenerUploadGithub(ctx,{storage=listenerStorage(ctx),config=null,request=null}={}){
  const cfg=config||listenerGithubConfig();
  if(!cfg)throw Error('未找到 Whisper 配对配置：请先在 Whisper 里完成仓库与令牌配对');
  const {since,records,remaining}=storage.pendingUpload();
  if(!records.length)return {ok:true,count:0,path:null,since,until:since,remaining:0};
  const exportedAt=new Date().toISOString(),until=records[records.length-1].receivedAt;
  const data={app:'Listener',schema:1,exportedAt,since,until,count:records.length,records};
  const stamp=exportedAt.replace(/[-:]/g,'').replace('T','-').slice(0,13);
  const path='notifications/upload-'+stamp+'-'+storage.token()+'.json';
  const body={message:'Listener notifications '+stamp+' ('+records.length+')',content:listenerBase64(JSON.stringify(data))};
  let status;
  if(request){status=await request(cfg,path,body);}
  else{
    const req=new Request('https://api.github.com/repos/'+cfg.repo+'/contents/'+path);
    req.method='PUT';req.timeoutInterval=60;
    req.headers={Authorization:'Bearer '+cfg.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'};
    req.body=JSON.stringify(body);
    try{await req.loadString();}catch(_){throw Error('GitHub 上传失败，请检查网络');}
    status=req.response&&req.response.statusCode;
  }
  if(status!==200&&status!==201)throw Error('GitHub 上传返回 '+(status||'异常')+'，水位未推进，下次重试');
  storage.markUploaded(until,records.filter(r=>r.receivedAt===until).map(r=>r.id));
  return {ok:true,count:records.length,path,since,until,remaining};
}
