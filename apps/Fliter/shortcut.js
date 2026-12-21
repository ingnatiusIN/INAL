// Copy into a new Scriptable script named INAL Listener Receiver. No URL/network actions.
const fm=FileManager.local();
const root=fm.joinPath(fm.documentsDirectory(),'INAL-Hub');
let result;
try {
  const statePath=fm.joinPath(root,'installed.json');
  let installed;try{installed=JSON.parse(fm.readString(statePath));}catch(e){installed=JSON.parse(fm.readString(statePath+'.bak'));}
  const a=installed.Fliter && installed.Fliter.current;
  if(!a||a.id!=='Fliter'||a.entry!=='apps/Fliter/main.js'||!(/^[a-f0-9]{40}$/.test(a.commit)))throw Error('请先在 INAL 安装 Listener(Ⅰ)');
  const run=importModule(fm.joinPath(root,'programs/Fliter-'+a.commit+'.js'));
  if(typeof run.action!=='function')throw Error('接收入口不可用，请更新 Listener');
  result=await run.action({id:'Fliter',version:a.version,dataDir:fm.joinPath(root,'data/Fliter')},'receive',args.shortcutParameter);
  if(!result||typeof result.ok!=='boolean')throw Error('接收器没有返回有效结果');
}catch(e){result={ok:false,error:String(e.message||e)};}
Script.setShortcutOutput(result);
Script.complete();
