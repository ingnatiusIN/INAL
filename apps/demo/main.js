// INAL Demo 1.2 — native direct launch + embedded Hub page.
function counter(ctx,increment){
  const fm=FileManager.local(),path=fm.joinPath(ctx.dataDir,"counter.json");
  let count=fm.fileExists(path)?JSON.parse(fm.readString(path)).count:0;
  if(!Number.isSafeInteger(count)||count<0)throw Error("计数数据无效");
  if(increment){if(count===Number.MAX_SAFE_INTEGER)throw Error("计数已达上限");count++;fm.writeString(path,JSON.stringify({count}));}
  return count;
}
async function run(ctx){
  while(true){
    const a=new Alert();a.title="INAL 测试工具";a.message="版本 "+ctx.version+"\n本地计数："+counter(ctx,false);
    a.addAction("计数 +1");a.addCancelAction("退出");
    if(await a.presentAlert()!==0)return;
    counter(ctx,true);
  }
}
run.inline=async function(ctx,action){
  if(action!=="show"&&action!=="increment")throw Error("未知测试操作");
  const count=counter(ctx,action==="increment");
  return '<div class="card"><small>本地计数</small><h1 style="margin:12px 0 20px">'+count+'</h1><button class="pill" data-app-action="increment">计数 +1</button></div><p class="muted">数据保存在原有本地计数文件。返回应用中心不会删除数据。</p>';
};
// No network, UI presentation, or host completion in either handler.
run.widget=async function(ctx,family){
  const w=new ListWidget();
  w.addText("INAL · Demo");
  w.addSpacer(8);
  w.addText(String(counter(ctx,false))).font=Font.boldSystemFont(32);
  w.addText("路由测试 · "+(family||"widget")).font=Font.systemFont(10);
  return w;
};
run.action=async function(ctx,action,payload){
  if(action==="ping")return {route:"action/demo/ping",payload:payload==null?null:payload};
  if(action==="read")return {count:counter(ctx,false)};
  throw Error("未知测试 Action");
};
module.exports=run;
