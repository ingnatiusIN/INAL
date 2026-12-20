const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),source=fs.readFileSync(path.join(__dirname,"../apps/whisper/main.js"),"utf8");
  const disk=new Map(),keys=new Map(),remote=new Map(),log=[];let online=true,priv=true,write=true,conflict=false,lost=false,corrupt=false,permission=true,cancel=false,nextId=0;
  const c={repo:"demo/private",me:"a",partner:"b",token:"synthetic-secret"},ctx={dataDir:"/whisper"};
  const fm={joinPath:(a,b)=>a+"/"+b,fileExists:p=>disk.has(p),readString:p=>{if(!disk.has(p))throw Error("missing");return disk.get(p);},writeString:(p,v)=>disk.set(p,v),remove:p=>disk.delete(p),copy:(p,q)=>disk.set(q,disk.get(p)),move:(p,q)=>{disk.set(q,disk.get(p));disk.delete(p);}};
  const key={contains:k=>keys.has(k),get:k=>{if(!keys.has(k))throw Error("missing");return keys.get(k);},set:(k,v)=>keys.set(k,v),remove:k=>keys.delete(k)};
  // The in-memory fake implements the same encode/decode contract; no real HTTP or token.
  const Data={fromString:s=>({toBase64String:()=>s}),fromBase64String:s=>({toRawString:()=>s})};
  // Real base64 needs no whitespace; use URI encoding for the fake.
  Data.fromString=s=>({toBase64String:()=>encodeURIComponent(s)});Data.fromBase64String=s=>({toRawString:()=>decodeURIComponent(s)});
  const enc=x=>Data.fromString(JSON.stringify(x)).toBase64String();
  class R{constructor(url){this.url=url;}async loadString(){log.push({method:this.method,url:this.url});if(!online)throw Error("offline");let status=200,result;const p=this.url.split("/contents/")[1];if(!p){result={private:priv,visibility:priv?"private":"public",permissions:{push:permission}};}else if(this.method==="GET"){if(!remote.has(p)){status=404;result={};}else{const r=remote.get(p);result={type:"file",encoding:"base64",sha:r.sha,content:corrupt&&p.endsWith("a.json")?"bad":enc({notes:r.notes})};}}else if(this.method==="PUT"){const b=JSON.parse(this.body),prev=remote.get(p);if(!write){status=403;result={};}else if(conflict){conflict=false;status=409;result={};}else if((prev&&b.sha!==prev.sha)||(!prev&&b.sha)){status=409;result={};}else{const notes=JSON.parse(Data.fromBase64String(b.content).toRawString()).notes,sha="sha"+(++nextId);remote.set(p,{notes,sha});result={content:{sha}};if(lost){lost=false;throw Error("lost response");}}}this.response={statusCode:status};return JSON.stringify(result);}}
  class W{constructor(){this.items=[];}setPadding(){}addSpacer(){}addText(s){this.items.push(s);return{};}}
  class C{constructor(s){this.s=s;}static dynamic(a,b){return{light:a.s,dark:b.s};}}
  class A{addTextField(){}addSecureTextField(){}addAction(){}addCancelAction(){}async presentAlert(){return cancel?-1:0;}textFieldValue(i){return[c.repo,c.me,c.partner,c.token][i];}}
  const m={exports:null},api=new Function("module","FileManager","Keychain","Request","Data","ListWidget","Color","Font","Alert","UUID",source+"\nreturn {validConfig,validateNotes,cleanText,decodeHex,cache,saveSide,scope,getConfig,getPending,send,sync,setup,markup,client,sorted};")(m,{local:()=>fm},key,R,Data,W,C,{systemFont:()=>({})},A,{string:()=>"id"+(++nextId)});
  const run=m.exports;
  assert.equal(api.validConfig(c),true);assert.equal(api.validConfig({...c,me:"b"}),false);assert.equal(api.validConfig({...c,repo:"../x"}),false);assert.equal(api.cleanText(" 你好 "),"你好");assert.throws(()=>api.cleanText(" "));assert.throws(()=>api.cleanText("字".repeat(201)));assert.equal(api.decodeHex("e4bda0e5a5bd"),"你好");assert.throws(()=>api.decodeHex("ff"));
  const letter={id:"partner1",text:"<script>alert(1)</script>",from:"b",time:"2026-12-20T00:00:00.000Z"};
  assert.throws(()=>api.validateNotes({notes:[letter,letter]},"b"));assert.throws(()=>api.validateNotes({notes:[letter]},"a"));
  (async()=>{
    assert.equal((await run.action(ctx,"status")).paired,false);assert.ok(api.markup(ctx).includes("建立连接"));assert.equal(api.getConfig(),null);
    priv=false;await assert.rejects(()=>api.setup(ctx));assert.equal(api.getConfig(),null);priv=true;cancel=true;assert.equal(await api.setup(ctx),false);assert.equal(api.getConfig(),null);cancel=false;
    remote.set("whisper/b.json",{sha:"partner",notes:[letter]});assert.equal(await api.setup(ctx),true);assert.equal(api.getConfig().repo,c.repo);assert.equal((await run.action(ctx,"status")).paired,true);assert.equal(api.cache(ctx,c).theirs[0].text,letter.text);
    let h=api.markup(ctx,{autoSync:true});assert.ok(h.includes("data-no-edge-back")&&h.includes("visualViewport")&&h.includes("wh-letter")&&h.includes("wh-handle")&&h.includes("wh-send-area"));assert.ok(!h.includes(c.token)&&!h.includes(letter.text));new Function(h.match(/<script>([\s\S]*?)<\/script>/)[1]);assert.ok(h.includes("\\u003cscript\\u003e"));
    let r=await run.action(ctx,"send",{text:"第一封"});assert.equal(r.status,"sent");assert.equal(remote.get("whisper/a.json").notes.length,1);assert.equal(api.getPending(c),null);
    conflict=true;r=await run.action(ctx,"send","第二封");assert.equal(r.status,"sent");assert.equal(remote.get("whisper/a.json").notes.length,2);
    lost=true;await assert.rejects(()=>run.action(ctx,"send","第三封"));assert.equal(remote.get("whisper/a.json").notes.length,3);assert.equal(api.getPending(c).text,"第三封");await assert.rejects(()=>run.action(ctx,"send","其他"));r=await run.action(ctx,"send","第三封");assert.equal(r.status,"sent");assert.equal(remote.get("whisper/a.json").notes.length,3);
    corrupt=true;const puts=log.filter(x=>x.method==="PUT").length;await assert.rejects(()=>run.action(ctx,"send","第四封"));assert.equal(log.filter(x=>x.method==="PUT").length,puts);assert.equal(api.getPending(c).text,"第四封");corrupt=false;
    online=false;const w=await run.widget(ctx,"small");assert.equal(w.backgroundColor.light,"#F6F5F1");assert.equal(w.backgroundColor.dark,"#222220");assert.ok(w.items.includes(letter.text));assert.ok(w.items.some(x=>x.includes("离线")));await assert.rejects(()=>run.action(ctx,"send","第四封"));assert.equal(api.getPending(c).text,"第四封");online=true;
    write=false;await assert.rejects(()=>run.action(ctx,"send","第四封"));assert.equal(remote.get("whisper/a.json").notes.length,3);write=true;r=await run.action(ctx,"send","第四封");assert.equal(r.status,"sent");assert.equal(remote.get("whisper/a.json").notes.length,4);
    const history=api.sorted(api.cache(ctx,c));assert.equal(history.length,5);assert.equal(history.filter(n=>!n.sent).length,1);assert.equal(history.filter(n=>n.sent).length,4);
    h=await run.inline(ctx,"send-e4bda0e5a5bd");assert.ok(h.includes('"sent":true'));assert.equal(remote.get("whisper/a.json").notes[0].text,"你好");assert.ok(!h.includes(c.token));
    remote.delete("whisper/b.json");await assert.rejects(()=>run.action(ctx,"sync"));assert.equal(api.cache(ctx,c).theirs.length,1);
    priv=false;const prev=log.filter(x=>x.method==="PUT").length;await assert.rejects(()=>run.action(ctx,"send","隐私检查"));assert.equal(log.filter(x=>x.method==="PUT").length,prev);
    assert.ok(log.every(x=>x.url.startsWith("https://api.github.com/repos/demo/private")));assert.ok([...disk.values()].every(x=>!x.includes(c.token)));

    // Minimal DOM/pointer mock for the actual shipped client; no browser or real touch events.
    function ui(model){
      const callbacks={},commands=[],elements={},flags=new Set(),store=new Map();
      const root={dataset:{mode:"read"},style:{},clientHeight:800,classList:{add:(...a)=>a.forEach(x=>flags.add(x)),remove:(...a)=>a.forEach(x=>flags.delete(x)),toggle:(x,v)=>v?flags.add(x):flags.delete(x)},querySelector(q){return q==="[data-command=home]"?elements.back:q[0]==="#"?elements[q.slice(1)]:null;},appendChild(b){commands.push(b.action);}};
      function E(id){return{style:{},dataset:{},textContent:"",value:"",disabled:false,hidden:false,closest:()=>null,setPointerCapture(){},blur(){document.activeElement=null;},click(){},setAttribute(k,v){if(k==="data-app-action")this.action=v;},addEventListener(k,fn){(callbacks[id+":"+k]||(callbacks[id+":"+k]=[])).push(fn);}};}
      for(const id of ["wh-data","wh-reader","wh-sheet","wh-handle","wh-input","wh-letter","wh-mail","wh-flap","wh-envelope","wh-notice","wh-hint","wh-message","wh-meta","wh-page","wh-prev","wh-next","wh-open","wh-send-alt","wh-close-write","wh-send-area","back"])elements[id]=E(id);
      elements["wh-data"].textContent=JSON.stringify(model);
      const document={activeElement:null,querySelector:()=>root,createElement:()=>E("dynamic")};
      const viewport={height:800,offsetTop:0,addEventListener(){}};
      const window={visualViewport:viewport,innerHeight:800,addEventListener(){}};
      const localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
      const TextEncoder=class {encode(s){const enc=encodeURIComponent(s);let a=[];for(let i=0;i<enc.length;i++){if(enc[i]==="%"){a.push(parseInt(enc.slice(i+1,i+3),16));i+=2;}else a.push(enc.charCodeAt(i));}return a;}};
      new Function("document","window","visualViewport","localStorage","TextEncoder","setTimeout","requestAnimationFrame","("+api.client.toString()+")();")(document,window,viewport,localStorage,TextEncoder,()=>0,()=>0);
      function fire(id,k,x=160,y=600){const el=elements[id];for(const fn of callbacks[id+":"+k]||[])fn({button:0,pointerId:1,clientX:x,clientY:y,target:el,currentTarget:el});}
      function drag(id,y1,y2){fire(id,"pointerdown",150,y1);fire(id,"pointermove",150,y2);fire(id,"pointerup",150,y2);}
      return{root,elements,commands,flags,document,viewport,fire,drag};
    }
    const model={letters:[{...letter,sent:false},{...letter,id:"old",text:"上一封",sent:true}],initial:0,scope:"test",pending:"",autoSync:false,sent:false};
    let u=ui(model);assert.equal(u.root.dataset.mode,"read");
    u.fire("wh-reader","pointerdown",170,300);u.fire("wh-reader","pointermove",40,300);u.fire("wh-reader","pointerup",40,300);assert.equal(u.elements["wh-message"].textContent,"上一封");
    u.drag("wh-handle",650,550);assert.equal(u.root.dataset.mode,"write");assert.equal(u.document.activeElement,null);
    u.elements["wh-input"].value="测试";u.drag("wh-send-area",690,650);assert.equal(u.commands.length,0);assert.equal(u.elements["wh-input"].value,"测试");
    u.document.activeElement=u.elements["wh-input"];u.viewport.height=450;u.fire("wh-input","focus");assert.ok(u.flags.has("keyboard"));u.drag("wh-send-area",400,100);assert.equal(u.commands.length,0);
    u=ui(model);u.drag("wh-handle",650,550);u.elements["wh-input"].value="你好";u.drag("wh-send-area",690,370);assert.equal(u.commands.length,1);assert.equal(u.commands[0],"send-e4bda0e5a5bd");
    u=ui(model);u.drag("wh-handle",650,550);u.elements["wh-input"].value="保留";u.fire("wh-send-area","pointerdown",150,690);u.fire("wh-send-area","pointermove",150,350);u.fire("wh-send-area","pointercancel");assert.equal(u.commands.length,0);assert.equal(u.elements["wh-input"].value,"保留");
    console.log("Whisper mock checks passed; no real network, device or account.");
  })().catch(e=>{console.error(e);process.exitCode=1;});
