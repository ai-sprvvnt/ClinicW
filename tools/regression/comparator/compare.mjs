import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const REQUIRED = ['T01-A','T01-B','T02-A','T02-B','T03-A','T03-B','T04-A','T04-B','T05-A','T06-A','T06-B','T07-A','T07-B','T08-A','T09-A','T10-A','T11-A','T12-A','T13-A','T14-A'];
const allowed = new Set(['PASS','FALLO_PREEXISTENTE','CARACTERIZACION','BLOQUEADA','PENDIENTE_MANUAL','NO_APLICA','CAMBIO_INTENCIONAL_APROBADO_D1','CAMBIO_INTENCIONAL_APROBADO_D1_D1.1']);
function fail(message){ throw new Error(message); }
export async function loadAndValidate(meta, expectedEnvironment) {
  if (meta.exitCode !== 0) fail(`${meta.runId}: nonzero or missing runner exit code`);
  const tap = await readFile(meta.tapFile,'utf8');
  if (/^not ok\b/m.test(tap) || !/(?:#|ℹ) fail 0\b/.test(tap)) fail(`${meta.runId}: TAP failure or missing # fail 0`);
  const raw = JSON.parse(await readFile(meta.observedFile,'utf8'));
  if (!Array.isArray(raw) || raw.length < 2) fail(`${meta.runId}: invalid observed output`);
  const run = raw[0], final = raw.at(-1), rows = run.observed;
  if (!Array.isArray(rows)) fail(`${meta.runId}: missing cases`);
  if (final.setupErrorClass) fail(`${meta.runId}: setupError ${final.setupErrorClass}`);
  if (rows.some(x=>x.id==='HARNESS-SETUP')) fail(`${meta.runId}: harness setup was recorded as a case`);
  const ids = rows.map(x=>x.id);
  if (ids.length !== REQUIRED.length || new Set(ids).size !== ids.length || REQUIRED.some(id=>!ids.includes(id))) fail(`${meta.runId}: missing, duplicate, or unexpected case IDs`);
  for(const row of rows) if(!allowed.has(row.classification)) fail(`${meta.runId}: invalid classification for ${row.id}`);
  const clean = final.cleanup;
  if (!clean || clean.errors?.length || clean.skipped?.length) fail(`${meta.runId}: cleanup errors or skipped fixtures`);
  if (!clean.countsAfter || Object.values(clean.countsAfter).some(n=>Number(n)!==0)) fail(`${meta.runId}: post-cleanup persisted rows remain`);
  if (run.environment !== expectedEnvironment) fail(`${meta.runId}: environment mismatch ${run.environment}`);
  const legacy = expectedEnvironment==='baseline'
    ? { database:'clinicwise_sec01_baseline', role:'clinicwise_app', publishedPort:55623 }
    : { database:'clinicwise_sec01_candidate', role:'clinicwise_candidate_app', publishedPort:55624 };
  const target = meta.target ?? legacy;
  if (run.db?.database !== target.database) fail(`${meta.runId}: database identity mismatch`);
  if (run.db?.role !== target.role) fail(`${meta.runId}: role identity mismatch`);
  const expectedPort=target.publishedPort;
  if (run.identity?.databaseHost!=='127.0.0.1' || Number(run.identity?.databasePort)!==expectedPort || run.identity?.databaseName!==run.db?.database || run.identity?.applicationRole!==run.db?.role) fail(`${meta.runId}: configured database target mismatch`);
  if (Number(run.db?.port)!==5432) fail(`${meta.runId}: PostgreSQL internal port mismatch`);
  if (!Array.isArray(run.migrations) || run.migrations.length!==9 || run.migrations.some(x=>!x.finished||x.rolledBack)) fail(`${meta.runId}: migration snapshot mismatch`);
  const byId = Object.fromEntries(rows.map(x=>[x.id,x]));
  if (byId['T14-A'].classification!=='PENDIENTE_MANUAL') fail(`${meta.runId}: T14 cannot be auto-promoted`);
  const auth=byId['T01-A'].actual;
  if(auth.valid?.status!==200||auth.invalid?.status!==401||auth.missing?.status!==401) fail(`${meta.runId}: authentication effect mismatch`);
  const booking=byId['T06-A'].actual;
  if(booking.create!==200||booking.persisted!==true||booking.overlap!==409||booking.adjacent!==200) fail(`${meta.runId}: booking persistence/overlap effect mismatch`);
  const race=byId['T07-B'].actual.fivePairs;
  if(!Array.isArray(race)||race.length!==5||race.some(p=>!Array.isArray(p)||p.length!==2||p.some(s=>![200,409].includes(s)))) fail(`${meta.runId}: malformed concurrency evidence`);
  const ece=byId['T11-A'].actual;
  if(typeof ece.catalogRowsBefore!=='number'||typeof ece.catalogRowsAfter!=='number') fail(`${meta.runId}: missing ECE persistence evidence`);
  const t13=byId['T13-A'];
  if(expectedEnvironment==='candidate'&&run.intentionalChange==='D1_GENKIT_REMOVAL_D1_1'){
    const methods=['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS'];if(t13.classification!=='CAMBIO_INTENCIONAL_APROBADO_D1_D1.1'||t13.actual.unauthenticated!==undefined||t13.actual.allMethods404!==true||t13.actual.noRedirects!==true||t13.actual.noStore!==true||t13.actual.headBodyEmpty!==true||t13.actual.genericBody!==true||t13.actual.noSetCookie!==true||t13.actual.noSideEffects!==true||t13.actual.geminiKeyEmpty!==true||t13.actual.noMockResponse!==true||methods.some(m=>t13.actual.methods?.[m]?.anonymous?.status!==404||t13.actual.methods?.[m]?.authenticated?.status!==404||t13.actual.methods?.[m]?.anonymous?.location!==null||t13.actual.methods?.[m]?.authenticated?.location!==null||t13.actual.methods?.[m]?.anonymous?.cacheControl!=='no-store'||t13.actual.methods?.[m]?.authenticated?.cacheControl!=='no-store')||t13.actual.methods?.HEAD?.anonymous?.bodyBytes!==0||t13.actual.methods?.HEAD?.authenticated?.bodyBytes!==0)fail(`${meta.runId}: D1.1 endpoint tombstone contract mismatch`);
  } else if(t13.actual.geminiKeyEmpty!==true) fail(`${meta.runId}: historical Gemini key state was not empty`);
  return {meta,run,rows:byId,cleanup:clean};
}
const raceCount = r => r.rows['T07-B'].actual.fivePairs.filter(p=>p[0]===200&&p[1]===200).length;
function canonical(value){
  if(Array.isArray(value))return value.map(canonical);
  if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])]));
  return value;
}
function normalized(row, runId){
  const x=structuredClone(row.actual);
  if(row.id==='T07-B') return {pairs:x.fivePairs.map(p=>[...p].sort((a,b)=>a-b).join('/')).sort()};
  if(row.id==='T09-A') delete x.bookingCount;
  if(row.id==='T10-A') delete x.contentDisposition;
  let s=JSON.stringify(canonical(x)); if(runId)s=s.split(runId).join('<RUN_ID>'); return s;
}
async function compareWith(baseMetas,candidateMetas,baseEnvironment,candidateEnvironment){
  if(baseMetas.length!==2||candidateMetas.length!==2) fail('exactly two baseline and two candidate runs are required');
  const b=await Promise.all(baseMetas.map(m=>loadAndValidate(m,baseEnvironment)));
  const c=await Promise.all(candidateMetas.map(m=>loadAndValidate(m,candidateEnvironment)));
  const findings=[]; let compatible=true;
  for(const id of REQUIRED){
    const br=b.map(x=>x.rows[id]), cr=c.map(x=>x.rows[id]);
    const isVariable=['T07-B','T09-A'].includes(id);
    if(!isVariable){
      if(br[0].classification!==br[1].classification||normalized(br[0],b[0].run.runId)!==normalized(br[1],b[1].run.runId)){
        findings.push({id,status:'BASELINE_UNSTABLE'}); compatible=false; continue;
      }
      for(let i=0;i<2;i++){
        if(cr[i].classification!==br[0].classification){findings.push({id,status:br[0].classification==='PASS'?'REGRESSION':'CLASSIFICATION_CHANGED',baseline:br[0].classification,candidate:cr[i].classification});compatible=false;}
        if(normalized(cr[i],c[i].run.runId)!==normalized(br[0],b[0].run.runId)){findings.push({id,status:'OBSERVED_BEHAVIOR_CHANGED'});compatible=false;}
      }
    } else if(id==='T07-B'){
      const baseRace=b.map(raceCount), candRace=c.map(raceCount);
      findings.push({id,status:'RACE_CHARACTERIZATION',baselineDoubleAcceptPairs:baseRace,candidateDoubleAcceptPairs:candRace,interpretation:candRace.every(n=>n>0)?'CW-H01 reproduced in both candidate runs':candRace.every(n=>n===0)?'not reproduced; atomicity not proven':'intermittent; compare response and persisted effects'});
    } else {
      findings.push({id,status:'LEGITIMATE_COUNT_VARIATION',baselineBookingCounts:b.map(x=>x.rows[id].actual.bookingCount),candidateBookingCounts:c.map(x=>x.rows[id].actual.bookingCount)});
      for(const x of [...b,...c]) if(x.rows[id].actual.agenda!==200||x.rows[id].actual.bookings!==200){compatible=false;findings.push({id,status:'REGRESSION'});}
    }
  }
  return {compatible,baselineRunIds:b.map(x=>x.meta.runId),candidateRunIds:c.map(x=>x.meta.runId),caseCount:REQUIRED.length,findings};
}
export const comparePair=(baseMetas,candidateMetas)=>compareWith(baseMetas,candidateMetas,'baseline','candidate');
export const compareCandidateRuns=(referenceMetas,candidateMetas)=>compareWith(referenceMetas,candidateMetas,'candidate','candidate');
async function cli(){
 const args=process.argv.slice(2); if(args.length!==8) fail('usage: node compare.mjs <baseline1 observed> <baseline1 TAP> <baseline2 observed> <baseline2 TAP> <candidate1 observed> <candidate1 TAP> <candidate2 observed> <candidate2 TAP>');
 const labels=['baseline1','baseline2','candidate1','candidate2']; const metas=labels.map((runId,i)=>({runId,exitCode:0,observedFile:path.resolve(args[i*2]),tapFile:path.resolve(args[i*2+1])}));
 const result=await comparePair(metas.slice(0,2),metas.slice(2)); const out=path.resolve('comparison.json'); await writeFile(out,JSON.stringify(result,null,2)); console.log(JSON.stringify(result,null,2)); if(!result.compatible)process.exitCode=2;
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) cli().catch(e=>{console.error(e.message);process.exitCode=1});
