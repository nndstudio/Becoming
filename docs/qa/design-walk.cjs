// Beyond the Interface in the exhibition, any beat at any size (a development build served on 5391):
//   NODE_ENV=development npx vite build --mode development --outDir <dir>
//   OUT=<folder> node docs/qa/design-walk.cjs <name> <width> <height> <beat,beat…> [ms a beat] [reduce]
const pw=require('playwright');const [k,w,h,list]=process.argv.slice(2);(async()=>{const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const ph=+w<700;const c=await b.newContext({viewport:{width:+w,height:+h},isMobile:ph||+h<500,hasTouch:ph||+h<500,reducedMotion:process.argv[7]||'no-preference'});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:5391/?house=off&gl=force#design');await p.waitForFunction(()=>window.__director&&document.querySelector("#design [data-movement]"),null,{timeout:60000});await p.waitForTimeout(6000);
console.log(k,await p.evaluate(()=>JSON.stringify({d:Object.keys(window.__director.director),m:document.querySelectorAll('#design [data-movement]').length})));
for(const n of list.split(',').map(Number)){await p.evaluate(n=>{window.__director.setPaused&&window.__director.setPaused(true);window.__director.setBeat(n)},n);await p.waitForTimeout(+process.argv[6]||5200);await p.screenshot({path:`${process.env.OUT||'.'}/${k}-${String(n).padStart(2,'0')}.png`})}
await b.close()})().catch(e=>console.log(k,'FAIL',e.message.slice(0,300)))
