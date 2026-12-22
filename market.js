(function(){
'use strict';
const statusNames={pending:'Очікує підтвердження',accepted:'Підтверджено',active:'Передано',returned:'Завершено',rejected:'Відхилено',cancelled:'Скасовано'};
const actionNames={accept:'Підтвердити',reject:'Відхилити',handover:'Передати річ',return:'Підтвердити повернення',cancel:'Скасувати'};
const modeNames={rent:'Оренда',share:'Позичити безкоштовно',swap:'Обмін',give:'Віддати'};
const cityNames={kyiv:'Київ',lviv:'Львів',odesa:'Одеса'};
const apiBase=()=>new URL('./api/market/',location.href);
async function api(path,data){
 const response=await fetch(new URL(path,apiBase()),{credentials:'same-origin',cache:'no-store',...(data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json','X-Vizmy-Request':'1'},body:JSON.stringify(data)})});
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Сервер не підключено.');
 const obj=await response.json();if(!response.ok)throw Error(obj.error||'Не вдалося виконати запит.');return obj;
}
let current=null;const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(view,ctx){
 if(!['market','account'].includes(view))return false;
 const {root,app}=ctx;const token={};current=token;const alive=()=>current===token&&root.isConnected;
 root.innerHTML='<section class="vm-shell"><div class="vm-intro"><span class="vm-chip">VIZMY · СЕРВЕРНИЙ РЕЖИМ</span><h1>'+ (view==='account'?'Обліковий запис':'Спільний каталог') +'</h1><p>Окремий режим для реального обміну даними між тестовими користувачами. Без реальних платежів, верифікації чи страхування.</p><div class="vm-nav"><button class="btn primary" data-view="market">Каталог сервера</button><button class="btn" data-view="account">Мій акаунт</button><button class="btn" data-view="catalog">Локальне демо</button></div></div><div class="vm-content" aria-live="polite"><p>Перевіряємо підключення…</p></div></section>';
 const area=root.querySelector('.vm-content');
 const err=(container,msg)=>{const el=container.querySelector('.vm-error');if(el)el.textContent=msg};
 const opts=(obj,selected)=>Object.entries(obj).map(([k,v])=>'<option value="'+esc(k)+'" '+(k===selected?'selected':'')+'>'+esc(v)+'</option>').join('');
 const cats=Object.fromEntries((window.VIZMY_SEED?.categories||[]).map(c=>[c.id,c.label]));
 const today=new Date().toISOString().slice(0,10);
 const tomorrow=new Date(Date.now()+86400000).toISOString().slice(0,10);
 async function run(){
 let config;try{config=await api('status');if(!config.available)throw Error()}catch{if(alive())area.innerHTML='<div class="vm-card"><h2>Сервер недоступний</h2><p>На GitHub Pages працює локальний деморежим. Щоб облікові записи, оголошення і бронювання синхронізувалися між браузерами, запустіть сервер Node.js за інструкцією README-backend.md у репозиторії.</p><button class="btn primary" data-view="catalog">Перейти до демо-каталогу</button></div>';return}
 if(!alive())return;
 const user=config.user;
 if(view==='account'&&!user){
 area.innerHTML='<div class="vm-grid"><form id="vm-login" class="vm-card"><h2>Увійти</h2><label>Нік<input name="handle" required autocomplete="username" minlength="3" maxlength="24" pattern="[a-zA-Z0-9_]{3,24}"></label><label>Пароль<input name="password" type="password" required minlength="10" maxlength="128" autocomplete="current-password"></label><button class="btn primary">Увійти</button><p class="vm-error" role="alert"></p></form><form id="vm-register" class="vm-card"><h2>Створити тестовий акаунт</h2><p>Не потрібні email, телефон чи справжнє ім’я. Вигадайте нік і унікальний пароль від 10 символів.</p><label>Нік<input name="handle" required autocomplete="username" minlength="3" maxlength="24" pattern="[a-zA-Z0-9_]{3,24}"></label><label>Пароль<input name="password" type="password" required minlength="10" maxlength="128" autocomplete="new-password"></label><button class="btn primary">Зареєструватися</button><p class="vm-error" role="alert"></p></form></div>';
 for(const kind of ['login','register'])area.querySelector('#vm-'+kind).addEventListener('submit',async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true;try{await api(kind,Object.fromEntries(new FormData(f)));if(alive())run()}catch(ex){err(f,ex.message);b.disabled=false}});
 return;
 }
 if(view==='account'){
 area.innerHTML='<div class="vm-card"><span class="vm-chip">Локальний сервер</span><h2>@'+esc(user.handle)+'</h2><p>Ваші оголошення та угоди зберігаються на цьому сервері.</p><button class="btn" id="vm-logout">Вийти</button><p class="vm-error" role="alert"></p></div><div id="vm-bookings"></div>';
 area.querySelector('#vm-logout').onclick=async()=>{try{await api('logout',{});if(alive())run()}catch(ex){err(area,ex.message)}};
 await bookings(user);return;
 }
 let list;try{list=await api('items')}catch(ex){if(alive())area.textContent=ex.message;return}if(!alive())return;
 area.innerHTML=(user?'<details class="vm-card vm-add"><summary>+ Створити оголошення як @'+esc(user.handle)+'</summary><form id="vm-new"><div class="vm-grid"><label>Назва<input name="title" required minlength="3" maxlength="100"></label><label>Місто<select name="city">'+opts(cityNames,ctx.state.city)+'</select></label><label>Категорія<select name="category">'+opts(cats)+'</select></label><label>Формат<select name="mode">'+opts(modeNames)+'</select></label><label>Район<input name="district" maxlength="80" placeholder="Не вказуйте точну адресу"></label><label>Ціна на добу, ₴<input type="number" name="price" min="0" max="100000" value="100"></label><label>Застава, ₴<input type="number" name="deposit" min="0" max="1000000" value="0"></label></div><label>Опис<textarea name="description" required minlength="5" maxlength="1000" placeholder="Стан, комплектація, умови"></textarea></label><button class="btn primary">Опублікувати на сервері</button><p class="vm-error" role="alert"></p></form></details>':'<div class="vm-card"><p>Для публікації та запитів увійдіть або створіть тестовий акаунт.</p><button class="btn primary" data-view="account">Увійти</button></div>')+'<div class="vm-bar"><h2>Оголошення ('+list.items.length+')</h2><label>Місто<select id="vm-city"><option value="">Усі</option>'+opts(cityNames)+'</select></label></div><div id="vm-list" class="vm-grid"></div>'+(user?'<div id="vm-bookings"></div>':'');
 const form=area.querySelector('#vm-new');
 if(form)form.onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true;try{const data=Object.fromEntries(new FormData(f));data.price=Number(data.price);data.deposit=Number(data.deposit);await api('items',data);app.notify('Оголошення опубліковано');if(alive())run()}catch(ex){err(f,ex.message);b.disabled=false}};
 const grid=area.querySelector('#vm-list'),city=area.querySelector('#vm-city');
 function draw(){const rows=list.items.filter(i=>!city.value||i.city===city.value);grid.innerHTML=rows.length?rows.map(i=>'<article class="vm-card"><div class="vm-item-header"><span class="vm-chip">'+esc(modeNames[i.mode])+'</span><span>'+esc(cityNames[i.city])+'</span></div><h3>'+esc(i.title)+'</h3><p>'+esc(i.description)+'</p><p>'+esc(i.district)+' · @'+esc(i.owner)+'</p><strong>'+esc(i.price?i.price+' ₴ / доба':'0 ₴')+'</strong><p>Застава: '+esc(i.deposit)+' ₴ (умовно)</p>'+(user&&user.id!==i.ownerId?'<form class="vm-book" data-id="'+esc(i.id)+'"><div class="vm-grid"><label>З<input type="date" name="start" min="'+today+'" value="'+today+'" required></label><label>До (дата повернення)<input type="date" name="end" min="'+tomorrow+'" value="'+tomorrow+'" required></label></div><button class="btn primary">Надіслати запит</button><p class="vm-error" role="alert"></p></form>':'')+'</article>').join(''):'<p>Поки немає оголошень у цьому місті.</p>';
 grid.querySelectorAll('.vm-book').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button');b.disabled=true;try{await api('bookings',{itemId:f.dataset.id,...Object.fromEntries(new FormData(f))});app.notify('Запит надіслано власнику');if(alive())await bookings(user)}catch(ex){err(f,ex.message)}finally{b.disabled=false}})}
 city.onchange=draw;draw();
 if(user)await bookings(user);
 }
 async function bookings(user){const box=area.querySelector('#vm-bookings');if(!box)return;let data;try{data=await api('bookings')}catch(e){if(alive())box.textContent=e.message;return}if(!alive()||!box.isConnected)return;
 box.innerHTML='<div class="vm-bar"><h2>Бронювання</h2><button class="btn" id="vm-refresh">Оновити</button></div><div class="vm-grid">'+(data.bookings.length?data.bookings.map(b=>{
 const own=b.ownerId===user.id;const acts=own?({pending:['accept','reject'],accepted:['handover'],active:['return']}[b.status]||[]):(['pending','accepted'].includes(b.status)?['cancel']:[]);
 return '<article class="vm-card"><span class="vm-chip">'+esc(statusNames[b.status]||b.status)+'</span><h3>'+esc(b.itemTitle)+'</h3><p>'+esc(b.start)+' – '+esc(b.end)+' · '+esc(b.duration)+' діб</p><p>'+(own?'Позичальник: @'+esc(b.borrower):'Власник: @'+esc(b.owner))+'</p><p>Умовна сума '+esc(b.rent+b.borrowerFee+b.deposit)+' ₴ (застава '+esc(b.deposit)+' ₴). Гроші не списуються.</p><div class="vm-actions">'+acts.map(a=>'<button class="btn" data-action="'+a+'" data-id="'+esc(b.id)+'">'+esc(actionNames[a])+'</button>').join('')+'</div><p class="vm-error" role="alert"></p></article>'
 }).join(''):'<p>Бронювань поки немає.</p>')+'</div>';
 box.querySelector('#vm-refresh').onclick=()=>bookings(user);
 box.querySelectorAll('[data-action]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('booking-action',{bookingId:b.dataset.id,action:b.dataset.action});app.notify('Статус оновлено');if(alive())await bookings(user)}catch(ex){err(b.closest('article'),ex.message);b.disabled=false}});
 }
 run();
 return true;
}
window.VizmyMarket={render};
})();
