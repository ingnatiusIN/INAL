const test=require("node:test"),assert=require("node:assert/strict"),host=require("./intelligence-host");
function setup(t){const h=host();t.after(h.cleanup);return h;}
function encode(op,v=""){
  const s=JSON.stringify({op,v});
  return "x"+s.split("").map(c=>c.charCodeAt(0).toString(16).padStart(4,"0")).join("");
}
// Minimal DOM doubles exercise the generated client, without a browser or real network.
function mount(page){
  const html=page.match(/<script>([\s\S]*?)<\/script>/);
  const controls={},listeners={},actions=[];
  const element=()=>({style:{},dataset:{},value:"",addEventListener(){},scrollHeight:22,querySelector(){return null;},appendChild(){},setAttribute(){},click(){actions.push(this.dataset.appAction);}});
  const root={...element(),querySelector(sel){
    if(!this.innerHTML.includes('id="'+sel.slice(1)+'"'))return null;
    return controls[sel]||(controls[sel]=element());
  },addEventListener(n,f){listeners[n]=f;}};
  const document={getElementById:()=>root,createElement:element};
  new Function("document","window",html[1])(document,{});
  return {html:root.innerHTML,controls,press:(ii,v="")=>{
    listeners.click({target:{closest:()=>({dataset:{ii,v}})}});
    return actions.pop();
  }};
}
test("Hub browser client serializes commands and safely renders hostile text, both themes bundled",async t=>{
  const {api,ctx,load,registry,answers}=setup(t);
  const send=a=>api.run.inline(ctx,a);
  const first=await send("show"),view=mount(first);
  assert.ok(first.includes("prefers-color-scheme:dark"));
  const action=view.press("tab","files");
  assert.equal(action,encode("tab","files"));
  const page=mount(await send(action));assert.match(page.html,/工作区/);
  const list=mount(await send(page.press("open","workspace")));
  assert.match(list.html,/新建文件夹/);
  const editor=mount(await send(encode("new","笔记😀.md")));
  const text="**你好**\n</textarea></script><script>throw Error('bad')</script>";
  editor.controls["#code"].value=text;
  const saved=await send(editor.press("edit"));
  assert.equal(saved.match(/<script>/g).length,1);
  assert.equal(mount(saved).controls["#code"].value,text);
  const hub=load("nexus/main.js","hubDocument").hubDocument({version:"0.3.9",apps:registry.apps},{tab:"library",appName:"Intelligence",appHTML:saved});
  assert.equal(hub.match(/<script>/g).length,2);
  let snapshot=mount(await send(encode("tab","history")));
  assert.match(snapshot.html,/恢复/);
  answers.push(0);await send(encode("configure",{url:"https://api.example.invalid/v1",model:"test",temperature:0.5,prompt:"",context:6,rounds:3,backupMB:8,appData:false,tools:true,documents:false}));
  await send(encode("open","workspace/笔记😀.md"));await send(encode("reference"));
  snapshot=mount(await send(encode("prepare","总结")));
  assert.match(snapshot.html,/确认发送/);assert.ok(!snapshot.html.includes("<script>throw"));
  assert.match(mount(await send(encode("cancel"))).html,/已停止/);
});
test("end-to-end chat sends only after preview, user authorizes each tool, transcript survives reload",async t=>{
  const {ctx,load,answers,api}=setup(t),sent=[];
  const db=api.openStore(ctx);
  db.put(db.file("settings.json"),{...db.settings,url:"https://api.example.invalid/v1",model:"test",tools:true});
  const app=load("apps/intelligence/main.js","",{Request:class{
    async loadString(){
      sent.push(JSON.parse(this.body));this.response={statusCode:200};
      const m=sent.length===1?{content:null,tool_calls:[{id:"c",type:"function",function:{name:"write_file",arguments:JSON.stringify({path:"workspace/new.txt",text:"yes"})}}]}:{content:"**已写入**"};
      return JSON.stringify({choices:[{message:m}]});
    }
  }}).run;
  const send=async(op,v)=>mount(await app.inline(ctx,op==="show"?op:encode(op,v))).html;
  await send("show");await send("prepare","新建");assert.equal(sent.length,0);
  assert.match(await send("send"),/执行这一步/);assert.equal(db.exists(db.file("workspace/new.txt")),false);
  assert.match(await send("step"),/工具结果/);assert.equal(sent.length,1);
  assert.equal(db.fm.readString(db.file("workspace/new.txt")),"yes");
  assert.match(await send("send"),/<b>已写入<\/b>/);
  assert.equal(sent[1].messages.at(-1).role,"tool");
  await send("show");assert.match(await send("tab","chats"),/新建/);
  const id=db.fm.listContents(db.file("chats"))[0].split(".")[0];
  assert.match(await send("load",id),/已写入/);
  await send("tab","chats");answers.push(0);await send("removechat",id);
  assert.equal(db.fm.listContents(db.file("chats")).length,0);
  await send("restorechat",db.history().find(x=>x.op==="chat-delete").id);
  assert.match(await send("load",id),/已写入/);
});
test("archived code restores to draft; missing active file can recover via original",async t=>{
  const {api,ctx,original,fm,p}=setup(t),db=api.openStore(ctx),v=api.versions(db,true,async()=>true);
  v.edit("demo",fm.readString(original),"ai");await v.switchTo("demo","activate",v.review("demo").draft);
  const rev=v.review("demo").rev;
  fm.remove(p("local-versions/demo/"+rev+".js"));assert.equal(v.review("demo").broken,true);
  await v.switchTo("demo","original",rev);await v.reopen(rev);
  assert.ok(v.review("demo").draft);assert.equal(v.review("demo").local,false);
});
test("Hub refresh, pinned download, offline launch, uninstall and retained files",async t=>{
  const {fm,p,registry,load}=setup(t);
  const src=require("node:fs").readFileSync(require.resolve("../apps/intelligence/main.js"),"utf8");
  const metadata=registry.apps.find(a=>a.id==="intelligence")||{
    id:"intelligence",name:"Intelligence",entry:"apps/intelligence/main.js",version:"0.1.1",
    commit:"b".repeat(40),packageSizeBytes:Buffer.byteLength(src),hubMode:"inline"};
  const remote={schema:1,apps:[...registry.apps.filter(a=>a.id!==metadata.id),metadata]};
  assert.equal(metadata.packageSizeBytes,Buffer.byteLength(src));
  const base="https://raw.githubusercontent.com/ingnatiusIN/INAL/",calls=[],pages=[];
  const actions=["refresh/_","install/intelligence","open/intelligence","home/_","uninstall/intelligence"];
  let close;
  class Request{
    constructor(url){this.url=url;calls.push(url);}
    async loadString(){
      this.response={statusCode:200};
      if(this.url.startsWith(base+"main/registry.json?t="))return JSON.stringify(remote);
      assert.equal(this.url,base+metadata.commit+"/"+metadata.entry);return src;
    }
  }
  class WebView{
    async loadHTML(html){
      pages.push(html);
      setImmediate(()=>{
        if(!actions.length)return close();
        this.shouldAllowRequest({url:"https://inal.invalid/command/"+actions.shift()+"?n=1&tab=library"});
      });
    }
    present(){return new Promise(r=>close=r);}
  }
  const file=p("data/intelligence/workspace");
  fm.createDirectory(file,true);fm.writeString(file+"/keep.txt","kept");
  await load("nexus/main.js","",{Request,WebView,importModule:filename=>{
    assert.equal(fm.readString(filename),src);return load("apps/intelligence/main.js").run;
  }}).run({route:"hub",version:"0.3.9"});
  assert.equal(calls.length,2);
  assert.ok(pages[1].includes("Intelligence")&&pages[3].includes('id="ii"'));
  assert.equal(fm.readString(p("programs/intelligence-"+metadata.commit+".js")),src);
  assert.equal(fm.readString(file+"/keep.txt"),"kept");
  assert.equal(JSON.parse(fm.readString(p("installed.json"))).intelligence,undefined);
  assert.ok(JSON.parse(fm.readString(p("installed.json"))).demo);
});
