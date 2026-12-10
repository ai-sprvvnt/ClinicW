import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { prisma, environment, environmentNameResolved, safeConfigIdentity, databaseIdentity, tableCounts, migrationSnapshot, patientNullabilitySnapshot } from '../persistence/prisma.mjs';
import { request, login } from '../cases/http.mjs';
import { runId, resultDirectory, credentials, fixtureJournal, bootstrapAdmin, createStaff, createRoom, recordBooking, recordCatalogRows, addSession, testIp, testDateKey, atMinute, persistJournal } from '../fixtures/factory.mjs';
import { cleanupOwnFixtures } from '../fixtures/cleanup.mjs';

const observed = [];
const captures = [];
const mark = (id, group, classification, expected, actual, note = '') => { const row={id,group,classification,expected,actual,note}; observed.push(row); return row; };
const shape = r => ({status:r.status, body:r.json ? Object.keys(r.json).sort() : null});
let root, doctor, admin, room, room2, sessionId, baseSnapshot, migrations, patientNullability, setupError;
const cases = [
['T01','Autenticación'],['T02','Sesiones'],['T03','Autorización'],['T04','Espacios'],['T05','Colaboradores'],['T06','Reservas'],['T07','Traslapes y concurrencia'],['T08','Estados'],['T09','Agenda'],['T10','Exportación CSV'],['T11','Aislamiento ECE'],['T12','Persistencia'],['T13','Retirada D1 / IA'],['T14','Interfaz visual']];

test('CW-SEC-01C0-B regression run', async t => {
  try {
    assert.ok(['baseline','candidate'].includes(environment.kind));
    const identity = safeConfigIdentity(); const db = await databaseIdentity();
    baseSnapshot = await tableCounts(); migrations = await migrationSnapshot(); patientNullability = await patientNullabilitySnapshot();
    assert.equal(identity.eceEnabled,false); assert.equal(identity.geminiKeyEmpty,true);
    assert.equal(db.database,environment.database.expectedName); assert.equal(db.role,environment.database.expectedRole);
    for (const key of Object.keys(baseSnapshot)) assert.equal(baseSnapshot[key],0,`expected empty baseline table ${key}`);
    await mkdir(resultDirectory,{recursive:true});
    root = await bootstrapAdmin();
    const bad = await login(root.email,'Wrong-Pass-99',testIp());
    const missing = await login(`missing-${runId}@clinicwise.test`,'Wrong-Pass-99',testIp());
    const valid = await login(root.email,root.password,testIp()); root.cookie=valid.cookie;
    mark('T01-A','Autenticación',valid.status===200&&valid.cookie?'PASS':'FALLO_PREEXISTENTE',{valid:200,invalid:401,missing:401},{valid:shape(valid),invalid:shape(bad),missing:shape(missing)});
    const malformed=await request('POST','/api/auth/login',{rawBody:'{' ,ip:testIp()});
    mark('T01-B','Autenticación',malformed.status===400?'PASS':'CARACTERIZACION',{malformed:400},{malformed:shape(malformed)},'El código captura el error; la respuesta puede ser 500.');
    const me0=await request('GET','/api/auth/me');
    const me=await request('GET','/api/auth/me',{cookie:root.cookie});
    const session=await prisma.session.findFirst({where:{userId:root.userId},orderBy:{createdAt:'desc'}}); sessionId=session?.id; if(session) await addSession(root.userId,session.id);
    const logout=await request('POST','/api/auth/logout',{cookie:root.cookie});
    const afterLogout=await request('GET','/api/auth/me',{cookie:root.cookie});
    const logoutCookie=logout.headers.setCookie||'';const logoutClearsCookie=/clinic_session=;/i.test(logoutCookie)&&/expires=thu, 01 jan 1970/i.test(logoutCookie); mark('T02-A','Sesiones',me0.status===401&&me.status===200&&logout.status===200&&afterLogout.status===401?'PASS':'FALLO_PREEXISTENTE',{unauth:401,identity:200,logout:200,reuse:401},{unauth:me0.status,identity:me.status,logout:logout.status,reuse:afterLogout.status,cookie:{...valid.cookieMeta,logoutClearsCookie}});
    const loginAgain=await login(root.email,root.password,testIp()); root.cookie=loginAgain.cookie;
    const freshSession=await prisma.session.findFirst({where:{userId:root.userId},orderBy:{createdAt:'desc'}}); if(freshSession){ await addSession(root.userId,freshSession.id); await prisma.session.update({where:{id:freshSession.id},data:{expiresAt:new Date(Date.now()-1000)}}); const expired=await request('GET','/api/auth/me',{cookie:'clinic_session='+freshSession.token}); mark('T02-B','Sesiones',expired.status===401?'PASS':'CARACTERIZACION',{expired:401},{expired:expired.status}); const renewed=await login(root.email,root.password,testIp()); root.cookie=renewed.cookie; }
    doctor=await createStaff('doctor','Profesional'); admin=await createStaff('admin','PersonalInterno',{isAdmin:true});
    const docLogin=await login(doctor.email,credentials.get('doctor').password,testIp()); credentials.get('doctor').cookie=docLogin.cookie;
    const admLogin=await login(admin.email,credentials.get('admin').password,testIp()); credentials.get('admin').cookie=admLogin.cookie;
    room=await createRoom('room-a',root.cookie); room2=await createRoom('room-b',root.cookie);
    const noRooms=await request('GET','/api/rooms'); const docRooms=await request('GET','/api/rooms',{cookie:credentials.get('doctor').cookie});
    const docCreateRoom=await request('POST','/api/rooms',{body:{name:`forbidden ${runId}`,roomType:'x'},cookie:credentials.get('doctor').cookie});
    const settingsAdmin=await request('POST','/api/settings',{body:{maxRooms:null},cookie:credentials.get('admin').cookie});
    mark('T03-A','Autorización',noRooms.status===401&&docCreateRoom.status===403&&settingsAdmin.status===403?'PASS':'FALLO_PREEXISTENTE',{anonymous:401,doctorCreateRoom:403,nonSuperSettings:403},{anonymous:noRooms.status,doctorCreateRoom:docCreateRoom.status,nonSuperSettings:settingsAdmin.status});
    const duplicateRoom=await request('POST','/api/rooms',{body:{name:room.name,roomType:room.roomType},cookie:root.cookie}); if(duplicateRoom.status===200&&duplicateRoom.json?.room?.id){fixtureJournal.rooms.push({label:'duplicate-room',id:duplicateRoom.json.room.id,name:duplicateRoom.json.room.name,roomType:duplicateRoom.json.room.roomType});await persistJournal();}
const badRoom=await request('POST','/api/rooms',{body:{name:' ',roomType:''},cookie:root.cookie});const duplicateDelete=duplicateRoom.status===200?await request('DELETE','/api/rooms',{body:{id:duplicateRoom.json.room.id},cookie:root.cookie}):{status:0};mark('T04-A','Espacios',duplicateRoom.status===200?'CARACTERIZACION':'PASS',{empty:400,duplicate:'DECISION REQUERIDA',delete:200},{empty:badRoom.status,duplicate:duplicateRoom.status,duplicateDelete:duplicateDelete.status},'La ruta permite duplicados; se elimina la fila sintetica de esta prueba.');
    const roomRead=await request('GET','/api/rooms',{cookie:root.cookie});
    const roomUpdated=await request('PUT','/api/rooms',{body:{id:room.id,name:`${room.name} edit`,roomType:room.roomType},cookie:root.cookie});
    if(roomUpdated.status===200){room.name=roomUpdated.json.room.name;const tracked=fixtureJournal.rooms.find(x=>x.id===room.id);if(tracked)tracked.name=room.name;await persistJournal();}
    mark('T04-B','Espacios',roomRead.status===200&&roomUpdated.status===200?'PASS':'FALLO_PREEXISTENTE',{read:200,update:200},{read:roomRead.status,update:roomUpdated.status});
    const invalidStaff=await request('POST','/api/doctors',{body:{email:`bad-${runId}@clinicwise.test`,displayName:'bad',specialty:'x',password:'Short1',staffType:'NoExiste'},cookie:root.cookie});
    const doctorsRead=await request('GET','/api/doctors',{cookie:root.cookie});
const staffUpdate=await request('PUT','/api/doctors',{body:{id:doctor.doctorId,displayName:'CW C0B doctor actualizado',specialty:'Prueba sintetica actualizada'},cookie:root.cookie});const disposable=await createStaff('disposable','PersonalInterno');const disposableDelete=await request('DELETE','/api/doctors',{body:{id:disposable.doctorId},cookie:root.cookie});mark('T05-A','Colaboradores',invalidStaff.status===400&&doctorsRead.status===200&&staffUpdate.status===200&&disposableDelete.status===200?'PASS':'FALLO_PREEXISTENTE',{invalidType:400,list:200,update:200,delete:200},{invalidType:invalidStaff.status,list:doctorsRead.status,update:staffUpdate.status,delete:disposableDelete.status,syntheticStaffType:doctor.staffType});
    const dateKey=testDateKey(45), startMin=600, endMin=630, startAt=atMinute(dateKey,startMin), endAt=atMinute(dateKey,endMin);
    const bookingBody={roomId:room.id,doctorId:doctor.doctorId,dateKey,startMin,endMin,startAt,endAt};
    const made=await request('POST','/api/bookings',{body:bookingBody,cookie:root.cookie});
    if(made.status===200) await recordBooking('primary',made.json.booking);
    const persisted=made.status===200?await prisma.booking.findUnique({where:{id:made.json.booking.id}}):null;
    const overlap=await request('POST','/api/bookings',{body:{...bookingBody,startMin:610,endMin:640,startAt:atMinute(dateKey,610),endAt:atMinute(dateKey,640)},cookie:root.cookie});
    const adjacent=await request('POST','/api/bookings',{body:{...bookingBody,startMin:630,endMin:660,startAt:atMinute(dateKey,630),endAt:atMinute(dateKey,660)},cookie:root.cookie});
    if(adjacent.status===200) await recordBooking('adjacent',adjacent.json.booking);
const badInterval=await request('POST','/api/bookings',{body:{...bookingBody,startMin:800,endMin:700,startAt:atMinute(dateKey,800),endAt:atMinute(dateKey,700)},cookie:root.cookie});if(badInterval.status===200)await recordBooking('invalid-interval',badInterval.json.booking);const unknownDoctor=await request('POST','/api/bookings',{body:{...bookingBody,doctorId:'c0b-unknown-doctor'},cookie:root.cookie});
mark('T06-A','Reservas',made.status===200&&persisted&&overlap.status===409&&adjacent.status===200?'PASS':'FALLO_PREEXISTENTE',{create:200,overlap:409,adjacent:200},{create:made.status,persisted:Boolean(persisted),overlap:overlap.status,adjacent:adjacent.status}); mark('T06-B','Reservas',badInterval.status===200?'FALLO_PREEXISTENTE':'PASS',{invalidInterval:400,unknownDoctor:400},{invalidInterval:badInterval.status,unknownDoctor:unknownDoctor.status},'La ruta no valida startMin < endMin ni coherencia de instantes.');
    const forbiddenForeign=await request('POST','/api/bookings',{body:{...bookingBody,roomId:room2.id,doctorId:admin.doctorId,startMin:740,endMin:770,startAt:atMinute(dateKey,740),endAt:atMinute(dateKey,770)},cookie:credentials.get('doctor').cookie});
    const ownBooking=await request('POST','/api/bookings',{body:{...bookingBody,roomId:room2.id,startMin:700,endMin:730,startAt:atMinute(dateKey,700),endAt:atMinute(dateKey,730)},cookie:credentials.get('doctor').cookie});
    if(ownBooking.status===200) await recordBooking('doctor-own',ownBooking.json.booking);
    mark('T03-B','Autorización',forbiddenForeign.status===403?'PASS':'FALLO_PREEXISTENTE',{foreignDoctorBooking:403},{foreignDoctorBooking:forbiddenForeign.status,ownBooking:ownBooking.status});
    const overlapShapes=[
      ['full',605,625],['partial-left',590,615],['contained',605,620],['partial-right',620,640]
    ];
    const conflictResults=[];
    for(const [label,a,b] of overlapShapes){const r=await request('POST','/api/bookings',{body:{...bookingBody,startMin:a,endMin:b,startAt:atMinute(dateKey,a),endAt:atMinute(dateKey,b)},cookie:root.cookie}); conflictResults.push({label,status:r.status});}
    const otherRoomSameDoctor=await request('POST','/api/bookings',{body:{...bookingBody,roomId:room2.id,startMin:600,endMin:630},cookie:root.cookie});
    mark('T07-A','Traslapes',conflictResults.every(x=>x.status===409)&&otherRoomSameDoctor.status===409?'PASS':'CARACTERIZACION',{overlaps:409,doctorConflictOtherRoom:409},{conflictResults,doctorConflictOtherRoom:otherRoomSameDoctor.status});
    const parallel=[];
    for(let i=0;i<5;i++){const s=780+i*40; const payload={...bookingBody,startMin:s,endMin:s+20,startAt:atMinute(dateKey,s),endAt:atMinute(dateKey,s+20)}; const pair=await Promise.all([request('POST','/api/bookings',{body:payload,cookie:root.cookie}),request('POST','/api/bookings',{body:payload,cookie:root.cookie})]); for(const r of pair) if(r.status===200) await recordBooking(`race-${i}`,r.json.booking); parallel.push(pair.map(x=>x.status));}
    mark('T07-B','Traslapes',parallel.some(x=>x.filter(s=>s===200).length===2)?'FALLO_PREEXISTENTE':'CARACTERIZACION',{oneSuccessAndOneConflict:[200,409]},{fivePairs:parallel},'Cinco pares concurrentes no demuestran atomicidad; CW-H01 no se cierra si no se reproduce.');
    const initialBookingId=made.json?.booking?.id;
    const statusOwn=initialBookingId?await request('POST','/api/bookings/status',{body:{bookingId:initialBookingId,status:'in_use'},cookie:credentials.get('doctor').cookie}):{status:0};
    const statusReverse=initialBookingId?await request('POST','/api/bookings/status',{body:{bookingId:initialBookingId,status:'confirmed'},cookie:root.cookie}):{status:0};
    const badStatus=initialBookingId?await request('POST','/api/bookings/status',{body:{bookingId:initialBookingId,status:'invented'},cookie:root.cookie}):{status:0};
    mark('T08-A','Estados',statusOwn.status===200&&statusReverse.status===200&&badStatus.status===400?'CARACTERIZACION':'FALLO_PREEXISTENTE',{allowedTransitionPolicy:'DECISIÓN REQUERIDA',invalid:400},{doctorTransition:statusOwn.status,adminReverse:statusReverse.status,invalid:badStatus.status},'Se aceptan estados permitidos sin validar transición de estado.');
    const agenda=await request('GET','/agenda',{cookie:root.cookie});
    const bookingsGet=await request('GET','/api/bookings',{cookie:root.cookie});
    mark('T09-A','Agenda',agenda.status===200&&bookingsGet.status===200?'PASS':'FALLO_PREEXISTENTE',{agenda:200,bookings:200},{agenda:agenda.status,bookings:bookingsGet.status,bookingCount:bookingsGet.json?.bookings?.length});
const csvContent='nombre,nota\nSintetico,\u00e1\u00e9 \u00f1 \'texto\'';const csv=await request('POST','/api/export-csv',{form:new URLSearchParams({content:csvContent,filename:`cw-c0b-${runId}.csv`}),cookie:root.cookie});const csvAnon=await request('POST','/api/export-csv',{form:new URLSearchParams({content:csvContent,filename:'anonymous.csv'})});
mark('T10-A','Exportacion CSV',csv.status===200&&csv.headers.contentType?.includes('text/csv')&&csv.text===csvContent&&csvAnon.status===401?'PASS':'FALLO_PREEXISTENTE',{status:200,contentType:'text/csv',contentExact:true,unauth:401},{status:csv.status,contentType:csv.headers.contentType,contentDisposition:csv.headers.contentDisposition,contentExact:csv.text===csvContent,anonymous:csvAnon.status,bodyBytes:Buffer.byteLength(csv.text)});
    const beforeECE=await tableCounts();
    const eceNav=await request('GET','/ece',{cookie:root.cookie}); const eceCatalog=await request('GET','/api/ece/catalogs/tipo-establecimiento',{cookie:root.cookie});
    if(eceCatalog.status===200&&Array.isArray(eceCatalog.json?.tipos)) await recordCatalogRows(eceCatalog.json.tipos);
    const afterECE=await tableCounts();
    mark('T11-A','Aislamiento ECE',identity.eceEnabled===false&&afterECE.catTipoEstablecimiento===beforeECE.catTipoEstablecimiento?'PASS':'FALLO_PREEXISTENTE',{eceDisabled:true,readNoSideEffects:'esperado por aislamiento'},{eceNavigation:eceNav.status,catalog:eceCatalog.status,catalogRowsBefore:beforeECE.catTipoEstablecimiento,catalogRowsAfter:afterECE.catTipoEstablecimiento,seeded:afterECE.catTipoEstablecimiento-beforeECE.catTipoEstablecimiento},'La ruta del catálogo puede sembrar seis filas aunque ECE esté desactivado (CW-H24).');
    const migOK=migrations.length===9&&migrations.every(x=>x.finished_at&&!x.rolled_back_at);
    const nullability=patientNullability.map(x=>({column:x.column_name,nullable:x.is_nullable}));
    mark('T12-A','Persistencia',migOK?'PASS':'FALLO_PREEXISTENTE',{successfulMigrations:9},{successfulMigrations:migrations.length,failed:migrations.filter(x=>!x.finished_at||x.rolled_back_at).length,patientNullability:nullability,syntheticBookingPersisted:Boolean(persisted)});
    const retirementMethods=['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS'];
    const retirementBefore=await tableCounts();
    const methodResults={};
    for(const method of retirementMethods){
      const options=['GET','HEAD'].includes(method)?{}:{body:{synthetic:'request-body-must-not-be-read'}};
      const anonymous=await request(method,'/api/automated-conflict-resolution',options);
      const authenticated=await request(method,'/api/automated-conflict-resolution',{...options,cookie:root.cookie});
      const summarize=response=>({status:response.status,location:response.headers.location,cacheControl:response.headers.cacheControl,bodyBytes:Buffer.byteLength(response.text),json:response.json,setCookie:response.headers.setCookie});
      methodResults[method]={anonymous:summarize(anonymous),authenticated:summarize(authenticated)};
    }
    const retirementAfter=await tableCounts();
    const allMethods404=retirementMethods.every(method=>methodResults[method].anonymous.status===404&&methodResults[method].authenticated.status===404);
    const noRedirects=retirementMethods.every(method=>methodResults[method].anonymous.location===null&&methodResults[method].authenticated.location===null);
    const noStore=retirementMethods.every(method=>methodResults[method].anonymous.cacheControl==='no-store'&&methodResults[method].authenticated.cacheControl==='no-store');
    const headBodyEmpty=methodResults.HEAD.anonymous.bodyBytes===0&&methodResults.HEAD.authenticated.bodyBytes===0;
    const genericBody=retirementMethods.filter(method=>method!=='HEAD').every(method=>JSON.stringify(methodResults[method].anonymous.json)==='{"error":"Not Found"}'&&JSON.stringify(methodResults[method].authenticated.json)==='{"error":"Not Found"}');
    const noSideEffects=JSON.stringify(retirementBefore)===JSON.stringify(retirementAfter)&&retirementAfter.patients===0&&retirementAfter.medicalRecords===0&&retirementAfter.clinicalDocuments===0;
    const noSetCookie=retirementMethods.every(method=>methodResults[method].anonymous.setCookie===null&&methodResults[method].authenticated.setCookie===null);
    const noMockResponse=retirementMethods.every(method=>method==='HEAD'||[methodResults[method].anonymous,methodResults[method].authenticated].every(result=>result.json?.suggestedSlots===undefined));
    const t13Pass=allMethods404&&noRedirects&&noStore&&headBodyEmpty&&genericBody&&noSideEffects&&noSetCookie&&noMockResponse&&identity.geminiKeyEmpty;
    mark('T13-A','Retirada D1 / IA',t13Pass?'CAMBIO_INTENCIONAL_APROBADO_D1_D1.1':'FALLO_PREEXISTENTE',{methods:retirementMethods,unauthenticated:404,authenticated:404,noLocation:true,noStore:true,headBodyEmpty:true,genericBody:true,noSetCookie:true,noSideEffects:true,noGeminiKey:true,noMock:true},{methods:methodResults,allMethods404,noRedirects,noStore,headBodyEmpty,genericBody,noSetCookie,noSideEffects,geminiKeyEmpty:identity.geminiKeyEmpty,noMockResponse},'Tombstone HTTP aprobado por D1.1; los conflictos deterministas siguen cubiertos por T06/T07.');
    mark('T14-A','Interfaz visual','PENDIENTE_MANUAL',{visualFlows:'manual checklist'},{automationAvailable:false});
    const baselineAfter=await tableCounts();
    captures.push({runId,intentionalChange:environment.features.genkitPresent===false?'D1_GENKIT_REMOVAL_D1_1':null,environment:environmentNameResolved,identity,db:{database:db.database,role:db.role,address:db.address,port:db.port},migrations:migrations.map(x=>({name:x.migration_name,finished:Boolean(x.finished_at),rolledBack:Boolean(x.rolled_back_at)})),patientNullability,countsBefore:baseSnapshot,countsBeforeCleanup:baselineAfter,observed,fixtureJournal});
  } catch(error) { setupError=error; mark('HARNESS-SETUP','Harness','BLOQUEADA','setup successful',{errorClass:error?.constructor?.name||'Error',message:String(error?.message||'').slice(0,300)}); }
  finally {
    let cleanup={errors:[],skipped:[],countsAfter:null};
    try { cleanup=await cleanupOwnFixtures(); } catch(error){cleanup.errors.push({kind:'cleanup',errorClass:error?.constructor?.name||'Error'});}
    captures.push({runId,setupErrorClass:setupError?.constructor?.name||null,cleanup,observed});
    await mkdir(resultDirectory,{recursive:true});
    await writeFile(path.join(resultDirectory,'observed.json'),JSON.stringify(captures,null,2),{mode:0o600});
    await prisma.$disconnect();
  }
});
