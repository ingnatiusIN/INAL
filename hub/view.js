// Hub renderer: source, bundled into the Nexus release.
function hubMarkup(model) {
  const e = v => String(v == null ? "" : v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmt = n => !Number.isSafeInteger(n)||n<0?"未提供":n<1024?n+" B":n<1048576?(n/1024).toFixed(1)+" KB":(n/1048576).toFixed(1)+" MB";
  const date = v => typeof v==="string" && /^\d{4}-\d{2}-\d{2}/.test(v)?v.slice(0,10):"未提供";
  const ico = a => {
    const paths={terminal:'<path d="m5 7 5 5-5 5m8 0h6"/>',wallet:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 9V6l14-3v3m4 5h-6a2 2 0 0 0 0 4h6"/>',book:'<path d="M12 6v15M3 4h4a5 5 0 0 1 5 3 5 5 0 0 1 5-3h4v15h-4a5 5 0 0 0-5 2 5 5 0 0 0-5-2H3Z"/>',camera:'<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="4"/><path d="m8 6 2-3h4l2 3"/>'};
    const path=Object.prototype.hasOwnProperty.call(paths,a.icon)?paths[a.icon]:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>';
    return '<span class="appicon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg></span>';
  };
  const apps=model.apps;
  const cmd=(label,op,id,confirm,cls)=>'<button class="'+(cls||"pill")+'" data-command="'+e(op)+'" data-id="'+e(id||"")+'"'+(confirm?' data-confirm="'+e(confirm)+'"':'')+'>'+e(label)+'</button>';
  const primary=a=>a.installed?cmd("打开","open",a.id):cmd("获取","install",a.id,"从 INAL 仓库安装 "+a.name+" "+a.version+"？");
  const row=a=>'<article class="app-row" data-search="'+e((a.name+" "+(a.description||"")).toLowerCase())+'"><button class="app-label" data-detail="'+e(a.id)+'">'+ico(a)+'<span class="app-text"><strong>'+e(a.name)+'</strong><small>'+e(a.description||"未提供简介")+'</small><small>v'+e(a.installed?a.installedVersion:a.version)+(a.update?' · 可更新':'')+'</small></span></button>'+primary(a)+'</article>';
  const updates=apps.filter(a=>a.installed&&a.update), installed=apps.filter(a=>a.installed);
  const list=arr=>arr.length?arr.map(row).join(""):'<div class="empty">暂无应用</div>';
  const details=apps.map(a=>'<section class="screen detail" data-detail-screen="'+e(a.id)+'" hidden><button class="back" data-back>‹ 返回</button><div class="detail-head">'+ico(a)+'<div><h1>'+e(a.name)+'</h1><p class="muted">'+e(a.description||"未提供简介")+'</p><div class="actions">'+primary(a)+(a.update?cmd("更新","install",a.id,"切换至 "+a.version+"？"):"")+'</div></div></div><div class="metrics"><div><small>发布版本</small><b>'+e(a.version)+'</b></div><div><small>安装包大小</small><b>'+e(fmt(a.packageSizeBytes))+'</b></div><div><small>发布日期</small><b class="date">'+e(date(a.publishedAt))+'</b></div></div><h2>关于此应用</h2><p class="copy">'+e(a.description||"未提供")+'</p><h2>数据与网络</h2><div class="card"><small>数据存储</small><p>'+e(a.storageDescription||"未提供")+'</p><small>网络需求</small><p>'+e(a.networkDescription||"未提供")+'</p></div><h2>版本动态</h2><div class="card"><strong>版本 '+e(a.version)+'</strong><p class="muted">'+e(date(a.publishedAt))+'</p><p class="copy">'+e(a.changelog||"未提供更新日志")+'</p></div>'+(a.installed?'<h2>应用管理</h2><div class="card"><p>已安装 v'+e(a.installedVersion)+'</p><div class="actions">'+(a.previousVersion?cmd("回滚至 "+a.previousVersion,"rollback",a.id,"切换到上一版本？数据不会回滚。"):"")+cmd("卸载","uninstall",a.id,"卸载应用并保留所有数据？","pill outline")+'</div></div>':'')+'</section>').join("");
  return '<section class="screen" data-screen="store"><div class="eyebrow">INAL / HUB</div><header><h1>探索</h1>'+cmd("刷新目录","refresh","","","pill outline")+'</header><div class="hero"><div class="eyebrow">PERSONAL APP LIBRARY</div><h2>你的应用，由你定义。</h2><p>本地优先 · 独立更新</p><div class="hero-mark">INAL.</div></div><label class="search"><span>⌕</span><input id="search" type="search" placeholder="搜索应用" aria-label="搜索应用"></label><h2>全部应用 <small>'+apps.length+'</small></h2><div id="store-list">'+list(apps)+'</div><div id="no-results" class="empty" hidden>没有匹配的应用</div></section>'+
    '<section class="screen" data-screen="library" hidden><div class="eyebrow">INAL / LIBRARY</div><header><h1>我的应用</h1>'+cmd("刷新目录","refresh","","","pill outline")+'</header><div class="summary"><b>'+installed.length+'</b><span>已安装</span><b>'+updates.length+'</b><span>可切换版本</span></div>'+(updates.length?'<h2>可用版本</h2>'+updates.map(a=>'<article class="app-row"><button class="app-label" data-detail="'+e(a.id)+'">'+ico(a)+'<span class="app-text"><strong>'+e(a.name)+'</strong><small>v'+e(a.installedVersion)+' → v'+e(a.version)+'</small></span></button>'+cmd("更新","install",a.id,"切换至 "+a.version+"？")+'</article>').join(""):"")+'<h2>已安装应用</h2>'+list(installed)+'</section>'+
    '<section class="screen" data-screen="settings" hidden><div class="eyebrow">INAL / SYSTEM</div><header><h1>设置</h1></header><div class="card"><small>运行环境</small><h2>Nexus '+e(model.version)+'</h2><p class="muted">本地优先 · GitHub 分发</p></div><h2>系统管理</h2><div class="setting-list"><button data-command="refresh">刷新应用目录 <span>›</span></button><button data-command="recovery">系统更新与恢复 <span>›</span></button><button data-command="native">原生备用菜单 <span>›</span></button></div><h2>外观与数据</h2><div class="setting-list"><div>外观 <span>跟随系统</span></div><div>更新模式 <span>手动确认</span></div><div>存储 <span>本地</span></div></div><p class="muted note">应用管理在当前页面执行。Origin 核心更新仍通过独立恢复菜单。AI、备份与自动更新尚未开放。</p></section>'+details;
}

// Both inward edge gestures navigate back. Pure classifier for smoke tests.
function hubEdgeBack(start,end,width) {
  if(!start||!end||!Number.isFinite(width)||width<100)return false;
  var dx=end.x-start.x,dy=end.y-start.y;
  var edge=Math.min(48,width*0.18);
  if(Math.abs(dx)<45||Math.abs(dy)>48||Math.abs(dx)<Math.abs(dy)*1.35)return false;
  return (start.x>=0&&start.x<=edge&&dx>0)||(start.x>=width-edge&&start.x<=width&&dx<0);
}

function hubClient(edgeBack) {
  var tab="store",detail="",pending=null,waiting=false,ticket=0;
  var main=document.getElementById("main"), status=document.getElementById("status"), modal=document.getElementById("confirm");
  var embedded=main.hasAttribute("data-inline");
  var indicator=document.getElementById("edge-feedback");
  tab=main.getAttribute("data-initial-tab")||"store";
  function showMessage(message){status.textContent=message||"";status.hidden=!message;}
  function render(reset){
    if(embedded)return;
    if(detail)main.setAttribute("data-can-back","");else main.removeAttribute("data-can-back");
    var screens=main.querySelectorAll("[data-screen],[data-detail-screen]"),found=false;
    for(var i=0;i<screens.length;i++)if(detail&&screens[i].getAttribute("data-detail-screen")===detail)found=true;
    if(detail&&!found)detail="";
    for(var j=0;j<screens.length;j++){var s=screens[j];s.hidden=detail?s.getAttribute("data-detail-screen")!==detail:s.getAttribute("data-screen")!==tab;}
    var nav=document.querySelectorAll("[data-tab]");
    for(var k=0;k<nav.length;k++)nav[k].setAttribute("aria-current",nav[k].getAttribute("data-tab")===tab?"page":"false");
    if(reset)window.scrollTo(0,0);
  }
  function filter(){
    var search=document.getElementById("search");if(!search)return;
    var q=search.value.toLowerCase().trim(),rows=main.querySelectorAll("#store-list [data-search]"),n=0;
    for(var i=0;i<rows.length;i++){rows[i].hidden=rows[i].getAttribute("data-search").indexOf(q)<0;if(!rows[i].hidden)n++;}
    document.getElementById("no-results").hidden=!q||n>0;
  }
  function send(op,id){
    if(waiting)return;waiting=true;
    showMessage(op==="recovery"||op==="native"?"请点左上角关闭按钮进入独立恢复或备用菜单。":"正在处理…");
    location.href="https://inal.invalid/command/"+encodeURIComponent(op)+"/"+encodeURIComponent(id||"_")+"?n="+(++ticket)+"&tab="+encodeURIComponent(tab);
  }
  // Edge feedback: one small element, no cached page or animation loop.
  var swipe=null,suppressClickUntil=0;
  function canBack(){return !waiting&&modal.hidden&&(embedded||!!detail);}
  function goBack(){
    if(!canBack())return false;
    if(embedded)send("home","");
    else{detail="";main.setAttribute("data-returning","");render(true);}
    return true;
  }
  function findTouch(list,id){
    for(var i=0;i<list.length;i++)if(list[i].identifier===id)return list[i];
    return null;
  }
  function hideFeedback(){
    indicator.removeAttribute("data-active");
    indicator.removeAttribute("data-ready");
    indicator.style.transform="";
  }
  function cancelSwipe(){
    if(swipe&&swipe.locked)suppressClickUntil=Date.now()+350;
    swipe=null;hideFeedback();
  }
  function distance(start,t){return (t.clientX-start.x)*(start.side==="left"?1:-1);}
  function paint(start,dx){
    var travel=Math.min(44,Math.max(0,dx)*0.75+10);
    indicator.setAttribute("data-active","");
    if(dx>=45)indicator.setAttribute("data-ready","");else indicator.removeAttribute("data-ready");
    indicator.style.transform="translate3d("+(start.side==="left"?travel:-travel)+"px,-50%,0)";
  }
  document.addEventListener("touchstart",function(ev){
    cancelSwipe();
    if(!canBack()||ev.touches.length!==1)return;
    var target=ev.target;
    if(target&&target.closest&&target.closest("input,textarea,select,[contenteditable],[data-no-edge-back]"))return;
    var t=ev.touches[0],w=window.innerWidth||document.documentElement.clientWidth;
    var edge=Math.min(48,w*0.18);
    if(t.clientX<0||t.clientX>w||(t.clientX>edge&&t.clientX<w-edge))return;
    var contentTop=main.getBoundingClientRect().top+(parseFloat(getComputedStyle(main).paddingTop)||0);
    if(t.clientY<Math.max(0,contentTop-8))return;
    swipe={id:t.identifier,x:t.clientX,y:t.clientY,w:w,side:t.clientX<=edge?"left":"right",locked:false};
    indicator.setAttribute("data-side",swipe.side);
    indicator.style.top=Math.max(34,Math.min((window.innerHeight||900)-34,t.clientY))+"px";
  },{passive:true});
  document.addEventListener("touchmove",function(ev){
    if(!swipe)return;
    if(!canBack()||ev.touches.length!==1){cancelSwipe();return;}
    var t=findTouch(ev.touches,swipe.id);
    if(!t){cancelSwipe();return;}
    var dx=distance(swipe,t),dy=Math.abs(t.clientY-swipe.y);
    if(dy>48||(!swipe.locked&&dy>18&&dy>Math.max(0,dx)*1.2)||(!swipe.locked&&dx< -10)){cancelSwipe();return;}
    if(!swipe.locked&&dx>=8&&dx>dy*1.25)swipe.locked=true;
    if(swipe.locked){
      if(ev.cancelable)ev.preventDefault();
      paint(swipe,dx);
    }
  },{passive:false});
  document.addEventListener("touchcancel",cancelSwipe,{passive:true});
  document.addEventListener("touchend",function(ev){
    var start=swipe;swipe=null;hideFeedback();
    if(!start)return;
    if(start.locked)suppressClickUntil=Date.now()+350;
    if(ev.touches.length||!canBack())return;
    var t=findTouch(ev.changedTouches,start.id);
    if(t&&edgeBack(start,{x:t.clientX,y:t.clientY},start.w)&&goBack())suppressClickUntil=Date.now()+350;
  },{passive:true});
  document.addEventListener("click",function(ev){
    if(Date.now()<suppressClickUntil){ev.preventDefault();ev.stopImmediatePropagation();}
  },true);
  document.addEventListener("click",function(ev){
    var b=ev.target.closest("button");if(!b)return;
    if(b.hasAttribute("data-app-action")){send("app-action",b.getAttribute("data-app-action"));return;}
    if(b.hasAttribute("data-tab")){main.removeAttribute("data-returning");tab=b.getAttribute("data-tab");detail="";render(true);return;}
    if(b.hasAttribute("data-detail")){main.removeAttribute("data-returning");detail=b.getAttribute("data-detail");render(true);return;}
    if(b.hasAttribute("data-back")){goBack();return;}
    if(b.id==="confirm-cancel"){modal.hidden=true;pending=null;return;}
    if(b.id==="confirm-ok"){modal.hidden=true;if(pending){var p=pending;pending=null;send(p.op,p.id);}return;}
    if(b.hasAttribute("data-command")&&!waiting){
      var op=b.getAttribute("data-command"),id=b.getAttribute("data-id"),question=b.getAttribute("data-confirm");
      if(question){pending={op:op,id:id};document.getElementById("confirm-text").textContent=question;modal.hidden=false;}else send(op,id);
    }
  });
  document.addEventListener("input",function(ev){if(ev.target.id==="search")filter();});
  window.addEventListener("error",function(){showMessage("页面异常，请关闭页面并使用 Origin 恢复入口。");});
  render(true);
}
function hubDocument(model, page) {
  page=page||{};
  const escape=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const tab=["store","library","settings"].includes(page.tab)?page.tab:"store";
  const inline=typeof page.appHTML==="string";
  const body=inline?'<section class="screen"><button class="back" data-command="home">‹ 返回应用中心</button><h1 style="font-size:28px;margin:8px 0 24px">'+escape(page.appName)+'</h1>'+page.appHTML+'</section>':hubMarkup(model);
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light dark"><title>INAL Hub</title><style>'+HUB_CSS+'</style></head><body><main id="main" data-initial-tab="'+tab+'"'+(inline?' data-inline data-can-back':'')+(page.returning?' data-returning':'')+'>'+body+'</main><div id="edge-feedback" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 6-6 6 6 6"/></svg></div><div id="status" role="status" aria-live="polite"'+(page.message?'':' hidden')+'>'+escape(page.message||"")+'</div><nav aria-label="主导航"'+(inline?' hidden':'')+'><button data-tab="store" aria-current="page"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4Z"/></svg><span>商店</span></button><button data-tab="library"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/></svg><span>应用</span></button><button data-tab="settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M10 3h4l.8 3 2 .9 2.7-1.5 2 3.4-2 2.2v2l2 2.2-2 3.4-2.7-1.5-2 .9-.8 3h-4l-.8-3-2-.9-2.7 1.5-2-3.4 2-2.2v-2l-2-2.2 2-3.4 2.7 1.5 2-.9Z"/></svg><span>设置</span></button></nav><div id="confirm" class="modal" role="dialog" aria-modal="true" hidden><div class="dialog"><h2>确认操作</h2><p id="confirm-text"></p><div class="actions"><button class="pill outline" id="confirm-cancel">取消</button><button class="pill" id="confirm-ok">确认</button></div></div></div><script>('+hubClient.toString()+')('+hubEdgeBack.toString()+');</script></body></html>';
}
