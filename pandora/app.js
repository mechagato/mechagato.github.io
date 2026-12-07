const $=s=>document.querySelector(s);const fmt=n=>'$'+Number(n).toLocaleString('es-MX',{minimumFractionDigits:0,maximumFractionDigits:2});
let CAT=[],STORES=[],state={type:'',col:'',q:'',price:'',store:'',sort:'',only:false};
const rpc=(fn,body)=>fetch(WL.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'apikey':WL.key,'Content-Type':'application/json'},body:JSON.stringify(body)}).then(async r=>{const j=await r.json().catch(()=>null);if(!r.ok)throw new Error((j&&j.message)||'Error');return j});
let favs=JSON.parse(localStorage.getItem('pw_favs')||'{}');let NAME=localStorage.getItem('pw_name')||'';let saveT=null;
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),1800)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function init(){
  const [c,s]=await Promise.all([fetch('catalog.json').then(r=>r.json()),fetch('stores.json').then(r=>r.json())]);CAT=c.items;STORES=s;
  $('#name').value=NAME||'';
  if(NAME){$('#saveS').textContent='Cargando tus favoritos…';try{const d=await rpc('get_wishlist',{p_name:NAME});if(d&&d.items){const m={};d.items.forEach(i=>m[i.id]={note:i.note||''});favs={...m,...favs};}}catch(e){} $('#saveS').textContent='Guardado ✓';}
  buildChips();buildStores();render();renderWhere();
}
function buildChips(){
  const tc=[['','Todo'],['pulsera','Pulseras'],['charm','Charms']];
  $('#typeChips').innerHTML=tc.map(([v,l])=>`<button class="chip ${state.type===v?'on':''}" data-v="${v}">${l}</button>`).join('');
  $('#typeChips').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;state.type=b.dataset.v;state.col='';buildChips();render()};
  const cols=[...new Set(CAT.filter(i=>!state.type||i.type===state.type).map(i=>i.collection))].sort((a,b)=>a.localeCompare(b,'es'));
  $('#colChips').innerHTML=[['','Todas las colecciones'],...cols.map(c=>[c,c])].map(([v,l])=>`<button class="chip ${state.col===v?'on':''}" data-v="${esc(v)}">${esc(l)}</button>`).join('');
  $('#colChips').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;state.col=b.dataset.v;buildChips();render()};
}
function buildStores(){const ss=[...new Set(CAT.flatMap(i=>i.stores.map(s=>s.name)))];$('#store').innerHTML='<option value="">Todas las tiendas</option>'+ss.map(s=>`<option>${esc(s)}</option>`).join('')}
function list(){
  let L=CAT.filter(i=>(!state.type||i.type===state.type)&&(!state.col||i.collection===state.col)&&(!state.store||i.stores.some(s=>s.name===state.store))&&(!state.only||favs[i.id]));
  if(state.q){const q=state.q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');L=L.filter(i=>(i.name+' '+i.collection).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q))}
  if(state.price){const [a,b]=state.price.split('-').map(Number);L=L.filter(i=>i.price>=a&&i.price<b)}
  if(state.sort)L=[...L].sort((x,y)=>state.sort==='asc'?x.price-y.price:y.price-x.price);return L;
}
function card(i){const f=favs[i.id];const st=i.stores[0];
  return `<article class="card ${f?'fav':''}" data-id="${i.id}"><div class="im"><img loading="lazy" src="${esc(i.img)}" alt="${esc(i.name)}" referrerpolicy="no-referrer"></div>
  <button class="heart" aria-label="Favorito" data-h="${i.id}">${f?'💗':'🤍'}</button>
  <div class="b"><span class="tag">${i.type==='pulsera'?'Pulsera':'Charm'} · ${esc(i.collection)}</span><span class="nm">${esc(i.name)}</span>
  <span class="pr">${fmt(i.price)}${i.listPrice&&i.listPrice>i.price?` <s class="st">${fmt(i.listPrice)}</s>`:''}</span>
  <span class="st">${i.stores.map(s=>esc(s.name)).join(' · ')}</span>
  ${f?`<textarea class="note" data-n="${i.id}" placeholder="Nota (opcional): talla, color, por qué…">${esc(f.note||'')}</textarea>`:''}
  <a class="lnk" href="${esc(st.url)}" target="_blank" rel="noopener">Ver en ${esc(st.name)} ↗</a></div></article>`}
function render(){const L=list();$('#count').textContent=`${L.length} piezas${state.only?' en tus favoritos':''}`;
  $('#grid').innerHTML=L.length?L.map(card).join(''):`<div class="empty">${state.only?'Aún no tienes favoritos. Toca 🤍 en las piezas que te gusten.':'Nada con esos filtros.'}</div>`;updBar()}
function updBar(){const ids=Object.keys(favs);const t=ids.reduce((s,id)=>{const i=CAT.find(x=>x.id===id);return s+(i?i.price:0)},0);$('#favN').textContent=ids.length;$('#favT').textContent=fmt(t);$('#onlyFav').textContent=state.only?'Ver todo':'Ver mis favoritos'}
function persist(){localStorage.setItem('pw_favs',JSON.stringify(favs));if(!NAME){$('#saveS').textContent='Escribe tu nombre arriba para guardar';return}
  $('#saveS').textContent='Guardando…';clearTimeout(saveT);saveT=setTimeout(async()=>{try{await rpc('save_wishlist',{p_name:NAME,p_items:Object.entries(favs).map(([id,v])=>({id,note:(v.note||'').slice(0,300)})),p_general:''});$('#saveS').textContent='Guardado ✓ '+new Date().toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})}catch(e){$('#saveS').textContent='No se pudo guardar, reintentando…';setTimeout(persist,4000)}},700)}
document.addEventListener('click',e=>{const h=e.target.closest('[data-h]');if(!h)return;const id=h.dataset.h;
  if(!NAME){toast('Primero escribe tu nombre arriba 💗');$('#name').focus();window.scrollTo({top:0,behavior:'smooth'});}
  if(favs[id])delete favs[id];else{favs[id]={note:''};toast('Agregado a favoritos 💗')}
  const c=h.closest('.card');c.outerHTML=card(CAT.find(x=>x.id===id));if(state.only&&!favs[id])render();updBar();persist()});
document.addEventListener('input',e=>{const n=e.target.dataset&&e.target.dataset.n;if(n&&favs[n]){favs[n].note=e.target.value;persist()}});
$('#saveName').onclick=()=>{const v=$('#name').value.trim();if(!v){toast('Escribe tu nombre');return}NAME=v;localStorage.setItem('pw_name',v);toast('¡Hola '+v+'! 💗');persist()};
$('#name').addEventListener('keydown',e=>{if(e.key==='Enter')$('#saveName').click()});
$('#q').oninput=e=>{state.q=e.target.value;render()};$('#price').onchange=e=>{state.price=e.target.value;render()};$('#store').onchange=e=>{state.store=e.target.value;render()};$('#sort').onchange=e=>{state.sort=e.target.value;render()};
$('#onlyFav').onclick=()=>{state.only=!state.only;render();window.scrollTo({top:$('.filters').offsetTop,behavior:'smooth'})};
function renderWhere(){$('#where').innerHTML=`<h2>¿Dónde se consiguen en Monterrey?</h2>`+STORES.map(s=>`<div class="store"><b>${esc(s.name)}</b><span class="badge ${s.official?'':'warn'}">${esc(s.kind)}</span><br>${esc(s.note)}${s.locations?'<ul>'+s.locations.map(l=>`<li>${esc(l)}</li>`).join('')+'</ul>':''}${s.url?`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url.replace(/^https?:\/\//,''))}</a>`:''}</div>`).join('')+`<p class="st">Precios en MXN tomados de las tiendas el 7 dic 2026; pueden cambiar.</p>`}
init();
