/* Vizmy 2.0 — local demo ecosystem. No messages, payments or reservations leave this browser. */
(() => {
'use strict';
const names={services:'Екосистема',circle:'Vizmy Circle',kits:'Vizmy Kits',requests:'Vizmy Request',hub:'Vizmy Hub',pass:'Vizmy Pass',impact:'Vizmy Impact',coshare:'Vizmy CoShare',swap:'Vizmy Swap',pro:'Vizmy Pro',notifications:'Сповіщення'};
const features=[
 ['circle','◎','Спільноти поруч','Локальні кола сусідів, студентів та однодумців.'],
 ['kits','▧','Готові набори','Підбери речі для походу, ремонту або події.'],
 ['requests','↗','Запити на речі','Опиши, що потрібно. Знайди збіг у каталозі.'],
 ['hub','⌂','Пункти передачі','Обери демонстраційний пункт для передачі.'],
 ['pass','✧','План користування','Порівняй пакети та симулюй використання.'],
 ['impact','♧','Твій внесок','Дивись підсумки завершених локальних угод.'],
 ['coshare','◉','Спільна покупка','Плануй витрати, учасників і чергу користування.'],
 ['swap','⇄','Обмін','Порівняй пропозиції та збережи чернетку обміну.'],
 ['pro','▥','Панель власника','Керуй своїми речами та локальним календарем.'],
 ['notifications','◌','Події','Оновлення твоїх угод та інших локальних дій.']
];
const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()||('vc-'+Date.now()+'-'+Math.random().toString(36).slice(2));
const today=(n=0)=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fmt=d=>d?new Date(d.length===10?d+'T12:00:00':d).toLocaleDateString('uk-UA',{day:'numeric',month:'short'}):'—';
const time=t=>new Date(t).toLocaleString('uk-UA',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const own=i=>i?.mine||i?.own||i?.ownerId==='me';
const cityName=id=>window.VIZMY_SEED.cities.find(c=>c.id===id)?.label||id;
const catName=id=>window.VIZMY_SEED.categories.find(c=>c.id===id)?.label||id;
const button=(text,action,id='',primary=false)=>'<button type="button" class="btn '+(primary?'primary':'')+'" data-vc-act="'+E(action)+'" data-vc-id="'+E(id)+'">'+E(text)+'</button>';
const input=(label,name,type='text',extra='')=>'<label class="vc-field">'+E(label)+'<input type="'+E(type)+'" name="'+E(name)+'" '+extra+'></label>';
const options=(rows,selected)=>rows.map(([v,l])=>'<option value="'+E(v)+'" '+(v===selected?'selected':'')+'>'+E(l)+'</option>').join('');
const select=(label,name,rows,selected)=>'<label class="vc-field">'+E(label)+'<select name="'+E(name)+'">'+options(rows,selected)+'</select></label>';
const note=t=>'<p class="vc-note">'+E(t)+'</p>';
const stateLabels={pending:'Запит',accepted:'Погоджено',active:'Активна',returning:'Повернення',completed:'Завершена',cancelled:'Скасована',declined:'Відхилена',disputed:'Спір'};
function ensure(s){
 if(!s.community||typeof s.community!=='object')s.community={};
 const c=s.community;
 for(const k of ['groups','memberships','posts','requests','hubSelections','plans','swaps','events','read','blocked'])if(!Array.isArray(c[k]))c[k]=[];
 if(!c.pass||typeof c.pass!=='object')c.pass={plan:'free',usage:0};
 if(!c.kits||typeof c.kits!=='object')c.kits={};
 return c;
}
const groupsByCity={
 kyiv:[['near','Поділ · сусідське коло','Локальні побутові речі та інструменти.'],['dorm','Студентський гуртожиток','Обмін підручниками та побутовими речами.'],['uni','Університетська спільнота','Прилади, нотатки та матеріали для навчання.']],
 lviv:[['near','Франківський район','Речі для ремонту, спорту та дому.'],['dorm','Студентський гуртожиток','Взаємодопомога та спільне користування.'],['uni','Університетська спільнота','Проєктори, рюкзаки, книги та інструменти.']],
 odesa:[['near','Центр · сусідське коло','Локальна взаємодопомога та побут.'],['dorm','Студентський гуртожиток','Речі для навчання й подорожей.'],['uni','Університетська спільнота','Обмін навчальним обладнанням.']]
};
const kits=[
 ['weekend','Вихідні на природі','Намет, рюкзак і спортивна річ.','⛺',['outdoor','outdoor','sport']],
 ['repair','Маленький ремонт','Інструмент і річ для прибирання.','🛠',['tools','home']],
 ['movie','Кіно та зустріч','Проєктор, звук або фототехніка.','◉',['events','photo']],
 ['travel','Подорож без зайвих покупок','Валіза й туристичне спорядження.','✈',['travel','outdoor']]
];
const hubDistricts={kyiv:['Поділ','Оболонь','Солом’янка'],lviv:['Центр','Франківський','Сихів'],odesa:['Центр','Аркадія','Таїрова']};
const passes=[['free','Start',0,0,'Звичайний каталог та безкоштовне позичання.'],['plus','Pass Plus',129,3,'Три демосесії на місяць у тестовому сценарії.'],['family','Pass Family',249,8,'Вісім демосесій для спільного планування.']];
function render(view,ctx){
 const {state:s,app,root}=ctx,c=ensure(s),items=ctx.items||s.items||[],local=items.filter(i=>i.city===s.city&&!own(i)),owned=items.filter(own),city=cityName(s.city);
 function event(text,route=view){c.events.unshift({id:uid(),text,route,at:Date.now()});if(c.events.length>100)c.events.length=100}
 function commit(text,record=true){if(record&&text)event(text);app.save();if(text)app.notify(text);app.render()}
 function image(i){return /^(data:image\/(svg\+xml|png|jpe?g|webp)[;,]|\.\/|assets\/|images\/)/i.test(i?.image||'')?'<img src="'+E(i.image)+'" alt="'+E(i.title)+'" loading="lazy">':'<span aria-hidden="true">▧</span>'}
 function itemCard(i,opts=true){return '<article class="vc-item"><div class="vc-image">'+image(i)+'</div><div><strong>'+E(i.title)+'</strong><small>'+E(i.district)+' · '+(i.mode==='rent'?app.formatPrice(i.price)+' / доба':i.mode==='share'?'Безкоштовно':i.mode==='swap'?'Обмін':'Даром')+'</small><div class="vc-actions">'+button('Відкрити','open',i.id)+(opts?button(s.favorites.includes(i.id)?'Збережено ✓':'Зберегти','favorite',i.id):'')+'</div></div></article>'}
 function heading(desc){return '<div class="vc-heading"><div><span class="vc-eyebrow">VIZMY LOOP · '+E(city)+'</span><h1>'+E(names[view])+'</h1><p>'+E(desc)+'</p></div>'+(view!=='services'?button('Усі сервіси','nav','services'):'')+'</div>'}
 function grid(contents){return '<div class="vc-grid">'+contents.join('')+'</div>'}
 function panel(title,body,sub=''){return '<section class="vc-panel"><h2>'+E(title)+'</h2>'+(sub?'<p>'+E(sub)+'</p>':'')+body+'</section>'}
 function form(id,body,label){return '<form class="vc-form" data-vc-form="'+id+'">'+body+'<button type="submit" class="btn primary">'+E(label)+'</button></form>'}
 function getGroup(gid){return allGroups().find(x=>x.id===gid)}
 function allGroups(){return [...(groupsByCity[s.city]||[]).map(([id,title,desc])=>({id:s.city+'-'+id,title,desc,city:s.city})),...c.groups.filter(g=>g.city===s.city)]}
 function completed(){return (s.bookings||[]).filter(b=>b.status==='completed')}
 function notifs(){
  const booking=(s.bookings||[]).flatMap(b=>(b.history?.length?b.history:[{status:b.status,at:b.createdAt||0}]).map((h,i)=>({id:'book:'+b.id+':'+i+':'+h.status,text:(stateLabels[h.status]||h.status)+': '+(b.title||'Річ'),at:h.at||b.createdAt||0,route:'bookings'})));
  return [...c.events,...booking].sort((a,b)=>b.at-a.at)
 }
 // Preserve old local calendar entries by moving them to the canonical item.blockedDates schema.
 if(c.blocked.length){for(const b of c.blocked){const it=items.find(x=>String(x.id)===String(b.itemId));if(it&&own(it)&&b.start&&b.end){it.blockedDates??=[];if(!it.blockedDates.some(d=>d.start===b.start&&d.end===b.end))it.blockedDates.push({start:b.start,end:b.end})}}c.blocked=[];app.save()}
 const validLocal=local.filter(i=>!i.paused&&!i.unavailable&&!(s.bookings||[]).some(b=>String(b.itemId)===String(i.id)&&['swap','give'].includes(i.mode)&&['completed','pending','accepted','active','returning','disputed'].includes(b.status)));
 const activeStatuses=['pending','accepted','active','returning','disputed'];
 const conflict=(id,a,b)=> {const it=items.find(i=>String(i.id)===String(id));return !!it?.paused||!!it?.unavailable||(s.bookings||[]).some(x=>String(x.itemId)===String(id)&&activeStatuses.includes(x.status)&&a<x.end&&b>x.start)||(it?.blockedDates||[]).some(x=>a<x.end&&b>x.start)};
 function kitPeriods(k){const p=c.kits[k[0]]||{},a=p.start&&p.start>=today()?p.start:today(),b=p.end&&p.end>a?p.end:today(2);return [a,b]}
 function picked(k){const list=[],chosen=new Set(),[a,b]=kitPeriods(k);for(const cat of k[4]){const i=validLocal.find(it=>it.category===cat&&['rent','share'].includes(it.mode)&&!chosen.has(it.id)&&!conflict(it.id,a,b));if(i){list.push(i);chosen.add(i.id)}}return list}
 function renderKits(){
  return heading('Замість купівлі цілого комплекту — підбери на потрібні дати.')+grid(kits.map(k=>{const chosen=picked(k),prefs=c.kits[k[0]]||{},start=kitPeriods(k)[0],end=kitPeriods(k)[1],d=Math.max(1,Math.round((Date.parse(end)-Date.parse(start))/86400000)||1),base=chosen.reduce((sum,i)=>sum+(i.mode==='rent'?Number(i.price)*d:0),0),fee=base*.08,deposit=chosen.reduce((sum,i)=>sum+(Number(i.deposit)||0),0),blocked=chosen.filter(i=>conflict(i.id,start,end));
   return panel(k[1],'<div class="vc-kit-icon">'+k[3]+'</div>'+form('kit:'+k[0],'<div class="vc-two">'+input('Початок','start','date','required min="'+today()+'" value="'+E(start)+'"')+input('Повернути','end','date','required min="'+today(1)+'" value="'+E(end)+'"')+'</div>','Перерахувати')+'<div class="vc-summary"><strong>'+app.formatPrice(base+fee)+'</strong><span>'+d+' діб · включно з 8% комісії</span><small>Застава окремо: '+app.formatPrice(deposit)+'</small></div>'+note(chosen.length<k[4].length?'На ці дати доступно '+chosen.length+' із '+k[4].length+' потрібних позицій. Зміни період або обери наявні речі.':'Це орієнтовна сума. Окреме бронювання підтверджує строки й умови.')+'<div class="vc-items">'+(chosen.length?chosen.map(i=>itemCard(i,false)).join(''):note('У місті ще немає потрібних речей.'))+'</div>'+button('Зберегти весь набір','kit-save',k[0],true),k[2])}))
 }
 const matches=r=>{
  const words=r.title.toLowerCase().split(/\s+/).filter(w=>w.length>2);
  return validLocal.filter(i=>(!r.category||i.category===r.category)&&(!r.budget||!i.price||Number(i.price)<=r.budget)&&(!r.need||!conflict(i.id,r.need,(()=>{const d=new Date(r.need+'T12:00:00');d.setDate(d.getDate()+1);return d.toISOString().slice(0,10)})()))).sort((a,b)=>words.filter(w=>(b.title+' '+b.description).toLowerCase().includes(w)).length-words.filter(w=>(a.title+' '+a.description).toLowerCase().includes(w)).length).slice(0,3);
 };
 const views={
 services:()=>heading('Один профіль. І речі, і спільноти, і нові способи користування.')+'<div class="vc-service-hero"><div><span>ВІЗЬМИ. ВИКОРИСТАЙ. ПОВЕРНИ.</span><h2>Менше речей,<br>більше можливостей.</h2><p>Локальна економіка спільного користування.</p></div><div class="vc-orbit">V</div></div>'+grid(features.map(([id,symbol,title,desc])=>'<article class="vc-panel vc-service"><span class="vc-icon">'+symbol+'</span><div><small>'+E(names[id])+'</small><h2>'+E(title)+'</h2><p>'+E(desc)+'</p></div>'+button('Відкрити →','nav',id)+'</article>'))+note('Демо-екосистема: дані залишаються у цьому браузері.'),
 circle:()=>heading('Об’єднуйся за районом або інтересами. Спільноти та дописи локальні.')+grid(allGroups().map(g=>{const joined=c.memberships.includes(g.id),posts=c.posts.filter(p=>p.group===g.id);return panel(g.title,button(joined?'Вийти з кола':'Приєднатися','join',g.id,!joined)+ (joined?form('post:'+g.id,input('Твій допис','text','text','required maxlength="300"'),'Додати допис'):'')+'<div class="vc-posts">'+(posts.map(p=>'<div class="vc-post"><strong>'+E(p.author)+'</strong><small>'+time(p.at)+'</small><p>'+E(p.text)+'</p></div>').join('')||note('Поки дописів немає.'))+'</div>',g.desc)}))+panel('Створи своє коло',form('group',input('Назва спільноти','title','text','required maxlength="60"')+input('Короткий опис','desc','text','required maxlength="120"'),'Створити спільноту')),
 kits:renderKits,
 requests:()=>heading('Потрібна річ терміново? Створи запит і переглянь збіги в місті.')+panel('Новий запит',form('request',input('Що потрібно','title','text','required maxlength="100"')+select('Категорія','category',[['','Будь-яка'],...window.VIZMY_SEED.categories.map(x=>[x.id,x.label])])+ '<div class="vc-two">'+input('До якої дати','need','date','required min="'+today()+'" value="'+today()+'"')+input('Бюджет за добу, ₴ (0 — будь-який)','budget','number','min="0" max="100000" value="0"')+'</div><label class="vc-check"><input type="checkbox" name="urgent"> Терміновий запит</label>','Зберегти запит'))+ (c.requests.filter(x=>x.city===s.city).length?grid(c.requests.filter(x=>x.city===s.city).map(r=>panel(r.title,'<span class="vc-tag">'+E(r.fulfilled?'Виконано':r.urgent?'Терміновий':'Відкритий')+'</span>'+note('Потрібно до '+fmt(r.need)+(r.budget?' · бюджет '+app.formatPrice(r.budget):''))+(!r.fulfilled?'<h3>Можливі збіги</h3>'+ (matches(r).map(i=>itemCard(i,false)).join('')||note('Збігів поки немає.'))+button('Позначити виконаним','fulfilled',r.id,true):button('Відкрити знову','reopen',r.id))))):note('У цьому місті ще немає твоїх запитів.')),
 hub:()=>heading('Обери зручну точку передачі. Це вигадані точки, а не справжні адреси.')+grid((hubDistricts[s.city]||[]).map((d,i)=>panel('Hub '+(i+1)+' · '+d,'<div class="vc-hub"><span>⌂</span><span>Демонстраційний пункт</span></div>'+form('hub:'+i,input('Дата','date','date','min="'+today()+'" required value="'+today()+'"')+select('Час','time',[['10:00','10:00'],['12:00','12:00'],['15:00','15:00'],['18:00','18:00']]),'Зберегти вибір'),['Районна точка','Умовний пункт біля центру','Умовний пункт у мікрорайоні'][i])))+panel('Твої обрані точки',c.hubSelections.filter(h=>h.city===s.city).map(h=>'<div class="vc-line"><div><strong>'+E(h.title)+'</strong><small>'+fmt(h.date)+' · '+E(h.time)+' · демо</small></div>'+button('Прибрати','hub-remove',h.id)+'</div>').join('')||note('Ще немає збережених точок.'))+note('Вибір не створює справжнього бронювання або підтвердження від партнера.'),
 pass:()=>heading('Порівняй концептуальні плани. Немає оплат, підписок та автопродовження.')+grid(passes.map(p=>panel(p[1],'<div class="vc-summary"><strong>'+app.formatPrice(p[2])+'</strong><span>Демонстраційна ціна / міс.</span></div><p>'+E(p[4])+'</p>'+button(c.pass.plan===p[0]?'Обрано ✓':'Симулювати план','pass',p[0],c.pass.plan!==p[0]))))+panel('Демо-ліміт користування',(()=>{const p=passes.find(x=>x[0]===c.pass.plan)||passes[0];return '<div class="vc-summary"><strong>'+c.pass.usage+' / '+p[3]+'</strong><span>Використано демосесій</span></div><progress max="'+Math.max(1,p[3])+'" value="'+c.pass.usage+'"></progress><div class="vc-actions">'+button('Симулювати сесію','pass-use','',true)+button('Скинути лічильник','pass-reset')+'</div>'})()),
 impact:()=>{const b=completed(),days=b.reduce((n,x)=>n+(Number(x.duration)||0),0),unique=new Set(b.map(x=>x.itemId)),sum=b.reduce((n,x)=>n+(Number(x.quote?.base)||0),0),fee=b.reduce((n,x)=>n+(Number(x.quote?.fee)||0),0);return heading('Статистика за завершеними угодами у цьому браузері.')+grid([['Завершені угоди',b.length],['Різні речі',unique.size],['Діб за угодами',days],['Вартість оренд',app.formatPrice(sum)],['Платформні збори (демо)',app.formatPrice(fee)]].map(([l,v])=>'<div class="vc-panel vc-stat"><small>'+E(l)+'</small><strong>'+E(v)+'</strong></div>'))+panel('Що означають ці показники',note('Це точна арифметика локальних демонстраційних записів, а не підтверджені реальні угоди. Економію та екологічний ефект не оцінюємо без даних про альтернативну покупку.'))+button('Переглянути угоди','nav','bookings',true)},
 coshare:()=>heading('Розрахуй частку й графік черговості. План не є зобов’язанням.')+panel('Новий план',form('coshare',input('Річ для спільної покупки','title','text','required maxlength="100"')+'<div class="vc-two">'+input('Повна ціна, ₴','price','number','required min="1" max="1000000"')+input('Кількість учасників','count','number','required min="2" max="12" value="2"')+input('Початок черги','start','date','required min="'+today()+'" value="'+today()+'"')+input('Діб на учасника','days','number','required min="1" max="30" value="7"')+'</div><label class="vc-field">Назви учасників (через кому, необов’язково)<input name="participants" maxlength="240" placeholder="Я, сусід, …"></label>','Розрахувати і зберегти'))+grid(c.plans.filter(x=>x.city===s.city).map(p=>panel(p.title,'<div class="vc-summary"><strong>'+app.formatPrice(p.price/p.count)+'</strong><span>Орієнтовно з учасника · '+p.count+' учасників</span><small>Загальна сума '+app.formatPrice(p.price)+'</small></div><div class="vc-queue">'+p.participants.map((n,i)=>{const d=new Date(p.start+'T12:00:00');d.setDate(d.getDate()+i*p.days);const a=d.toLocaleDateString('uk-UA',{day:'numeric',month:'short'});d.setDate(d.getDate()+p.days-1);return '<div><strong>'+E(n)+'</strong><span>'+a+' — '+d.toLocaleDateString('uk-UA',{day:'numeric',month:'short'})+'</span></div>'}).join('')+'</div>'+button('Видалити план','plan-remove',p.id), 'Локальна чернетка, не запрошення.'))),
 swap:()=>heading('Порівняй локальні пропозиції обміну й підготуй чернетку.')+grid(validLocal.filter(i=>i.mode==='swap'&&!conflict(i.id,today(),today(1))).map(i=>panel(i.title,itemCard(i,false)+form('swap:'+i.id,select('Моя річ','own',[['','Написати власну пропозицію'],...owned.map(it=>[it.id,it.title])])+input('Пропозиція / умови','offer','text','placeholder="Наприклад, рюкзак на гітару" maxlength="180"'),'Зберегти чернетку'),i.description)))+panel('Мої чернетки',c.swaps.filter(x=>x.city===s.city).map(x=>'<div class="vc-line"><div><strong>'+E(x.targetTitle)+'</strong><small>'+E(x.offer)+'</small></div>'+button('Відкрити річ','open',x.itemId)+button('Прибрати','swap-remove',x.id)+'</div>').join('')||note('Чернеток ще немає.'))+note('Чернетку не надсилаємо власнику. Для демонстраційної угоди відкрий картку речі.'),
 pro:()=>{const income=completed().filter(b=>b.direction==='in').reduce((n,x)=>n+(Number(x.quote?.ownerIncome)||0),0);return heading('Керуй власними речами, датами недоступності та демонстраційним доходом.')+grid([['Мої речі',owned.length],['Завершені вхідні угоди',completed().filter(x=>x.direction==='in').length],['Дохід у демо',app.formatPrice(income)]].map(([l,v])=>'<div class="vc-panel vc-stat"><small>'+E(l)+'</small><strong>'+E(v)+'</strong></div>'))+ '<div class="vc-actions">'+button('Додати річ','nav','add',true)+button('Мої оголошення','nav','my-listings')+'</div>'+ (owned.length?grid(owned.map(i=>panel(i.title,itemCard(i,false)+button('Редагувати','edit',i.id)+form('block:'+i.id,'<div class="vc-two">'+input('Недоступна з','start','date','required min="'+today()+'" value="'+today()+'"')+input('До (не включно)','end','date','required min="'+today(1)+'" value="'+today(1)+'"')+'</div>','Блокувати дати')+(i.blockedDates||[]).map((b,j)=>'<div class="vc-line"><span>'+fmt(b.start)+' — '+fmt(b.end)+'</span>'+button('Зняти','unblock',i.id+'|'+j)+'</div>').join('')+'<h3>Календар на 14 днів</h3><div class="vc-calendar">'+Array.from({length:14},(_,j)=>{const d=today(j),end=today(j+1),busy=conflict(i.id,d,end);return '<div class="'+(busy?'busy':'')+'" title="'+(busy?'Недоступно':'Вільно')+'">'+E(fmt(d))+'<small>'+(busy?'×':'✓')+'</small></div>'}).join('')+'</div>'))):note('Додай свою першу річ, щоб побачити календар.'))},
 notifications:()=>{const n=notifs(),unread=n.filter(x=>!c.read.includes(x.id)).length;return heading('Події, що дійсно виникли у твоєму локальному демо.')+panel('Непрочитані: '+unread,button('Позначити всі прочитаними','read-all')+(n.length?n.map(x=>'<div class="vc-line '+(!c.read.includes(x.id)?'unread':'')+'"><div><strong>'+E(x.text)+'</strong><small>'+E(time(x.at))+'</small></div><div class="vc-actions">'+button(c.read.includes(x.id)?'Непрочитано':'Прочитано','read',x.id)+button('Відкрити','nav',x.route)+'</div></div>').join(''):note('Подій ще немає.')))+note('Лише журнал у браузері. Push-сповіщення не підключені.')}
 };
 if(!views[view])return false;
 root.innerHTML='<div class="vc">'+views[view]()+'</div>';
 root.querySelectorAll('[data-vc-act]').forEach(el=>el.addEventListener('click',()=>{
 const action=el.dataset.vcAct,id=el.dataset.vcId;
 const i=items.find(x=>x.id===id);
 switch(action){
 case 'nav':app.navigate(id);return;
 case 'open':if(i)app.openItem(id);return;
 case 'edit':if(i)app.navigate('edit',id);return;
 case 'favorite':if(!i)return;if(s.favorites.includes(id))s.favorites=s.favorites.filter(v=>v!==id);else s.favorites.push(id);commit('Обране оновлено');return;
 case 'join':if(!getGroup(id))return;if(c.memberships.includes(id)){c.memberships=c.memberships.filter(x=>x!==id);commit('Вихід зі спільноти');}else{c.memberships.push(id);commit('Приєднався до кола');}return;
 case 'kit-save':{const k=kits.find(x=>x[0]===id);if(!k)return;for(const item of picked(k))if(!s.favorites.includes(item.id))s.favorites.push(item.id);commit('Набір у вибраному');return}
 case 'fulfilled':case 'reopen':{const r=c.requests.find(x=>x.id===id);if(r){r.fulfilled=action==='fulfilled';commit(r.fulfilled?'Запит виконано':'Запит відкрито');}return}
 case 'hub-remove':c.hubSelections=c.hubSelections.filter(x=>x.id!==id);commit('Вибір пункту прибрано');return;
 case 'pass':if(!passes.some(x=>x[0]===id))return;if(c.pass.plan===id){app.notify('Цей план вже обрано');return}c.pass={plan:id,usage:0};commit('Демоплан обрано');return;
 case 'pass-use':{const p=passes.find(x=>x[0]===c.pass.plan)||passes[0];if(c.pass.usage>=p[3]){app.notify('У цьому плані немає доступних демосесій');return}c.pass.usage++;commit('Демосесію враховано');return}
 case 'pass-reset':c.pass.usage=0;commit('Лічильник скинуто');return;
 case 'plan-remove':c.plans=c.plans.filter(x=>x.id!==id);commit('Чернетку спільної покупки видалено');return;
 case 'swap-remove':c.swaps=c.swaps.filter(x=>x.id!==id);commit('Чернетку обміну прибрано');return;
 case 'unblock':{const [itemId,index]=id.split('|'),it=owned.find(x=>x.id===itemId),idx=Number(index);if(!it||!Number.isInteger(idx)||idx<0||idx>=(it.blockedDates||[]).length)return;it.blockedDates.splice(idx,1);commit('Дати розблоковано');return;}
 case 'read':if(c.read.includes(id))c.read=c.read.filter(x=>x!==id);else c.read.push(id);commit('',false);return;
 case 'read-all':c.read=[...new Set([...c.read,...notifs().map(x=>x.id)])];commit('',false);return;
 }
 }));
 root.querySelectorAll('form[data-vc-form]').forEach(f=>f.addEventListener('submit',e=>{
  e.preventDefault();const [kind,id]=f.dataset.vcForm.split(':');const get=k=>String(f.elements[k]?.value||'').trim();const num=k=>Number(get(k));const start=get('start'),end=get('end');
  if(['kit','block'].includes(kind)&&(!start||start<today()||!end||end<=start)){app.notify('Повернення має бути пізніше початку');return}
  switch(kind){
   case 'group':if(!get('title')||!get('desc'))return;{const g={id:uid(),title:get('title'),desc:get('desc'),city:s.city};c.groups.push(g);c.memberships.push(g.id);commit('Спільноту створено');}break;
   case 'post':if(getGroup(id)&&c.memberships.includes(id)&&get('text')){c.posts.unshift({id:uid(),group:id,author:s.profile?.name||'Ви',text:get('text'),at:Date.now()});commit('Локальний допис додано')}break;
   case 'kit':c.kits[id]={start,end};commit('Розрахунок оновлено',false);break;
   case 'request':if(!get('title')||get('need')<today()||num('budget')<0)return;c.requests.unshift({id:uid(),title:get('title'),city:s.city,category:get('category'),urgent:!!f.elements.urgent.checked,need:get('need'),budget:num('budget'),fulfilled:false});commit('Запит створено');break;
   case 'hub':{const d=hubDistricts[s.city]?.[Number(id)];if(!d||get('date')<today())return;c.hubSelections.unshift({id:uid(),city:s.city,title:'Hub '+(Number(id)+1)+' · '+d,date:get('date'),time:get('time')});commit('Вибір точки збережено (демо)');}break;
   case 'coshare':{const count=num('count'),price=num('price'),days=num('days');if(!get('title')||!Number.isInteger(count)||count<2||count>12||!price||price<1||!Number.isInteger(days)||days<1||days>30||start<today())return;const p=get('participants').split(',').map(x=>x.trim()).filter(Boolean);c.plans.unshift({id:uid(),city:s.city,title:get('title'),price,count,start,days,participants:Array.from({length:count},(_,i)=>p[i]|| (i===0?'Я':'Учасник '+(i+1)))});commit('Спільний план збережено')}break;
   case 'swap':{const item=validLocal.find(x=>x.id===id&&x.mode==='swap'&&!conflict(x.id,today(),today(1))),ownedItem=owned.find(x=>x.id===get('own')),offer=[ownedItem?.title,get('offer')].filter(Boolean).join(' · ');if(!item||!offer){app.notify('Додай власну річ або умови обміну');return}c.swaps.unshift({id:uid(),city:s.city,itemId:id,targetTitle:item.title,offer});commit('Чернетку обміну збережено')}break;
   case 'block':if(!owned.some(i=>i.id===id))return;if(conflict(id,start,end)){app.notify('На цей період вже є угода або блокування');return}{const it=owned.find(i=>i.id===id);it.blockedDates??=[];it.blockedDates.push({start,end});commit('Дати заблоковано у локальному календарі')}break;
  }
 }));
 return true;
}
window.VizmyCommunity={render,names,features};
})();
