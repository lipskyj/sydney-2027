// frame-exact film of the page, headless and muted: node tools/film.cjs FIRST LAST [step]   (frames at 30 a second, 1920x1080)
const {chromium}=require('C:/Dev/_rjukan-frozen11/node_modules/playwright'),http=require('http'),fs=require('fs'),path=require('path');
const [A,B,ST=1]=process.argv.slice(2,5).map(Number),T={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg'},DIR=path.join(__dirname,'../video/'+(process.argv[5]||'frames'));fs.mkdirSync(DIR,{recursive:true});
const S=http.createServer((q,r)=>{const f=path.join(__dirname,'../site',q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0,async()=>{
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio','--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1920,height:1080}}),er=[];p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(()=>{const base=Date.UTC(2026,11,31,13)-18000;let ms=0,cb=[];Date.now=()=>base+ms;performance.now=()=>ms;window.requestAnimationFrame=f=>cb.push(f);
 let a=20270101;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 window.__step=t=>{ms=t;const c=cb;cb=[];c.forEach(f=>f(t))}});
await p.goto('http://localhost:'+S.address().port+'/');await p.waitForSelector('body.ready',{timeout:40000});
await p.addStyleTag({content:`h1{font-size:36px!important}dt{font-size:26px!important}*{transition:none!important}canvas{opacity:1!important}.bar,main small,#wait{display:none!important}.comparing:not(.happy) #clock{display:flex!important}
 #cap{position:fixed;left:40px;bottom:44px;font:500 46px/1.2 "Hanken Grotesk";color:#fff;background:#0a1430d9;border-radius:40px;padding:14px 30px}#cr{position:fixed;right:40px;bottom:52px;font:400 24px/1.3 "Hanken Grotesk";color:#fff;text-shadow:0 1px 8px #000}
 #end{position:fixed;left:0;right:0;bottom:120px;text-align:center;font:500 76px/1.1 "Hanken Grotesk";color:#fff;text-shadow:0 2px 30px #000,0 0 6px #000a}`});
await p.evaluate(async()=>{await document.fonts.ready;for(const i of['cap','cr','end']){const d=document.createElement('div');d.id=i;d.style.opacity=0;document.body.append(d)}
 document.querySelector('[data-zone=syd]').click();const real=document.getElementById('real');real.src=real.dataset.src;await real.decode();
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},cues=[[4.5,'cove'],[9,'above'],[13,'photo'],[16.5,'harbour',1],[22.5,'cove']],done=new Set(),$=i=>document.getElementById(i);
 const caps=[[.4,4.3,'Harbour'],[6.9,8.9,'Bridge'],[11.4,12.95,'Above'],[13.05,16.45,'Model and real photo']];
 window.__frame=n=>{const t=n/30,x=window.__x;cues.forEach((c,i)=>{if(t>=c[0]-1e-6&&!done.has(i)){done.add(i);x.go(c[1],!!c[2])}});
  const photo=t>=13&&t<16.5;if(photo)real.style.opacity=ease((t-13.7)/1)*(1-ease((t-15.6)/.7));
  const hold=t<4.5||t>=7.8&&t<9||t>=12.3&&t<13||t>=16.5&&t<22.5||t>=25.8;if(hold&&!photo){const tx=t<4.5||t>=16.5&&t<22.5?[-62,72,40]:t<9||t>=25.8?[-98,74,-104]:null;if(tx){const q=x.camera.position,k=.99955;q.x=tx[0]+(q.x-tx[0])*k;q.z=tx[2]+(q.z-tx[2])*k}}
  window.__step(t*1000);
  const c=caps.find(c=>t>=c[0]&&t<c[1]);$('cap').textContent=c?c[2]:'';$('cap').style.opacity=c?Math.min(1,(t-c[0])*4,(c[1]-t)*4+.01):0;
  $('cr').textContent=photo?'Photo: Dietmar Rabich, CC BY-SA 4.0':'Map data © OpenStreetMap contributors';$('cr').style.opacity=photo?1:ease((t-26)/.8);
  $('end').textContent='lipskyj.github.io/sydney-2027';$('end').style.opacity=ease((t-26)/.8)};});
const t0=Date.now();for(let n=0;n<=B;n++){await p.evaluate(n=>window.__frame(n),n);if(n>=A&&(n-A)%ST===0)await p.screenshot({path:path.join(DIR,String(n).padStart(4,'0')+'.jpg'),type:'jpeg',quality:95})}
console.log(A,B,'done in',Math.round((Date.now()-t0)/1000)+'s','errors',er.slice(0,3));await b.close();S.close()});
