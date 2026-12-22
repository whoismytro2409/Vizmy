import fs from 'node:fs';
import path from 'node:path';
import {randomBytes,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
const scryptAsync=promisify(scrypt);
const root=path.dirname(fileURLToPath(import.meta.url));
const dir=path.resolve(process.env.VIZMY_DATA_DIR||path.join(root,'.data'));
const dbPath=path.join(dir,'market.json');
const secure=process.env.VIZMY_HTTPS==='1';
const ttl=7*24*60*60*1000;
const tokenHash=v=>createHash('sha256').update(v).digest('hex');
const id=()=>randomBytes(12).toString('hex');
let db={users:[],sessions:[],items:[],bookings:[]};
fs.mkdirSync(dir,{recursive:true,mode:0o700});
if(fs.existsSync(dbPath)) db=JSON.parse(fs.readFileSync(dbPath,'utf8'));
function commit(next){
 const tmp=path.join(dir,'.market-'+id()+'.tmp');
 try {fs.writeFileSync(tmp,JSON.stringify(next),{mode:0o600,flag:'wx'});fs.renameSync(tmp,dbPath);db=next;}
 finally {if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
}
function update(fn){const next=structuredClone(db);next.sessions=next.sessions.filter(s=>s.expires>Date.now());const result=fn(next);commit(next);return result}
const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
const text=(v,min,max)=>{if(typeof v!=='string'||v.trim().length<min||v.trim().length>max)fail(400,'Перевірте довжину полів.');return v.trim()};
function handle(v){const a=text(v,3,24).toLowerCase();if(!/^[a-z0-9_]{3,24}$/.test(a))fail(400,'Нік: 3–24 латинські літери, цифри або підкреслення.');return a}
function pass(v){if(typeof v!=='string'||v.length<10||v.length>128)fail(400,'Пароль має бути 10–128 символів.');return v}
function amount(v,max){if(!Number.isInteger(v)||v<0||v>max)fail(400,'Некоректна сума.');return v}
function choose(v,values){if(!values.includes(v))fail(400,'Невідомий варіант.');return v}
const categories=['tools','home','outdoor','travel','sport','photo','events','creative','kids','garden'];
const cities=['kyiv','lviv','odesa'];
const modes=['rent','share','swap','give'];
const statusMap={accept:{from:['pending'],to:'accepted',role:'owner'},reject:{from:['pending'],to:'rejected',role:'owner'},handover:{from:['accepted'],to:'active',role:'owner'},return:{from:['active'],to:'returned',role:'owner'},cancel:{from:['pending','accepted'],to:'cancelled',role:'borrower'}};
const terminal=['returned','rejected','cancelled'];
function day(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))fail(400,'Некоректна дата.');const n=Date.parse(s+'T00:00:00Z');if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==s)fail(400,'Некоректна дата.');return n}
function dates(start,end){const a=day(start),b=day(end),now=Date.parse(new Date().toISOString().slice(0,10)+'T00:00:00Z');if(a<now||a>now+366*86400000||b<=a||b-a>90*86400000)fail(400,'Оберіть майбутні дати, 1–90 діб.');return (b-a)/86400000}
function cleaned(u){return u?{id:u.id,handle:u.handle}:null}
function sessionToken(req){const pair=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('vizmy_sid='));const val=pair?.slice(10);return val&&/^[0-9a-f]{64}$/.test(val)?val:null}
function me(req){const val=sessionToken(req);if(!val)return null;const s=db.sessions.find(s=>s.hash===tokenHash(val)&&s.expires>Date.now());return s?db.users.find(u=>u.id===s.userId)||null:null}
function setCookie(res,token,clear=false){res.setHeader('Set-Cookie','vizmy_sid='+(clear?'':token)+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(clear?0:ttl/1000)+(secure?'; Secure':''))}
function send(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
function session(res,userId,previous){
 const token=randomBytes(32).toString('hex');
 update(d=>{d.sessions=d.sessions.filter(s=>s.hash!==previous);d.sessions.push({hash:tokenHash(token),userId,expires:Date.now()+ttl})});
 setCookie(res,token)
}
function requireUser(req){const user=me(req);if(!user)fail(401,'Увійдіть в обліковий запис.');return user}
function guard(req){
 if(req.headers['sec-fetch-site']==='cross-site')fail(403,'Запит з іншого сайту.');
 const origin=req.headers.origin;
 if(origin){let url;try{url=new URL(origin)}catch{fail(403,'Некоректне джерело запиту.')}
 if(url.host!==req.headers.host||url.protocol!==(secure?'https:':'http:'))fail(403,'Запит з іншого сайту.')}
 if(req.method!=='GET'&&(!origin||req.headers['x-vizmy-request']!=='1'))fail(403,'Підтвердження джерела запиту відсутнє.');
}
const limits=new Map();let expiry=0,globalCount=0;
function limit(req,kind,max){
 const now=Date.now(),key=(req.socket.remoteAddress||'unknown')+'|'+kind;
 if(now>=expiry){expiry=now+60000;globalCount=0;for(const [k,v] of limits)if(v.expires<=now)limits.delete(k)}
 const l=limits.get(key)||{n:0,expires:now+60000};
 if(now>=l.expires){l.n=0;l.expires=now+60000}
 if(l.n>=max||globalCount>=180||(!limits.has(key)&&limits.size>=500))fail(429,'Забагато запитів. Спробуйте за хвилину.');
 l.n++;globalCount++;limits.set(key,l);
}
async function body(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))fail(415,'Потрібен JSON.');
 if(Number(req.headers['content-length'])>8192)fail(413,'Запит завеликий.');
 let n=0,chunks=[];for await(const chunk of req){n+=chunk.length;if(n>8192)fail(413,'Запит завеликий.');chunks.push(chunk)}
 try{const obj=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error();return obj}catch{fail(400,'Некоректний JSON.')}
}
function listing(raw,user){const mode=choose(raw.mode,modes);return{id:id(),ownerId:user.id,owner:user.handle,title:text(raw.title,3,100),description:text(raw.description,5,1000),category:choose(raw.category,categories),city:choose(raw.city,cities),district:text(raw.district||'Район не вказано',2,80),mode,price:mode==='rent'?amount(raw.price,100000):0,deposit:['rent','share'].includes(mode)?amount(raw.deposit,1000000):0,created:new Date().toISOString()}}
function publicItem(i){return{id:i.id,ownerId:i.ownerId,owner:i.owner,title:i.title,description:i.description,category:i.category,city:i.city,district:i.district,mode:i.mode,price:i.price,deposit:i.deposit,created:i.created}}
function bookingView(b){const i=db.items.find(i=>i.id===b.itemId);const u=db.users.find(u=>u.id===b.borrowerId);return{...b,itemTitle:i?.title||'Річ',owner:i?.owner||'',borrower:u?.handle||''}}
export async function handleMarket(req,res,url){
 try{
 guard(req);
 const key=req.method+' '+url.pathname;
 if(key==='GET /api/market/status'){limit(req,'read',75);return send(res,200,{available:true,user:cleaned(me(req)),demo:true})}
 if(key==='GET /api/market/items'){limit(req,'read',75);const city=url.searchParams.get('city');const items=db.items.filter(i=>!city||i.city===city).filter(i=>!['give','swap'].includes(i.mode)||!db.bookings.some(b=>b.itemId===i.id&&b.status==='returned')).slice(0,500);return send(res,200,{items:items.map(publicItem)})}
 if(key==='GET /api/market/bookings'){limit(req,'read',75);const user=requireUser(req);return send(res,200,{bookings:db.bookings.filter(b=>b.ownerId===user.id||b.borrowerId===user.id).map(bookingView)})}
 if(req.method!=='POST')fail(404,'Сторінку не знайдено.');
 const auth=key.endsWith('/register')||key.endsWith('/login');
 limit(req,auth?'auth':'write',auth?8:30);
 const raw=await body(req);
 if(key==='POST /api/market/register'){
   const name=handle(raw.handle),password=pass(raw.password);
   if(db.users.some(u=>u.handle===name))fail(409,'Нік уже зайнятий.');
   if(db.users.length>=5000)fail(503,'Ліміт локального сховища.');
   const salt=randomBytes(16).toString('hex'),hash=(await scryptAsync(password,salt,64)).toString('hex'),user={id:id(),handle:name,salt,hash};
   update(d=>{if(d.users.some(u=>u.handle===name))fail(409,'Нік уже зайнятий.');d.users.push(user)});
   session(res,user.id,sessionToken(req)?tokenHash(sessionToken(req)):'');return send(res,201,{user:cleaned(user)});
 }
 if(key==='POST /api/market/login'){
   const name=handle(raw.handle),password=pass(raw.password),user=db.users.find(u=>u.handle===name);
   const actual=await scryptAsync(password,user?.salt||'00000000000000000000000000000000',64);
   if(!user||!timingSafeEqual(actual,Buffer.from(user.hash,'hex')))fail(401,'Невірний нік або пароль.');
   session(res,user.id,sessionToken(req)?tokenHash(sessionToken(req)):'');return send(res,200,{user:cleaned(user)});
 }
 if(key==='POST /api/market/logout'){
   const token=sessionToken(req);if(token)update(d=>{d.sessions=d.sessions.filter(s=>s.hash!==tokenHash(token))});
   setCookie(res,'',true);return send(res,200,{user:null});
 }
 const user=requireUser(req);
 if(key==='POST /api/market/items'){
   if(db.items.length>=5000||db.items.filter(i=>i.ownerId===user.id).length>=50)fail(409,'Ліміт оголошень.');
   const item=listing(raw,user);update(d=>d.items.unshift(item));return send(res,201,{item:publicItem(item)});
 }
 if(key==='POST /api/market/bookings'){
   const item=db.items.find(i=>i.id===raw.itemId);if(!item)fail(404,'Річ не знайдено.');
   if(item.ownerId===user.id)fail(409,'Не можна бронювати власну річ.');
   const duration=dates(raw.start,raw.end);
   if(db.bookings.length>=10000||db.bookings.filter(b=>b.borrowerId===user.id&&!terminal.includes(b.status)).length>=20)fail(409,'Ліміт бронювань.');
   const booking={id:id(),itemId:item.id,ownerId:item.ownerId,borrowerId:user.id,start:raw.start,end:raw.end,duration,status:'pending',rent:item.price*duration,borrowerFee:Math.round(item.price*duration*.08),deposit:item.deposit,created:new Date().toISOString()};
   update(d=>{
     if(['give','swap'].includes(item.mode)&&d.bookings.some(b=>b.itemId===item.id&&!['rejected','cancelled'].includes(b.status)))fail(409,'Ця річ вже зарезервована або передана.');
     if(d.bookings.some(b=>b.itemId===item.id&&!terminal.includes(b.status)&&b.start<booking.end&&booking.start<b.end))fail(409,'Річ недоступна на обрані дати.');
     d.bookings.unshift(booking);
   });return send(res,201,{booking:bookingView(booking)});
 }
 if(key==='POST /api/market/booking-action'){
   const action=statusMap[raw.action];if(!action)fail(400,'Невідома дія.');
   let changed;
   update(d=>{const b=d.bookings.find(b=>b.id===raw.bookingId);if(!b||![b.ownerId,b.borrowerId].includes(user.id))fail(404,'Бронювання не знайдено.');
     if(b[action.role+'Id']!==user.id)fail(403,'Дія недоступна.');
     if(!action.from.includes(b.status))fail(409,'Дія недоступна на цьому етапі.');
     b.status=action.to;b.updated=new Date().toISOString();changed=b;
   });return send(res,200,{booking:bookingView(changed)});
 }
 fail(404,'Сторінку не знайдено.');
 }catch(e){if(!res.headersSent)send(res,e.status||500,{error:e.status?e.message:'Помилка сервера.'});else res.destroy()}
}
