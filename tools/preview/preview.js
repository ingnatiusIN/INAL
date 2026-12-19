// Local Hub preview: renders real hub/view.js + hub/style.css in headless Chromium,
// screenshots at iPhone Air viewport and measures layout. Usage: node preview.js [outdir]
const fs=require('fs'),path=require('path');
const {chromium}=require('playwright-core');
const root=path.join(__dirname,'../..');
const css=fs.readFileSync(path.join(root,'hub/style.css'),'utf8');
const view=fs.readFileSync(path.join(root,'hub/view.js'),'utf8');
const hubDocument=new Function('HUB_CSS',view+';return hubDocument;')(css);
const model={version:'0.3.2',previous:null,apps:[
 {id:'demo',name:'INAL 测试工具',description:'验证本地数据与应用安装',version:'1.1.0',installed:true,installedVersion:'1.1.0',icon:'terminal',size:12345,updated:'2026-12-20'},
 {id:'finance',name:'Finance',description:'招行账本 · 收支统计',version:'1.0.0',installed:false,icon:'wallet',size:23456,updated:'2026-12-20'}],
 storage:{programs:12345,data:678}};
(async()=>{
 const out=process.argv[2]||path.join(__dirname,'shots');fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch();
 for(const scheme of ['light','dark']){
  const page=await browser.newPage({viewport:{width:420,height:912},deviceScaleFactor:2,colorScheme:scheme});
  await page.setContent(hubDocument(model,{tab:'store'}));
  await page.waitForTimeout(400);
  const m=await page.evaluate(()=>{
   const q=s=>document.querySelector(s);
   const r=s=>{const el=q(s);if(!el)return null;const b=el.getBoundingClientRect();return{top:Math.round(b.top),bottom:Math.round(b.bottom),left:Math.round(b.left),right:Math.round(b.right),width:Math.round(b.width),height:Math.round(b.height)};};
   return{title:r('h1'),brand:r('.brand'),hero:r('.hero'),heroMark:r('.hero-mark'),mainPaddingTop:getComputedStyle(q('#main')).paddingTop,topVar:getComputedStyle(document.documentElement).getPropertyValue('--top')};
  });
  console.log(scheme,JSON.stringify(m));
  await page.screenshot({path:path.join(out,'store-'+scheme+'.png')});
  // modal
  await page.evaluate(()=>{document.getElementById('confirm-text').textContent='从 INAL 仓库安装 INAL 测试工具 1.1.0？';document.getElementById('confirm').hidden=false;});
  await page.waitForTimeout(200);
  const modal=await page.evaluate(()=>{const b=document.getElementById('confirm').getBoundingClientRect();return{top:Math.round(b.top),bottom:Math.round(b.bottom),height:Math.round(b.height)};});
  console.log(scheme,'modal',JSON.stringify(modal),'viewportHeight 912');
  await page.screenshot({path:path.join(out,'modal-'+scheme+'.png')});
  await page.close();
 }
 await browser.close();console.log('shots in',out);
})();
