// Optional Playwright smoke test with a real Hub document and intercepted commands.
const {chromium}=require("playwright"),assert=require("node:assert/strict"),host=require("./intelligence-host");
(async()=>{
 const h=host(),browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"/usr/bin/chromium",args:["--no-sandbox"]});
 try{
  const {hubDocument}=h.load("nexus/main.js","hubDocument");
  const model={version:"0.3.9",apps:h.registry.apps.map(a=>({...a,installed:true,installedVersion:a.version}))};
  for(const [width,height,colorScheme] of [[420,912,"light"],[375,812,"dark"]]){
    const page=await browser.newPage({viewport:{width,height},colorScheme,isMobile:true,hasTouch:true});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    const ctx={...h.ctx},app=h.api.run;
    const render=async a=>{
      const html=hubDocument(model,{appName:"Intelligence",appVersion:"0.1.1",tab:"library",appHTML:await app.inline(ctx,a),entering:a==="show"});
      await page.setContent(html);
      assert.deepEqual(errors,[]);
      assert.ok(await page.evaluate(()=>document.querySelector("#ii").scrollWidth<=innerWidth+1));
    };
    await page.route("**/*",r=>r.abort());
    const click=async selector=>{
      const req=page.waitForRequest(r=>r.url().includes("inal.invalid/command/"),{timeout:3000});
      await page.locator(selector).first().click({timeout:3000});
      const a=(await req).url().match(/app-action\/([^?]+)/)[1];
      await page.waitForTimeout(20);await render(a);
    };
    const press=(op,v)=>click('[data-ii="'+op+'"]'+(v===undefined?"":'[data-v="'+v+'"]'));
    const shot=async name=>{if(process.env.II_SCREENSHOTS)await page.screenshot({path:"/tmp/ii-"+name+"-"+width+".png"});};
    await render("show");await shot("chat");
    await press("tab","files");await shot("files");
    await press("open","workspace");
    await page.locator('[data-ii="new"]').click();
    await page.locator(".shelf input").fill("笔记"+width+".md");
    await click(".shelf .solid");
    const value="# 测试😀\n</textarea></script><script>window.bad=true</script>";
    await page.locator("#code").fill(value);await press("edit");
    assert.equal(await page.locator("#code").inputValue(),value);
    assert.equal(await page.evaluate(()=>!!window.bad),false);await shot("editor");
    await press("reference");await press("tab","more");await press("tab","settings");await shot("settings");
    await page.locator("#url").fill("https://api.example.invalid/v1");await page.locator("#model").fill("test");
    await press("configure");await press("tab","more");await press("tab","chat");
    await page.locator("#prompt").fill("概括这个文档");await press("prepare");
    assert.equal(await page.evaluate(()=>!!window.bad),false);await shot("preview");await press("cancel");
    await press("tab","more");await press("tab","history");await shot("history");assert.deepEqual(errors,[]);
    await page.close();
  }
  console.log("Passed 420×912 light and 375×812 dark, Hub dispatch, editor, reference and preview.");
 }finally{h.cleanup();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
