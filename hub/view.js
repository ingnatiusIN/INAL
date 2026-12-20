// Hub renderer: source, bundled into the Nexus release.
function hubMarkup(model, onlyTab) {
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
  const details=onlyTab?'':apps.map(a=>'<section class="screen detail" data-detail-screen="'+e(a.id)+'" hidden><button class="back" data-back>‹ 返回</button><div class="detail-head">'+ico(a)+'<div><h1>'+e(a.name)+'</h1><p class="muted">'+e(a.description||"未提供简介")+'</p><div class="actions">'+primary(a)+(a.update?cmd("更新","install",a.id,"切换至 "+a.version+"？"):"")+'</div></div></div><div class="metrics"><div><small>发布版本</small><b>'+e(a.version)+'</b></div><div><small>安装包大小</small><b>'+e(fmt(a.packageSizeBytes))+'</b></div><div><small>发布日期</small><b class="date">'+e(date(a.publishedAt))+'</b></div></div><h2>关于此应用</h2><p class="copy">'+e(a.description||"未提供")+'</p><h2>数据与网络</h2><div class="card"><small>数据存储</small><p>'+e(a.storageDescription||"未提供")+'</p><small>网络需求</small><p>'+e(a.networkDescription||"未提供")+'</p></div><h2>版本动态</h2><div class="card"><strong>版本 '+e(a.version)+'</strong><p class="muted">'+e(date(a.publishedAt))+'</p><p class="copy">'+e(a.changelog||"未提供更新日志")+'</p></div>'+(a.installed?'<h2>应用管理</h2><div class="card"><p>已安装 v'+e(a.installedVersion)+'</p><div class="actions">'+(a.previousVersion?cmd("回滚至 "+a.previousVersion,"rollback",a.id,"切换到上一版本？数据不会回滚。"):"")+cmd("卸载","uninstall",a.id,"卸载应用并保留所有数据？","pill outline")+'</div></div>':'')+'</section>').join("");
  const roots=['<section class="screen" data-screen="store"><header><h1>探索</h1>'+cmd("刷新目录","refresh","","","pill outline")+'</header><div class="hero"><div class="eyebrow">INAL 0.3 · LUMEN</div><h2>光，落在每一处。</h2><p>全新视觉 · 深浅自如</p><div class="hero-mark">Lumen.</div></div><label class="search"><span>⌕</span><input id="search" type="search" placeholder="搜索应用" aria-label="搜索应用"></label><h2>全部应用 <small>'+apps.length+'</small></h2><div id="store-list">'+list(apps)+'</div><div id="no-results" class="empty" hidden>没有匹配的应用</div></section>',
    '<section class="screen" data-screen="library" hidden><header><h1>我的应用</h1>'+cmd("刷新目录","refresh","","","pill outline")+'</header><div class="summary"><b>'+installed.length+'</b><span>已安装</span><b>'+updates.length+'</b><span>可切换版本</span></div>'+(updates.length?'<h2>可用版本</h2>'+updates.map(a=>'<article class="app-row"><button class="app-label" data-detail="'+e(a.id)+'">'+ico(a)+'<span class="app-text"><strong>'+e(a.name)+'</strong><small>v'+e(a.installedVersion)+' → v'+e(a.version)+'</small></span></button>'+cmd("更新","install",a.id,"切换至 "+a.version+"？")+'</article>').join(""):"")+'<h2>已安装应用</h2>'+(installed.length?'<div class="grid">'+installed.map(a=>'<button class="cell" data-detail="'+e(a.id)+'">'+(a.update?'<span class="dot"></span>':'')+ico(a)+'<span class="cell-name">'+e(a.name)+'</span></button>').join("")+'</div>':'<div class="empty"><div class="empty-mark">▦</div><h3>还没有安装应用</h3><p>去商店看看，安装后会出现在这里，数据保存在设备本地。</p><button class="pill" data-tab="store">去商店看看</button></div>')+'</section>',
    '<section class="screen" data-screen="settings" hidden><header><h1>设置</h1></header><div class="card"><small>运行环境</small><h2>Nexus '+e(model.version)+'</h2><p class="muted">本地优先 · GitHub 分发</p></div><h2>系统管理</h2><div class="setting-list"><button data-command="sysupdate" data-confirm="检查并安装 Nexus 系统更新？更新后需重新打开 INAL 生效，旧版本会保留以便回滚。">检查系统更新 <span>›</span></button><button data-command="refresh">刷新应用目录 <span>›</span></button><button data-command="recovery">系统更新与恢复 <span>›</span></button><button data-command="native">原生备用菜单 <span>›</span></button></div><h2>外观与数据</h2><div class="setting-list"><div>外观 <span>跟随系统</span></div><div>更新模式 <span>手动确认</span></div><div>存储 <span>本地</span></div></div><p class="muted note">应用管理在当前页面执行。Origin 核心更新仍通过独立恢复菜单。AI、备份与自动更新尚未开放。</p></section>'];
  return onlyTab?roots[["store","library","settings"].indexOf(onlyTab)]||roots[0]:roots.join("")+details;
}

// Both inward edge gestures navigate back. Pure classifier for smoke tests.
function ionicSwipeMotion() {
  /*
   * Adapted from Ionic Framework core/src/utils/gesture/{swipe-back,index,recognizers}.ts
   * https://github.com/ionic-team/ionic-framework (MIT)
   * Copyright (c) 2015-present Drifty Co.
   *
   * Permission is hereby granted, free of charge, to any person obtaining a copy
   * of this software and associated documentation files (the "Software"), to deal
   * in the Software without restriction, including without limitation the rights
   * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   * copies of the Software, and to permit persons to whom the Software is
   * furnished to do so, subject to the following conditions:
   * The above copyright notice and this permission notice shall be included in
   * all copies or substantial portions of the Software.
   * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
   * THE SOFTWARE.
   */
  const clamp=(min,n,max)=>Math.max(min,Math.min(n,max));
  const maxCosine=Math.cos(40*Math.PI/180);
  function direction(dx,dy){
    const distance=dx*dx+dy*dy;
    if(distance<100)return 0; // Ionic pan threshold 10 px
    return dx/Math.sqrt(distance)>maxCosine?1:-1;
  }
  function update(detail,x,y,time){
    const timeDelta=time-detail.currentTime;
    if(timeDelta>0&&timeDelta<100){
      const velocityX=(x-detail.currentX)/timeDelta;
      detail.velocityX=velocityX*0.7+detail.velocityX*0.3;
    }
    detail.currentX=x;detail.currentY=y;detail.currentTime=time;
    detail.deltaX=x-detail.startX;
  }
  function end(detail,width){
    const delta=detail.deltaX;
    const stepValue=delta/width;
    const velocity=detail.velocityX;
    const z=width/2.0;
    const shouldComplete=velocity>=0&&(velocity>0.2||delta>z);
    const missing=shouldComplete?1-stepValue:stepValue;
    const missingDistance=missing*width;
    let realDur=0;
    if(missingDistance>5){
      const dur=missingDistance/Math.abs(velocity);
      realDur=Math.min(dur,540);
    }
    return {shouldComplete,step:stepValue<=0?0.01:clamp(0,stepValue,0.9999),duration:realDur};
  }
  return {direction,update,end,clamp};
}

function hubClient(motion) {
  var tab="store",detail="",pending=null,waiting=false,ticket=0;
  var main=document.getElementById("main"), status=document.getElementById("status"), modal=document.getElementById("confirm");
  var embedded=main.hasAttribute("data-inline");
  var preview=document.getElementById("return-preview"),previewTemplate=document.getElementById("return-template"),navBar=document.getElementById("hub-nav");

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
  function send(op,id,payload){
    if(waiting)return;waiting=true;
    if(op==="home"||op==="open"||op==="app-action")showMessage("");else showMessage(op==="recovery"||op==="native"?"请点左上角关闭按钮进入独立恢复或备用菜单。":"正在处理…");
    location.href="https://inal.invalid/command/"+encodeURIComponent(op)+"/"+encodeURIComponent(id||"_")+"?n="+(++ticket)+"&tab="+encodeURIComponent(tab)+(payload!=null?"&data="+encodeURIComponent(payload):"");
  }
  // INAL adapter: render only the previous root tab while a return is in progress.
  var swipe=null,settling=false,suppressClickUntil=0,frame=0;
  function canBack(){return !waiting&&!settling&&modal.hidden&&(embedded||!!detail);}
  function goBack(){
    if(!canBack())return false;
    if(embedded){
      showPreview();
      main.setAttribute("data-handoff","");
      showMessage("");
      send("home","");
    }else{detail="";main.removeAttribute("data-returning");render(true);hidePreview();}
    return true;
  }
  function findTouch(list,id){
    for(var i=0;i<list.length;i++)if(list[i].identifier===id)return list[i];
    return null;
  }
  function showPreview(){
    if(!preview.hidden)return;
    if(embedded){
      if(!previewTemplate)return;
      preview.innerHTML=previewTemplate.innerHTML;
    }else{
      var roots=main.querySelectorAll("[data-screen]");
      for(var i=0;i<roots.length;i++)if(roots[i].getAttribute("data-screen")===tab){
        preview.appendChild(roots[i].cloneNode(true));break;
      }
    }
    if(!preview.firstElementChild)return;
    preview.firstElementChild.hidden=false;
    preview.hidden=false;
    if(embedded){
      var navItems=document.querySelectorAll("[data-tab]");
      for(var j=0;j<navItems.length;j++)navItems[j].setAttribute("aria-current",navItems[j].getAttribute("data-tab")===tab?"page":"false");
      navBar.hidden=false;
    }
  }
  function hidePreview(){
    preview.hidden=true;preview.innerHTML="";
    if(embedded)navBar.hidden=true;
  }
  function paint(x){main.style.transform="translate3d("+x+"px,0,0)";}
  function clearMotion(){
    if(frame){window.cancelAnimationFrame(frame);frame=0;}
    main.style.transition="";main.style.transform="";
    main.removeAttribute("data-swiping");
  }
  function settle(complete,duration,width){
    settling=true;suppressClickUntil=Date.now()+Math.max(350,duration+80);
    if(frame){window.cancelAnimationFrame(frame);frame=0;}
    var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(reduced)duration=0;
    main.style.transition="transform "+duration+"ms cubic-bezier(.32,.72,0,1)";
    paint(complete?width:0);
    var done=function(){
      clearMotion();settling=false;
      if(complete)goBack();else hidePreview();
    };
    if(duration)window.setTimeout(done,duration+20);else done();
  }
  function cancelSwipe(){
    var old=swipe;swipe=null;
    if(old&&old.captured)settle(false,180,old.w);
  }
  document.addEventListener("touchstart",function(ev){
    if(swipe){cancelSwipe();return;}
    if(!canBack()||ev.touches.length!==1)return;
    var target=ev.target;
    if(target&&target.closest&&target.closest("input,textarea,select,[contenteditable],[data-no-edge-back]"))return;
    var t=ev.touches[0],w=window.innerWidth||document.documentElement.clientWidth;
    if(t.clientX<0||t.clientX>50)return;
    var contentTop=main.getBoundingClientRect().top+(parseFloat(getComputedStyle(main).paddingTop)||0);
    if(t.clientY<Math.max(0,contentTop-8))return;
    swipe={id:t.identifier,w:w,startX:t.clientX,startY:t.clientY,currentX:t.clientX,currentY:t.clientY,currentTime:ev.timeStamp||Date.now(),velocityX:0,deltaX:0,captured:false};
  },{passive:true});
  document.addEventListener("touchmove",function(ev){
    if(!swipe)return;
    if(!canBack()||ev.touches.length!==1){cancelSwipe();return;}
    var t=findTouch(ev.touches,swipe.id);
    if(!t){cancelSwipe();return;}
    motion.update(swipe,t.clientX,t.clientY,ev.timeStamp||Date.now());
    if(!swipe.captured){
      var dir=motion.direction(swipe.deltaX,t.clientY-swipe.startY);
      if(!dir)return;
      if(dir<0||!ev.cancelable){cancelSwipe();return;}
      swipe.captured=true;
      // Same threshold reset as Ionic: avoid a jump at capture.
      swipe.startX=t.clientX;swipe.startY=t.clientY;swipe.deltaX=0;
      main.removeAttribute("data-returning");
      main.setAttribute("data-swiping","");
      showPreview();
      main.style.transition="none";
    }
    if(ev.cancelable)ev.preventDefault();
    if(!frame)frame=window.requestAnimationFrame(function(){
      frame=0;
      if(swipe&&swipe.captured)paint(motion.clamp(0,swipe.deltaX,swipe.w));
    });
  },{passive:false});
  document.addEventListener("touchcancel",cancelSwipe,{passive:true});
  document.addEventListener("touchend",function(ev){
    var old=swipe;swipe=null;
    if(!old||!old.captured)return;
    var t=findTouch(ev.changedTouches,old.id);
    if(!t||ev.touches.length||!canBack()){settle(false,180,old.w);return;}
    var time=ev.timeStamp||Date.now();
    // A paused finger is not a fling. Otherwise retain Ionic velocity smoothing.
    if(time-old.currentTime>=100)old.velocityX=0;
    motion.update(old,t.clientX,t.clientY,time);
    var result=motion.end(old,old.w);
    settle(result.shouldComplete,result.duration,old.w);
  },{passive:true});
  document.addEventListener("click",function(ev){
    if(settling||Date.now()<suppressClickUntil){ev.preventDefault();ev.stopImmediatePropagation();}
  },true);
  document.addEventListener("click",function(ev){
    var b=ev.target.closest("button");if(!b)return;
    if(b.hasAttribute("data-app-action")){var payload=null,from=b.getAttribute("data-payload-from");if(from){var field=document.getElementById(from);payload=field?String(field.value||""):"";}send("app-action",b.getAttribute("data-app-action"),payload);return;}
    if(b.hasAttribute("data-tab")){main.removeAttribute("data-returning");tab=b.getAttribute("data-tab");detail="";render(true);return;}
    if(b.hasAttribute("data-detail")){main.removeAttribute("data-returning");detail=b.getAttribute("data-detail");render(true);return;}
    if(b.hasAttribute("data-back")||b.getAttribute("data-command")==="home"){goBack();return;}
    if(b.id==="confirm-cancel"){modal.hidden=true;pending=null;return;}
    if(b.id==="confirm-ok"){modal.hidden=true;if(pending){var p=pending;pending=null;send(p.op,p.id);}return;}
    if(b.hasAttribute("data-command")&&!waiting){
      var op=b.getAttribute("data-command"),id=b.getAttribute("data-id"),question=b.getAttribute("data-confirm");
      if(question){pending={op:op,id:id};document.getElementById("confirm-text").textContent=question;var ok=document.getElementById("confirm-ok");ok.className="pill"+(op==="uninstall"||op==="rollback"?" danger-btn":"");ok.textContent=op==="uninstall"?"卸载":op==="install"?"安装":"确认";modal.hidden=false;}else{if(op==="open")b.setAttribute("data-opening","");if(op==="install"){b.setAttribute("data-busy","");b.innerHTML='<span class="spin"></span>安装中';}send(op,id);}
    }
  });
  document.addEventListener("input",function(ev){if(ev.target.id==="search")filter();});
  window.addEventListener("error",function(){showMessage("页面异常，请关闭页面并使用 Origin 恢复入口。");});
  var statusEl=document.getElementById("status");
  if(statusEl&&!statusEl.hidden&&statusEl.getAttribute("data-kind")==="ok")window.setTimeout(function(){statusEl.hidden=true;},2200);
  render(true);
  var auto=document.querySelector?document.querySelector("[data-auto-action]"):null;
  if(auto)window.setTimeout(function(){send("app-action",auto.getAttribute("data-auto-action"));},650);
}
function hubDocument(model, page) {
  page=page||{};
  const escape=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const tab=["store","library","settings"].includes(page.tab)?page.tab:"store";
  const inline=typeof page.appHTML==="string";
  const body=inline?'<section class="screen"><div class="titlebar"><button class="back-circle" data-command="home" aria-label="返回应用中心">‹</button><h1>'+escape(page.appName)+'</h1><small>v'+escape(page.appVersion||"")+'</small></div>'+page.appHTML+'</section>':hubMarkup(model);
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light dark"><title>INAL Hub</title><style>'+HUB_CSS+'</style></head><body><main id="main" data-initial-tab="'+tab+'"'+(inline?' data-inline data-can-back':'')+(page.returning?' data-returning':'')+(page.entering?' data-entering':'')+'>'+body+'</main>'+(inline?'':'<div class="brand" aria-hidden="true"><b>LUMEN</b><small>INAL 0.3</small></div>')+'<div id="return-preview" aria-hidden="true" inert hidden></div>'+(inline?'<template id="return-template">'+hubMarkup(model,tab)+'</template>':'')+'<div id="status" role="status" aria-live="polite" data-kind="'+(page.messageType==="error"?"error":"ok")+'"'+(page.message?'':' hidden')+'>'+escape(page.message||"")+(page.retryOp?' <button class="retry" data-command="'+escape(page.retryOp)+'" data-id="'+escape(page.retryId||"")+'">重试 ›</button>':'')+'</div><nav id="hub-nav" aria-label="主导航"'+(inline?' hidden':'')+'><button data-tab="store" aria-current="page"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4Z"/></svg><span>商店</span></button><button data-tab="library"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/></svg><span>应用</span></button><button data-tab="settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M10 3h4l.8 3 2 .9 2.7-1.5 2 3.4-2 2.2v2l2 2.2-2 3.4-2.7-1.5-2 .9-.8 3h-4l-.8-3-2-.9-2.7 1.5-2-3.4 2-2.2v-2l-2-2.2 2-3.4 2.7 1.5 2-.9Z"/></svg><span>设置</span></button></nav><div id="confirm" class="modal" role="dialog" aria-modal="true" hidden><div class="dialog"><h2>确认操作</h2><p id="confirm-text"></p><div class="actions"><button class="pill outline" id="confirm-cancel">取消</button><button class="pill" id="confirm-ok">确认</button></div></div></div><script>('+hubClient.toString()+')(('+ionicSwipeMotion.toString()+')());</script></body></html>';
}
