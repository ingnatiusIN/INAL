// Node-only smoke checks; not a Scriptable/iPhone test.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname,"..");
const read = name => fs.readFileSync(path.join(root,name),"utf8");
const code=read("nexus/main.js");
const expected="// Generated from hub/style.css, hub/view.js, nexus/runtime.js.\nconst HUB_CSS = "+JSON.stringify(read("hub/style.css"))+";\n"+read("hub/view.js")+"\n"+read("nexus/runtime.js");
assert.equal(code,expected,"Published bundle must match source");
const mod={exports:null};
const {hubDocument,hubMarkup,hubEdgeBack,hubClient}=new Function("module",code+"\nreturn {hubDocument,hubMarkup,hubEdgeBack,hubClient};")(mod);
assert.equal(typeof mod.exports,"function");
const registry=JSON.parse(read("registry.json"));
const demo=registry.apps.find(a=>a.id==="demo");
assert.equal(demo.packageSizeBytes,Buffer.byteLength(read(demo.entry)));
const model={version:"0.2.4",apps:[{...demo,installed:true,installedVersion:demo.version,previousVersion:"",update:false}]};
const html=hubDocument(model);
for(const token of ["探索","我的应用","安装包大小",(demo.packageSizeBytes<1024?demo.packageSizeBytes+" B":demo.packageSizeBytes<1048576?(demo.packageSizeBytes/1024).toFixed(1)+" KB":(demo.packageSizeBytes/1048576).toFixed(1)+" MB"),demo.publishedAt,"数据存储","prefers-color-scheme:dark","safe-area-inset-top","120px"]) assert.ok(html.includes(token),token);
assert.ok(!html.includes("<script src="));
assert.ok(hubMarkup({version:"0.2.0",apps:[{...model.apps[0],name:"<script>bad</script>"}]}).includes("&lt;script&gt;bad&lt;/script&gt;"));
new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
assert.ok(!code.includes("evaluateJavaScript"));
assert.ok(hubDocument(model,{tab:"library",appName:"Demo",appHTML:"<p>Counter</p>"}).includes("返回应用中心"));

// Gesture direction, distance, vertical movement and edge restrictions.
const start=(x,y=250,t=0)=>({x,y,t});
const end=(x,y=250,t=250)=>({x,y,t});
assert.ok(hubEdgeBack(start(18),end(110),420));
assert.ok(hubEdgeBack(start(403),end(310),420));
assert.ok(!hubEdgeBack(start(150),end(250),420));
assert.ok(!hubEdgeBack(start(18),end(40),420));
assert.ok(!hubEdgeBack(start(18),end(110,350),420));
assert.ok(hubEdgeBack(start(18),end(110,250,1000),420));
assert.ok(hubEdgeBack(start(46),end(91),420));
assert.ok(hubEdgeBack(start(374),end(329),420));
assert.ok(!hubEdgeBack(start(46),end(90),420));
assert.ok(!hubEdgeBack(start(49),end(110),420));
assert.ok(!hubEdgeBack(start(403),end(419),420));
// Simulate the actual touch handlers, not just the classifier.
function simulateGesture({inline=false,detail=false,side="left",blocked=false,vertical=false,modalOpen=false,cancelled=false,multi=false}={}){
  const handlers={};
  const attrs={}; const indicatorAttrs={};
  const mockScreen=(name,attr)=>({hidden:false,getAttribute:key=>key===attr?name:null});
  const screens=[mockScreen("store","data-screen"),mockScreen("library","data-screen"),mockScreen("demo","data-detail-screen")];
  const main={hasAttribute:k=>inline&&k==="data-inline",getAttribute:k=>k==="data-initial-tab"?"library":null,querySelectorAll:()=>screens,getBoundingClientRect:()=>({top:0}),setAttribute:(k,v)=>{attrs[k]=v;},removeAttribute:k=>{delete attrs[k];}};
  const indicator={style:{},setAttribute:(k,v)=>{indicatorAttrs[k]=v;},removeAttribute:k=>{delete indicatorAttrs[k];}};
  const status={hidden:true,textContent:""};
  const modal={hidden:!modalOpen};
  const document={documentElement:{clientWidth:420},getElementById:id=>({main,status,confirm:modal,"edge-feedback":indicator})[id],querySelectorAll:()=>[],addEventListener:(name,fn)=>{(handlers[name]||(handlers[name]=[])).push(fn);}};
  const window={innerWidth:420,scrollTo:()=>{},addEventListener:()=>{}};
  const location={href:""};
  const run=new Function("document","window","location","getComputedStyle","edgeBack","("+hubClient.toString()+")(edgeBack);");
  run(document,window,location,()=>({paddingTop:"120px"}),hubEdgeBack);
  const emit=(name,e)=>{for(const fn of handlers[name]||[])fn(e);};
  if(detail){
    const button={hasAttribute:k=>k==="data-detail",getAttribute:k=>k==="data-detail"?"demo":null};
    emit("click",{target:{closest:()=>button}});
  }
  const x=side==="left"?42:378, dest=side==="left"?92:328;
  const touch=(cx,cy)=>({identifier:1,clientX:cx,clientY:cy});
  emit("touchstart",{target:{closest:()=>blocked?{}:null},touches:multi?[touch(x,250),{identifier:2}]:[touch(x,250)]});
  if(cancelled)emit("touchcancel",{});
  if(vertical)emit("touchmove",{touches:[touch(x+4,310)]});
  let active=false,ready=false,prevented=false;
  if(!vertical&&!cancelled&&!multi){emit("touchmove",{touches:[touch(dest,254)],cancelable:true,preventDefault:()=>{prevented=true;}});active="data-active" in indicatorAttrs;ready="data-ready" in indicatorAttrs;}
  emit("touchend",{touches:[],changedTouches:[touch(dest,vertical?340:254)]});
  return {href:location.href,detailHidden:screens[2].hidden,active,ready,prevented,hidden:!("data-active" in indicatorAttrs)};
}
const leftSwipe=simulateGesture({inline:true});
assert.ok(leftSwipe.href.includes("/command/home/")&&leftSwipe.active&&leftSwipe.ready&&leftSwipe.prevented&&leftSwipe.hidden);
assert.ok(simulateGesture({inline:true,side:"right"}).href.includes("/command/home/"));
assert.ok(simulateGesture({detail:true}).detailHidden);
for(const options of [{},{inline:true,blocked:true},{inline:true,vertical:true},{inline:true,modalOpen:true},{inline:true,cancelled:true},{inline:true,multi:true}]){
  const result=simulateGesture(options);assert.equal(result.href,"");assert.ok(!result.active&&result.hidden);
}

assert.ok(html.includes("edge-feedback")&&html.includes("150ms")&&html.includes("prefers-reduced-motion"));
console.log("Hub smoke checks passed; device verification still required.");
