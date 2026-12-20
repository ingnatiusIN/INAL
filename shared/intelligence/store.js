// Scriptable host adapter. All public paths are virtual, never absolute.
const fail = message => { throw Error(message); };
const check = (ok, message) => { if (!ok) fail(message); };
const token = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2,12);
const idOK = s => typeof s === "string" && /^[a-z0-9][a-z0-9-]*$/.test(s) && s !== "intelligence";
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const leaf = p => p.split("/").pop();
const parent = p => p.split("/").slice(0,-1).join("/");
const textType = p => /\.(js|mjs|html?|css|json|md|markdown|txt|csv|xml|log|ya?ml|ts)$/i.test(p);
const imageType = p => /\.(png|jpe?g|gif|webp)$/i.test(p);
const secretName = p => /(^|[\/_.-])(secrets?|credentials?|auth|passwords?|tokens?|github[-_]?token|api[-_]?key|keychain|private[-_]?key|id_rsa|env)([\/_.-]|$)|\.(key|pem|p12|pfx|mobileconfig|kdbx)$/i.test(p);
const secretText = s => /(?:sk-[a-z0-9_-]{8,}|gh[pousr]_[a-z0-9_]{8,}|github_pat_|-----BEGIN [^\n]*PRIVATE KEY|bearer\s+[a-z0-9._~-]{6,}|(?:api[-_ ]?key|access[-_ ]?token|github[-_ ]?token|password|authorization|secret|token|密钥|密码|令牌)["']?\s*[:=]\s*["']?[^\s"']{3,})/i.test(s);
function clean(p) {
  check(typeof p === "string" && p.length <= 480, "路径无效");
  if (!p) return p;
  const parts=p.split("/");
  check(parts.length<=20 && parts.every(n=>n && n.length<=160 && !n.startsWith(".") &&
    n===n.trim() && !/[\\:%\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(n) &&
    n.normalize("NFKC").split(/[\\/:]/).length===1 && !n.normalize("NFKC").startsWith(".")), "路径包含不允许的字符");
  check(!secretName(p),"凭据文件受保护");
  return p;
}
async function ask(title,message,button="继续",danger=false) {
  const a=new Alert(); a.title=title; a.message=message;
  if(danger)a.addDestructiveAction(button);else a.addAction(button);
  a.addCancelAction("取消");
  return await a.presentAlert()===0;
}
function openStore(ctx,fm=FileManager.local()){
  const join=(a,b)=>fm.joinPath(a,b), exists=p=>fm.fileExists(p);
  const docs=fm.documentsDirectory(), root=join(docs,"INAL-Hub"), base=join(root,"data/intelligence");
  check(ctx.id==="intelligence" && ctx.dataDir===base,"入口与数据目录不匹配");
  function mkdir(p){if(!exists(p))fm.createDirectory(p,true);}
  mkdir(base);
  const file=n=>join(base,n);
  for(const n of ["workspace","events","vault","chats","drafts"])mkdir(file(n));
  function json(p,fallback){
    for(const f of [p,p+".bak"])if(exists(f)){
      try{return JSON.parse(fm.readString(f));}catch(e){if(f===p+".bak"||!exists(p+".bak"))fail("本地记录损坏，已停止操作");}
    }
    return fallback;
  }
  function put(p,value){
    const s=JSON.stringify(value), tmp=p+"."+token()+".tmp", bak=p+".bak";
    fm.writeString(tmp,s);
    check(fm.readString(tmp)===s,"写入校验失败");
    if(exists(p)){
      JSON.parse(fm.readString(p));
      if(exists(bak))fm.remove(bak);
      fm.move(p,bak);
    }
    try{fm.move(tmp,p);}catch(e){if(!exists(p)&&exists(bak))fm.copy(bak,p);throw e;}
  }
  const settings=Object.assign({schema:1,url:"",model:"",prompt:"",temperature:0.4,rounds:6,context:8,
      documents:false,appData:false,tools:false,backupMB:16},json(file("settings.json"),{}));
  const installed=()=>json(join(root,"installed.json"),{});
  function current(id){
    const all=installed(), a=own(all,id)&&all[id].current;
    check(idOK(id)&&a&&a.id===id&&/^[a-f0-9]{40}$/.test(a.commit),"应用未安装或受保护");
    return a;
  }
  function event(id){check(/^[a-z0-9]+-[a-z0-9]+$/.test(id),"记录编号无效");return file("events/"+id+".json");}
  function log(row){put(event(row.id),row);}
  function history(){
    const names=fm.listContents(file("events")).filter(n=>/^[a-z0-9]+-[a-z0-9]+\.json(?:\.bak)?$/.test(n));
    return [...new Set(names.map(n=>n.split(".")[0]))].sort().reverse().map(id=>json(event(id),null)).filter(Boolean);
  }
  function begin(actor,op,path,to,extra={}){
    const row={id:token(),at:new Date().toISOString(),actor,op,path,to,status:"pending",...extra};
    log(row);return row;
  }
  function end(row,status="ok"){row.status=status;log(row);return row;}
  return {fm,root,base,docs,join,file,mkdir,exists,json,put,settings,installed,current,event,history,begin,end};
}
