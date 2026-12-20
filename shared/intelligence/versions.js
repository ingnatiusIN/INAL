// Native modules share Scriptable privileges. Never import a draft to check it.
function versions(db,enabled,approve){
  const {fm,join,root,file,current,json,put,exists,mkdir,begin,end}=db;
  const versionDir=id=>join(root,"local-versions/"+id);
  const pointer=id=>join(versionDir(id),"active.json");
  const draftPath=id=>file("drafts/"+id+".json");
  function state(id){
    const a=current(id), dir=versionDir(id), active=json(pointer(id),null);
    const original=join(root,"programs/"+id+"-"+a.commit+".js");
    const local=!!(active&&active.enabled);
    const valid=local&&active.base===a.commit&&/^[a-z0-9]+-[a-z0-9]+$/.test(active.rev);
    const candidate=valid?join(dir,active.rev+".js"):null;
    const broken=local&&(!candidate||!exists(candidate));
    const path=local&&!broken?candidate:original;
    const draft=json(draftPath(id),null);
    return {a,active,path,original,draft,local,broken,rev:local?active.rev:a.commit};
  }
  function source(id){
    const s=state(id);
    return s.draft?s.draft.code:fm.readString(s.path);
  }
  function validate(code){
    check(typeof code==="string" && code.length>0 && code.length<=180000 && /\bmodule\s*\.\s*exports\s*=/.test(code),"缺少 module.exports 入口或文件过大");
    // Compile only. No evaluation, import, WebView or user data during review.
    try{new Function("module",code);}catch(e){fail("草稿语法错误："+e.message);}
  }
  function edit(id,code,actor){
    const s=state(id);
    check(!s.broken,"请先恢复原版");
    validate(code);
    check(!s.draft||s.draft.rev===s.rev,"草稿已过期，请先归档");
    const row=begin(actor,"draft","apps/"+id+"/main.js","",{base:s.a.commit});
    try{
      if(s.draft)put(file("vault/"+row.id+".json"),s.draft);
      put(draftPath(id),{code,rev:s.rev,base:s.a.commit,id:row.id});
      end(row);return {draft:id,review:"仅已保存草稿，需本人查看并启用"};
    }catch(e){end(row,"failed");throw e;}
  }
  function review(id){
    const s=state(id),before=fm.readString(s.path),after=s.draft?s.draft.code:before;
    const old=before.split("\n"),next=after.split("\n");
    let start=0,tail=0;
    while(start<old.length&&start<next.length&&old[start]===next[start])start++;
    while(tail<Math.min(old.length,next.length)-start&&old[old.length-tail-1]===next[next.length-tail-1])tail++;
    return {id,version:s.a.version,base:s.a.commit,rev:s.rev,local:s.local,broken:s.broken,
      draft:s.draft&&s.draft.id,stale:s.broken||!!s.draft&&s.draft.rev!==s.rev,line:start+1,
      before:old.slice(start,old.length-tail).join("\n"),after:next.slice(start,next.length-tail).join("\n"),enabled};
  }
  async function switchTo(id,op,expected){
    const s=state(id), d=s.draft;
    check(op==="activate"||op==="original"||op==="archive","版本操作无效");
    check(expected===((d&&d.id)||s.rev),"版本有变化，请重新检查");
    if(op!=="archive")check(enabled,"当前 Nexus 未启用本地版本支持");
    if(op==="activate"){
      check(!s.broken&&d&&d.rev===s.rev&&d.base===s.a.commit,"草稿基线已变化");
      validate(d.code);
      check(await approve("只启用你完全信任的代码",id+" 将以 Scriptable 权限运行，可读写其他应用、密钥和网络。语法检查不保证安全。已审查完整改动？","信任并启用",true),"已取消");
    }else if(op==="original"){
      check(exists(s.original)&&await approve("恢复原版",id+" · "+s.a.version+"，保留所有用户数据与本地版本。","恢复"),"已取消");
    }else check(d&&await approve("归档草稿",id+" 的当前草稿将留在本机备份中。","归档"),"已取消");
    const now=state(id);
    check(now.rev===s.rev && (now.draft||{}).id===(d||{}).id && (!d||now.draft.code===d.code),"版本冲突");
    const row=begin("user",op,"apps/"+id+"/main.js","",{base:s.a.commit,previous:s.rev});
    try{
      if(op!=="archive"){
        mkdir(versionDir(id));
        if(op==="activate"){
          const p=join(versionDir(id),row.id+".js");
          check(!exists(p),"版本已存在");
          fm.writeString(p,d.code);check(fm.readString(p)===d.code,"写入校验失败");
        }
        put(pointer(id),{enabled:op==="activate",rev:row.id,base:s.a.commit,version:s.a.version,previous:s.rev});
      }
      if(d&&op!=="original"){
        put(file("vault/"+row.id+".json"),d);
        put(draftPath(id),null);
      }
      end(row);
    }catch(e){end(row,"failed");throw e;}
  }
  async function reopen(eventId){
    const row=json(db.event(eventId),null);
    check(row&&row.status==="ok"&&["activate","archive","draft"].includes(row.op),"没有草稿备份");
    const id=row.path.split("/")[1],s=state(id),old=json(file("vault/"+eventId+".json"),null);
    check(old&&old.base===s.a.commit,"备份与已安装版本不一致");
    check(await approve("恢复为待审草稿",id+" 的运行版本不会改变，已有草稿会先备份。","恢复草稿"),"已取消");
    edit(id,old.code,"user");
    return id;
  }
  return {state,source,edit,review,switchTo,reopen};
}
