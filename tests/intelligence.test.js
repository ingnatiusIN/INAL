const test=require("node:test"),assert=require("node:assert/strict"),host=require("./intelligence-host");
function setup(t){
  const h=host();t.after(h.cleanup);
  const {api,ctx,fm}=h,db=api.openStore(ctx,fm);
  let consent=true;
  const ask=async()=>consent;
  const versions=api.versions(db,true,ask),fs=api.files(db,versions,ask);
  return {...h,db,fs,versions,consent:b=>consent=b};
}
const tool=(name,a,id="one")=>({type:"function",id,function:{name,arguments:JSON.stringify(a)}});
test("virtual roots, opt-in grants, credentials and traversal",t=>{
  const {fs,db,fm,dir}=setup(t);
  assert.deepEqual(fs.list("").rows.map(x=>x.path),["apps","workspace"]);
  for(const p of ["../x","/x","workspace//n","workspace/../system","data/demo","apps/intelligence","workspace/a\\b","workspace/%2e%2e","workspace/..","workspace/token.json","documents","system","workspace/．."])assert.throws(()=>fs.info(p));
  db.settings.documents=db.settings.appData=true;
  assert.throws(()=>fs.info("documents/INAL-Hub/installed.json"));
  assert.throws(()=>fs.info("data/intelligence"));
  fm.writeString(dir+"/normal.txt","hello");
  assert.throws(()=>fs.read("documents/normal.txt","ai"));
  assert.equal(fs.read("documents/normal.txt"),"hello");
  assert.ok(!JSON.stringify(fs.list("data")).includes(dir));
  fm.writeString(db.file("workspace/plain.txt"),"api_key = abcdefg");
  assert.throws(()=>fs.read("workspace/plain.txt","ai"));
});
test("create edit copy move trash and restore; invalid JSON and conflicts fail closed",async t=>{
  const {fs,db,consent}=setup(t),p="workspace/a.json";
  await fs.change("write",p,{text:"{}"});
  const x=await fs.change("write",p,{text:"[1]"},"ai");
  await assert.rejects(fs.change("write",p,{text:"{"}));
  await assert.rejects(fs.change("write",p,{text:"{}",expected:"bad"}));
  assert.equal(fs.read(p),"[1]");await fs.restore(x.id);assert.equal(fs.read(p),"{}");
  await fs.change("mkdir","workspace/中文");
  await fs.change("copy",p,{to:"workspace/中文/表.json"});
  await assert.rejects(fs.change("move",p,{to:"workspace/中文/表.json"}));
  const m=await fs.change("move",p,{to:"workspace/y.json"});await fs.restore(m.id);
  assert.equal(fs.walk("workspace","表","user").rows.length,1);
  assert.equal(fs.walk("workspace","","user").count,2);
  consent(false);await assert.rejects(fs.change("delete",p));consent(true);
  const d=await fs.change("delete",p);assert.throws(()=>fs.read(p));await fs.restore(d.id);
  assert.equal(fs.read(p),"{}");assert.ok(db.history().some(r=>r.actor==="ai"));
});
test("failed replacement rolls back; original still readable",async t=>{
  const {fs,fm,db}=setup(t);const p="workspace/a.txt";
  await fs.change("write",p,{text:"old"});
  const move=fm.move;fm.move=(s,d)=>{if(s.endsWith(".stage"))throw Error("disk");move(s,d);};
  await assert.rejects(fs.change("write",p,{text:"new"}));assert.equal(fs.read(p),"old");
  assert.ok(db.history().some(x=>x.status==="failed"));
});
test("data modification and cross-root moves require approval, including restore",async t=>{
  const {fs,db,consent}=setup(t);db.settings.appData=true;
  const p="data/demo/counter.json";consent(false);
  await assert.rejects(fs.change("write",p,{text:"[]"},"ai"));
  await assert.rejects(fs.change("move",p,{to:"workspace/test.json"},"ai"));
  assert.equal(JSON.parse(fs.read(p)).count,17);
  consent(true);const x=await fs.change("write",p,{text:"[]"},"ai");
  db.settings.appData=false;await assert.rejects(fs.restore(x.id,"ai"));
});
test("draft cannot execute; activation, all launch routes and original preserve user data",async t=>{
  const {api,fs,versions,fm,p,original,consent,load}=setup(t);
  const src=fm.readString(original),target="apps/demo/main.js";
  await assert.rejects(fs.change("write",target,{text:"module.exports=;"}));
  await api.executeTool(fs,tool("write_file",{path:target,find:'route:"action/demo/ping"',text:'route:"local-demo"'}));
  const r=versions.review("demo");
  assert.equal(r.local,false);assert.ok(r.after.includes("local-demo"));
  consent(false);await assert.rejects(versions.switchTo("demo","activate",r.draft));
  consent(true);await versions.switchTo("demo","activate",r.draft);
  const paths=[];
  const nexus=load("nexus/main.js","",{importModule:path=>{
    paths.push(path);const mod={};new Function("module",fm.readString(path))(mod);
    if(paths.length>1)return Object.assign(async()=>true,{widget:async()=>true});return mod.exports;
  }}).run;
  assert.equal((await nexus({mode:"action",route:"action/demo/ping"})).route,"local-demo");
  await nexus({mode:"widget",route:"widget/demo"});await nexus({mode:"app",route:"app/demo"});
  assert.ok(paths.every(path=>path.includes("/local-versions/demo/")));
  assert.equal(fm.readString(original),src);
  await versions.switchTo("demo","original",versions.review("demo").rev);
  await nexus({mode:"app",route:"app/demo"});assert.equal(paths.at(-1),original);
  assert.equal(fm.readString(p("data/demo/counter.json")),'{"count":17}');
});
test("inline launch uses local version and protects update, uninstall and rollback",async t=>{
  const {versions,fm,p,load,original}=setup(t);
  versions.edit("demo",fm.readString(original),"ai");
  await versions.switchTo("demo","activate",versions.review("demo").draft);
  const before=fm.readString(p("installed.json")),html=[],paths=[];
  const todo=["open/demo","home/_","install/demo","rollback/demo","uninstall/demo"];
  let done;
  class WebView{
    async loadHTML(h){html.push(h);setImmediate(()=>{if(!todo.length)return done();
      this.shouldAllowRequest({url:"https://inal.invalid/command/"+todo.shift()+"?n=1&tab=library"});});}
    present(){return new Promise(r=>done=r);}
  }
  await load("nexus/main.js","",{WebView,importModule:p=>{paths.push(p);return Object.assign(async()=>{},{inline:async()=>"local-test"});}}).run({route:"hub"});
  assert.ok(paths[0].includes("/local-versions/demo/"));assert.ok(html[1].includes("local-test"));
  assert.equal(html.filter(h=>h.includes("本地修改版已保留")).length,3);
  assert.equal(fm.readString(p("installed.json")),before);
});
test("tool registry, limits, cancellation and multi-turn conversation",async t=>{
  const {api,db,fs}=setup(t);
  assert.equal(api.toolDefinitions.length,11);
  Object.assign(db.settings,{url:"https://example.invalid/v1",model:"test",tools:true,rounds:2});
  const calls=[tool("write_file",{path:"workspace/a.txt",text:"hello"}),tool("read_file",{path:"workspace/a.txt"},"two")];
  let i=0;
  const core=api.intelligenceCore(db,fs,async()=>i<2?{role:"assistant",content:"",tool_calls:[calls[i++]]}:{role:"assistant",content:"完成"});
  const turn=core.start([],"write");
  await core.next(turn);assert.throws(()=>fs.read("workspace/a.txt"));
  await core.step(turn);await core.next(turn);assert.match((await core.step(turn)).content,/hello/);assert.equal(await core.next(turn),"完成");
  await assert.rejects(core.step(turn));await assert.rejects(core.next(turn,()=>true));
  await assert.rejects(api.executeTool(fs,tool("eval",{code:"anything"})));
  await assert.rejects(api.executeTool(fs,tool("read_file",{path:"workspace/a.txt",extra:"x"})));
  assert.throws(()=>core.start([],"ghp_abcdefghijk"));
  const bad=api.intelligenceCore(db,fs,async()=>({tool_calls:calls}));db.settings.rounds=1;await assert.rejects(bad.next(bad.start([],"x")));
});
test("provider binding, offline tool-free request, redirects and secrets",async t=>{
  const {db,load,keys,api}=setup(t),c=db.settings;
  Object.assign(c,{url:"https://example.invalid/v1",model:"model"});
  keys.set(api.keyName,JSON.stringify({url:c.url,key:"fake-dummy-secret"}));
  let sent;
  const {requestModel}=load("apps/intelligence/main.js","requestModel",{Request:class{
    constructor(url){sent=this;this.url=url;this.response={statusCode:200};}
    async loadString(){return '{"choices":[{"message":{"content":"OK"}}]}';}
  }});
  await requestModel(c,[],false);
  assert.equal(sent.headers.Authorization,"Bearer fake-dummy-secret");assert.equal(sent.onRedirect(),null);
  assert.equal(sent.url,c.url+"/chat/completions");assert.ok(!sent.body.includes("fake-dummy-secret"));assert.ok(!JSON.parse(sent.body).tools);
  await assert.rejects(requestModel(c,[{content:"fake-dummy-secret"}],false));
  c.url="https://another.invalid";await requestModel(c,[],false);assert.equal(sent.headers.Authorization,undefined);
  c.url="http://example.invalid";await assert.rejects(requestModel(c,[],false));
});

test("last AI edit and a lost move destination both restore from the vault",async t=>{
  const {api,fs,fm,db}=setup(t),path="workspace/foo.txt";
  await fs.change("write",path,{text:"before"});
  await fs.change("write",path,{text:"after"},"ai");
  await api.executeTool(fs,tool("restore_file",{id:"last"}));
  assert.equal(fs.read(path),"before");
  const move=await fs.change("move",path,{to:"workspace/bar.txt"});
  fm.remove(db.file("workspace/bar.txt"));await fs.restore(move.id);
  assert.equal(fs.read(path),"before");
});
