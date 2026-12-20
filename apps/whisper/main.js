// INAL Whisper 2.0 — couple notes: write in app, partner sees it on home-screen widget.
// Sync design (no self-hosted server): a PRIVATE GitHub repo shared by both partners.
// Each person writes only their own file whisper/<me>.json via GitHub Contents API;
// the widget reads the partner's file. Token lives in Keychain, never in code or repo.
// Why not iCloud: Scriptable FileManager.iCloud() is confined to its own app container,
// a shared iCloud Drive folder is not reachable from Scriptable. Why not secret Gist:
// anyone with the link can read; private repo requires collaborator access.
// Config (Keychain keys): whisper.repo="owner/repo", whisper.me="in", whisper.partner="her",
// whisper.token=<fine-grained PAT with Contents read/write on that one private repo>.
function esc(v){return String(v==null?"":v).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function cfg(){
  const get=k=>Keychain.contains(k)?Keychain.get(k):"";
  return{repo:get("whisper.repo"),me:get("whisper.me")||"me",partner:get("whisper.partner")||"partner",token:get("whisper.token")};
}
function configured(c){return c.repo&&c.token;}
async function gh(c,method,path,body){
  const r=new Request("https://api.github.com/repos/"+c.repo+"/contents/"+path);
  r.method=method;r.timeoutInterval=15;
  r.headers={Authorization:"Bearer "+c.token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"};
  if(body)r.body=JSON.stringify(body);
  const s=await r.loadString();
  if(r.response.statusCode===404)return null;
  if(r.response.statusCode<200||r.response.statusCode>=300)throw Error("GitHub "+r.response.statusCode);
  return JSON.parse(s);
}
function b64encode(str){return Data.fromString(str).toBase64String();}
function b64decode(b64){return Data.fromBase64String(b64.replace(/\n/g,"")).toRawString();}
async function readNotes(c,who){
  const f=await gh(c,"GET","whisper/"+who+".json");
  if(!f)return{notes:[],sha:null};
  try{const d=JSON.parse(b64decode(f.content));return{notes:Array.isArray(d.notes)?d.notes:[],sha:f.sha};}
  catch(e){return{notes:[],sha:f.sha};}
}
async function sendNote(c,text,retried){
  const cur=await readNotes(c,c.me);
  cur.notes.unshift({id:"w"+Date.now(),text,time:new Date().toISOString(),from:c.me});
  const body={message:"whisper from "+c.me,content:b64encode(JSON.stringify({notes:cur.notes.slice(0,100)},null,2))};
  if(cur.sha)body.sha=cur.sha;
  try{await gh(c,"PUT","whisper/"+c.me+".json",body);}
  catch(e){if(!retried&&/409/.test(e.message))return sendNote(c,text,true);throw e;}
}
function ago(iso){
  const s=(Date.now()-new Date(iso))/1000;
  if(s<60)return"刚刚";if(s<3600)return Math.floor(s/60)+" 分钟前";
  if(s<86400)return Math.floor(s/3600)+" 小时前";return Math.floor(s/86400)+" 天前";
}

const fm=FileManager.local();
function cachePath(ctx){return ctx&&ctx.dataDir?fm.joinPath(ctx.dataDir,"cache.json"):null;}
function readCache(ctx){const p=cachePath(ctx);if(!p||!fm.fileExists(p))return null;try{return JSON.parse(fm.readString(p));}catch(e){return null;}}
function writeCache(ctx,data){const p=cachePath(ctx);if(!p)return;try{fm.writeString(p+".tmp",JSON.stringify(data));if(fm.fileExists(p))fm.remove(p);fm.move(p+".tmp",p);}catch(e){}}
const CSS='<style>'
+'.wh{--wh-paper:#fdf6e9;--wh-ink:#3d2c1e;--wh-muted:#9a7f63;--wh-stamp:#c4503c;--wh-line:#e7d9bf;font-family:"Songti SC","STSong",serif;color:var(--wh-ink)}'
+'@media(prefers-color-scheme:dark){.wh{--wh-paper:#241a12;--wh-ink:#f3e7d3;--wh-muted:#b89a76;--wh-line:#453322}}'
+'.wh-card-main{position:relative;background:var(--wh-paper);border-radius:6px;padding:26px 24px 22px;box-shadow:0 14px 34px rgba(90,55,20,.20);margin:8px 2px 20px;transform:rotate(-.6deg)}'
+'.wh-card-main:before{content:"";position:absolute;inset:7px;border:1.5px dashed var(--wh-line);border-radius:4px;pointer-events:none}'
+'.wh-postmark{position:absolute;top:16px;right:92px;width:64px;height:64px;border:2px solid var(--wh-muted);border-radius:50%;opacity:.42;transform:rotate(12deg);display:grid;place-items:center;text-align:center;font-size:10px;line-height:1.5;color:var(--wh-muted)}'
+'.wh-stamp{position:absolute;top:18px;right:18px;width:58px;height:70px;background:linear-gradient(160deg,#e07856,#c4503c);color:#fff8ec;border:3px dashed var(--wh-paper);outline:1px solid var(--wh-line);display:grid;place-items:center;text-align:center;font-size:11px;line-height:1.6;transform:rotate(2deg)}'
+'.wh-from{font-size:12px;letter-spacing:3px;color:var(--wh-muted)}'
+'.wh-msg{font-size:27px;line-height:1.55;font-weight:600;margin:46px 8px 10px;min-height:84px}'
+'.wh-sign{text-align:right;color:var(--wh-muted);font-size:13.5px;margin-right:8px}'
+'.wh-write{display:block;width:100%;border:0;border-radius:100px;padding:16px;font-size:16px;font-weight:700;background:var(--wh-stamp);color:#fff8ec;min-height:52px;font-family:inherit;letter-spacing:2px}'
+'.wh-stamps{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 6px}'
+'.wh-stamps button{border:2px dashed var(--wh-line);background:var(--wh-paper);color:var(--wh-ink);padding:10px 14px;font-size:14px;font-family:inherit;min-height:44px;transform:rotate(-1deg)}'
+'.wh-stamps button:nth-child(even){transform:rotate(1.2deg)}'
+'.wh-h{font-size:14px;letter-spacing:3px;color:var(--wh-muted);margin:26px 2px 12px}'
+'.wh-old{background:var(--wh-paper);border-radius:5px;padding:18px 20px;margin:0 4px 14px;box-shadow:0 6px 18px rgba(90,55,20,.14);position:relative}'
+'.wh-old:nth-child(odd){transform:rotate(.7deg)}.wh-old:nth-child(even){transform:rotate(-.7deg)}'
+'.wh-old p{margin:0;font-size:16.5px;line-height:1.65}.wh-old small{display:block;color:var(--wh-muted);font-size:12px;margin-top:8px;text-align:right}'
+'.wh-note{color:var(--wh-muted);font-size:13.5px;line-height:1.8;padding:4px}'
+'.wh-err{background:#fbe9e4;color:#8c3524;border-radius:8px;padding:13px 16px;font-size:13.5px;margin-bottom:16px;line-height:1.6}'
+'@media(prefers-color-scheme:dark){.wh-err{background:#3a2019;color:#f0b9a8}}'
+'.wh-compose{background:var(--wh-paper);border-radius:6px;padding:20px;box-shadow:0 10px 26px rgba(90,55,20,.16);margin:0 2px 18px;transform:rotate(.4deg)}'
+'.wh-compose textarea{width:100%;box-sizing:border-box;border:0;background:transparent;resize:none;font-family:inherit;font-size:19px;line-height:1.7;color:var(--wh-ink);outline:none;min-height:96px}'
+'.wh-compose textarea::placeholder{color:var(--wh-muted)}'
+'.wh-send{width:100%;border:0;border-radius:100px;padding:14px;font-size:15px;font-weight:700;background:var(--wh-stamp);color:#fff8ec;min-height:50px;font-family:inherit;letter-spacing:2px}'
+'.wh-pending{opacity:.75}.wh-pending small:after{content:" · 寄送中…"}'
+'.wh-stamp-anim{animation:wh-stamp .55s cubic-bezier(.32,.72,0,1)}'
+'@keyframes wh-stamp{0%{transform:scale(1.6) rotate(14deg);opacity:0}60%{transform:scale(.92) rotate(8deg);opacity:1}100%{transform:scale(1) rotate(12deg)}}'
+'@media(prefers-reduced-motion:reduce){.wh-stamp-anim{animation:none}}'
+'</style>';
const PRESETS=["想你了","吃饭了吗","早点休息","今天也辛苦啦","晚安","抱抱"];
function postmark(iso){
  const d=iso?new Date(iso):new Date();
  return (d.getMonth()+1)+"月"+d.getDate()+"日<br>WHISPER<br>寄出";
}
async function render(ctx,notice,noticeIsErr,opts){opts=opts||{};
  const c=cfg();
  if(!configured(c)){
    return CSS+'<div class="wh"><div class="wh-card-main"><div class="wh-stamp">WHISPER<br>✉</div>'
      +'<div class="wh-postmark">'+postmark()+'</div><div class="wh-from">明信片 · 待寄出</div>'
      +'<div class="wh-msg">先完成配对，<br>这张明信片才能寄到 TA 的桌面。</div>'
      +'<div class="wh-sign">— Whisper</div></div>'
      +'<button class="wh-write" data-app-action="setup">开始设置</button>'
      +'<p class="wh-note">原理：两人共用一个私有 GitHub 仓库，各写自己的留言文件，对方小组件读取。留言不在公开仓库，令牌只存在各自手机的 Keychain 里。</p></div>';
  }
  const cached=readCache(ctx);
  let partner={notes:(cached&&cached.partner)||[]},mine={notes:(cached&&cached.mine)||[]},err="";
  if(opts.refresh!==false){
    const results=await Promise.allSettled([readNotes(c,c.partner),readNotes(c,c.me)]);
    if(results[0].status==="fulfilled")partner=results[0].value;else err="TA 的明信片没取到，先看上一张（"+results[0].reason.message+"）";
    if(results[1].status==="fulfilled")mine=results[1].value;else if(!err)err="我的记录没取到，先看缓存（"+results[1].reason.message+"）";
    if(results[0].status==="fulfilled"||results[1].status==="fulfilled")
      writeCache(ctx,{partner:partner.notes,mine:mine.notes,pending:(cached&&cached.pending)||null,at:Date.now()});
  }
  const pending=cached&&cached.pending;
  if(pending&&!mine.notes.some(n=>n.id===pending.id))mine={notes:[pending,...mine.notes]};
  const latest=partner.notes[0];
  const history=[...partner.notes.map(n=>({...n,who:c.partner})),...mine.notes.map(n=>({...n,who:c.me}))]
    .sort((a,b)=>new Date(b.time)-new Date(a.time)).slice(0,20);
  return CSS+'<div class="wh">'
    +'<div class="wh-card-main"><div class="wh-stamp">WHISPER<br>✉</div>'
    +'<div class="wh-postmark">'+postmark(latest&&latest.time)+'</div>'
    +'<div class="wh-from">TA 寄来的明信片</div>'
    +'<div class="wh-msg">'+esc(latest?latest.text:"还没有收到明信片")+'</div>'
    +'<div class="wh-sign">'+esc(latest?"— TA · "+ago(latest.time):"等 TA 写下第一句")+'</div></div>'
    +(notice?(noticeIsErr?'<div class="wh-err">'+esc(notice)+'</div>':'<div class="wh-err" style="background:var(--wh-paper);color:var(--wh-ink)">'+esc(notice)+'</div>'):"")
    +(err?'<div class="wh-err">'+esc(err)+'</div>':"")
    +'<div class="wh-compose"><textarea id="wh-input" maxlength="200" placeholder="写给 TA 的话，会出现在 TA 的桌面上…"></textarea><button class="wh-send" data-app-action="send" data-payload-from="wh-input">盖邮戳 · 寄出</button></div>'
    +(pending?'<div data-auto-action="sync"></div>':'')
    +(opts.justSent?'<div data-auto-action="sync"></div>':'')
    +'<div class="wh-stamps">'+PRESETS.map((p,i)=>'<button data-app-action="preset-'+i+'">'+esc(p)+'</button>').join("")+'</div>'
    +'<div class="wh-h">往 来 明 信 片</div>'
    +(history.length?history.map(n=>'<div class="wh-old'+(pending&&n.id===pending.id?' wh-pending':'')+'"><p>'+esc(n.text)+'</p><small>'+esc(n.who===c.me?"我寄出":"TA 寄来")+" · "+esc(ago(n.time))+'</small></div>').join("")
      :'<p class="wh-note">还没有往来记录，第一张明信片由你寄出。</p>')
    +'</div>';
}
async function compose(ctx){
  const a=new Alert();a.title="Whisper";a.message="写给 TA 的话会出现在 TA 的桌面小组件上";
  a.addTextField("想说什么…");a.addAction("发送");a.addCancelAction("取消");
  if(await a.presentAlert()!==0)return"";
  const text=a.textFieldValue(0).trim();if(!text)return"";
  if(text.length>200)return"太长了，明信片最多 200 字。";
  await sendNote(cfg(),text);return"已发送，TA 的小组件刷新后就能看到。";
}
async function setup(ctx){
  const fields=[["whisper.repo","私有仓库，如 ingnatiusIN/whisper-notes"],["whisper.me","我的代号，如 in"],
    ["whisper.partner","TA 的代号，如 her"],["whisper.token","GitHub 细粒度令牌（仅该仓库 Contents 读写）"]];
  for(const[key,label]of fields){
    const a=new Alert();a.title="Whisper 设置";
    const isToken=key==="whisper.token",has=Keychain.contains(key);
    a.message=label+(isToken&&has?"（已保存，留空保持不变）":"");
    if(isToken)a.addSecureTextField(label,"");
    else a.addTextField(label,has?Keychain.get(key):"");
    a.addAction("保存");a.addCancelAction("取消");
    if(await a.presentAlert()!==0)return"设置已取消。";
    const v=a.textFieldValue(0).trim();if(!v)continue;
    if(key==="whisper.repo"&&!/^[\w.-]+\/[\w.-]+$/.test(v))return"仓库格式不对，应为 owner/repo，未保存这一项。";
    if((key==="whisper.me"||key==="whisper.partner")&&!/^[\w-]+$/.test(v))return"代号只能用字母、数字、下划线和连字符，未保存这一项。";
    Keychain.set(key,v);
  }
  return"设置完成。";
}
async function run(ctx){
  const c=cfg();
  if(!configured(c)){await setup(ctx);return;}
  const notice=await compose(ctx);
  if(notice){const a=new Alert();a.title="Whisper";a.message=notice;a.addAction("好");await a.presentAlert();}
}
run.inline=async function(ctx,action,payload){
  let notice="",isErr=false,opts={};
  const c=cfg();
  try{
    if(action==="send"||action.startsWith("preset-")){
      const text=(action==="send"?String(payload||""):PRESETS[parseInt(action.slice(7),10)]||"").trim();
      if(!text){notice="先写点什么再寄出。";isErr=true;}
      else if(text.length>200){notice="太长了，明信片最多 200 字。";isErr=true;}
      else{
        const cached=readCache(ctx)||{partner:[],mine:[]};
        cached.pending={id:"w"+Date.now(),text,time:new Date().toISOString(),from:c.me};
        writeCache(ctx,cached);
        notice="盖好邮戳，正在寄出…";opts={refresh:false,justSent:true};
      }
    }
    else if(action==="sync"){
      const cached=readCache(ctx);
      if(cached&&cached.pending){
        await sendNote(c,cached.pending.text);
        cached.pending=null;writeCache(ctx,cached);
        notice="已寄到，TA 的小组件刷新后就能看到。";
      }
    }
    else if(action==="setup")notice=await setup(ctx);
    else if(action!=="show")throw Error("未知操作");
  }catch(e){
    notice="没寄出去："+e.message+"（留言已保留，点任意快捷留言或重新打开会自动重试）";isErr=true;opts={refresh:false};
  }
  return render(ctx,notice,isErr,opts);
};
module.exports=run;
