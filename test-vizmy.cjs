// Run: node test-vizmy.cjs. DOM mocks are deliberately not a browser.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const elems={},stored={};const simple=()=>({innerHTML:'',textContent:'',classList:{add(){},remove(){},toggle(){}},querySelector(){return null},querySelectorAll(){return []}});
const window={addEventListener(){},scrollTo(){}},document={getElementById:id=>elems[id]??(elems[id]=simple()),addEventListener(){}};
const location={hash:''},history={pushState(_,x,h){location.hash=h}},localStorage={getItem:k=>stored[k],setItem:(k,v)=>stored[k]=v};
const ctx={window,document,location,history,localStorage,navigator:{},console,Intl,Date,btoa,setTimeout:()=>0,clearTimeout(){}};
for(const file of ['data.js','flows.js','assist.js','app.js'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,file),'utf8'),ctx);
let V=window.Vizmy,R=elems.main,A=window.VizmyAssist,F=window.VizmyFlows,seed=window.VIZMY_SEED,s=V.getState();
assert.equal(seed.items.length,36);assert(R.innerHTML.includes('Більше можливостей'));V.navigate('catalog');assert(R.innerHTML.includes('Знайдено: 12'));s.city='lviv';V.render();assert(R.innerHTML.includes('Намет для Карпат'));assert(!R.innerHTML.includes('Шурупокрут Bosch GSR 18V'));s.search='намет';V.render();assert(R.innerHTML.includes('Знайдено: 1'));s.search='';s.filters.mode='share';V.render();assert(R.innerHTML.includes('Безкоштовно'));s.favorites=['viz-013'];V.navigate('favorites');assert(R.innerHTML.includes('Намет для Карпат'));s.search='"><img src=x onerror=alert(1)>';V.navigate('catalog');assert(R.innerHTML.includes('&lt;img'));assert(!R.innerHTML.includes('<img src=x onerror'));V.save();assert.equal(JSON.parse(stored['vizmy.demo.v1']).city,'lviv');
let rent=F.quote({mode:'rent',price:100,deposit:250},3);assert.equal(rent.base,300);assert.equal(rent.fee,24);assert.equal(rent.total,574);assert.equal(rent.ownerIncome,270);assert.equal(F.quote({mode:'share',price:100,deposit:250},3).total,250);assert.equal(F.quote({mode:'give',price:100,deposit:250},3).total,0);let b=[{itemId:'A',status:'active',start:'2026-12-23',end:'2026-12-25'}];assert(F.conflict(b,'A','2026-12-24','2026-12-26'));assert(!F.conflict(b,'A','2026-12-25','2026-12-26'));assert(!F.conflict(b,'B','2026-12-24','2026-12-26'));assert(F.conflict([{itemId:'A',status:'completed',mode:'give'}],'A','2026-12-25','2026-12-26'));
const ask=q=>A.answer(q,seed.items,{city:'kyiv',bookings:[]});assert.equal(ask('Намет у Львові на вихідні до 500 грн').ids[0],'viz-013');assert.equal(ask('Намет у Львові на 2 дні до 200 грн').type,'text');assert(ask('Безкоштовні речі в Одесі').ids.every(id=>seed.items.find(i=>i.id===id).mode==='share'));assert.equal(ask('Створи оголошення: велосипед на оренду').draft.category,'sport');assert.equal(ask('Як працює застава?').type,'text');
console.log('PASS: data, shell render, filters, search, favorites, storage, escaping, totals, overlap, permanent transfer, Ukrainian assistant.');
// Vizmy 2.0: verify new seed photos and migration without losing original bookings or owned listings.
for(const item of seed.items){assert(item.image.startsWith('data:image/webp;base64,'));assert.equal(item.imageIllustrative,true);assert.equal(item.seedAssetVersion,2);}
const owned={...seed.items[1],id:'own-example',ownerId:'me',mine:true,image:'data:image/jpeg;base64,OWNPHOTO',seedAssetVersion:1,imageIllustrative:false};
const legacyItems=seed.items.map(i=>({...i,image:'data:image/svg+xml,OLDIMAGE',seedAssetVersion:1,imageIllustrative:false}));
legacyItems.push(owned);
const saved={items:legacyItems,favorites:['viz-001','own-example'],bookings:[{id:'previous',itemId:'viz-001',status:'pending',start:'2026-12-23',end:'2026-12-24'}],messages:[{itemId:'viz-001',text:'old chat'}],profile:{name:'QA',city:'lviv'},city:'lviv',search:'',theme:'dark'};
const oldStore={'vizmy.demo.v1':JSON.stringify(saved)},oldElems={},w2={addEventListener(){},scrollTo(){}},doc2={documentElement:{dataset:{}},getElementById:id=>oldElems[id]??(oldElems[id]=simple()),addEventListener(){}};
const ctx2={...ctx,window:w2,document:doc2,location:{hash:''},history:{pushState(){}},localStorage:{getItem:k=>oldStore[k],setItem:(k,v)=>oldStore[k]=v}};
for(const file of ['data.js','flows.js','assist.js','community.js','market.js','map.js','app.js'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,file),'utf8'),ctx2);
const state2=w2.Vizmy.getState();assert.equal(state2.items.length,37);assert.equal(state2.items[0].image,seed.items[0].image);assert.equal(state2.items.at(-1).image,owned.image);assert.equal(state2.items.at(-1).imageIllustrative,false);assert.equal(JSON.stringify(state2.bookings),JSON.stringify(saved.bookings));assert.equal(JSON.stringify(state2.messages),JSON.stringify(saved.messages));assert.equal(JSON.stringify(state2.favorites),JSON.stringify(saved.favorites));assert.equal(state2.profile.name,'QA');assert.equal(state2.theme,'dark');assert.equal(doc2.documentElement.dataset.theme,'dark');
assert(w2.VizmyCommunity&&w2.VizmyMarket&&w2.VizmyMap);
const M=w2.VizmyMap;assert.equal(M.distance([50,30],[50,30]),0);assert(M.distance([50,30],[51,30])>110&&M.distance([50,30],[51,30])<112);const mapped=M.project([49.84,24.03],12),restored=M.inverse(...mapped,12);assert(Math.abs(restored[0]-49.84)<1e-8);assert(Math.abs(restored[1]-24.03)<1e-8);
console.log('PASS: 2.0 illustrative WebP catalog, v1 to v2 migration, user photo preserved, booking/profile/chat/favorites untouched, dark theme, complete JS module load order, map math.');
// Vizmy 3.0 shell: active bottom tabs retain key routes; all expanded modules render with DOM stubs.
assert.equal(state2.items[0].image,seed.items[0].image);
assert(oldElems.main.innerHTML.includes('Знайди потрібне поруч.'));
const shellMarkup=oldElems.shell.innerHTML;const mobile=shellMarkup.match(/<nav class="mobile-nav"[^>]*>(.*?)<\/nav>/s)?.[1]||'';
for(const route of ['home','catalog','add','bookings','profile'])assert(mobile.includes('data-view="'+route+'"'),'missing mobile route: '+route);
assert(shellMarkup.includes('data-theme-toggle'));
const elements3={};
function richNode(){
 const inner={innerHTML:'',textContent:'',isConnected:true,scrollHeight:0,scrollTop:0,classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},append(){},querySelectorAll(){return []},_children:{},querySelector(k){return this._children[k]??(this._children[k]=richNode())}};
 inner.elements=new Proxy({}, {get:(target,key)=>target[key]??(target[key]={value:key==='start'?'2027-01-01':key==='end'?'2027-01-02':key==='mode'?'rent':key==='price'||key==='deposit'?'100':'',files:[]})});
 return inner;
}
const w3={addEventListener(){},scrollTo(){}},doc3={documentElement:{dataset:{}},getElementById:id=>elements3[id]??(elements3[id]=richNode()),addEventListener(){},createElement:()=>richNode()};
const ctx3={...ctx,window:w3,document:doc3,location:{hash:'',href:'https://example.github.io/Vizmy/',hostname:'example.github.io',protocol:'https:',pathname:'/Vizmy/'},history:{pushState(){}},localStorage:{getItem:()=>null,setItem(){}},fetch:async()=>{throw Error('Static Pages mock')},URL};
for(const file of ['data.js','flows.js','assist.js','community.js','market.js','map.js','app.js'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,file),'utf8'),ctx3);
const shell3=w3.Vizmy,main3=elements3.main;
let routes=['home','catalog','map','favorites','item','bookings','add','profile','messages','my-listings','edit','assist','services','hub','circle','kits','requests','pass','impact','coshare','swap','pro','notifications','account','market'];
for(const route of routes){
 shell3.navigate(route,route==='item'||route==='edit'?'viz-001':undefined);
 assert(!main3.innerHTML.includes('Не вдалося відкрити сторінку'),'render exception: '+route);
 assert(!main3.innerHTML.includes('Сторінку не знайдено'),'missing route: '+route);
}
setImmediate(()=>{assert(main3.querySelector('.vm-content').innerHTML.includes('Сервер недоступний'));console.log('PASS: all 25 route render dispatches and server-unavailable fallback, mobile navigation, theme control, 3.0 landing page.');});
