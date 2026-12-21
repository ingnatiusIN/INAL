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
const {hubDocument,hubMarkup,ionicSwipeMotion,hubClient}=new Function("module",code+"\nreturn {hubDocument,hubMarkup,ionicSwipeMotion,hubClient};")(mod);
assert.equal(typeof mod.exports,"function");
const registry=JSON.parse(read("registry.json"));
const demo=registry.apps.find(a=>a.id==="demo");
assert.equal(demo.packageSizeBytes,Buffer.byteLength(read(demo.entry)));
const model={version:"0.2.6",apps:[{...demo,installed:true,installedVersion:demo.version,previousVersion:"",update:false}]};
const html=hubDocument(model);
for(const token of ["探索","我的应用","安装包大小",(demo.packageSizeBytes<1024?demo.packageSizeBytes+" B":demo.packageSizeBytes<1048576?(demo.packageSizeBytes/1024).toFixed(1)+" KB":(demo.packageSizeBytes/1048576).toFixed(1)+" MB"),demo.publishedAt,"数据存储","prefers-color-scheme:dark","safe-area-inset-top","120px"]) assert.ok(html.includes(token),token);
assert.ok(!html.includes("<script src="));
assert.ok(hubMarkup({version:"0.2.0",apps:[{...model.apps[0],name:"<script>bad</script>"}]}).includes("&lt;script&gt;bad&lt;/script&gt;"));
new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
// Listener has a narrowly scoped, post-load reply; never use JS evaluation at Hub startup.
assert.equal((code.match(/evaluateJavaScript/g)||[]).length,1);
assert.match(code,/if\(action\.op==="listener"\)\{[\s\S]*?await web\.evaluateJavaScript/);
assert.ok(hubDocument(model,{tab:"library",appName:"Demo",appHTML:"<p>Counter</p>"}).includes("返回应用中心"));


const motion=ionicSwipeMotion();
assert.equal(motion.direction(9,0),0);
assert.equal(motion.direction(10,0),1);
assert.equal(motion.direction(-20,0),-1);
assert.equal(motion.direction(10,30),-1);
assert.ok(motion.end({deltaX:60,velocityX:.5},420).shouldComplete);
assert.ok(!motion.end({deltaX:60,velocityX:.05},420).shouldComplete);
assert.ok(motion.end({deltaX:220,velocityX:0},420).shouldComplete);
assert.ok(!motion.end({deltaX:300,velocityX:-.1},420).shouldComplete);
assert.equal(motion.end({deltaX:60,velocityX:.5},420).duration,540);
function simulate({inline=true,detail=false,side="left",blocked=false,vertical=false,cancelled=false,multi=false,slow=false,short=false,paused=false}={}){
  const handlers={},attrs={},frames=new Map();let frameId=0;
  const screens=["store","library","demo"].map((n,i)=>({hidden:false,getAttribute:k=>k===(i===2?"data-detail-screen":"data-screen")?n:null,cloneNode:()=>({hidden:true})}));
  const main={style:{},hasAttribute:k=>inline&&k==="data-inline",getAttribute:k=>k==="data-initial-tab"?"library":null,querySelectorAll:()=>screens,getBoundingClientRect:()=>({top:0}),setAttribute:(k,v)=>{attrs[k]=v;},removeAttribute:k=>{delete attrs[k];}};
  const status={hidden:true},modal={hidden:true},nav={hidden:inline};
  const preview={hidden:true,firstElementChild:null,appendChild(n){this.firstElementChild=n;},set innerHTML(s){this.firstElementChild=s?{hidden:true}:null;}};
  const template={innerHTML:"<section>Previous tab</section>"};
  const document={documentElement:{clientWidth:420},getElementById:id=>({main,status,confirm:modal,"return-preview":preview,"return-template":template,"hub-nav":nav})[id],querySelectorAll:()=>[],addEventListener:(k,fn)=>{(handlers[k]||(handlers[k]=[])).push(fn);}};
  const timers=[];
  const window={innerWidth:420,scrollTo:()=>{},addEventListener:()=>{},requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId;},cancelAnimationFrame:id=>frames.delete(id),setTimeout:fn=>timers.push(fn)};
  const location={href:""};
  new Function("document","window","location","getComputedStyle","motion","("+hubClient.toString()+")(motion);")(document,window,location,()=>({paddingTop:"120px"}),motion);
  const emit=(name,e)=>{for(const fn of handlers[name]||[])fn(e);};
  if(detail){const button={hasAttribute:k=>k==="data-detail",getAttribute:()=>"demo"};emit("click",{target:{closest:()=>button}});}
  const x=side==="left"?30:390,dir=side==="left"?1:-1;
  const touch=(cx,cy=250)=>({identifier:1,clientX:cx,clientY:cy});
  emit("touchstart",{timeStamp:100,target:{closest:()=>blocked?{}:null},touches:multi?[touch(x),{identifier:2}]:[touch(x)]});
  let prevented=false;
  const move=(dx,t,y=250)=>{emit("touchmove",{timeStamp:t,touches:[touch(x+dir*dx,y)],cancelable:true,preventDefault:()=>{prevented=true;}});for(const [id,fn] of [...frames]){frames.delete(id);fn();}};
  move(12,120,vertical?280:250);
  const dx=short?15:slow?70:100;
  move(dx,slow?500:150,vertical?340:250);
  const painted=main.style.transform,previewDuring=!preview.hidden;
  if(cancelled)emit("touchcancel",{});
  else emit("touchend",{timeStamp:paused?400:slow?900:160,touches:[],changedTouches:[touch(x+dir*dx,vertical?340:250)]});
  timers.forEach(fn=>fn());
  return {href:location.href,painted,prevented,cleared:!main.style.transform,detailHidden:screens[2].hidden,previewDuring,previewAfter:!preview.hidden,statusHidden:status.hidden,handoff:"data-handoff" in attrs};
}
const fast=simulate();
assert.ok(fast.href.includes("/command/home/")&&fast.painted.includes("88px")&&fast.prevented&&fast.cleared&&fast.previewDuring&&fast.previewAfter&&fast.statusHidden&&fast.handoff);
const detailBack=simulate({inline:false,detail:true});assert.ok(detailBack.detailHidden&&detailBack.previewDuring&&!detailBack.previewAfter);
for(const o of [{side:"right"},{blocked:true},{vertical:true},{cancelled:true},{multi:true},{inline:false},{slow:true},{paused:true}]){
  const result=simulate(o);assert.equal(result.href,"");assert.ok(result.cleared&&!result.previewAfter);
}
assert.ok(!html.includes('id="edge-feedback"'));
const embeddedHTML=hubDocument(model,{tab:"library",appName:"Demo",appHTML:"<p>Counter</p>"});
const previewHTML=embeddedHTML.match(/<template id="return-template">([\s\S]*?)<\/template>/)[1];
assert.ok(previewHTML.includes("我的应用")&&!previewHTML.includes("探索")&&!previewHTML.includes("系统管理")&&!previewHTML.includes("data-detail-screen"));
assert.ok(!html.includes('id="return-template"'));
assert.ok(html.includes("Copyright (c) 2015-present Drifty Co."));
console.log("Ionic-derived swipe motion and Hub smoke checks passed; device verification still required.");
