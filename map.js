/* Vizmy 2.0 opt-in raster maps. Only current viewport tiles; geolocation is local. */
(()=>{
'use strict';
const centers={kyiv:[50.4501,30.5234],lviv:[49.8397,24.0297],odesa:[46.4825,30.7233]};
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),rad=x=>x*Math.PI/180;
const point=(i)=>i?.lat!=null&&i?.lng!=null&&Number.isFinite(+i.lat)&&Number.isFinite(+i.lng)&&Math.abs(+i.lat)<=85&&Math.abs(+i.lng)<=180?[+i.lat,+i.lng]:null;
let localPosition=null,enabled=false,lastCity=null,mapCenter=null,mapZoom=12;
function distance(a,b){const t1=rad(a[0]),t2=rad(b[0]),dp=t2-t1,dl=rad(b[1]-a[1]);const a1=Math.sin(dp/2)**2+Math.cos(t1)*Math.cos(t2)*Math.sin(dl/2)**2;return 6371*2*Math.asin(Math.sqrt(clamp(a1,0,1)))}
function center(city){return centers[city]||centers.kyiv}
function distanceFor(i,city){const p=point(i);return p?distance(localPosition||center(city),p):null}
function place(i){const p=point(i);return p?p.map(n=>Number(n.toFixed(3))).join(','):null}
function directions(i){const dest=place(i);return dest?'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(dest):null}
function locate(cb){if(!navigator.geolocation){cb(false,'На цьому пристрої геолокація недоступна.');return}navigator.geolocation.getCurrentPosition(p=>{localPosition=[p.coords.latitude,p.coords.longitude];cb(true,'Місцезнаходження використовується тільки на цьому пристрої.')},()=>cb(false,'Не вдалося визначити місцезнаходження. Використано центр міста.'),{enableHighAccuracy:false,timeout:12000,maximumAge:300000})}
function forget(){localPosition=null}
function project(p,z){const n=256*2**z,s=Math.sin(rad(clamp(p[0],-85,85)));return [(p[1]+180)/360*n,(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n]}
function inverse(x,y,z){const n=256*2**z;return [Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI,x/n*360-180]}
function mount(board,items,city,chosen,app){
 if(!enabled||!board||!(board.clientWidth>0))return;
 if(lastCity!==city){mapCenter=center(city).slice();mapZoom=12;lastCity=city}
 const fallback=board.innerHTML;
 const layer=document.createElement('div');layer.className='osm-map';layer.setAttribute('aria-label','Інтерактивна карта OpenStreetMap');layer.tabIndex=0;
 const controls=document.createElement('div');controls.className='osm-controls';controls.innerHTML='<button type="button" aria-label="Збільшити">+</button><button type="button" aria-label="Зменшити">−</button><button type="button" aria-label="До центру міста">⌖</button>';
 const attribution=document.createElement('div');attribution.className='osm-attribution';attribution.innerHTML='© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">Повідомити про помилку</a>';
 const status=document.createElement('div');status.className='osm-status';status.textContent='Завантаження карти…';
 const markerLayer=document.createElement('div');markerLayer.className='osm-markers';
 const tileLayer=document.createElement('div');tileLayer.className='osm-tiles';
 layer.append(tileLayer,markerLayer,controls,attribution,status);
 board.innerHTML='';board.append(layer);
 let generation=0,drag=null;
 function draw(){
 if(!board.isConnected||!layer.isConnected)return;
 const w=board.clientWidth,h=board.clientHeight,z=mapZoom,n=2**z;
 const [cx,cy]=project(mapCenter,z),px=cx-w/2,py=cy-h/2;
 const x0=Math.floor(px/256),x1=Math.floor((px+w-1)/256),y0=Math.floor(py/256),y1=Math.floor((py+h-1)/256);
 const g=++generation;tileLayer.innerHTML='';markerLayer.innerHTML='';status.textContent='Завантаження карти…';status.hidden=false;
 let total=0,loaded=0,failed=0;
 function settle(ok){if(g!==generation||!layer.isConnected)return;if(ok)loaded++;else failed++;if(loaded){status.hidden=true}if(loaded+failed===total&&!loaded){board.innerHTML=fallback;const note=board.querySelector('.map-note');if(note)note.textContent='OpenStreetMap недоступний — схематична демомапа.';}}
 for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){if(y<0||y>=n)continue;total++;const im=document.createElement('img');im.alt='';im.draggable=false;im.style.left=(x*256-px)+'px';im.style.top=(y*256-py)+'px';im.referrerPolicy='strict-origin-when-cross-origin';im.onload=()=>settle(true);im.onerror=()=>settle(false);im.src='https://tile.openstreetmap.org/'+z+'/'+((x%n+n)%n)+'/'+y+'.png';tileLayer.append(im)}
 items.forEach(i=>{const p=point(i);if(!p)return;const a=project(p,z),x=a[0]-px,y=a[1]-py;if(x<0||x>w||y<0||y>h)return;const b=document.createElement('button');b.type='button';b.className='map-pin '+(String(i.id)===String(chosen)?'active':'');b.style.left=x+'px';b.style.top=y+'px';b.textContent=i.mode==='rent'?app.formatPrice(i.price):i.mode==='give'?'Даром':i.mode==='swap'?'Обмін':'0 ₴';b.setAttribute('aria-label',i.title);b.dataset.pin=i.id;markerLayer.append(b)});
 }
 function pan(dx,dy){const [x,y]=project(mapCenter,mapZoom);mapCenter=inverse(x-dx,y-dy,mapZoom);mapCenter[0]=clamp(mapCenter[0],-85,85);mapCenter[1]=clamp(mapCenter[1],-180,180);draw()}
 const buttons=controls.querySelectorAll('button');buttons[0].onclick=()=>{mapZoom=Math.min(15,mapZoom+1);draw()};buttons[1].onclick=()=>{mapZoom=Math.max(10,mapZoom-1);draw()};buttons[2].onclick=()=>{mapZoom=12;mapCenter=center(city).slice();draw()};
 layer.addEventListener('pointerdown',e=>{if(e.target.closest('button,a'))return;drag=[e.clientX,e.clientY,e.pointerId];layer.setPointerCapture(e.pointerId);layer.classList.add('dragging')});
 layer.addEventListener('pointermove',e=>{if(!drag||drag[2]!==e.pointerId)return;const t='translate('+(e.clientX-drag[0])+'px,'+(e.clientY-drag[1])+'px)';tileLayer.style.transform=t;markerLayer.style.transform=t});
 const end=e=>{if(!drag||drag[2]!==e.pointerId)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=null;tileLayer.style.transform='';markerLayer.style.transform='';layer.classList.remove('dragging');if(e.type==='pointerup')pan(dx,dy)};
 layer.addEventListener('pointerup',end);layer.addEventListener('pointercancel',end);
 layer.addEventListener('keydown',e=>{const dir={ArrowLeft:[100,0],ArrowRight:[-100,0],ArrowUp:[0,100],ArrowDown:[0,-100]}[e.key];if(dir){e.preventDefault();pan(...dir)}});
 draw();
}
window.VizmyMap={center,point,distance,distanceFor,directions,locate,forget,hasPosition:()=>!!localPosition,isEnabled:()=>enabled,setEnabled(v){enabled=!!v},mount,project,inverse};
})();
