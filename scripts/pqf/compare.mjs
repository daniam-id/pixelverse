import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { PNG } from 'pngjs';
import { sha256, readJson, validateManifest, validateEvidence, pixelDiff } from './core.mjs';

const [candidateDir, baselineDir, expectedCandidate, runId, outputDir='.pqf/visual', manifestPath='tests/baselines/manifest.json']=process.argv.slice(2);
if(!candidateDir||!baselineDir||!expectedCandidate||!runId) throw new Error('Usage: compare.mjs candidateDir baselineDir candidateSHA runId [outputDir] [manifest]');
const manifest=validateManifest(readJson(manifestPath));
const manifestHash=sha256(readFileSync(manifestPath));
const candidate=validateEvidence(readJson(join(candidateDir,'report.json')),{commit:expectedCandidate,runId,manifestHash,manifest});
const baseline=validateEvidence(readJson(join(baselineDir,'report.json')),{commit:manifest.approvedCommit,runId,manifestHash,manifest,baseline:true});
if(candidate.browser!==baseline.browser||candidate.rendererMode!==baseline.rendererMode)throw new Error('Incompatible capture environments');
mkdirSync(outputDir,{recursive:true});
const results=[];
for(const s of manifest.scenarios){
  if(s.candidateOnly){results.push({id:s.id,status:'NEW_SCENARIO_MANUAL_REVIEW',reviewRequired:false});continue}
  const c=candidate.scenarios.find(x=>x.id===s.id),b=baseline.scenarios.find(x=>x.id===s.id);
  if(c.renderer!==b.renderer||c.errors.length||b.errors.length)throw new Error('Incompatible or erroneous scenario: '+s.id);
  const a=readFileSync(join(candidateDir,s.id+'.png')),z=readFileSync(join(baselineDir,s.id+'.png'));
  if(sha256(a)!==c.screenshotSha256||sha256(z)!==b.screenshotSha256)throw new Error('Screenshot hash mismatch: '+s.id);
  const ca=PNG.sync.read(a),ba=PNG.sync.read(z);
  if(ca.width!==s.width||ca.height!==s.height||ba.width!==s.width||ba.height!==s.height)throw new Error('Wrong screenshot viewport: '+s.id);
  const {diff,...metrics}=pixelDiff(ca,ba,manifest.visualThreshold);
  const image=new PNG({width:ca.width,height:ca.height});image.data=diff;
  writeFileSync(join(outputDir,s.id+'-diff.png'),PNG.sync.write(image));
  results.push({id:s.id,...metrics,structuralDelta:{drawCalls:c.drawCalls-b.drawCalls,triangles:c.triangles-b.triangles,textures:c.textures-b.textures,javascriptGzipBytes:c.javascriptGzipBytes-b.javascriptGzipBytes}});
}
const report={schema:1,commit:expectedCandidate,baselineCommit:manifest.approvedCommit,runId,manifestHash,thresholds:manifest.visualThreshold,status:results.some(s=>s.reviewRequired)?'REVIEW_REQUIRED':'PASS',results};
writeFileSync(resolve(outputDir,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
// Intentional visual changes still require owner review; the comparison never promotes a baseline.
if(report.status!=='PASS')process.exitCode=1;
