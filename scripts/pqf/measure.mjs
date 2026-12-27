import { chromium } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { validateManifest, validateBudgets, validateEvidence, evaluateBudgets, publicAssetBytes, gzipScripts, sha256, readJson } from './core.mjs';

const toolRoot = fileURLToPath(new URL('../../', import.meta.url));
const args = process.argv.slice(2);
function option(name, fallback) {
  const index = args.indexOf(name);
  if (index < 0) return fallback;
  if (!args[index+1] || args[index+1].startsWith('--')) throw new Error('Missing value for '+name);
  return args[index+1];
}
const root = resolve(option('--root', toolRoot));
const evidenceDir = resolve(option('--output', join(toolRoot,'.pqf/candidate')));
const manifestPath = resolve(option('--manifest', join(toolRoot,'tests/baselines/manifest.json')));
const manifest = validateManifest(readJson(manifestPath));
const manifestHash = sha256(readFileSync(manifestPath));
const budgets = validateBudgets(readJson(join(toolRoot,'scripts/pqf/budgets.json')));
const runId = option('--run-id', process.env.PQF_RUN_ID || randomUUID());
const port = Number(option('--port', '4499'));
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid port');
const origin = 'http://127.0.0.1:'+port;
const expectedCommit = option('--commit', null);
const baseline = args.includes('--baseline');
function git(...a) {
  const r=spawnSync('git',a,{cwd:root,encoding:'utf8'});
  if(r.status!==0) throw new Error('git '+a.join(' ')+' failed: '+r.stderr);
  return r.stdout.trim();
}
const commit=git('rev-parse','HEAD');
if (baseline && commit !== manifest.approvedCommit) throw new Error('Baseline checkout must match the approved commit');
if(expectedCommit && expectedCommit!==commit) throw new Error('Checkout SHA mismatch');
if(git('status','--porcelain','--untracked-files=no')) throw new Error('Tracked working tree is dirty; commit before collecting evidence');
mkdirSync(evidenceDir,{recursive:true});
rmSync(join(evidenceDir,'report.json'),{force:true});
// Rebuild every time, so evidence cannot come from stale out/. Never delete source files.
rmSync(join(root,'out'),{recursive:true,force:true});
rmSync(join(root,'.next'),{recursive:true,force:true});
const build=spawnSync('npm',['run','build'],{cwd:root,stdio:'inherit',env:{...process.env,CI:'true',NEXT_TELEMETRY_DISABLED:'1'}});
if(build.status!==0) throw new Error('Fresh build failed');
if(!existsSync(join(root,'out/v3/index.html'))) throw new Error('V3 export missing');
if(git('rev-parse','HEAD')!==commit || git('status','--porcelain','--untracked-files=no')) throw new Error('Checkout changed during build');
const assets=publicAssetBytes(join(root,'public'),join(root,'out'));

const server=spawn(process.execPath,['scripts/serve-out.mjs'],{cwd:root,env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});
let browser;
async function waitServer() {
  // Require our server to announce startup; do not accidentally use another process's server.
  await new Promise((ok,fail)=>{
    const timer=setTimeout(()=>fail(new Error('Static server did not start')),30000);
    server.once('error',err=>{clearTimeout(timer);fail(err)});
    server.once('exit',code=>{clearTimeout(timer);fail(new Error('Static server exited '+code))});
    server.stdout.on('data',data=>{if(String(data).includes('serving ')){clearTimeout(timer);ok()}});
  });
}
async function measure(s) {
  const ctx=await browser.newContext({viewport:{width:s.width,height:s.height},deviceScaleFactor:1,hasTouch:!!s.touch,reducedMotion:'reduce',serviceWorkers:'block'});
  try {
    const page=await ctx.newPage();
    const errors=[],scripts=new Set();
    page.on('console',msg=>{if(msg.type()==='error')errors.push('console: '+msg.text())});
    page.on('pageerror',err=>errors.push('page: '+err.message));
    page.on('requestfailed',r=>errors.push('request: '+r.url()+' '+r.failure()?.errorText));
    page.on('response',r=>{
      if(r.status()>=400) errors.push('HTTP '+r.status()+' '+r.url());
      const u=new URL(r.url());
      if(u.origin===origin && u.pathname.startsWith('/_next/static/') && /\.(?:js|mjs)$/.test(u.pathname))scripts.add(u.pathname);
    });
    const query=new URLSearchParams({quality:s.quality,hud:s.hud?'1':'0',mute:'1',t:'13.5'});
    if(s.shot)query.set('shot',s.shot);
    const start=performance.now();
    const response=await page.goto(origin+manifest.route+'?'+query,{waitUntil:'domcontentloaded',timeout:120000});
    if(!response?.ok())throw new Error('V3 route failed');
    await page.waitForFunction(()=>window.__pixelverse?.ready===true,null,{timeout:120000});
    const readyMs=Math.round(performance.now()-start);
    const actual=await page.evaluate(()=>window.__pixelverse.getState().variant);
    if(actual!=='v3')throw new Error('Wrong runtime variant: '+actual);
    if(s.position){
      await page.evaluate(([x,z])=>window.__pixelverse.teleport(x,z),s.position);
      await page.waitForFunction(({position,district})=>{
        const api=window.__pixelverse,p=api.stats().player;
        return api.getState().district===district&&Math.hypot(p.x-position[0],p.z-position[1])<1;
      },{position:s.position,district:s.district},{timeout:30000});
    }
    if(s.shot)await page.waitForFunction(shot=>window.__pixelverse.stats().heroShot===(shot==='benchmark'?'green':shot),s.shot,{timeout:30000});
    await page.waitForFunction(()=>window.__pixelverse.stats().calls>0&&window.__pixelverse.stats().triangles>0,null,{timeout:30000});
    // Sample actual successive frames, not stale JSON. Settling is frame-based to reduce CPU-load variance.
    const frames=await page.evaluate(async()=>{
      const tick=()=>new Promise(r=>requestAnimationFrame(r));
      for(let i=0;i<12;i++)await tick();
      const samples=[];
      for(let i=0;i<5;i++){
        const start=await tick(),end=await tick();
        const s=window.__pixelverse.stats();
        samples.push({ms:end-start,calls:s.calls,mainCalls:s.mainCalls,triangles:s.triangles,textures:s.textures,geometries:s.geometries,quality:s.quality});
      }
      return samples;
    });
    if(frames.some(f=>f.quality!==s.quality))throw new Error('Quality tier mismatch');
    // Hero cameras are authored separately; verify the selected shot rather than player district.
    if(!s.shot && await page.evaluate(()=>window.__pixelverse.getState().district)!==s.district)throw new Error('District mismatch');
    const times=frames.map(f=>f.ms).sort((a,b)=>a-b);
    const screenshot=await page.screenshot({path:join(evidenceDir,s.id+'.png'),animations:'disabled',timeout:30000});
    const js=gzipScripts(join(root,'out'),scripts);
    const renderer=await page.evaluate(()=>{
      const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl');
      if(!gl)return 'unavailable';
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      const value=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return String(value);
    });
    const max=key=>Math.max(...frames.map(f=>f[key]));
    return {id:s.id,quality:s.quality,width:s.width,height:s.height,district:s.district,shot:s.shot??null,position:s.position??null,
      readyMs,renderer,samples:frames.length,frameMs:{avg:times.reduce((a,b)=>a+b,0)/times.length,p95:times[Math.ceil(times.length*.95)-1]},
      drawCalls:max('calls'),mainCalls:max('mainCalls'),triangles:max('triangles'),textures:max('textures'),geometries:max('geometries'),
      javascriptGzipBytes:js.bytes,javascriptFiles:js.files,errors,screenshotSha256:sha256(screenshot)};
  } finally {await ctx.close()}
}
try {
  await waitServer();
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist','--enable-webgl','--disable-dev-shm-usage']});
  const report={schema:1,commit,runId,manifestHash,measuredAt:new Date().toISOString(),browser:browser.version(),rendererMode:'SwiftShader (structural metrics only)',runtimeAssetBytes:assets,scenarios:[]};
  for(const s of manifest.scenarios.filter(s=>!baseline||!s.candidateOnly)){
    console.log('Measuring',s.id);
    report.scenarios.push(await measure(s));
  }
  validateEvidence(report,{commit,runId,manifestHash,manifest,baseline});
  report.gates=evaluateBudgets(report,budgets);
  writeFileSync(join(evidenceDir,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report.gates,null,2));
  if(!baseline && report.gates.status==='FAIL')process.exitCode=1;
} finally {
  await browser?.close();
  server.kill();
}
