function createSession(ctx,standalone=false) {
  const db=openStore(ctx),c=db.settings,apps=versions(db,!!ctx.localVersions,ask);
  const fs=files(db,apps,ask),core=intelligenceCore(db,fs);
  let screen="chat",path="",query="",offset=0,chat="",messages=[],ref="",turn=null;
  let original=null,prompt="",notice="",reviewId="",pendingInput="",settingsDraft=null,pageStack=[];
  const chatPath=id=>{
    check(/^[a-z0-9]+-[a-z0-9]+$/.test(id),"对话编号无效");
    return db.file("chats/"+id+".json");
  };
  const saveChat=()=>{
    if(!chat)chat=token();
    db.put(chatPath(chat),{schema:1,id:chat,at:Date.now(),title:messages[0].content.slice(0,42),messages});
  };
  function chats(){
    const entries=db.fm.listContents(db.file("chats")).filter(n=>/^[a-z0-9]+-[a-z0-9]+\.json(?:\.bak)?$/.test(n));
    return [...new Set(entries.map(x=>x.split(".")[0]))].map(id=>{
      const {title,at}=db.json(chatPath(id),{});return {id,title,at};
    }).sort((a,b)=>b.at-a.at);
  }
  function navigate(p){fs.info(p);pendingInput="";path=p;query="";offset=0;pageStack=[];original=null;screen="files";}
  async function invoke(msg){
    const {op,v}=msg;
    if(screen==="chat"&&!turn&&typeof msg.composer==="string"&&msg.composer.length<=6000&&!secretText(msg.composer))prompt=msg.composer;
    check(!turn||["cancel","step","send"].includes(op),"请先结束当前任务");
    switch(op){
      case "tab":
        check(["chat","files","history","settings","chats","more"].includes(v),"未知页面");
        screen=v;offset=0;pageStack=[];break;
      case "open":navigate(v);break;
      case "page":check(Number.isInteger(v)&&v>=0,"无效页码");if(v>offset)pageStack.push(offset);else if(pageStack.length&&v===pageStack[pageStack.length-1])pageStack.pop();offset=v;break;
      case "search":query=String(v).trim().slice(0,100);offset=0;pageStack=[];break;
      case "mkdir":case "new":{
        check(!v.includes("/")&&v,"名称无效");
        const to=path+"/"+v;
        if(op==="new")await fs.change("write",to,{createOnly:true,text:/\.json$/i.test(v)?"{}":""});
        else await fs.change(op,to);
        navigate(to);break;
      }
      case "edit":{
        check(original!==null,"请重新打开文件");
        const [i,j,t]=v;
        check(Number.isInteger(i)&&Number.isInteger(j)&&i>=0&&i<=j&&j<=original.length&&typeof t==="string","编辑范围无效");
        const text=original.slice(0,i)+t+original.slice(j);pendingInput=text;
        await fs.change("write",path,{text,expected:original});pendingInput="";
        if(path.startsWith("apps/")){reviewId=path.split("/")[1];screen="review";}
        else notice="已保存，上一版可在操作记录中恢复";
        break;
      }
      case "delete":await fs.change("delete",path);navigate(parent(path));break;
      case "copy":case "move":case "rename":{
        if(op==="rename")check(!v.includes("/")&&v,"名称无效");
        const to=op==="rename"?parent(path)+"/"+v:v;
        await fs.change(op==="copy"?"copy":"move",path,{to});navigate(to);break;
      }
      case "import":case "export":case "share":await fs.transfer(op,path);break;
      case "restore":await fs.restore(v);notice="恢复操作已完成";break;
      case "reopen":reviewId=await apps.reopen(v);screen="review";break;
      case "review":reviewId=v;apps.review(v);screen="review";break;
      case "activate":case "archive":case "original":
        await apps.switchTo(reviewId,op,v);notice="已完成，下次打开应用时生效";break;
      case "reference":ref=path;screen="chat";break;
      case "detach":ref="";break;
      case "newchat":messages=[];chat=ref=prompt="";screen="chat";break;
      case "load":{const saved=db.json(chatPath(v),{}).messages;check(Array.isArray(saved),"记录损坏");messages=saved;chat=v;ref=prompt="";screen="chat";break;}
      case "removechat":{
        const p=chatPath(v);
        if(await ask("移到本地回收站？","本次对话将从列表移除。","移除",true)){
          const row=db.begin("user","chat-delete",v,"");
          db.put(db.file("vault/"+row.id+".json"),db.json(p,null));
          for(const f of [p,p+".bak"])if(db.exists(f))db.fm.remove(f);
          db.end(row);
          if(v===chat){chat=prompt=ref="";messages=[];}
        }
        break;
      }
      case "restorechat":{
        const r=db.json(db.event(v),null);check(r&&r.op==="chat-delete"&&r.status==="ok","记录无效");
        const p=chatPath(r.path);check(!db.exists(p),"对话已存在");
        db.put(p,db.json(db.file("vault/"+v+".json"),null));notice="已恢复到对话列表";break;
      }
      case "configure":{
        const next={schema:1};
        for(const k of ["url","model","prompt","temperature","rounds","context","backupMB","tools","appData","documents"])next[k]=v[k];
        try{validateSettings(next);}catch(e){settingsDraft=next;throw e;}
        if(next.appData&&!c.appData||next.documents&&!c.documents||next.tools&&!c.tools){
          check(await ask("确认扩展权限","应用数据可能包含账本或私人消息。工具必须经你确认才执行，发送内容会先显示预览。","允许"),"已取消");
        }
        db.put(db.file("settings.json"),next);Object.assign(c,next);settingsDraft=null;notice="已保存";break;
      }
      case "key":{
        check(c.url,"先保存服务地址");
        const a=new Alert();a.title="API Key";a.message="只保存到 Keychain，绑定 "+c.url;
        a.addSecureTextField("新密钥","");a.addAction("保存");a.addDestructiveAction("删除已存密钥");a.addCancelAction("取消");
        const n=await a.presentAlert();
        if(n===0){const key=a.textFieldValue(0).trim();check(key&&!/\s/.test(key),"密钥无效");Keychain.set(keyName,JSON.stringify({url:c.url,key}));}
        if(n===1&&Keychain.contains(keyName))Keychain.remove(keyName);
        break;
      }
      case "test":check(await ask("测试连接",c.url+" · 仅发送 Reply OK."),"已取消");await core.test();notice="连接成功";break;
      case "prepare":{
        prompt=v;check(c.url&&c.model,"请先配置模型与服务地址");
        if(ref==="data"||ref.startsWith("data/"))check(await ask("引用应用数据？",ref+" 将进入发送预览，请核对隐私内容。"),"已取消");
        turn=core.start(messages,v,ref);turn.first=true;break;
      }
      case "cancel":turn=null;notice="已停止后续请求与工具";break;
      case "send":{
        check(turn&&!turn.queue.length,"没有待发送的内容");
        const cancelled=ctx.cancelled||(()=>false);
        try{
          if(turn.first){
            messages.push({role:"user",content:prompt,ref});turn.first=false;
            saveChat();prompt=ref="";
          }
          const answer=await core.next(turn);
          if(await cancelled()){turn=null;notice="已忽略返回内容";break;}
          if(answer)messages.push({role:"assistant",content:answer});
          if(!turn.queue.length)turn=null;
          saveChat();
        }catch(e){turn=null;throw e;}
        break;
      }
      case "step":{
        check(turn&&turn.queue.length,"没有待执行工具");
        const request=parseTool(turn.queue[0]);
        if(request.name==="read_file"&&request.a.path.startsWith("data/"))
          check(await ask("读取私人应用数据？",request.a.path+" 将进入发送预览。仔细核对内容后再发送。","读取"),"已取消");
        const out=await core.step(turn);
        messages.push({role:"trace",content:out.name+(out.ok?" · 已执行":" · 失败或受保护")+(request.a.path?" · "+request.a.path:"")});
        saveChat();break;
      }
      default:fail("未知动作");
    }
  }
  function snapshot(){
    const m={screen,standalone,notice,path,enhanced:!!ctx.readPayload,canStop:!!ctx.cancelled};
    if(screen==="chat"){
      Object.assign(m,{messages,ref,prompt,url:c.url,model:c.model,context:c.context,tools:c.tools});
      if(turn)m.pending=turn.queue.length?{tool:parseTool(turn.queue[0]),left:turn.queue.length}:
        {outbound:turn.messages,first:turn.first};
    }
    if(screen==="settings")Object.assign(m,{settings:settingsDraft||c,hasKey:!!keyFor(c.url)});
    if(screen==="chats")m.chats=chats();
    if(screen==="history"){
      const rows=db.history();m.rows=rows.slice(offset,offset+60).map(r=>({...r,archived:["activate","archive","draft"].includes(r.op)&&db.exists(db.file("vault/"+r.id+".json"))}));m.offset=offset;m.prev=pageStack.length?pageStack[pageStack.length-1]:null;m.next=rows.length>offset+60?offset+60:null;
    }
    if(screen==="review")m.review=apps.review(reviewId);
    if(screen==="files"){
      const it=fs.info(path);m.item=it;
      if(it.dir){
        Object.assign(m,query?fs.walk(path,query,"user"):fs.list(path,"user",offset),{query,offset,prev:pageStack.length?pageStack[pageStack.length-1]:null});

      }else{
        if(textType(path)){
          try{
            if(original===null)original=fs.read(path);
            m.text=pendingInput||original;if(pendingInput)m.original=original;
          }catch(e){m.notice=e.message;}
        }else if(imageType(path)){
          try{m.img=fs.image(path);}catch(e){m.notice=e.message;}
        }
      }
      if(path.startsWith("apps/"))m.appId=path.split("/")[1];
    }
    return m;
  }
  return async action=>{
    notice="";
    try{
      if(action!=="show"){
        const raw=action==="payload"&&ctx.readPayload?await ctx.readPayload():decodeAction(action);
        check(typeof raw==="string"&&raw.length<260000,"操作内容过长");
        const msg=JSON.parse(raw);
        await invoke(msg);
        if(["edit","open","tab","delete"].includes(msg.op))original=null,pendingInput="";
      }
    }catch(e){notice=publicError(e);}
    try{return markup(snapshot());}catch(e){
      screen="files";path=query="";offset=0;turn=null;notice=publicError(e);return markup(snapshot());
    }
  };
}
function publicError(e){
  const message=String(e.message||"操作失败");
  return /[\u4e00-\u9fff]/.test(message)&&!message.includes("/var/")?message.slice(0,200):"操作失败，请检查文件、参数或宿主权限";
}
function decodeAction(action){
  check(/^x(?:[0-9a-f]{4})+$/.test(action)&&action.length<=50001,"动作无效或过长");
  return action.slice(1).replace(/.{4}/g,h=>String.fromCharCode(parseInt(h,16)));
}
async function run(ctx){
  const web=new WebView();
  let closed=false,busy=false,queued=null,wake=null;
  ctx.readPayload=()=>web.evaluateJavaScript("window.inalPayload",false);
  ctx.cancelled=async()=>closed||await web.evaluateJavaScript("!!window.inalStop",false);
  const handle=createSession(ctx,true);
  const doc=h=>'<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light dark"></head><body style="margin:0">'+h+'</body></html>';
  web.shouldAllowRequest=req=>{
    if(req.url==="https://inal.invalid/intelligence/payload"&&!closed&&!busy){
      busy=true;
      if(wake){const f=wake;wake=null;f("payload");}else queued="payload";
    }
    return req.url==="about:blank"||String(req.url).startsWith("data:image/");
  };
  await web.loadHTML(doc(await handle("show")));
  const end=web.present(true).then(()=>{closed=true;return null;});
  while(!closed){
    const a=await Promise.race([end,queued?Promise.resolve(queued):new Promise(r=>wake=r)]);
    queued=null;if(!a||closed)break;
    const html=await handle(a);if(closed)break;
    await web.loadHTML(doc(html));busy=false;
  }
}
run.inline=async(ctx,action)=>{
  if(action==="show")ctx.intelligenceSession=createSession(ctx);
  return ctx.intelligenceSession(action);
};
module.exports=run;
