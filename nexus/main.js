// Generated from hub/style.css, hub/view.js, nexus/runtime.js.
const HUB_CSS = ":root{color-scheme:light dark;--bg:#fafafa;--surface:#fff;--soft:#ececec;--ink:#161616;--muted:#626262;--line:#ddd;--accent:#161616;--on:#fff;--top:max(120px,calc(env(safe-area-inset-top,0px) + 56px));--bottom:calc(68px + env(safe-area-inset-bottom,0px));font-family:-apple-system,BlinkMacSystemFont,sans-serif}\n@media(prefers-color-scheme:dark){:root{--bg:#101010;--surface:#1a1a1a;--soft:#292929;--ink:#f4f4f4;--muted:#a5a5a5;--line:#353535;--accent:#f0f0f0;--on:#151515}}\n*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:var(--bg);color:var(--ink)}[hidden]{display:none!important}button,input{font:inherit}button{border:0;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}button:focus-visible,input:focus-visible{outline:2px solid var(--muted);outline-offset:2px}\nmain{display:block;position:relative;padding-top:120px;padding-top:var(--top,120px);padding-bottom:100px;padding-bottom:calc(var(--bottom,68px) + 12px);padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)}.screen{max-width:760px;margin:auto;padding:12px 22px 30px}.eyebrow{font-size:10px;letter-spacing:2px;color:var(--muted);font-weight:700}header{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0 22px}h1{font-size:36px;letter-spacing:-1.4px;line-height:1.14;margin:0}h2{font-size:20px;margin:26px 0 12px;letter-spacing:-.3px}p{margin:8px 0;line-height:1.55;overflow-wrap:anywhere}small,.muted{color:var(--muted);font-size:13px}.hero{background:#191919;color:#fff;border-radius:22px;padding:24px;overflow:hidden;min-height:180px}.hero .eyebrow,.hero p{color:#bdbdbd}.hero h2{font-size:25px;margin:17px 0 6px}.hero-mark{font-size:62px;letter-spacing:-5px;font-weight:800;color:#555;text-align:right;line-height:1}.pill{min-height:44px;padding:0 16px;border-radius:100px;background:var(--accent);color:var(--on);font-size:14px;font-weight:650;white-space:nowrap}.outline{background:var(--soft);color:var(--ink)}.search{display:flex;align-items:center;gap:10px;background:var(--soft);border-radius:14px;margin:18px 0 4px;padding:0 14px;color:var(--muted)}.search input{width:100%;min-height:46px;border:0;background:none;color:var(--ink);font-size:16px}.app-row{display:flex;align-items:center;gap:12px;padding:15px 0;border-bottom:1px solid var(--line)}.app-label{display:flex;align-items:center;gap:12px;min-width:0;flex:1;background:none;padding:0;text-align:left}.appicon{width:56px;height:56px;border-radius:15px;background:var(--soft);display:grid;place-items:center;flex-shrink:0}.appicon svg{width:28px;height:28px}.app-text{display:flex;flex-direction:column;gap:4px;min-width:0}.app-text strong,.app-text small{overflow-wrap:anywhere}.empty{text-align:center;padding:34px 8px;color:var(--muted);font-size:14px}.back{background:none;min-height:44px;color:var(--muted);padding:0 8px 0 0}.detail-head{display:flex;gap:16px;align-items:flex-start;margin:12px 0 24px}.detail-head .appicon{width:84px;height:84px;border-radius:22px}.detail-head .appicon svg{width:42px;height:42px}.detail-head>div{flex:1;min-width:0}.detail-head h1{font-size:27px;overflow-wrap:anywhere}.actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-block:1px solid var(--line);text-align:center;padding:16px 0;gap:4px}.metrics>div+div{border-left:1px solid var(--line)}.metrics small,.metrics b{display:block}.metrics b{font-size:17px;margin-top:8px;overflow-wrap:anywhere}.metrics b.date{font-size:12px;margin-top:12px}.card{background:var(--surface);border:1px solid var(--line);border-radius:17px;padding:17px}.card h2{margin:6px 0}.copy{white-space:pre-wrap}.summary{display:flex;align-items:baseline;gap:8px;background:var(--soft);padding:16px;border-radius:17px}.summary b{font-size:26px}.summary span{color:var(--muted);font-size:13px;margin-right:12px}.setting-list{border-radius:16px;background:var(--surface);border:1px solid var(--line);overflow:hidden}.setting-list>*{width:100%;min-height:54px;padding:12px 15px;background:none;display:flex;align-items:center;justify-content:space-between;text-align:left}.setting-list>*+*{border-top:1px solid var(--line)}.setting-list span{color:var(--muted);font-size:13px}.note{margin-top:18px}nav{position:fixed;bottom:0;left:0;right:0;height:var(--bottom);padding:4px max(18px,env(safe-area-inset-right,0px)) env(safe-area-inset-bottom,0px) max(18px,env(safe-area-inset-left,0px));border-top:1px solid var(--line);background:var(--surface);display:flex;justify-content:space-around}nav button{flex:1;max-width:200px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:none;color:var(--muted);font-size:11px}nav button[aria-current=page]{color:var(--ink);font-weight:700}nav svg{width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}#status{position:fixed;bottom:calc(var(--bottom) + 8px);left:20px;right:20px;max-width:720px;margin:auto;padding:13px;border-radius:14px;background:var(--accent);color:var(--on);font-size:13px;z-index:2;box-shadow:0 4px 20px #0003}.modal{position:fixed;inset:var(--top) 0 var(--bottom);z-index:4;background:#0007;display:grid;place-items:center;padding:22px}.dialog{background:var(--surface);border-radius:22px;padding:22px;width:min(100%,380px);border:1px solid var(--line)}.dialog h2{margin:0 0 10px}.dialog .actions{justify-content:flex-end}@media(max-width:360px){.screen{padding-inline:15px}.pill{padding-inline:12px}.appicon{width:48px;height:48px}h1{font-size:30px}}\n\n\n/* The previous tab is rendered only during the gesture; no bitmap cache. */\nhtml,body{overflow-x:hidden}\n#return-preview{position:fixed;inset:0;overflow:hidden;padding-top:var(--top,120px);padding-bottom:var(--bottom,68px);background:var(--bg);pointer-events:none;z-index:0}\n#main[data-swiping]{will-change:transform;z-index:1;background:var(--bg);min-height:100vh}\n#main[data-handoff]{visibility:hidden;pointer-events:none}\n#main[data-swiping][data-inline]~nav,#main[data-handoff]~nav{z-index:0;pointer-events:none}\n#main[data-swiping]:not([data-inline])~nav{z-index:2}\n#main[data-returning] .screen:not([hidden]){animation:inal-return-in 150ms ease-out both}\n@keyframes inal-return-in{from{opacity:.65}to{opacity:1}}\n@media(prefers-reduced-motion:reduce){#main[data-returning] .screen{animation:none}}\n\n/* App enter (Nexus 0.2.7 candidate): silent open + gentle scale/fade.\n   Timing/curve follow Ionic modal transitions; no new dependency. */\n#main[data-entering] .screen{animation:inal-enter 260ms cubic-bezier(.32,.72,0,1) both;transform-origin:50% 38%}\n@keyframes inal-enter{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:none}}\nbutton[data-opening]{opacity:.55;transform:scale(.97);transition:opacity 120ms ease,transform 120ms ease}\n@media(prefers-reduced-motion:reduce){#main[data-entering] .screen{animation:none}button[data-opening]{transition:none;transform:none}}\n\n/* Lumen (Nexus 0.3.0): Hub visual system. */\n:root{--top:max(108px,calc(env(safe-area-inset-top,0px) + 66px))}\n.brand{position:fixed;top:calc(env(safe-area-inset-top,0px) + 12px);left:0;right:0;text-align:center;pointer-events:none;z-index:1}\n.brand b{display:block;font-size:15px;letter-spacing:3px}\n.brand small{display:block;font-size:9px;letter-spacing:2.5px;color:var(--muted);margin-top:2px}\nh1{font-size:32px}\n.hero{min-height:0;padding:20px;border:1px solid #2a2a2a}\n.hero h2{font-size:23px}\n.hero-mark{font-size:44px;position:absolute;right:14px;bottom:2px}\n.hero{position:relative}\nbutton:active{opacity:.65}\n.pill:active,.open:active{transform:scale(.97)}\n.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px 8px;padding:8px 0 4px}\n.cell{position:relative;background:none;text-align:center;padding:0}\n.cell .appicon{margin:auto;width:58px;height:58px;border-radius:16px}\n.cell-name{display:block;font-size:11.5px;margin-top:7px;color:var(--ink)}\n.cell .dot{position:absolute;top:-3px;right:calc(50% - 32px);width:10px;height:10px;border-radius:50%;background:#ff453a;border:2px solid var(--bg);z-index:1}\n.empty-mark{font-size:44px;opacity:.25}\n.empty h3{font-size:18px;margin:16px 0 6px;color:var(--ink)}\n.empty p{font-size:13.5px;line-height:1.6}\n.empty .pill{margin-top:18px;background:var(--accent);color:var(--on)}\n.titlebar{display:flex;align-items:center;gap:10px;margin:2px 0 20px}\n.titlebar h1{font-size:23px}\n.titlebar small{margin-left:auto;color:var(--muted);font-size:12px}\n.back-circle{width:36px;height:36px;border-radius:50%;background:var(--surface);border:1px solid var(--line);color:var(--ink);font-size:19px;display:grid;place-items:center;flex-shrink:0}\n@media(prefers-color-scheme:light){.hero{border-color:#191919}}\n\n/* Lumen 0.3.1 top calibration from device screenshot. */\n:root{--top:max(84px,calc(env(safe-area-inset-top,0px) + 40px))}\n.brand{z-index:3;color:var(--ink)}\n.hero-mark{right:20px;font-size:38px}\n\n/* Lumen 0.3.2 interaction states. */\n.danger-btn{background:#ff453a!important;color:#fff!important}\n#status[data-kind=\"error\"]{background:#ff453a;color:#fff}\n#status .retry{background:none;border:0;color:inherit;font-weight:700;padding:4px 2px 4px 10px}\nbutton[data-busy]{opacity:.65;pointer-events:none}\n.spin{display:inline-block;width:12px;height:12px;border:2px solid var(--muted);border-top-color:var(--ink);border-radius:50%;animation:inal-spin .7s linear infinite;vertical-align:-2px;margin-right:6px}\n@keyframes inal-spin{to{transform:rotate(360deg)}}\n@media(prefers-reduced-motion:reduce){.spin{animation:none}}\n\n/* Lumen 0.3.3: device-calibrated top (Scriptable safe-area is inflated; fixed values),\n   full-screen modal backdrop, dialog transition, hero mark margin for iOS fonts. */\n:root{--top:102px}\n.brand{top:78px}\n.modal{inset:0}\n.modal:not([hidden]){animation:inal-fade .2s ease}\n.modal:not([hidden]) .dialog{animation:inal-pop .22s cubic-bezier(.32,.72,0,1)}\n@keyframes inal-fade{from{opacity:0}to{opacity:1}}\n@keyframes inal-pop{from{opacity:0;transform:scale(.96) translateY(8px)}to{opacity:1;transform:none}}\n.hero-mark{font-size:32px;right:24px}\n@media(prefers-reduced-motion:reduce){.modal:not([hidden]),.modal:not([hidden]) .dialog{animation:none}}\n\n/* Lumen 0.3.4: plain back chevron (no circle, avoids clashing with native round buttons). */\n.back-circle{background:none;border:0;width:auto;height:auto;font-size:26px;padding:4px 8px 4px 2px}\n";
// Hub renderer: source, bundled into the Nexus release.
function hubMarkup(model, onlyTab) {
  const e = v => String(v == null ? "" : v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmt = n => !Number.isSafeInteger(n)||n<0?"未提供":n<1024?n+" B":n<1048576?(n/1024).toFixed(1)+" KB":(n/1048576).toFixed(1)+" MB";
  const date = v => typeof v==="string" && /^\d{4}-\d{2}-\d{2}/.test(v)?v.slice(0,10):"未提供";
  const ico = a => {
    const paths={radar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 19 5M12 3v18M3 12h18"/>',terminal:'<path d="m5 7 5 5-5 5m8 0h6"/>',wallet:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 9V6l14-3v3m4 5h-6a2 2 0 0 0 0 4h6"/>',book:'<path d="M12 6v15M3 4h4a5 5 0 0 1 5 3 5 5 0 0 1 5-3h4v15h-4a5 5 0 0 0-5 2 5 5 0 0 0-5-2H3Z"/>',camera:'<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="4"/><path d="m8 6 2-3h4l2 3"/>'};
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
    '<section class="screen" data-screen="settings" hidden><header><h1>设置</h1></header><div class="card"><small>运行环境</small><h2>Nexus '+e(model.version)+'</h2><p class="muted">本地优先 · GitHub 分发</p></div><h2>系统管理</h2><div class="setting-list"><button data-command="sysupdate" data-confirm="检查并安装 Nexus 系统更新？更新后需重新打开 INAL 生效，旧版本会保留以便回滚。">检查系统更新 <span>›</span></button><button data-command="refresh">刷新应用目录 <span>›</span></button><button data-command="recovery">系统更新与恢复 <span>›</span></button><button data-command="native">原生备用菜单 <span>›</span></button></div><h2>外观与数据</h2><div class="setting-list"><div>外观 <span>跟随系统</span></div><div>更新模式 <span>手动确认</span></div><div>存储 <span>本地</span></div></div><p class="muted note">应用管理在当前页面执行。Origin 核心更新仍通过独立恢复菜单。本地文件与 AI 对话可在商店获取 Intelligence。</p></section>'];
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
  function send(op,id){
    if(waiting)return;waiting=true;
    if(op==="home"||op==="open")showMessage("");else showMessage(op==="recovery"||op==="native"?"请点左上角关闭按钮进入独立恢复或备用菜单。":"正在处理…");
    location.href="https://inal.invalid/command/"+encodeURIComponent(op)+"/"+encodeURIComponent(id||"_")+"?n="+(++ticket)+"&tab="+encodeURIComponent(tab);
  }
  // INAL adapter: render only the previous root tab while a return is in progress.
  var swipe=null,settling=false,suppressClickUntil=0,frame=0;
  function canBack(){return !waiting&&!settling&&modal.hidden&&(embedded||!!detail);}
  function goBack(){
    if(!canBack())return false;
    if(embedded){
      if(main.hasAttribute("data-fliter")&&typeof window.listenerExit==="function")window.listenerExit();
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
    if(b.hasAttribute("data-app-action")){send("app-action",b.getAttribute("data-app-action"));return;}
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
}
function hubDocument(model, page) {
  page=page||{};
  const escape=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const tab=["store","library","settings"].includes(page.tab)?page.tab:"store";
  const inline=typeof page.appHTML==="string";
  const fliter=inline&&page.appId==="Fliter";
  const body=fliter?page.appHTML:inline?'<section class="screen"><div class="titlebar"><button class="back-circle" data-command="home" aria-label="返回应用中心">‹</button><h1>'+escape(page.appName)+'</h1><small>v'+escape(page.appVersion||"")+'</small></div>'+page.appHTML+'</section>':hubMarkup(model);
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light dark"><title>INAL Hub</title><style>'+HUB_CSS+'</style></head><body><main id="main" data-initial-tab="'+tab+'"'+(inline?' data-inline data-can-back':'')+(fliter?' data-fliter':'')+(page.returning?' data-returning':'')+(page.entering?' data-entering':'')+'>'+body+'</main>'+(inline?'':'<div class="brand" aria-hidden="true"><b>LUMEN</b><small>INAL 0.3</small></div>')+'<div id="return-preview" aria-hidden="true" inert hidden></div>'+(inline?'<template id="return-template">'+hubMarkup(model,tab)+'</template>':'')+'<div id="status" role="status" aria-live="polite" data-kind="'+(page.messageType==="error"?"error":"ok")+'"'+(page.message?'':' hidden')+'>'+escape(page.message||"")+(page.retryOp?' <button class="retry" data-command="'+escape(page.retryOp)+'" data-id="'+escape(page.retryId||"")+'">重试 ›</button>':'')+'</div><nav id="hub-nav" aria-label="主导航"'+(inline?' hidden':'')+'><button data-tab="store" aria-current="page"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4Z"/></svg><span>商店</span></button><button data-tab="library"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/></svg><span>应用</span></button><button data-tab="settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M10 3h4l.8 3 2 .9 2.7-1.5 2 3.4-2 2.2v2l2 2.2-2 3.4-2.7-1.5-2 .9-.8 3h-4l-.8-3-2-.9-2.7 1.5-2-3.4 2-2.2v-2l-2-2.2 2-3.4 2.7 1.5 2-.9Z"/></svg><span>设置</span></button></nav><div id="confirm" class="modal" role="dialog" aria-modal="true" hidden><div class="dialog"><h2>确认操作</h2><p id="confirm-text"></p><div class="actions"><button class="pill outline" id="confirm-cancel">取消</button><button class="pill" id="confirm-ok">确认</button></div></div></div><script>('+hubClient.toString()+')(('+ionicSwipeMotion.toString()+')());</script></body></html>';
}

// INAL Nexus v0.3.10 runtime source. Bundled with hub/view.js and hub/style.css.
module.exports = async function(ctx) {
const BASE = "https://raw.githubusercontent.com/ingnatiusIN/INAL/";
const fm = FileManager.local();
const root = fm.joinPath(fm.documentsDirectory(), "INAL-Hub");
const programs = fm.joinPath(root, "programs");
const data = fm.joinPath(root, "data");
const statePath = fm.joinPath(root, "installed.json");
const cachePath = fm.joinPath(root, "registry.json");
for (const p of [root, programs, data]) {
  if (!fm.fileExists(p)) fm.createDirectory(p, true);
}
function read(p, fallback) {
  if(fm.fileExists(p)){
    try{return JSON.parse(fm.readString(p));}
    catch(e){if(!fm.fileExists(p+".bak"))throw e;}
  }
  return fm.fileExists(p+".bak")?JSON.parse(fm.readString(p+".bak")):fallback;
}
function write(p, value) {
  const temp=p+".tmp",backup=p+".bak";
  fm.writeString(temp, JSON.stringify(value, null, 2));
  JSON.parse(fm.readString(temp));
  if(fm.fileExists(p)){
    if(fm.fileExists(backup))fm.remove(backup);
    fm.copy(p,backup);
    fm.remove(p);
  }
  fm.move(temp,p);
}
const validAppId=id=>typeof id==="string"&&(/^[a-z0-9-]+$/.test(id)||id==="Fliter");
function validate(a) {
  if (!a || !validAppId(a.id) ||
      !/^\d+\.\d+\.\d+$/.test(a.version) ||
      !/^[a-f0-9]{40}$/.test(a.commit) ||
      a.entry !== "apps/" + a.id + "/main.js" ||
      typeof a.name !== "string") throw new Error("应用清单无效");
  return a;
}
function modulePath(a) {
  validate(a);
  return fm.joinPath(programs, a.id + "-" + a.commit + ".js");
}
// Resolve overlays only when launching. Install and integrity checks always use the pinned file.
function overlay(a) {
  validate(a);
  if(a.id==="intelligence")return null;
  const dir=fm.joinPath(root,"local-versions/"+a.id);
  const state=read(fm.joinPath(dir,"active.json"),null);
  if(!state||state.enabled===false)return null;
  if(state.enabled!==true||state.base!==a.commit||!/^[a-z0-9]+-[a-z0-9]+$/.test(state.rev))
    throw Error("本地版本与上游不一致，请使用 Intelligence 恢复原版");
  const path=fm.joinPath(dir,state.rev+".js");
  if(!fm.fileExists(path))throw Error("本地版本缺失，请使用 Intelligence 恢复原版");
  return path;
}
function protectLocal(id) {
  if(Object.prototype.hasOwnProperty.call(installed,id)&&overlay(installed[id].current))
    throw Error("本地修改版已保留。若要切换、更新或卸载，请先在 Intelligence 的版本页恢复原版。");
}
async function fetchText(url) {
  const r = new Request(url);
  r.timeoutInterval = 15;
  const s = await r.loadString();
  if (!r.response || r.response.statusCode !== 200 || !s)
    throw new Error("下载失败");
  return s;
}
// Fresh channel for manifest/registry: GitHub API has no CDN cache, so a release is
// visible immediately. raw.githubusercontent.com caches ~5min ignoring query strings.
// Falls back to raw if the API is rate-limited or unreachable.
async function fetchFresh(path) {
  try {
    const r = new Request("https://api.github.com/repos/ingnatiusIN/INAL/contents/" + path + "?ref=main");
    r.timeoutInterval = 15;
    r.headers = {Accept: "application/vnd.github.raw"};
    const s = await r.loadString();
    if (r.response && r.response.statusCode === 200 && s) return s;
  } catch (_) {}
  return fetchText(BASE + "main/" + path + "?t=" + Date.now());
}
async function notify(title, message) {
  const a = new Alert();
  a.title = title;
  a.message = String(message);
  a.addAction("确定");
  await a.presentAlert();
}
async function refresh() {
  const r = JSON.parse(await fetchFresh("registry.json"));
  if (r.schema !== 1 || !Array.isArray(r.apps)) throw new Error("目录格式不支持");
  r.apps.forEach(validate);
  if (new Set(r.apps.map(a => a.id)).size !== r.apps.length) throw new Error("重复应用 ID");
  write(cachePath, r);
  return r;
}
const bundledRegistry = {
  "schema": 1,
  "apps": [
    {
      "id": "demo",
      "name": "INAL 测试工具",
      "description": "验证本地数据与应用安装",
      "version": "1.0.0",
      "commit": "99e4ddc2d5895ac3f6c723421eb907f920f91251",
      "entry": "apps/demo/main.js",
      "icon": "terminal",
      "publishedAt": "2026-12-20",
      "changelog": "首次发布：本地计数与数据持久化，用于验证安装及离线运行。",
      "packageSizeBytes": 614,
      "storageDescription": "计数保存在设备本地 data/demo/counter.json；卸载保留数据。",
      "networkDescription": "安装时需要网络；安装后可完全离线运行。"
    }
  ]
};
if(ctx.mode==="widget"||ctx.mode==="action"){
  const match=ctx.mode==="widget"?/^widget\/([a-z0-9-]+|Fliter)$/.exec(ctx.route):/^action\/([a-z0-9-]+|Fliter)\/([a-z0-9-]+)$/.exec(ctx.route);
  if(!match)throw Error("入口参数无效");
  const installed=read(statePath,{});
  const id=match[1];
  if(!Object.prototype.hasOwnProperty.call(installed,id))throw Error("应用尚未安装");
  const a=validate(installed[id].current);
  if(a.id!==id)throw Error("应用 ID 不匹配");
  const run=importModule(overlay(a)||modulePath(a));
  if(typeof run!=="function")throw Error("应用入口无效");
  const handler=ctx.mode==="widget"?run.widget:run.action;
  if(typeof handler!=="function")throw Error("应用尚未支持此入口");
  const dir=fm.joinPath(data,id);
  if(!fm.fileExists(dir))fm.createDirectory(dir,true);
  const appCtx={id,version:a.version,dataDir:dir};
  if(ctx.mode==="widget")return await handler(appCtx,ctx.widgetFamily);
  return await handler(appCtx,match[2],ctx.payload);
}
let registry = read(cachePath, bundledRegistry);
// Fill older cached metadata only for exactly the same pinned version.
registry.apps = registry.apps.map(a => Object.assign({},bundledRegistry.apps.find(b=>b.id===a.id&&b.commit===a.commit)||{},a));
let installed = read(statePath, {});
async function install(a, confirmed = false) {
  validate(a);
  protectLocal(a.id);
  if (!confirmed) {
  const confirm = new Alert();
  confirm.title = "安装 / 更新";
  confirm.message = a.name + " v" + a.version + "\n来源：ingnatiusIN/INAL\n仅安装你信任的代码。";
  confirm.addAction("确认下载");
  confirm.addCancelAction("取消");
  if (await confirm.presentAlert() !== 0) return false;
  }
  const source = await fetchText(BASE + a.commit + "/" + a.entry);
  const path = modulePath(a);
  const bytes = Array.from(source).reduce((n,c)=>{const v=c.codePointAt(0);return n+(v<128?1:v<2048?2:v<65536?3:4)},0);
  if(Number.isSafeInteger(a.packageSizeBytes)&&bytes!==a.packageSizeBytes)throw new Error("安装包大小校验失败");
  if(fm.fileExists(path)&&fm.readString(path)!==source)throw new Error("本地缓存与发布文件不同，请使用恢复入口处理");
  const stage = fm.joinPath(programs,"stage-"+a.id+"-"+Date.now()+".js");
  fm.writeString(stage,source);
  try {
    if(typeof importModule(stage)!=="function")throw new Error("应用入口无效");
    if(!fm.fileExists(path))fm.copy(stage,path);
    if(fm.readString(path)!==source)throw new Error("安装包写入校验失败");
  } finally {if(fm.fileExists(stage))fm.remove(stage);}
  protectLocal(a.id);
  const old = installed[a.id];
  const next = Object.assign({}, installed, {
    [a.id]: {current:a, previous:old && old.current.commit !== a.commit ? old.current : (old ? old.previous : null)}
  });
  write(statePath, next);
  installed = next;
  if (!confirmed) await notify("安装完成", a.name + " v" + a.version);
  return true;
}
async function launch(a) {
  const dir = fm.joinPath(data, a.id);
  if (!fm.fileExists(dir)) fm.createDirectory(dir, true);
  const run = importModule(overlay(a)||modulePath(a));
  if (typeof run !== "function") throw new Error("应用入口无效");
  await run({id:a.id, version:a.version, dataDir:dir, ...(a.id==="intelligence"?{localVersions:true}:{})});
}
async function manage(id) {
  const item = installed[id];
  const remote = registry.apps.find(a => a.id === id);
  const a = new Alert();
  a.title = item.current.name;
  a.message = "已安装 v" + item.current.version;
  const jobs = [];
  function add(label, fn) { a.addAction(label); jobs.push(fn); }
  add("打开", () => launch(item.current));
  if (remote && remote.commit !== item.current.commit)
    add("更新 / 切换至 v" + remote.version, () => install(remote));
  if (item.previous && fm.fileExists(modulePath(item.previous)))
    add("回滚至 v" + item.previous.version, async () => {
      const next = Object.assign({}, installed, {[id]:{current:item.previous,previous:item.current}});
      write(statePath,next); installed=next;
    });
  add("卸载（保留数据）", async () => {
    const next = Object.assign({},installed); delete next[id];
    write(statePath,next); installed=next;
    // Program cache retained for recovery; user data is never deleted.
  });
  a.addCancelAction("返回");
  const i = await a.presentSheet();
  if (i >= 0) { if(i>0)protectLocal(id); await jobs[i](); }
}
if (ctx.route === "diagnostic") {
  const web = new WebView();
  await web.loadHTML('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="background:#fff;color:#111;font-family:-apple-system,sans-serif;padding:120px 24px"><h1>INAL 渲染测试</h1><p>如果能看到这段文字，最简静态 HTML 已成功显示。</p><p>无外部资源、无 JavaScript 通信。</p></body></html>');
  await web.present(true);
  return;
}
if (ctx.route !== "hub") {
  const match = /^app\/([a-z0-9-]+|Fliter)$/.exec(ctx.route);
  if (!match) throw new Error("暂不支持此入口：" + ctx.route);
  if (!Object.prototype.hasOwnProperty.call(installed, match[1])) throw new Error("应用尚未安装");
  await launch(installed[match[1]].current);
  return;
}

function model() {
  const ids=Array.from(new Set(registry.apps.map(a=>a.id).concat(Object.keys(installed))));
  return {version:ctx.version,apps:ids.map(id=>{
    const item=Object.prototype.hasOwnProperty.call(installed,id)?installed[id]:null;
    const remote=registry.apps.find(a=>a.id===id);
    const a=remote||(item&&item.current);
    if(!a)return null;
    return Object.assign({},a,{
      installed:!!item,
      installedVersion:item?item.current.version:"",
      update:!!(item&&remote&&item.current.commit!==remote.commit),
      previousVersion:item&&item.previous&&fm.fileExists(modulePath(item.previous))?item.previous.version:""
    });
  }).filter(Boolean)};
}
function getInstalled(id){
  if(!Object.prototype.hasOwnProperty.call(installed,id))throw new Error("应用未安装");
  return installed[id];
}
async function execute(action){
  const id=String(action.id||"");
  if(action.op==="refresh"){registry=await refresh();return "应用目录已刷新";}
  if(action.op==="sysupdate"){
    const system=fm.joinPath(root,"system");
    const validNexus=a=>{if(!a||a.schema!==1||!/^\d+\.\d+\.\d+$/.test(a.version)||!/^[a-f0-9]{40}$/.test(a.commit)||a.entry!=="nexus/main.js")throw new Error("Nexus 版本清单无效");return a;};
    const m=validNexus(JSON.parse(await fetchFresh("nexus/manifest.json")));
    if(m.version===ctx.version)return "已是最新版本 Nexus "+ctx.version;
    const source=await fetchText(BASE+m.commit+"/"+m.entry);
    const stage=fm.joinPath(system,"stage-"+m.commit+"-"+Date.now()+".js");
    fm.writeString(stage,source);
    try{
      if(typeof importModule(stage)!=="function")throw new Error("Nexus 入口无效");
      const path=fm.joinPath(system,"nexus-"+m.commit+".js");
      if(fm.fileExists(path)){if(fm.readString(path)!==source)fm.writeString(path,source);}
      else fm.copy(stage,path);
      if(fm.readString(path)!==source)throw new Error("本地写入校验失败");
      const stateFile=fm.joinPath(system,"nexus-state.json");
      let state=null;
      try{state=JSON.parse(fm.readString(stateFile));validNexus(state.current);}catch(e){state=null;}
      const next={current:m,previous:state&&state.current.commit!==m.commit?state.current:(state?state.previous:null)};
      write(stateFile,next);
    }finally{if(fm.fileExists(stage))fm.remove(stage);}
    return "已更新至 Nexus "+m.version+"，关闭并重新打开 INAL 后生效。";
  }
  if(!validAppId(id))throw new Error("应用 ID 无效");
  if(action.op==="install"){
    const a=registry.apps.find(x=>x.id===id);
    if(!a)throw new Error("目录中没有该应用");
    await install(a,true);return a.name+" 已安装";
  }
  const item=getInstalled(id);
  protectLocal(id);
  if(action.op==="uninstall"){
    const next=Object.assign({},installed);delete next[id];
    write(statePath,next);installed=next;return "已卸载，数据保留";
  }
  if(action.op==="rollback"){
    if(!item.previous||!fm.fileExists(modulePath(item.previous)))throw new Error("没有可用的上一版本");
    if(typeof importModule(modulePath(item.previous))!=="function")throw new Error("备用应用入口无效");
    const next=Object.assign({},installed,{[id]:{current:item.previous,previous:item.current}});
    write(statePath,next);installed=next;return "已回滚至 "+item.previous.version;
  }
  throw new Error("不支持此操作");
}
async function graphicHub(){
  const web=new WebView();
  let closed=false,busy=false,queued=null,wake=null;
  let page={tab:"store"},current=null,listenerBusy=false;
  function nextCommand(){
    if(queued){const q=queued;queued=null;return Promise.resolve(q);}
    return new Promise(resolve=>{wake=resolve;});
  }
  web.shouldAllowRequest = req => {
    const url=String(req.url||"");
    if(url==="https://inal.invalid/intelligence/stop"){
      if(busy&&current&&current.appContext.id==="intelligence")current.appContext.stopped=true;
      return false;
    }
    if(url===""||/^(about:|data:|blob:)/.test(url))return true;
    if(!url.startsWith("https://inal.invalid/"))return !(current&&current.appContext.id==="Fliter");
    const listener=/^https:\/\/inal\.invalid\/listener\/(\d+)\/(.+)$/.exec(url);
    if(listener&&current&&current.appContext.id==="Fliter"&&!busy&&!closed){
      busy=true;listenerBusy=true;
      const command={op:"listener",id:Number(listener[1]),message:listener[2],tab:page.tab};
      if(wake){const deliver=wake;wake=null;deliver(command);}else queued=command;
      return false;
    }
    const m=/^https:\/\/inal\.invalid\/command\/(refresh|install|uninstall|rollback|open|recovery|native|home|app-action|sysupdate)\/([a-z0-9_-]+|Fliter)\?n=\d+&tab=(store|library|settings)$/.exec(url);
    if(m&&!closed&&(!busy||(listenerBusy&&m[1]==="home"))){
      const id=m[2]==="_"?"":m[2],op=m[1];
      const noId=["refresh","recovery","native","home","sysupdate"].includes(op);
      if((noId&&!id)||(!noId&&validAppId(id))){
        busy=true;
        const command={op,id,tab:m[3]};
        if(wake){const deliver=wake;wake=null;deliver(command);}else queued=command;
      }
    }
    return false;
  };
  await web.loadHTML(hubDocument(model(),page));
  const dismissed=web.present(true).then(()=>{closed=true;return null;});
  while(!closed){
    const action=await Promise.race([dismissed,nextCommand()]);
    if(!action||closed)return null;
    if(action.op==="listener"){
      let result;try{result={ok:true,value:await current.run.listenerBridge(current.appContext,JSON.parse(decodeURIComponent(action.message)))};}
      catch(e){result={ok:false,error:String(e.message||e)};}
      try{if(!closed)await web.evaluateJavaScript("window.listenerReply("+action.id+","+JSON.stringify(result).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029")+");true");}catch(_){/* client timeout reports failure */}finally{listenerBusy=false;busy=!!queued;}
      continue;
    }
    page.tab=action.tab;
    page.message="";delete page.messageType;delete page.retryOp;delete page.retryId;
    delete page.returning;delete page.entering;
    try{
      if(action.op==="recovery"||action.op==="native"){
        await dismissed;
        return action;
      }
      if(action.op==="open"){
        const item=getInstalled(action.id),a=item.current;
        const run=importModule(overlay(a)||modulePath(a));
        if(typeof run!=="function")throw Error("应用入口无效");
        if(typeof run.inline!=="function"){
          page.message="该应用还是旧版，请刷新目录并更新至支持内嵌的版本。也可通过原生备用菜单启动。";
        }else{
          const dir=fm.joinPath(data,a.id);
          if(!fm.fileExists(dir))fm.createDirectory(dir,true);
          const appContext={id:a.id,version:a.version,dataDir:dir};
          if(a.id==="intelligence"){
            appContext.localVersions=true;
            appContext.cancelled=()=>closed||appContext.stopped;
          }
          const appHTML=await run.inline(appContext,"show");
          if(typeof appHTML!=="string")throw Error("内嵌页面返回无效");
          current={run,appContext};
          page.appHTML=appHTML;page.appId=a.id;page.appName=a.name;page.appVersion=a.version;page.entering=true;
        }
      }else if(action.op==="home"){
        current=null;delete page.appHTML;delete page.appId;delete page.appName;delete page.appVersion;
      }else if(action.op==="app-action"){
        if(!current)throw Error("没有正在运行的应用");
        if(current.appContext.id==="intelligence")current.appContext.stopped=false;
        const appHTML=await current.run.inline(current.appContext,action.id);
        if(typeof appHTML!=="string")throw Error("内嵌页面返回无效");
        page.appHTML=appHTML;
      }else{
        if(current)throw Error("请先返回应用中心");
        page.message=await execute(action);
      }
    }catch(e){page.message="操作失败："+String(e);page.messageType="error";if(["refresh","install","open"].includes(action.op)){page.retryOp=action.op;page.retryId=action.id;}}
    if(closed)return null;
    // Render into the existing presented WebView; never wait for a JS callback.
    await web.loadHTML(hubDocument(model(),page));
    busy=false;
  }
  return null;
}
async function nativeHub(){
while (true) {
  const a = new Alert();
  a.title = "INAL Hub";
  a.message = "Nexus " + ctx.version + " · 已安装 " + Object.keys(installed).length + " 个应用";
  const jobs = [];
  function add(label, fn) { a.addAction(label); jobs.push(fn); }
  add("系统更新与恢复（Origin）", async () => { ctx.requestRecovery(); });
  add("刷新应用目录", async () => {
    registry = await refresh();
    await notify("目录已更新", "共 " + registry.apps.length + " 个应用");
  });
  for (const id of Object.keys(installed)) {
    const item = installed[id];
    const remote = registry.apps.find(x => x.id === id);
    add(item.current.name + (remote && remote.commit !== item.current.commit ? " · 有新版本" : ""), () => manage(id));
  }
  for (const app of registry.apps) {
    if (!installed[app.id]) add("获取 · " + app.name, () => install(app));
  }
  a.addCancelAction("退出");
  const i = await a.presentSheet();
  if (i < 0) break;
  try { await jobs[i](); }
  catch(e) { await notify("操作失败", e); }
  if (ctx.recoveryRequested()) return;
}

}
while(true){
  let next;
  try{next=await graphicHub();}
  catch(e){await notify("Hub 图形界面异常",String(e)+"\n即将打开原生备用菜单。");await nativeHub();return;}
  if(!next)return;
  if(next.op==="recovery"){ctx.requestRecovery();return;}
  if(next.op==="native"){await nativeHub();return;}
  if(next.op==="open"){
    try{await launch(getInstalled(String(next.id)).current);}
    catch(e){await notify("应用启动失败",e);}
  }else{
    try{await notify("INAL Hub",await execute(next));}
    catch(e){await notify("操作失败",e);}
  }
}
};
