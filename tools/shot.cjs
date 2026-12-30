// node tools/shot.cjs NAME VIEW SECONDS_TO_MIDNIGHT RUN_SECONDS [w h] : headless, muted
const {chromium}=require('C:/Dev/_rjukan-frozen11/node_modules/playwright'),http=require('http'),fs=require('fs'),path=require('path');
const [name,view,sec,run,w=1366,h=768]=process.argv.slice(2),T={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg'};
const S=http.createServer((q,r)=>{const f=path.join(__dirname,'../site',q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0,async()=>{
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio','--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+h}}),er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>/error|warn/.test(m.type())&&er.push(m.text().slice(0,600)));p.on('response',r=>r.status()>=400&&er.push(r.status()+' '+r.url()));
const t=Date.now();await p.goto('http://localhost:'+S.address().port+'/');await p.waitForSelector('body.ready',{timeout:20000}).catch(e=>er.push('NOT READY'));console.log(name,'ready ms',Date.now()-t);
await p.evaluate(([v,s])=>{const x=window.__x;if(!x)return;x.go(v,true);if(s!=='-')x.shift=x.target-Date.now()-(+s)*1000},[view,sec]);await p.waitForTimeout(+run*1000);
const f=await p.evaluate(()=>new Promise(r=>{let n=0,s=performance.now();(function f(){n++;performance.now()-s<2000?requestAnimationFrame(f):r(Math.round(n/2))})()})).catch(()=>0);
await p.screenshot({path:'out/'+name+'.jpg',type:'jpeg',quality:86});console.log('fps',f,'info',JSON.stringify(await p.evaluate(()=>window.__x&&({r:__x.ratio,tris:__x.renderer.info.render.triangles,calls:__x.renderer.info.render.calls}))),'errors',er.slice(0,6));await b.close();S.close()});
