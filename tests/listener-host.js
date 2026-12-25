const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
module.exports=function(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'listener-')),dir=path.join(root,'INAL-Hub/data/Fliter');
 const fm={documentsDirectory:()=>root,joinPath:path.join,fileExists:fs.existsSync,createDirectory:(p,r)=>fs.mkdirSync(p,{recursive:r}),readString:p=>fs.readFileSync(p,'utf8'),writeString:(p,s)=>fs.writeFileSync(p,s,'utf8'),remove:p=>fs.rmSync(p,{recursive:true,force:true}),move:(a,b)=>{if(fs.existsSync(b))throw Error('destination exists');fs.renameSync(a,b);},fileSize:p=>fs.statSync(p).size,modificationDate:p=>fs.statSync(p).mtime,isDirectory:p=>fs.statSync(p).isDirectory(),listContents:fs.readdirSync};
 const FileManager={local:()=>fm},ctx={id:'Fliter',version:'1.0.0',dataDir:dir},pasted=[];let m={exports:null};const source=fs.readFileSync(path.join(__dirname,'../apps/Fliter/main.js'),'utf8');
 const shared=[];const api=new Function('module','FileManager','Pasteboard','ShareSheet',source+'\nreturn {listenerStorage,listenerReceive,listenerSession,listenerReplyCode,listenerDigest,listenerParseDigest,listenerSyncReminders,listenerRenderWidget,listenerDigestPrompt,listenerExportDigest,listenerImportDigest,listenerValidateDigest,listenerUploadGithub,listenerGithubConfig};')(m,FileManager,{copyString:s=>pasted.push(s)},{present:async items=>{shared.push(items);}});
 return {root,dir,fm,FileManager,ctx,source,api,run:m.exports,pasted,shared,close:()=>fs.rmSync(root,{recursive:true,force:true})};
};
