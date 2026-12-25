function listenerSession(ctx){
  const db=listenerStorage(ctx);
  return {
    html:()=>listenerHTML(db.stats()),
    async bridge(message){
      const {op,data}=message||{};
      switch(op){
        case 'stats':return db.stats();
        case 'archive':return db.archive(data);
        case 'detail':return db.detail(data.id);
        case 'copyScript':Pasteboard.copyString(LISTENER_SHORTCUT);return '接收脚本已复制。';
        case 'copyParams':Pasteboard.copyString(JSON.stringify({raw:'信息原文',name:'应用名称',timestamp:'2026-12-21T12:00:00+08:00'},null,2));return '参数示例已复制（请替换为自动化变量）。';
        case 'export':{
          const data=db.exportAll();if(!data.count)throw Error('暂无正式记录可导出');
          const fm=FileManager.local(),dir=fm.joinPath(ctx.dataDir,'exports');if(!fm.fileExists(dir))fm.createDirectory(dir,true);
          const stamp=data.exportedAt.replace(/[-:]/g,'').replace('T','-').slice(0,13);
          const path=fm.joinPath(dir,'listener-export-'+stamp+'.json');
          fm.writeString(path,JSON.stringify(data,null,2));
          await ShareSheet.present([path]);
          return '已导出 '+data.count+' 条记录。';
        }
        case 'exportIncremental':{
          const result=db.exportIncremental();
          if(!result.count)return '暂无新记录，无需增量导出。';
          await ShareSheet.present([result.path]);
          return '已增量导出 '+result.count+' 条新记录。';
        }
        // No in-page digest: the long AI wait over the page bridge hung at
        // 「正在处理」. Summaries are Shortcuts-driven (export/import-digest);
        // this page only displays the latest imported digest.
        case 'latestDigest':return db.latestDigest();
        case 'uploadGithub':{
          const r=await listenerUploadGithub(ctx,{storage:db});
          return r.count?'已上传 '+r.count+' 条通知到 GitHub 私人仓库。':'暂无新通知，无需上传。';
        }
        case 'test':{
          const r=await listenerReceive(ctx,{raw:'Listener 本地测试（非正式记录）',name:'Listener 测试',timestamp:new Date().toISOString()},{test:true,storage:db});if(!r.ok)throw Error(r.error);return '本地接收与写入测试成功；不计入正式记录。';
        }
        default:throw Error('未知操作');
      }
    }
  };
}
function listenerReplyCode(id,result){return 'window.listenerReply('+id+','+JSON.stringify(result).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')+');true';}
async function listenerRun(ctx){
  const session=listenerSession(ctx),web=new WebView();let closed=false,busy=false;
  web.shouldAllowRequest=req=>{
    const url=String(req.url||'');if(url===''||/^(about:|data:|blob:)/.test(url))return true;
    const m=/^https:\/\/inal\.invalid\/listener\/(\d+)\/(.+)$/.exec(url);
    if(m&&!busy&&!closed){busy=true;(async()=>{let result;try{result={ok:true,value:await session.bridge(JSON.parse(decodeURIComponent(m[2])))};}catch(e){result={ok:false,error:String(e.message||e)};}try{if(!closed)await web.evaluateJavaScript(listenerReplyCode(Number(m[1]),result));}catch(_){}finally{busy=false;}})();}
    return false;
  };
  await web.loadHTML('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body{margin:0;background:#F7F8F4}</style></head><body>'+session.html()+'</body></html>');await web.present(true);closed=true;
}
listenerRun.inline=async(ctx,action)=>{if(action!=='show')throw Error('无效界面操作');ctx.listenerSession=listenerSession(ctx);return ctx.listenerSession.html();};
listenerRun.listenerBridge=async(ctx,msg)=>{if(!ctx.listenerSession)throw Error('Listener 未打开');return ctx.listenerSession.bridge(msg);};
listenerRun.action=async(ctx,action,payload)=>action==='receive'?listenerReceive(ctx,payload):{ok:false,error:'未知接收操作'};
listenerRun.widget=async(ctx,family)=>{try{return listenerRenderWidget(ctx,family);}catch(_){const w=new ListWidget();w.addText('通知摘要暂不可用');return w;}};
module.exports=listenerRun;
