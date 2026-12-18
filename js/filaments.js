/* Filament library, shared by every tool. Kept with the page; in this browser only when the page cannot store data. */
globalThis.Finish=(()=>{ // how shiny a filament looks in the 3D previews
 const L=[['basic','Standard'],['matte','Matte'],['silk','Silk'],['metal','Metallic']],V={matte:[.95,0,0],silk:[.3,.55,.95],metal:[.2,.9,1.1]},subs=new Set();let on=true;try{on=localStorage.getItem('maker-shine')!=='0'}catch(e){}
 const ok=f=>L.some(l=>l[0]===f),guess=n=>{n=String(n).toLowerCase();return /silk|silke|shiny|blank/.test(n)?'silk':/metal|chrome|krom/.test(n)?'metal':/\bmatt/.test(n)?'matte':'basic'};
 const draw=()=>document.querySelectorAll('.shine:not(.lit) input').forEach(i=>i.checked=on);
 document.addEventListener('change',e=>{if(!e.target.closest('.shine:not(.lit)'))return;on=e.target.checked;try{localStorage.setItem('maker-shine',on?'1':'0')}catch(x){}draw();subs.forEach(f=>f())});draw();
 return {list:L,guess,clean:(f,n)=>ok(f)?f:guess(n),label:f=>(L.find(l=>l[0]===f)||L[0])[1],options:f=>L.map(([v,l])=>`<option value="${v}" ${v===f?'selected':''}>${l}</option>`).join(''),onChange:f=>subs.add(f),
  apply(m,f,base){const [a,b,c]=on&&V[f]||base;m.roughness=a;m.metalness=b;m.envMapIntensity=c},
  light(ren,up){const s=new THREE.Scene(),g=new THREE.BoxGeometry(),box=(c,k,p,z)=>{const q=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));q.position.set(...(up==='z'?[p[0],-p[2],p[1]]:p));q.scale.set(...(up==='z'?[z[0],z[2],z[1]]:z));s.add(q)};
   box('#aab0c8',.8,[0,0,0],[40,40,40]);box('#ffffff',3.2,[-8,15,6],[9,.3,9]);box('#ffe9d2',2.6,[15,5,2],[.3,12,5]);box('#dfe8ff',2.6,[-16,2,-4],[.3,14,3]);box('#ffffff',2.4,[4,3,17],[3,16,.3]);box('#ffffff',2,[0,-16,0],[12,.3,12]);
   // soft boxes all round, above and below, so a flat face catches a sweep of light from any side
   for(const e of [1,-1])for(let i=0;i<7;i++){const a=i/7*Math.PI*2+.2;box('#fff6ea',3.4,[Math.cos(a)*9,e*13,Math.sin(a)*9],[3.4,2.4,3.4])}
   const p=new THREE.PMREMGenerator(ren),t=p.fromScene(s,.05).texture;p.dispose();return t}}})();
{
const $=id=>document.getElementById(id),LK='maker-filaments',subs=new Set(),inClaude=!!(window.claude&&window.claude.use);
let items=[],db=null,ready=!inClaude,local=!inClaude,view='all',find='',gone=null;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),hexOk=h=>/^#[0-9a-f]{6}$/i.test(h),nid=()=>'f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const tidy=q=>({id:String(q.id),name:String(q.name||'Unnamed').slice(0,40),hex:hexOk(q.hex)?q.hex.toLowerCase():'#888888',finish:Finish.clean(q.finish,q.name),stock:q.stock!==false,at:Number.isFinite(q.at)?q.at:0}),sort=()=>items.sort((a,b)=>a.name.localeCompare(b.name,undefined,{sensitivity:'base'})||a.at-b.at);
const say=t=>{$('f-msg').textContent=t},tell=()=>{sort();draw();subs.forEach(f=>f())};
const goLocal=()=>{local=true;ready=true;try{items=(JSON.parse(localStorage.getItem(LK))||[]).map(tidy)}catch(e){}tell()};
async function put(q){if(!ready)throw Error('loading');const n=tidy({...q,id:q.id||nid(),at:q.at||Date.now()}),{id,...data}=n;if(local){const i=items.findIndex(x=>x.id===id);i<0?items.push(n):items[i]=n;localStorage.setItem(LK,JSON.stringify(items));tell()}
  else{await db.doc('filaments/'+id).set(data);const i=items.findIndex(x=>x.id===id);i<0?items.push(n):items[i]=n;tell()}return n}
async function drop(id){if(local){items=items.filter(x=>x.id!==id);localStorage.setItem(LK,JSON.stringify(items))}else{await db.doc('filaments/'+id).delete();items=items.filter(x=>x.id!==id)}tell()}
// adds the ones that are not there yet, returns how many
async function addAll(list){let n=0;for(const c of list){if(items.some(i=>i.hex===c.hex.toLowerCase()&&i.name.toLowerCase()===c.name.toLowerCase()))continue;await put({name:c.name,hex:c.hex,finish:c.finish,stock:true});n++}return n}
const why=e=>e&&e.message==='loading'?'The library is still loading. Try again in a moment.':'The library could not be saved. Try again.';
const spool=(h,f)=>`<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="57" fill="#2a2e45"/><circle cx="60" cy="60" r="50" fill="${h}"/><g fill="none" stroke="#000" stroke-opacity=".16" stroke-width="1.6"><circle cx="60" cy="60" r="45"/><circle cx="60" cy="60" r="40"/><circle cx="60" cy="60" r="35"/><circle cx="60" cy="60" r="30"/></g><path d="M60 10A50 50 0 0 1 110 60H85A25 25 0 0 0 60 35z" fill="#fff" opacity="${{matte:.05,basic:.18,silk:.5,metal:.62}[f]}"/>${f==='silk'||f==='metal'?'<path d="M60 110A50 50 0 0 1 10 60H35A25 25 0 0 0 60 85z" fill="#fff" opacity=".3"/>':''}<circle cx="60" cy="60" r="25" fill="#2a2e45"/><circle cx="60" cy="60" r="12" fill="var(--bg)"/></svg>`;
function draw(force){const g=$('f-grid');if(!force&&g.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'&&document.activeElement.type!=='checkbox')return;const keepF=document.activeElement.dataset?.f==='finish'?document.activeElement.closest('li')?.dataset.id:null;
  const s=find.toLowerCase(),L=items.filter(i=>(view==='all'||i.stock===(view==='in'))&&(!s||i.name.toLowerCase().includes(s)));
  $('f-count').textContent=ready?`${items.length} filament${items.length===1?'':'s'}, ${items.filter(i=>i.stock).length} in stock`:'Loading your library…';
  g.innerHTML=L.map(i=>`<li data-id="${esc(i.id)}" class="${i.stock?'':'out'}"><label class="sp" title="Change colour">${spool(i.hex,i.finish)}<input type="color" data-f="hex" value="${i.hex}" aria-label="Colour of ${esc(i.name)}"></label><input class="txt" data-f="name" maxlength="40" value="${esc(i.name)}" aria-label="Filament name"><select class="txt" data-f="finish" aria-label="Finish of ${esc(i.name)}">${Finish.options(i.finish)}</select><label class="chk"><input type="checkbox" data-f="stock" ${i.stock?'checked':''}>In stock</label><button data-del aria-label="Delete ${esc(i.name)}">Delete</button></li>`).join('');
  $('f-empty').hidden=!ready||L.length>0;$('f-empty').firstElementChild.textContent=items.length?'No filaments match.':'Your library is empty. Add the spools you own above, or start with the colours of the open coin.';$('f-coin').hidden=items.length>0;
  if(keepF)[...g.children].find(l=>l.dataset.id===keepF)?.querySelector('[data-f=finish]').focus();
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view))}
const R=$('tool-filaments');
$('f-add').onsubmit=async e=>{e.preventDefault();const n=$('f-name').value.trim();if(!n)return say('Give the filament a name.');try{await put({name:n,hex:$('f-hex').value,finish:$('f-fin').value||Finish.guess(n),stock:true});$('f-name').value='';$('f-fin').value='';$('f-name').focus();say(`Added ${n}`)}catch(x){say(why(x))}};
$('f-find').oninput=e=>{find=e.target.value;draw(true)};
R.addEventListener('change',async e=>{const k=e.target.dataset.f,li=e.target.closest('li');if(!k||!li)return;const q=items.find(i=>i.id===li.dataset.id);if(!q)return;const v=k==='stock'?e.target.checked:e.target.value.trim();if(k==='name'&&!v){e.target.value=q.name;return}
  if(k==='hex')li.querySelector('svg circle:nth-of-type(2)').setAttribute('fill',v);try{await put({...q,[k]:v});say(`Saved ${k==='name'?v:q.name}`)}catch(x){say(why(x));draw(true)}});
R.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.f==='name')e.target.blur()});
R.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.view){view=b.dataset.view;return draw(true)}
  if('del'in b.dataset){const q=items.find(i=>i.id===b.closest('li').dataset.id);try{await drop(q.id);gone=q;say(`Deleted ${q.name}`);$('f-undo').hidden=false}catch(x){say(why(x))}}
  if(b.id==='f-undo'&&gone){try{const q=gone;await put(q);gone=null;b.hidden=true;say(`${q.name} is back`)}catch(x){say(why(x))}}
  if(b.id==='f-coin'){try{const n=await addAll(globalThis.__coin.P.colors);say(`Added ${n} filaments`)}catch(x){say(why(x))}}});
/* picker used by the tools */
let give=null,all=false;const dlg=$('f-pick');
function choices(){const s=$('f-pfind').value.toLowerCase(),L=items.filter(i=>(all||i.stock)&&(!s||i.name.toLowerCase().includes(s)));$('f-plist').innerHTML=L.map(i=>`<button data-give="${esc(i.id)}" class="${i.stock?'':'out'}"><i style="background:${i.hex}"></i>${esc(i.name)}<small>${[i.finish==='basic'?'':Finish.label(i.finish),i.stock?'':'not in stock'].filter(Boolean).join(', ')}</small></button>`).join('')||`<p>${!ready?'The library is still loading.':items.length?'Nothing here matches.':'Your library is empty. Add filaments in the Filaments tab first.'}</p>`;$('f-pall').checked=all}
function pick(cb){give=cb;$('f-pfind').value='';choices();dlg.showModal()}
$('f-pfind').oninput=choices;$('f-pall').onchange=e=>{all=e.target.checked;choices()};
dlg.addEventListener('click',e=>{if(e.target===dlg)return dlg.close();const b=e.target.closest('button');if(!b)return;if(b.dataset.give){const q=items.find(i=>i.id===b.dataset.give);dlg.close();if(q&&give)give({name:q.name,hex:q.hex,finish:q.finish})}else if(b.id==='f-pgo'){dlg.close();location.hash='#filaments'}else dlg.close()});
subs.add(()=>{if(dlg.open)choices()});
globalThis.Filaments={pick,addAll,why,get items(){return items}};
draw();
if(inClaude)window.claude.use('db').then(d=>{if(!d)return goLocal();const t=setTimeout(()=>{if(!ready)$('f-count').textContent='The library is slow to answer. It will appear here when it is ready.'},10000);d.collection('filaments').onSnapshot(s=>{clearTimeout(t);db=d;ready=true;items=s.docs.map(q=>tidy({...q.data(),id:q.id}));tell()},e=>{clearTimeout(t);console.error(e);$('f-count').textContent='The library could not be loaded. Reload the page to try again.'})}).catch(goLocal);else goLocal();
}
