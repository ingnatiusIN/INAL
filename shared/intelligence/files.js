function files(db,apps,approve) {
  const {fm,root,docs,join,file,exists,settings,begin,end}=db;
  const maxText=128*1024;
  const kinds=()=>["workspace","apps",...(settings.appData?["data"]:[]),...(settings.documents?["documents"]:[])];
  function info(path,actor="user",create=false){
    clean(path);
    const [kind,id,name,...rest]=path.split("/");
    const dir={path,dir:true,virtual:true,kind};
    if(!path)return dir;
    check(kinds().includes(kind) && !(actor==="ai"&&kind==="documents"),"未授权此目录");
    if(kind==="apps"){
      if(!id)return dir;
      const a=db.current(id);
      if(!name)return {...dir,version:a.version,commit:a.commit};
      check(name==="main.js"&&!rest.length,"仅可访问应用入口");
      const s=apps.state(id);
      return {path,kind,dir:false,draft:!!s.draft,local:s.rev!==a.commit,version:a.version,
        kb:fm.fileSize(s.draft?file("drafts/"+id+".json"):s.path),modified:fm.modificationDate(s.draft?file("drafts/"+id+".json"):s.path)};
    }
    let abs,segments;
    if(kind==="data"){
      if(!id)return dir;
      check(idOK(id)&&fm.listContents(join(root,"data")).includes(id),"数据目录受保护");
      abs=join(root,"data/"+id);segments=path.split("/").slice(2);
    }else{
      if(kind==="documents"&&id)check(!/^(inal[-_ ]?hub|inal|origin|launcher|intelligence|bridge|scriptable)([. _-]|$)/i.test(id),"系统目录受保护");
      abs=kind==="documents"?docs:file("workspace");segments=path.split("/").slice(1);
    }
    for(let i=0;i<segments.length;i++){
      const n=segments[i],dest=join(abs,n);
      if(i===segments.length-1&&create&&!exists(dest))return {path,kind,abs:dest,missing:true};
      check(fm.listContents(abs).includes(n)&&exists(dest),"路径不存在或大小写不符");
      abs=dest;
    }
    const folder=fm.isDirectory(abs);
    return {path,kind,abs,dir:folder,kb:folder?null:fm.fileSize(abs),modified:fm.modificationDate(abs)};
  }
  function meta(item){const {abs,...safe}=item;return safe;}
  function names(item,actor){
    const p=item.path;
    if(!p)return kinds().filter(k=>actor!=="ai"||k!=="documents");
    if(p==="apps")return Object.keys(db.installed()).filter(idOK);
    if(p==="data")return fm.listContents(join(root,"data")).filter(idOK);
    if(item.kind==="apps")return ["main.js"];
    return fm.listContents(item.abs);
  }
  function list(p,actor="user",offset=0){
    const item=info(p,actor);check(item.dir,"请选择目录");
    const all=names(item,actor).sort(), rows=[];
    check(Number.isInteger(offset)&&offset>=0,"分页无效");
    let i=offset;
    for(;i<Math.min(all.length,offset+200)&&rows.length<80;i++){
      try{rows.push(meta(info((p?p+"/":"")+all[i],actor)));}catch(_){}
    }
    return {rows,next:i<all.length?i:null};
  }
  function walk(p,q,actor){
    const pending=[p],rows=[],byFolder=Object.create(null);
    let kb=0,count=0,visited=0,truncated=false;
    while(pending.length){
      const path=pending.pop(),item=info(path,actor);
      if(++visited>800){truncated=true;break;}
      if(item.dir){
        let offset=0;
        do{
          const batch=list(path,actor,offset);
          for(const x of batch.rows){
            if(pending.length+visited>=800){truncated=true;break;}
            pending.push(x.path);
          }
          offset=batch.next;
        }while(offset!==null&&!truncated&&offset<1000);
        if(offset!==null)truncated=true;
      }else{
        const group=path.split("/").slice(0,2).join("/");
        count++;kb+=item.kb||0;byFolder[group]=(byFolder[group]||0)+(item.kb||0);
      }
      if(q&&path!==p&&leaf(path).toLowerCase().includes(q.toLowerCase())){
        rows.push(meta(item));if(rows.length>=80){truncated=true;break;}
      }
    }
    return q?{rows,truncated}:{kb,count,byFolder,truncated};
  }
  function read(p,actor="user"){
    const it=info(p,actor);
    check(!it.dir&&textType(p)&&it.kb!=null&&it.kb<=maxText/1024,"仅预览 128 KB 内的 UTF-8 文本");
    const s=it.kind==="apps"?apps.source(p.split("/")[1]):fm.readString(it.abs);
    check(typeof s==="string"&&s.length<=maxText&&!s.includes("\x00")&&!s.includes("\uFFFD"),"文本编码或大小不支持");
    if(actor==="ai")check(!secretText(s),"文件可能含凭据，已禁止外发");
    return s;
  }
  function image(p){
    const it=info(p);
    check(imageType(p)&&!it.dir&&it.abs&&it.kb!=null&&it.kb<=3072,"图片上限 3 MB");
    return "data:image/"+leaf(p).split(".").pop().toLowerCase().replace(/^jpg$/,"jpeg")+";base64,"+fm.read(it.abs).toBase64String();
  }
  // Inspect entire subtrees before copying. Hidden/protected descendants block bulk operations.
  function budget(abs){
    const pending=[abs];let total=0,n=0;
    while(pending.length){
      const a=pending.pop();check(++n<=500,"单次最多处理 500 项");
      if(fm.isDirectory(a)){
        const entries=fm.listContents(a);check(entries.length+pending.length+n<=500,"目录过大");
        for(const name of entries){clean(name);pending.push(join(a,name));}
      }else{
        const kb=fm.fileSize(a);check(kb!=null&&kb>=0,"无法核对文件大小");
        total+=kb;check(total<=settings.backupMB*1024,"超出单次备份限额");
      }
    }
  }
  const writable=(p,actor,create=false)=>{
    const item=info(p,actor,create);
    check(item.kind==="workspace"&&p!=="workspace" || item.kind==="data"&&p.split("/").length>=3,"此位置受保护");
    return item;
  };
  async function change(op,p,args={},actor="user"){
    clean(p);
    if(p.startsWith("apps/")){
      check(op==="write"&&!info(p,actor).dir,"应用只能写入草稿");
      if(own(args,"expected"))check(read(p,actor)===args.expected,"文件已变化，请重新打开");
      return apps.edit(p.split("/")[1],args.text,actor);
    }
    check(["write","mkdir","delete","copy","move","import","restore"].includes(op),"不支持此操作");
    const src=op==="copy"?info(p,actor):writable(p,actor,["write","mkdir","import","restore"].includes(op));
    const dest=op==="copy"||op==="move"?writable(args.to,actor,true):null;
    check(src.abs&&(!dest||dest.missing&&!args.to.startsWith(p+"/")),"目标已存在或路径无效");
    check(!["mkdir","import"].includes(op)||src.missing,"目标已存在");
    check(!args.createOnly||src.missing,"文件已存在");
    if(op==="write"){
      check(textType(p)&&typeof args.text==="string"&&args.text.length<=maxText&&!src.dir,"需要受支持的文本文件");
      if(/\.json$/i.test(p)){try{JSON.parse(args.text);}catch(_){fail("JSON 格式错误");}}
    }
    if(op==="restore")check(src.missing||!src.dir&&!fm.isDirectory(args.backup),"同名目录已存在，请先移开");
    if(src.kind==="documents")check(op==="copy"&&!src.dir&&dest.kind==="workspace","外部文档仅可逐个复制至工作区");
    if(op==="delete"||op==="restore"||src.kind==="data"||dest&&dest.kind==="data"){
      check(await approve(op==="delete"?"移入回收站？":op==="restore"?"恢复本机备份？":"涉及应用数据",
        [actor==="ai"?"来自 AI 的文件操作": "本机文件操作",op,p,args.to||"","已有内容会先备份。修改应用数据可能导致应用无法读取。"].join("\n"),"确认",true),"已取消");
    }
    if(own(args,"expected"))check(!src.missing&&read(p,actor)===args.expected,"文件已变化，请重新打开");
    check(src.missing?!exists(src.abs):exists(src.abs),"文件已变化");
    if(dest)check(!exists(dest.abs),"目标已存在");
    if(!src.missing)budget(src.abs);
    if(op==="import"||op==="restore")budget(args.backup);
    const row=begin(actor,op,p,args.to||"",{created:!!src.missing});
    const backup=file("vault/"+row.id),tmp=backup+".stage",old=backup+".old";
    try{
      if(op==="delete"){fm.move(src.abs,backup);row.backup=true;}
      else if(op==="mkdir")fm.createDirectory(src.abs,false);
      else if(dest){
        if(op==="move"){fm.copy(src.abs,backup);row.backup=true;fm.move(src.abs,dest.abs);}
        else {fm.copy(src.abs,tmp);fm.move(tmp,dest.abs);}
      }else{
        if(op==="write"){
          fm.writeString(tmp,args.text);
          check(fm.readString(tmp)===args.text&&fm.fileSize(tmp)<=128,"内容过大或写入失败");
        }else fm.copy(args.backup,tmp);
        if(!src.missing){
          fm.copy(src.abs,backup);row.backup=true;
          fm.move(src.abs,old);
        }
        try{fm.move(tmp,src.abs);}catch(e){if(exists(old)&&!exists(src.abs))fm.move(old,src.abs);throw e;}
        if(exists(old))fm.remove(old);
      }
      end(row);return {ok:true,id:row.id,path:p,to:row.to};
    }catch(e){end(row,"failed");throw e;}
    finally{if(exists(tmp))fm.remove(tmp);}
  }
  async function restore(id,actor="user"){
    if(id==="last"&&actor==="ai"){
      const last=db.history().find(r=>r.actor==="ai"&&r.status==="ok"&&(r.created||r.backup||r.op==="copy"));
      check(last,"没有 AI 文件操作可恢复");
      id=last.id;
    }
    const row=db.json(db.event(id),null);
    check(row&&row.id===id&&row.status==="ok","记录不可恢复");
    if(row.op==="move"){
      const dest=writable(row.to,actor,true);
      if(!dest.missing){
        check(await approve("撤销移动？",row.to+" 的当前内容将移回 "+row.path,"移回"),"已取消");
        return change("move",row.to,{to:row.path},actor);
      }
      check(writable(row.path,actor,true).missing,"原路径已被占用");
    }
    if(row.op==="copy"||row.created)return change("delete",row.to||row.path,{},actor);
    check(row.backup&&exists(file("vault/"+id)),"没有可用备份");
    return change("restore",row.path,{backup:file("vault/"+id)},actor);
  }
  async function transfer(op,p){
    const it=info(p);
    if(op==="import"){
      check(it.dir&&it.kind==="workspace","请在工作区导入");
      const paths=await DocumentPicker.open(["public.data"]);
      if(!paths||!paths.length)return;
      const src=paths[0];check(!fm.isDirectory(src),"仅能导入文件");
      return change("import",p+"/"+clean(leaf(src)),{backup:src});
    }
    check(!it.dir&&it.abs&&["export","share"].includes(op),"请选择普通文件");
    check(await approve("导出本机内容？",p,"继续"),"已取消");
    if(op==="export")return DocumentPicker.export(it.abs);
    budget(it.abs);
    return ShareSheet.present([textType(p)?read(p):imageType(p)?fm.readImage(it.abs):fm.read(it.abs)]);
  }
  return {list,walk,info:p=>meta(info(p)),read,image,change,restore,transfer,stat:(p,actor)=>meta(info(p,actor))};
}
