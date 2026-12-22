import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
const dir=mkdtempSync(path.join(tmpdir(),'vizmy-test-'));
const port=18292,origin='http://127.0.0.1:'+port;
let server;
async function start(){server=spawn(process.execPath,['server.mjs'],{env:{...process.env,OPENAI_API_KEY:'',PORT:String(port),VIZMY_DATA_DIR:dir},stdio:'ignore'});for(let i=0;i<50;i++){try {if((await fetch(origin+'/api/market/status')).ok)return}catch{}await new Promise(r=>setTimeout(r,100))}throw Error('Server failed')}
function stop(){return new Promise(r=>{server.once('exit',r);server.kill()})}
let checks=0;
async function req(route,body,session,expected=200,extra={}){
 const response=await fetch(origin+'/api/market/'+route,{headers:{...(session?{cookie:session}:{}),...(body!==undefined?{Origin:origin,'Content-Type':'application/json','X-Vizmy-Request':'1'}:{}),...extra},...(body===undefined?{}:{method:'POST',body:JSON.stringify(body)})});
 assert.equal(response.status,expected,route);checks++;const res=await response.json();return {...res,cookie:response.headers.get('set-cookie')?.split(';')[0],rawCookie:response.headers.get('set-cookie')};
}
try {
 await start();
 const a=await req('register',{handle:'owner1',password:'fake long pass no1'},null,201), b=await req('register',{handle:'borrower2',password:'fake long pass no2'},null,201);
 assert.match(a.rawCookie,/HttpOnly/);assert.match(a.rawCookie,/SameSite=Strict/);
 await req('register',{handle:'owner1',password:'fake long pass no3'},null,409);
 await req('login',{handle:'owner1',password:'wrong password'},null,401);
 await req('status',undefined,a.cookie);
 await req('items',{title:'Дриль'},null,401);
 await req('items',{title:'Дриль'},a.cookie,403,{Origin:'https://evil.test'});
 const i=await req('items',{title:'Дриль',description:'Тестовий комплект',city:'lviv',category:'tools',district:'Сихів',mode:'rent',price:100,deposit:300},a.cookie,201);
 const list=await req('items');assert.equal(list.items[0].id,i.item.id);
 const startDate=new Date(Date.now()+86400000).toISOString().slice(0,10),end=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
 const payload={itemId:i.item.id,start:startDate,end};
 await req('bookings',payload,a.cookie,409);
 const booking=await req('bookings',payload,b.cookie,201);assert.equal(booking.booking.borrowerFee,8);
 await req('bookings',payload,b.cookie,409);
 const id=booking.booking.id;
 await req('booking-action',{bookingId:id,action:'accept'},b.cookie,403);
 await req('booking-action',{bookingId:id,action:'accept'},a.cookie);
 await req('booking-action',{bookingId:id,action:'return'},a.cookie,409);
 await req('booking-action',{bookingId:id,action:'handover'},a.cookie);
 await req('booking-action',{bookingId:id,action:'return'},a.cookie);
 assert.equal((await req('bookings',undefined,b.cookie)).bookings[0].status,'returned');
 const hidden=await fetch(origin+'/.data/market.json');assert.equal(hidden.status,404);checks++;
 const file=JSON.parse(readFileSync(path.join(dir,'market.json'),'utf8'));assert.ok(!JSON.stringify(file).includes('fake long pass'));assert.ok(!JSON.stringify(file).includes(a.cookie.split('=')[1]));checks++;
 await stop();await start();
 assert.equal((await req('items')).items[0].id,i.item.id);
 assert.equal((await req('bookings',undefined,b.cookie)).bookings[0].status,'returned');
 await req('logout',{},b.cookie);
 await req('bookings',undefined,b.cookie,401);
 console.log(checks+' market checks passed, persistence across restart');
} finally {if(server&&server.exitCode===null)await stop();rmSync(dir,{recursive:true,force:true})}
