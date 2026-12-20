function markup(model){
  const safe=JSON.stringify(model).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");
  return '<style>'+INTELLIGENCE_CSS+'</style><div id="ii" lang="zh-CN"></div><script>('+client.toString()+')('+safe+');</script>';
}
function client(m){
  const el=document.getElementById("ii"),$=id=>el.querySelector("#"+id);
  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
  const icons={back:"m15 5-7 7 7 7",more:"M5 12h.1M12 12h.1M19 12h.1",plus:"M12 5v14M5 12h14",
    arrow:"M12 19V5m-6 6 6-6 6 6",folder:"M3 5h7l2 2h9v13H3z",file:"M6 3h8l4 4v14H6zM9 12h6m-6 4h5",
    chat:"M4 4h16v13H9l-5 4zM8 9h8m-8 4h4",clock:"M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9M12 7v5l3 2",
    edit:"m15 6 3 3M5 16l-1 4 4-1L20 7l-3-3ZM12 20h8",settings:"M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z",
    next:"m9 6 6 6-6 6",search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",close:"M6 6l12 12M6 18 18 6"};
  const ico=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" ${k==="more"?'style="stroke-width:4"':""}><path d="${icons[k]}"/></svg>`;
  const btn=(op,v,label,cls="",icon="")=>`<button class="${cls}" data-ii="${op}" data-v="${esc(v)}" aria-label="${esc(label)}">${icon?ico(icon):esc(label)}</button>`;
  const row=(op,v,label,sub,icon)=>`<button class="row" data-ii="${op}" data-v="${esc(v)}">${ico(icon)}<span>${esc(label)}<small>${esc(sub)}</small></span>${ico("next")}</button>`;
  const title=p=>({"":"本机文件",apps:"应用代码",workspace:"工作区",data:"应用数据",documents:"本地文档"})[p]||p.split("/").pop();
  const date=t=>t?new Date(t).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}):"";
  const size=k=>k==null?"":k<1?Math.round(k*1024)+" B":k<1024?k.toFixed(1)+" KB":(k/1024).toFixed(1)+" MB";
  const md=s=>esc(s).split(/```/).map((v,i)=>i%2?"<pre>"+v+"</pre>":v.replace(/^#{1,4} (.+)$/gm,"<strong>$1</strong>").replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/`([^`\n]+)`/g,"<code>$1</code>").replace(/^- /gm,"• ")).join("");
  const screen=m.screen,p=m.path,up=p.split("/").slice(0,-1).join("/");
  let body="",bar="",foot="",waiting=false;
  const top=(back,t,extra="")=>back+"<strong>"+esc(t)+"</strong><div class='end'>"+(extra||"<span style='width:44px'></span>")+"</div>";
  const back=(to="more")=>btn("tab",to,"返回","","back");
  if(screen==="chat"||screen==="files"){
    bar=(m.standalone?btn("tab","chats","对话列表","","clock"):btn("home","","返回 INAL","","back"))+
      '<div class="switch">'+btn("tab","chat","对话",screen==="chat"?"on":"")+btn("tab","files","文件",screen==="files"?"on":"")+'</div>'+btn("tab","more","更多","","more");
  }
  if(screen==="more"){
    bar=top(back("chat"),"Intelligence");
    body=row("newchat","","新建对话","","edit")+row("tab","chats","历史对话","","chat")+row("tab","history","操作记录与回收站","","clock")+row("tab","settings","设置","模型、权限与备份","settings");
  }
  if(screen==="chat"){
    if(!m.messages.length&&!m.pending){
      const petals=Array.from({length:9},(_,i)=>`<ellipse cx="36" cy="25" rx="12" ry="21" transform="rotate(${40*i} 36 36)"/>`).join("");
      body=`<div class="empty"><svg class="mark" viewBox="0 0 72 72">${petals}</svg><h2>Intelligence</h2><p class="sub">${esc(m.model||"文件保存在这台设备上")}</p>${!m.model?btn("tab","settings","连接模型","pill"):""}</div>`;
    }else body=m.messages.map(x=>`<div class="msg ${x.role==="user"?"user":x.role==="trace"?"trace":"answer"}">${x.ref?"<small>"+esc(x.ref)+"</small><br>":""}${x.role==="assistant"?md(x.content):esc(x.content)}</div>`).join("");
    if(m.pending){
      const t=m.pending.tool;
      bar=top(btn("cancel","","停止","","close"),t?"确认本机操作":"发送预览");
      body+=t?`<h3>${esc(t.name)}</h3><pre>${esc(JSON.stringify(t.a,null,2))}</pre><p class="sub">剩余 ${m.pending.left} 项，每次仅执行本项。写入应用代码只会产生草稿。</p>`:
        `<h3>即将发送给 ${esc(m.model)}</h3><small>${esc(m.url)} · ${m.tools?"附工具定义":"未开放工具"}</small>`+
        m.pending.outbound.map(x=>`<details ${x.role==="user"||x.role==="tool"?"open":""}><summary>${({system:"系统提示",user:"输入与引用",assistant:"模型回复",tool:"本机工具结果"})[x.role]}</summary><pre>${esc(x.content)}${x.tool_calls?esc(JSON.stringify(x.tool_calls)):""}</pre></details>`).join("");
      foot=`<div class="line shelf">${btn("cancel","","停止") +btn(t?"step":"send","",t?"执行这一步":"确认发送","solid")}</div>`;
    }else{
      foot=`<div>${m.ref?btn("detach","","×  "+m.ref,"sub"):""}<div class="compose">${btn("tab","files","引用文件","","plus")}<textarea rows="1" id="prompt" placeholder="发消息…" aria-label="消息">${esc(m.prompt)}</textarea><button class="solid" id="sendbtn" data-ii="prepare" data-v="" aria-label="发送" ${m.prompt.trim()?"":"disabled"}>${ico("arrow")}</button></div></div>`;
    }
  }
  if(screen==="files"){
    const it=m.item,can=/^(workspace|data)\//.test(p),work=p==="workspace"||p.startsWith("workspace/");
    if(p)bar=top(btn("open",up,"上一级","","back"),title(p),btn("tab","chat","对话","","chat"));
    body=(!p?"<h2>本机文件</h2>":"<small>"+esc(p)+"</small>")+(it.modified?"<p class='sub'>"+size(it.kb)+"　"+date(it.modified)+"</p>":"");
    if(it.dir){
      body+=`<div class="search"><input type="search" aria-label="搜索" placeholder="搜索当前目录" id="q" value="${esc(m.query)}">${m.query?btn("clearsearch","","清除","pill"):""}${btn("search","","搜索","","search")}</div>`;
      if(work)body+='<div class="line">'+btn("new","","新建文件")+btn("mkdir","","新建文件夹")+btn("import","","导入")+'</div>';
      const tips={workspace:"本机可读写 · 支持导入",apps:"原版、草稿与本地版本",documents:"手动浏览 · 只读",data:"需确认写入 · 含私人数据"};
      body+=m.rows.map(x=>row("open",x.path,title(x.path),m.query?x.path:tips[x.path]||[x.draft?"草稿":x.local?"本地版":"",x.version?"v"+x.version:"",size(x.kb),date(x.modified)].filter(Boolean).join("   "),x.dir?"folder":"file")).join("")||'<p class="sub">没有可显示的项目</p>';
      if(m.truncated)body+="<small>仅展示部分结果，请缩小范围。</small>";
      if(m.prev!=null)body+=btn("page",m.prev,"上一页");if(m.offset)body+=btn("page","0","首页");
      if(m.next!=null)body+=btn("page",m.next,"下一页");
    }
    if(m.img)body+='<img alt="图片预览" src="'+esc(m.img)+'">';
    if(m.text!=null){
      const editable=can||it.kind==="apps";
      body+=`<textarea id="code" aria-label="文件内容" spellcheck="false" autocapitalize="off" autocorrect="off" ${editable?"":"readonly"}></textarea>`;
      if(editable)body+=btn("edit","",m.appId?"保存草稿":"保存","solid");
    }
    let actions="";
    if(m.appId)actions+=btn("review",m.appId,"版本与差异");
    if(p&&it.kind!=="documents")actions+=btn("reference","","引用到对话");
    if(!it.dir&&!m.appId)actions+=btn("export","","导出")+btn("share","","分享");
    if(can||!it.dir&&it.kind==="documents")actions+=btn("copy","","复制");
    if(can&&!(it.kind==="data"&&p.split("/").length===2))actions+=btn("move","","移动")+btn("rename","","重命名")+btn("delete","","删除","danger");
    body+='<div class="flat">'+actions+'</div>';
  }
  if(screen==="review"){
    const r=m.review;
    bar=top(back("files"),r.id);
    body=`<h2>${r.local?"本地版":"原版"} · ${esc(r.version)}</h2><small>上游 ${esc(r.base)}<br>当前 ${esc(r.rev)}</small>`;
    if(r.broken)body+="<p>本地版缺失或上游已变化。先恢复原版，再核对草稿。</p>";
    if(!r.enabled)body+="<p>请在 INAL 设置中检查系统更新并重新打开，使用 Nexus 0.3.9 或以上版本启用草稿。</p>";
    if(r.draft){
      body+=`<h3>${r.stale?"基线已变化，请先归档":"草稿 · 从第 "+r.line+" 行开始"}</h3><small>原内容</small><pre>${esc(r.before)}</pre><small>修改后</small><pre>${esc(r.after)}</pre>`;
      if(r.enabled&&!r.stale)body+=btn("activate",r.draft,"启用修改版","solid");
      body+=btn("archive",r.draft,"归档草稿","pill");
    }else body+="<p>当前没有待审草稿。</p>";
    if(r.local&&r.enabled)body+=btn("original",r.draft||r.rev,"恢复原版","pill");
  }
  if(screen==="chats"){
    bar=top(back(),"历史对话",btn("newchat","","新建","","edit"));
    body=m.chats.map(x=>`<div class="line"><button style="flex:1;justify-content:flex-start;text-align:left" data-ii="load" data-v="${esc(x.id)}">${esc(x.title)}</button>${btn("removechat",x.id,"删除","danger")}</div>`).join("")||"<p>还没有对话。</p>";
  }
  if(screen==="history"){
    bar=top(back(),"操作记录");
    const ops={write:"写入",move:"移动",copy:"复制",import:"导入",restore:"恢复",delete:"回收站",mkdir:"新建目录",draft:"保存草稿",activate:"启用版本",original:"恢复原版",archive:"归档","chat-delete":"移除对话"};
    body=m.rows.map(x=>{
      const restore=x.status==="ok"&&(x.backup||x.created||x.op==="copy"||x.op==="chat-delete");
      return `<div class="row"><span>${esc(ops[x.op]||x.op)} · ${esc(x.path)}${x.to?" → "+esc(x.to):""}<small>${date(x.at)} · ${x.actor==="ai"?"AI":"本人"} · ${({ok:"成功",failed:"失败",pending:"未完成"})[x.status]}</small></span>${restore?btn(x.op==="chat-delete"?"restorechat":"restore",x.id,x.created||x.op==="copy"?"撤销":"恢复","pill"):x.archived?btn("reopen",x.id,"转为草稿","pill"):x.path.startsWith("apps/")?btn("review",x.path.split("/")[1],"版本"):""}</div>`;
    }).join("")||"<p>还没有操作记录。</p>";
    if(m.prev!=null)body+=btn("page",m.prev,"上一页");else if(m.offset)body+=btn("page",Math.max(0,m.offset-60),"上一页");
    if(m.next!=null)body+=btn("page",m.next,"下一页");
  }
  if(screen==="settings"){
    bar=top(back(),"设置",btn("configure","","保存"));
    const c=m.settings;
    const field=(key,label,type="text",hint="")=>`<label>${label}<input id="${key}" type="${type}" value="${esc(c[key])}" placeholder="${hint}" autocapitalize="none" autocorrect="off" step="any"></label>`;
    const flag=(key,label)=>`<label class="row">${label}<input type="checkbox" id="${key}" ${c[key]?"checked":""}></label>`;
    body="<h3>OpenAI 兼容服务</h3>"+field("url","Base URL","url","https://…/v1")+field("model","模型名称")+
      '<div class="line">'+btn("key","",m.hasKey?"更换密钥":"设置 API Key","pill")+btn("test","","测试连接")+"</div><small>请先保存地址和模型。修改地址后需重新设置密钥。</small>"+
      '<label>系统提示<textarea id="promptConfig" rows="3">'+esc(c.prompt)+"</textarea></label>"+
      field("temperature","温度 · 0–2","number")+field("context","上下文消息数 · 1–30","number")+field("rounds","每轮工具次数 · 1–12","number")+
      "<h3>本地权限</h3>"+flag("tools","允许模型请求工具")+flag("appData","开放其他应用的数据目录")+flag("documents","浏览其他本地文档 · 仅本人")+
      field("backupMB","单次备份上限 · 1–64 MB","number")+"<small>覆盖前始终备份。超出上限会停止操作。回收站与备份保留在本机。</small>";
  }
  el.innerHTML=`<div class="bar">${bar}</div><div id="notice" class="toast" role="status" ${m.notice?"":"hidden"}>${esc(m.notice)}</div><div class="scroll" id="scroll">${body}</div>${foot}`;
  const notify=(t,sticky)=>{const n=$("notice");n.hidden=false;n.textContent=t;clearTimeout(n._t);if(!sticky)n._t=setTimeout(()=>{n.hidden=true;},3600);};
  const notifyAction=(t,label,fn)=>{notify(t,true);const b=document.createElement("button");b.textContent=label;b.className="pill";b.style.marginLeft="8px";b.onclick=fn;$("notice").appendChild(b);};
  if(m.notice)notify(m.notice);
  if($("code"))$("code").value=m.text;
  if($("prompt")){
    const adapt=()=>{const a=$("prompt");a.style.height="44px";a.style.height=Math.min(130,a.scrollHeight)+"px";const s=$("sendbtn");if(s)s.disabled=!a.value.trim();};
    $("prompt").addEventListener("input",adapt);adapt();
  }
  if(screen==="chat"&&!m.pending){const sc=$("scroll");let restored=false;
    try{const saved=JSON.parse(sessionStorage.getItem("ii-scroll")||"null");
      if(saved&&saved.n===m.messages.length){sc.scrollTop=saved.top;restored=true;}}catch(e){}
    if(!restored)sc.scrollTop=sc.scrollHeight;
    sc.addEventListener("scroll",()=>{try{sessionStorage.setItem("ii-scroll",JSON.stringify({n:m.messages.length,top:sc.scrollTop}));}catch(e){}},{passive:true});}
  if(m.pending)$("scroll").scrollTop=Math.max(0,($("scroll").querySelector("h3")||el).offsetTop-200);
  function resize(){
    const view=window.visualViewport;
    if(view){el.style.height=view.height+"px";el.style.top=view.offsetTop+"px";el.style.bottom="auto";}
  }
  if(window.visualViewport){visualViewport.addEventListener("resize",resize);visualViewport.addEventListener("scroll",resize);resize();}
  const dirty=()=>$("code")&&$("code").value!==m.text;
  if($("code"))$("code").addEventListener("input",()=>el.toggleAttribute("data-no-edge-back",dirty()));
  if(m.pending)el.setAttribute("data-no-edge-back","");
  const settingsDirty=()=>{if(screen!=="settings")return false;const c=m.settings;
    for(const k of ["url","model","temperature","context","rounds","backupMB"])if($(k)&&$(k).value.trim()!==String(c[k]))return true;
    if($("promptConfig")&&$("promptConfig").value!==c.prompt)return true;
    for(const k of ["tools","appData","documents"])if($(k)&&$(k).checked!==!!c[k])return true;
    return false;};
  function dispatch(op,v){
    if(waiting)return;
    if(op==="home"){
      const b=document.createElement("button");b.hidden=true;b.dataset.command="home";el.appendChild(b);b.click();return;
    }
    let raw=JSON.stringify({op,v,...($("prompt")&&$("prompt").value&&["tab","detach"].includes(op)?{composer:$("prompt").value}:{})}),action="payload";
    if(m.enhanced)window.inalPayload=raw;
    else{
      if(raw.length>12500)return notify("修改太长，请分段编辑或使用独立入口。");
      action="x";for(let i=0;i<raw.length;i++)action+=raw.charCodeAt(i).toString(16).padStart(4,"0");
    }
    waiting=true;el.setAttribute("aria-busy","true");
    const slow=["send","test","step"].includes(op);
    const wt=setTimeout(()=>{if(waiting){waiting=false;if(el.removeAttribute)el.removeAttribute("aria-busy");notify("等待超时，可重试；若操作已生效请勿重复提交。",true);}},slow?90000:20000);if(wt&&wt.unref)wt.unref();
    if(!slow)notify("处理中…",true);
    if(op==="send"||op==="test"){
      notify("正在等待模型…");
      if(m.canStop&&op==="send"){
        const stop=document.createElement("button");stop.textContent="停止";
        stop.onclick=()=>{window.inalStop=true;if(!m.standalone)location.href="https://inal.invalid/intelligence/stop";notify("已停止后续操作，等待当前请求结束。");};$("notice").appendChild(stop);
      }
    }
    if(m.standalone)location.href="https://inal.invalid/intelligence/payload";
    else {const b=document.createElement("button");b.hidden=true;b.dataset.appAction=action;el.appendChild(b);b.click();}
  }
  function input(op,label,value){
    const panel=document.createElement("div");panel.className="shelf";panel.setAttribute("data-no-edge-back","");
    panel.innerHTML=`<label>${esc(label)}<input autocapitalize="off" autocorrect="off"></label><div class="line"><button>取消</button><button class="solid">确定</button></div>`;
    const a=panel.querySelector("input");a.value=value;
    const buttons=panel.querySelectorAll("button");buttons[0].onclick=()=>panel.remove();
    const submit=()=>{const v=a.value.trim();
      if(!v||(["new","mkdir","rename"].includes(op)&&(v.includes("/")||v==="."||v===".."))){notify("名称无效：不能为空、不能含 /",true);a.focus();return;}
      panel.remove();dispatch(op,["move","copy"].includes(op)?a.value.trim():v);};
    buttons[1].onclick=submit;
    a.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();submit();}if(e.key==="Escape")panel.remove();};
    el.querySelectorAll(".shelf").forEach(x=>x.remove());el.appendChild(panel);a.focus();a.select();
  }
  el.addEventListener("click",e=>{
    const b=e.target.closest("[data-ii]");if(!b||waiting)return;
    const op=b.dataset.ii;let v=b.dataset.v;
    if(op==="clearsearch"){$("q").value="";return dispatch("search","");}
    if(screen==="settings"&&op==="tab"&&settingsDirty()&&!b.dataset.confirmed){
      notifyAction("设置未保存，离开将丢失修改。","放弃修改",()=>{b.dataset.confirmed="1";b.click();});return;}
    if(["newchat","load"].includes(op)&&m.prompt&&m.prompt.trim()&&!b.dataset.confirmed){
      notifyAction("当前草稿未发送，继续将丢弃草稿。","丢弃草稿",()=>{b.dataset.confirmed="1";b.click();});return;}
    if(dirty()&&op!=="edit"){notify("请先保存改动，或再次打开原文。");$("notice").innerHTML+=" "+btn("discard","","放弃编辑");if(op!=="discard")return;$("code").value=m.text;el.removeAttribute("data-no-edge-back");notify("已放弃编辑");return;}
    if(["new","mkdir","rename","move","copy"].includes(op)){
      const to=op==="move"||op==="copy";
      return input(op,to?"完整目标路径（含文件名）":"名称",to?"workspace/"+title(p):op==="rename"?title(p):"");
    }
    if(op==="edit"){
      const a=m.original==null?m.text:m.original,t=$("code").value;let i=0,j=0;
      while(i<a.length&&i<t.length&&a[i]===t[i])i++;
      while(j<Math.min(a.length,t.length)-i&&a[a.length-1-j]===t[t.length-1-j])j++;
      v=[i,a.length-j,t.slice(i,t.length-j)];
    }
    if(op==="configure"){
      v={prompt:$("promptConfig").value,model:$("model").value.trim(),url:$("url").value.trim().replace(/\/+$/,"")};
      for(const k of ["temperature","rounds","backupMB","context"])v[k]=Number($(k).value);
      for(const k of ["appData","documents","tools"])v[k]=$(k).checked;
    }
    if(op==="search")v=$("q").value;
    if(op==="page")v=Number(v);
    if(op==="prepare")v=$("prompt").value;
    dispatch(op,v);
  });
  if($("q")){const q=$("q");
    q.onkeydown=e=>{if(e.key==="Enter")dispatch("search",q.value);};
    q.addEventListener("input",()=>{const t=q.value.trim().toLowerCase();
      el.querySelectorAll(".scroll .row[data-ii=open]").forEach(r=>{r.style.display=!t||r.textContent.toLowerCase().includes(t)?"":"none";});});
    if(m.query){q.focus();q.setSelectionRange(q.value.length,q.value.length);}}
}
