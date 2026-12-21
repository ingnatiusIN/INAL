// Regression: opening Listener set current=Fliter before loadHTML, and
// shouldAllowRequest blocked every non-inal.invalid URL, including the
// loadHTML page itself (about:blank) -> "loading operation was cancelled".
const fs=require('node:fs'),assert=require('node:assert');
for(const f of ['nexus/runtime.js','nexus/main.js','apps/Fliter/app.js','apps/Fliter/main.js']){
  const s=fs.readFileSync(f,'utf8');
  assert.ok(s.includes('/^(about:|data:|blob:)/'),f+' must allow internal loadHTML navigation');
}
// Simulate the fixed decision for the open path.
function allow(url,currentId){
  if(url===''||/^(about:|data:|blob:)/.test(url))return true;
  if(!url.startsWith('https://inal.invalid/'))return currentId!=='Fliter';
  return false;
}
assert.strictEqual(allow('about:blank','Fliter'),true,'loadHTML page must load');
assert.strictEqual(allow('https://example.com/x','Fliter'),false,'external still blocked in Listener');
assert.strictEqual(allow('https://example.com/x','whisper'),true);
console.log('Listener open-path regression passed.');
