// INAL Hub demo application. Runs in Scriptable.
module.exports = async function (ctx) {
  const fm = FileManager.local();
  const path = fm.joinPath(ctx.dataDir, "counter.json");
  let count = 0;
  if (fm.fileExists(path)) count = JSON.parse(fm.readString(path)).count;
  while (true) {
    const a = new Alert();
    a.title = "INAL 测试工具";
    a.message = "版本 " + ctx.version + "\n本地计数：" + count;
    a.addAction("计数 +1");
    a.addCancelAction("返回应用中心");
    if (await a.presentAlert() !== 0) return;
    count++;
    fm.writeString(path, JSON.stringify({count}));
  }
};
