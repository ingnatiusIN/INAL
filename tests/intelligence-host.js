const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
module.exports=function host(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"inal-")),root=path.join(dir,"INAL-Hub");
  const fm={
    documentsDirectory:()=>dir,joinPath:path.join,fileExists:fs.existsSync,
    readString:p=>fs.readFileSync(p,"utf8"),writeString:(p,s)=>fs.writeFileSync(p,s),
    listContents:fs.readdirSync,modificationDate:p=>fs.statSync(p).mtime,
    fileSize:p=>fs.statSync(p).size/1024,isDirectory:p=>fs.statSync(p).isDirectory(),
    createDirectory:(p,r)=>fs.mkdirSync(p,{recursive:r}),move:fs.renameSync,
    copy:(s,t)=>fs.cpSync(s,t,{recursive:true,errorOnExist:true,force:false}),
    read:p=>({toBase64String:()=>fs.readFileSync(p).toString("base64")}),
    remove:p=>fs.rmSync(p,{recursive:true})
  };
  const keys=new Map(),answers=[];
  const Keychain={contains:k=>keys.has(k),get:k=>keys.get(k),set:(k,v)=>keys.set(k,v),remove:k=>keys.delete(k)};
  class Alert{
    addSecureTextField(){} addAction(){} addDestructiveAction(){} addCancelAction(){}
    async presentAlert(){return answers.length?answers.shift():-1;}
    async presentSheet(){return this.presentAlert();}
  }
  const globals={FileManager:{local:()=>fm},Alert,Keychain,Request:class {constructor(){throw Error("unexpected network");}}};
  const registry=require("../registry.json"),demo=registry.apps[0];
  const p=n=>path.join(root,n);
  for(const name of ["programs","system","data/intelligence","data/demo"])fm.createDirectory(p(name),true);
  const ctx={id:"intelligence",dataDir:p("data/intelligence"),localVersions:true};
  fm.writeString(p("installed.json"),JSON.stringify({demo:{current:demo}}));
  fm.writeString(p("registry.json"),JSON.stringify(registry));
  fm.writeString(p("data/demo/counter.json"),'{"count":17}');
  const original=p("programs/demo-"+demo.commit+".js");
  fm.copy(path.join(__dirname,"../apps/demo/main.js"),original);
  function load(target,extra="",overrides={}){
    const env={...globals,...overrides},module={};
    return new Function("module",...Object.keys(env),fm.readString(path.join(__dirname,"..",target))+"\nreturn {run:module.exports,"+extra+"};")(module,...Object.values(env));
  }
  const api=load("apps/intelligence/main.js","openStore,versions,files,executeTool,intelligenceCore,toolDefinitions,requestModel,validateSettings,keyName,markup,createSession,decodeAction");
  return {fm,p,root,dir,ctx,original,answers,api,globals,load,keys,demo,registry,cleanup:()=>fm.remove(dir)};
};
