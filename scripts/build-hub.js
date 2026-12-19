// Reproducible single-file distribution for Scriptable. Run: node scripts/build-hub.js
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root,name),"utf8");
const code = "// Generated from hub/style.css, hub/view.js, nexus/runtime.js.\nconst HUB_CSS = "+JSON.stringify(read("hub/style.css"))+";\n"+read("hub/view.js")+"\n"+read("nexus/runtime.js");
new Function("module",code);
fs.writeFileSync(path.join(root,"nexus/main.js"),code);
console.log("Nexus build generated:",Buffer.byteLength(code),"bytes");
