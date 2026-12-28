{
const $=id=>document.getElementById(id), root=$('tool-stars'), D=STAR_DEFAULTS, flat=p=>p.mode==='flat', LS='star-maker-1';
/* ---------- controls, as data ---------- */
// [key,label,min,max,step,unit,show] = slider; {seg}, {chk}, {help} for the rest
const UI=[
['Points',1,[
 ['n','Points',3,16,1,''],
 {seg:'up',label:'Standing on',opts:[['point','Point up'],['gap','Gap up']]},
 {seg:'minor',label:'Small extra points',opts:[['none','None'],['between','Between arms'],['atop','Layered on top']]},
 ['mLen','Small point length',15,200,1,'mm',p=>p.minor!=='none'],
 ['mWid','Small point width',6,90,1,'mm',p=>p.minor!=='none'],
 ['lift','Layer height',2,40,1,'mm',p=>p.minor==='atop'],
 {chk:'mBack',label:'Layer on the back too',show:p=>p.minor==='atop'}]],
['Shape',1,[
 ['len','Arm length, from centre',30,250,1,'mm'],['wid','Arm width',10,160,1,'mm'],['dep','Depth, seen from the side',12,160,1,'mm'],
 ['sharp','Point sharpness',0,100,1,'%'],['curve','Side curve',-100,100,5,''],
 {help:'Below 0 the arms bulge like petals, above 0 they flare like a compass rose. At 0 every arm folds from one piece.'}]],
['Treetop and openings',1,[
 {seg:'mount',label:'Underneath',opts:[['none','Closed'],['funnel','Treetop funnel'],['cable','Cable hole']]},
 ['fBot','Funnel opening',8,60,1,'mm',p=>p.mount==='funnel'],['fTop','Funnel top',4,60,1,'mm',p=>p.mount==='funnel'],['fLen','Funnel length',20,160,1,'mm',p=>p.mount==='funnel'],
 ['fIn','Gap from star centre',-20,100,1,'mm',p=>p.mount==='funnel'],['fWall','Funnel wall',.8,4,.1,'mm',p=>p.mount==='funnel'],
 ['cable','Cable hole',2,50,1,'mm',p=>p.mount==='cable'],
 ['back','Hole in the back for lights',0,120,1,'mm'],['cord','Hanging cord hole on top',0,20,.5,'mm'],
 {help:'Use low-voltage LEDs only: PLA softens at about 60 °C.',live:1},{help:'0 means no hole.'}]],
['Print',1,[
 {seg:'mode',label:'Type of print',opts:[['flat','Flat, then fold'],['solid','Full 3D']]},
 ['t','Thickness',.4,4,.1,'mm'],
 {seg:'down',label:'Side against the plate',opts:[['out','Outside'],['in','Inside']],show:flat},
 {help:'Outside down gives the star your plate texture. The folds stay closed on that side.',show:p=>flat(p)&&p.down==='out'},
 {help:'Inside down leaves the top surface showing. The thin hinges print as small bridges over the fold grooves.',show:p=>flat(p)&&p.down==='in'},
 {seg:'split',label:'Cut into',opts:[['arms','One piece per arm'],['halves','Front and back']],show:p=>flat(p)&&Math.abs(p.curve)<=2},
 ['hinge','Hinge thickness',.1,1.2,.05,'mm',flat],['gap','Fit clearance',0,.6,.05,'mm',flat],
 {help:'Hinge: two layers of 0.2 mm is a good start. Clearance is the room left in folds and glue seams.',show:flat},
 {chk:'strips',label:'Add joining strips to glue inside seams',show:flat},
 {seg:'stripShape',label:'Strip shape',opts:[['oval','Oval'],['leaf','Leaf'],['diamond','Diamond'],['waves','Wavy'],['straight','Straight']],show:p=>flat(p)&&p.strips},
 ['stripRound','Roundness',0,100,5,'%',p=>flat(p)&&p.strips&&p.stripShape==='oval'],['stripL','Strip length',30,100,5,'%',p=>flat(p)&&p.strips],
 ['stripW','Strip width',3,15,.5,'mm',p=>flat(p)&&p.strips],['stripT','Strip thickness',.4,2,.1,'mm',p=>flat(p)&&p.strips],
 {seg:'part',label:'Print as',opts:[['halves','Two halves'],['whole','Whole']],show:p=>!flat(p)},
 {seg:'fill',label:'Inside',opts:[['hollow','Hollow'],['solid','Solid']],show:p=>!flat(p)}]],
['Fold and glue guide',0,[{guide:1}]],
['Colours',0,[{col:1},{help:'Colours are for the preview only.'}]],
['Printer',0,[
 ['bedX','Bed width',100,500,1,'mm'],['bedY','Bed depth',100,500,1,'mm'],['bedZ','Build height',100,500,1,'mm'],['space','Space between parts',1,15,.5,'mm'],
 {help:'The bed starts with the printer chosen in Settings.'}]]];
const ranges={};UI.forEach(s=>s[2].forEach(c=>{if(Array.isArray(c))ranges[c[0]]=c}));
const clean=o=>{const p={...D,...Prefs.bed,c0:'#f4662c',c1:'#ffffff',c2:'#ffc93c',f0:'basic',f1:'basic',f2:'basic'};for(const k in p)if(o&&k in o&&typeof o[k]===typeof p[k]){let v=o[k];if(ranges[k]){if(!Number.isFinite(v))continue;v=Math.min(ranges[k][3],Math.max(ranges[k][2],v))}if(/^c\d$/.test(k)&&!/^#[0-9a-f]{6}$/i.test(v))continue;if(/^f\d$/.test(k))v=Finish.clean(v,'');
  const seg=UI.flatMap(s=>s[2]).find(c=>c.seg===k);if(seg&&!seg.opts.some(q=>q[0]===v))continue;p[k]=v}return p};
let P=clean();try{P=clean(JSON.parse(localStorage.getItem(LS)))}catch(e){}
let hist=[],fut=[],last=JSON.stringify(P),R=null,G=null,fold=1;

$('secs').innerHTML=UI.map(([t,o,cs])=>`<details ${Panels.attr(t)}>${Panels.head(t,t)}<small></small></summary><div>${cs.map((c,i)=>{
  if(Array.isArray(c)){const [k,l,a,b,s,u]=c;return `<div class="r" data-k="${k}"><label for="n-${k}">${l}</label><span class="num"><input type="number" id="n-${k}" data-p="${k}" min="${a}" max="${b}" step="${s}">${u}</span><input type="range" id="r-${k}" data-p="${k}" min="${a}" max="${b}" step="${s}" aria-label="${l}"></div>`}
  if(c.seg)return `<div class="seg${c.opts.length>3?' many':''}" data-s="${c.seg}"><span>${c.label}</span><div>${c.opts.map(([v,l])=>`<button data-seg="${c.seg}" data-val="${v}">${l}</button>`).join('')}</div></div>`;
  if(c.chk)return `<label class="chk" data-c="${c.chk}"><input type="checkbox" id="c-${c.chk}" data-p="${c.chk}">${c.label}</label>`;
  if(c.help)return `<p class="h${c.live?' live':''}" data-h="${t}${i}">${c.help}</p>`;
  if(c.col)return [['c0','Arms'],['c1','Small points'],['c2','Funnel and strips']].map(([k,l])=>`<div class="slot"><input type="color" id="${k}" data-p="${k}" aria-label="${l}"><label for="${k}">${l}</label><select class="txt fin" data-fin="f${k[1]}" aria-label="Finish of ${l}">${Finish.options('basic')}</select><button class="wide" data-fil="${k}" aria-label="Choose ${l} from my library">From my library</button></div>`).join('');
  return '<div id="guide"></div>'}).join('')}</div></details>`).join('');
const vis=[];UI.forEach(([t,o,cs])=>cs.forEach((c,i)=>{const f=Array.isArray(c)?c[6]:c.show;if(!f)return;const e=root.querySelector(Array.isArray(c)?`[data-k="${c[0]}"]`:c.seg?`[data-s="${c.seg}"]`:c.chk?`[data-c="${c.chk}"]`:`[data-h="${t}${i}"]`);vis.push([e,f])}));
const icon=q=>{const p={...D,...q},N=p.n,f=Math.PI/N,bt=p.minor==='between',al=bt?Math.atan2(p.wid*Math.sin(f),p.mWid+p.wid*Math.cos(f)):f,r=Math.min(p.wid/(2*Math.sin(al)),p.len*.6),s=44/p.len,pt=(a,d)=>[d*s*Math.sin(a),-d*s*Math.cos(a)].map(x=>x.toFixed(1)).join();let h='';
  const tri=(a,R,al,r,c1,c2)=>`<path fill="${c1}" d="M0 0L${pt(a,R)}L${pt(a-al,r)}z"/><path fill="${c2}" d="M0 0L${pt(a,R)}L${pt(a+al,r)}z"/>`;
  for(let i=0;i<N;i++){h+=tri(2*i*f,p.len,al,r,'#ffa27a','#f4662c');if(bt)h+=tri((2*i+1)*f,p.mLen,f-al,r,'#fff','#c9cff5')}
  if(p.minor==='atop')for(let i=0;i<N;i++)h+=tri((2*i+1)*f,p.mLen,f,p.mWid/2/Math.sin(f),'#fff','#c9cff5');return `<svg viewBox="-46 -46 92 92" aria-hidden="true">${h}</svg>`};
const SUM={'Points':()=>`${P.n}${P.minor==='none'?'':' + '+P.n+' small'}`,'Shape':()=>`${P.len*2} mm wide`,'Treetop and openings':()=>({none:'Closed',funnel:'Funnel',cable:'Cable hole'}[P.mount]),'Print':()=>flat(P)?'Flat, then fold':'Full 3D','Fold and glue guide':()=>'','Printer':()=>`${P.bedX} × ${P.bedY} mm`,'Colours':()=>['c0','c1','c2'].map(k=>`<i style="background:${P[k]}"></i>`).join('')};
const sums=()=>SECT.forEach(d=>{if(SUM[d.dataset.t])d.querySelector('small').innerHTML=SUM[d.dataset.t]()});
const SECT=[...$('secs').children],opens=Panels.open('star-maker-open',['Start','Points','Shape','Treetop and openings','Print']);
{const s=document.createElement('details');s.dataset.t='Start';s.dataset.g='design';s.innerHTML=Panels.head('Start','Start')+'<small></small></summary><div></div>';s.lastElementChild.prepend($('pre'));SECT.unshift(s)}
SECT.forEach(d=>d.open=opens.is(d.dataset.t));opens.watch(root);
const place=()=>{const L={1:[[0,1,2,3,6,4,5,7]],2:[[0,1,2,3,6],[4,5,7]],3:[[0,1,6],[2,3],[4,5,7]]}[Panels.n];$('ctl').replaceChildren(...L.map(q=>{const d=document.createElement('div');d.className='colm';d.append(...q.map(i=>SECT[i]));return d}))};place();Panels.onChange(place);
$('pre').innerHTML=Object.entries(STAR_PRESETS).map(([k,v])=>`<button data-pre="${k}">${icon(v)}${k}</button>`).join('');

function sync(skip){root.querySelectorAll('[data-fin]').forEach(s=>s.value=P[s.dataset.fin]);for(const e of root.querySelectorAll('[data-p]')){if(e===skip)continue;const v=P[e.dataset.p];if(e.type==='checkbox')e.checked=v;else e.value=v}
  root.querySelectorAll('[data-seg]').forEach(b=>b.setAttribute('aria-pressed',P[b.dataset.seg]===b.dataset.val));vis.forEach(([e,f])=>e.hidden=!f(P));steps();sums()}
const steps=()=>{$('undo').disabled=!hist.length;$('redo').disabled=!fut.length};
let tm=0;const geo=()=>{const {c0,c1,c2,f0,f1,f2,...g}=P;return JSON.stringify(g)};let built='';
function commit(){const s=JSON.stringify(P);if(s!==last){fut=[];hist.push(last);if(hist.length>80)hist.shift();last=s;try{localStorage.setItem(LS,s)}catch(e){}steps()}}
function changed(skip,now){sync(skip);clearTimeout(tm);tm=setTimeout(rebuild,now?0:90)}
let ht=0;const later=()=>{clearTimeout(ht);ht=setTimeout(commit,500)};
root.addEventListener('input',e=>{const k=e.target.dataset.p;if(!k)return;const t=e.target;
  if(t.type==='checkbox')P[k]=t.checked;else if(t.type==='color')P[k]=t.value;else{const v=parseFloat(t.value);if(!Number.isFinite(v))return;const r=ranges[k];if(v<r[2]||v>r[3])return;P[k]=v}
  changed(t);later()});
root.addEventListener('change',e=>{if(e.target.dataset.fin){P[e.target.dataset.fin]=e.target.value;changed(null,1);commit();return}const k=e.target.dataset.p;if(!k||e.target.type!=='number')return;const r=ranges[k],v=parseFloat(e.target.value);if(Number.isFinite(v))P[k]=Math.min(r[3],Math.max(r[2],v));changed();later()});
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.seg){P[b.dataset.seg]=b.dataset.val;changed(null,1);commit()}
  if(b.dataset.pre){const keep={};for(const k of ['mode','t','down','split','hinge','gap','strips','stripShape','stripRound','stripL','stripW','stripT','part','fill','bedX','bedY','bedZ','space','c0','c1','c2','f0','f1','f2'])keep[k]=P[k];P=clean({...keep,...STAR_PRESETS[b.dataset.pre]});changed(null,1);commit()}
  if(b.dataset.fil)Filaments.pick(f=>{P[b.dataset.fil]=f.hex;P['f'+b.dataset.fil[1]]=f.finish;changed(null,1);commit()});
  if(b.dataset.v)focusView(b.dataset.v)});
const back=s=>{last=s;P=clean(JSON.parse(s));try{localStorage.setItem(LS,s)}catch(e){}changed(null,1)},undo=()=>{clearTimeout(ht);commit();if(hist.length){fut.push(last);back(hist.pop())}},redo=()=>{clearTimeout(ht);commit();if(fut.length){hist.push(last);back(fut.pop())}},put=o=>{P=clean(o);changed(null,1);commit()};
function focusView(id){root.querySelectorAll('.v').forEach(v=>v.classList.toggle('on',v.id===id));root.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===id));draw2d()}
root.querySelectorAll('.v').forEach(v=>v.addEventListener('click',()=>{if(!v.classList.contains('on'))focusView(v.id)}));

/* ---------- 3D view ---------- */
const V3=THREE.Vector3,M4=THREE.Matrix4,host=$('v3d');
let ren=null;try{ren=new THREE.WebGLRenderer({antialias:true,alpha:true});ren.setPixelRatio(Math.min(2,devicePixelRatio));host.prepend(ren.domElement)}catch(e){$('st').textContent='This browser has no WebGL, so there is no 3D view'}
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,1,9000),star=new THREE.Group(),beds=new THREE.Group();scene.add(star,beds);
scene.add(new THREE.HemisphereLight(0xffffff,0x808388,1.5));const key=new THREE.DirectionalLight(0xffffff,2.6);cam.add(key);key.position.set(-.7,1,.5);scene.add(cam);const fill=new THREE.DirectionalLight(0xffd9c4,.8);fill.position.set(1,.2,.6);scene.add(fill);
const mats=[0,1,2].map(()=>new THREE.MeshStandardMaterial({roughness:.5,metalness:.02,flatShading:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})),lm=new THREE.LineBasicMaterial({color:0x15171a,transparent:true,opacity:.4});
let yaw=.5,pit=.16,zoom=1,nodes=[],geos=[],lift=0,raf=0;
function scene3(){star.clear();beds.clear();geos.forEach(g=>g.dispose());geos=[];nodes=[];const cache=new Map();
  const g=a=>{if(!cache.has(a)){const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(a,3));q.computeVertexNormals();const l=new THREE.EdgesGeometry(q,14);geos.push(q,l);cache.set(a,[q,l])}return cache.get(a)};
  let lo=0;R.sil.forEach(f=>f.v.forEach(v=>lo=Math.min(lo,v[1])));if(P.mount==='funnel')lo=Math.min(lo,-P.fIn-P.fLen);lift=-lo+6;
  const gap=P.bedX+16,w0=-(R.plates-1)/2*gap;
  for(let i=0;i<R.plates;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(P.bedX,2,P.bedY),new THREE.MeshStandardMaterial({color:Shell.color('--plate',$('views')),roughness:.9,transparent:true,opacity:.85}));b.position.set(w0+i*gap,-1.1,0);geos.push(b.geometry,b.material);beds.add(b)}
  for(const p of R.pieces){const mk=a=>{const m=new THREE.Group(),[q,l]=g(a);m.add(new THREE.Mesh(q,mats[p.color]),new THREE.LineSegments(l,lm));m.matrixAutoUpdate=false;star.add(m);return m};
    const x=w0+p.pos.plate*gap,A=new M4().makeTranslation(x,0,0).multiply(new M4().makeRotationX(-Math.PI/2)).multiply(p.plateRoot),B=new M4().makeTranslation(0,lift,0).multiply(p.rootT),dc=m=>{const o=[new V3(),new THREE.Quaternion(),new V3()];m.decompose(...o);return o};
    nodes.push({p,a:dc(A),b:dc(B),body:p.bodies.map(mk),web:p.webs&&p.webs.map(mk)})}}
const sm=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)},one=new V3(1,1,1);
function pose(){const f=sm(fold/.7),m=sm((fold-.3)/.7),pos=new V3(),q=new THREE.Quaternion();
  for(const n of nodes){pos.lerpVectors(n.a[0],n.b[0],m);pos.y+=Math.sin(m*Math.PI)*30+(flat(P)?sm(f*2.5)*(1-m)*R.reach*.45:0);q.slerpQuaternions(n.a[1],n.b[1],m);const W=[];
    n.p.nodes.forEach((d,j)=>{W[j]=d.parent<0?new M4().compose(pos,q,one):W[d.parent].clone().multiply(d.at(f));const web=n.web&&f<.97;n.body[j].matrix.copy(W[j]);n.body[j].visible=!web;if(n.web){n.web[j].matrix.copy(W[j]);n.web[j].visible=web}})}}
function render(){raf=0;if(!ren||!R)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
  const m=sm((fold-.3)/.7),r1=Math.max(R.reach,lift*.5+R.reach*.5)*1.1,r0=Math.hypot(P.bedX*R.plates+16*(R.plates-1),P.bedY)*.5,r=r0+(r1-r0)*m,ty=lift*m*.94,ph=Math.min(1.5,Math.max(-.3,pit+(1-m)*.75)),ya=yaw*(.25+.75*m);
  const fv=cam.fov*Math.PI/360,d=r/Math.sin(Math.min(fv,Math.atan(Math.tan(fv)*cam.aspect)))*zoom;
  cam.position.set(Math.sin(ya)*Math.cos(ph)*d,ty+Math.sin(ph)*d,Math.cos(ya)*Math.cos(ph)*d);cam.lookAt(0,ty-r*.04,0);beds.visible=m<.995;beds.children.forEach(b=>b.material.opacity=.85*(1-m));ren.render(scene,cam)}
const ask=()=>{if(!raf)raf=requestAnimationFrame(render)};
const pts=new Map();let pd=0;
host.addEventListener('pointerdown',e=>{if(e.target.closest('.fold,.shine')||!host.classList.contains('on'))return;pts.set(e.pointerId,e);host.setPointerCapture(e.pointerId)});
host.addEventListener('pointermove',e=>{const o=pts.get(e.pointerId);if(!o)return;if(pts.size===1){yaw-=(e.clientX-o.clientX)*.008;pit=Math.min(1.5,Math.max(-1,pit+(e.clientY-o.clientY)*.006))}pts.set(e.pointerId,e);
  if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(pd)zoom=Math.min(3,Math.max(.3,zoom*pd/d));pd=d}ask()});
const up=e=>{pts.delete(e.pointerId);pd=0};host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up);
host.addEventListener('wheel',e=>{if(!host.classList.contains('on'))return;e.preventDefault();zoom=Math.min(3,Math.max(.3,zoom*Math.exp(e.deltaY*.001)));ask()},{passive:false});
const setFold=v=>{fold=v;$('fold').value=v;$('play').textContent=v>.5?'Unfold':'Fold';pose();ask()};
$('fold').oninput=e=>{cancelAnimationFrame(an);setFold(+e.target.value)};let an=0;
$('play').onclick=()=>{cancelAnimationFrame(an);const to=fold>.5?0:1,from=fold,t0=performance.now();if(matchMedia('(prefers-reduced-motion:reduce)').matches)return setFold(to);
  const go=t=>{const k=Math.min(1,(t-t0)/2600);setFold(from+(to-from)*k);if(k<1)an=requestAnimationFrame(go)};an=requestAnimationFrame(go)};
const ro=new ResizeObserver(()=>{render();draw2d()});ro.observe($('views'));ro.observe(host);

/* ---------- 2D views ---------- */
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function drawing(svg,ax,depth,dimW){ // ax: which world axes become x,y
  const w=svg.clientWidth,h=svg.clientHeight;if(!w||!h||!R)return;const f=R.sil.filter(q=>q.n[depth]>1e-6).map(q=>({...q,k:q.v.reduce((s,v)=>s+v[depth],0)/q.v.length})).sort((a,b)=>a.k-b.k);
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const ext=(x,y)=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)};R.sil.forEach(q=>q.v.forEach(v=>ext(v[ax]*(ax===2?-1:1),v[1])));
  const fu=P.mount==='funnel',T=-P.fIn,B=T-P.fLen,ra=P.fTop/2+P.fWall,rb=P.fBot/2+P.fWall;if(fu){ext(-rb,B);ext(rb,T)}const sx0=x0,sx1=x1,sy0=y0,sy1=y1;
  const big=svg.parentNode.classList.contains('on'),pad=big?54:30,s=Math.min((w-2*pad-20)/(x1-x0),(h-2*pad)/(y1-y0)),cx=w/2+(big?14:8)-(x0+x1)/2*s,cy=h/2+(y0+y1)/2*s,X=x=>(cx+x*s).toFixed(1),Y=y=>(cy-y*s).toFixed(1),sg=ax===2?-1:1;
  const c=[hex(P.c0),hex(P.c1)],L=ax===2?[.45,.75,-.1]:[-.45,.6,.66];
  let o=fu?`<path fill="${P.c2}" stroke="var(--edge)" d="M${X(-rb)} ${Y(B)}L${X(rb)} ${Y(B)}L${X(ra)} ${Y(T)}L${X(-ra)} ${Y(T)}z"/>`:'';
  for(const q of f){const l=.62+.38*Math.max(0,q.n[0]*L[0]+q.n[1]*L[1]+q.n[2]*L[2]);o+=`<path stroke="var(--edge)" stroke-width="${big?1:.6}" stroke-linejoin="round" fill="rgb(${c[q.minor?1:0].map(v=>Math.round(v*l))})" d="M${q.v.map(v=>X(v[ax]*sg)+' '+Y(v[1])).join('L')}z"/>`}
  if(fu&&ax===0)o+=`<path fill="none" stroke="var(--edge)" stroke-dasharray="4 3" d="M${X(-rb)} ${Y(B)}L${X(-ra)} ${Y(T)}L${X(ra)} ${Y(T)}L${X(rb)} ${Y(B)}"/>`;
  if(P.back&&ax===0)o+=`<circle cx="${X(0)}" cy="${Y(0)}" r="${P.back/2*s}" fill="none" stroke="var(--edge)" stroke-dasharray="4 3"/>`;
  const yb=+Y(y0)+(big?20:10),xl=+X(Math.min(x0,sx0))-(big?18:10),ln=`stroke="var(--dim)" fill="none"`;
  o+=`<path ${ln} d="M${X(sx0)} ${yb}H${X(sx1)}M${X(sx0)} ${yb-4}v8M${X(sx1)} ${yb-4}v8M${xl} ${Y(sy0)}V${Y(sy1)}M${xl-4} ${Y(sy0)}h8M${xl-4} ${Y(sy1)}h8"/><text x="${w/2+(big?14:8)}" y="${yb+15}" text-anchor="middle">${(sx1-sx0).toFixed(0)} mm</text><text transform="translate(${xl-6} ${(+Y(sy0)+ +Y(sy1))/2}) rotate(-90)" text-anchor="middle">${(sy1-sy0).toFixed(0)} mm</text>`;
  svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.innerHTML=o}
function plates(svg){const w=svg.clientWidth,h=svg.clientHeight;if(!w||!h||!R)return;const n=R.plates,g=14,big=svg.parentNode.classList.contains('on'),tp=big?20:30;let best=[0,1];for(let c=1;c<=n;c++){const r=Math.ceil(n/c),s=Math.min((w-g*(c+1))/(c*P.bedX),(h-tp-(g+16)*r)/(r*P.bedY));if(s>best[0])best=[s,c]}
  const [s,c]=best,ox=(w-c*P.bedX*s-(c-1)*g)/2,fills=[P.c0,P.c1,P.c2];let o='',nk=0;
  for(let i=0;i<n;i++){const bx=ox+(i%c)*(P.bedX*s+g),by=tp+Math.floor(i/c)*(P.bedY*s+g+16),X=x=>(bx+(x+P.bedX/2)*s).toFixed(1),Y=y=>(by+(P.bedY/2-y)*s).toFixed(1);
    o+=`<rect x="${bx}" y="${by}" width="${P.bedX*s}" height="${P.bedY*s}" rx="4" fill="var(--plate)"/><text x="${bx}" y="${by+P.bedY*s+14}">Plate ${i+1}</text>`;
    for(const p of R.pieces){if(p.pos.plate!==i)continue;const ca=Math.cos(p.pos.ang),sa=Math.sin(p.pos.ang),t=([x,y])=>X(x*ca-y*sa+p.pos.x)+' '+Y(x*sa+y*ca+p.pos.y);
      o+=`<path fill="${fills[p.color]}" fill-rule="evenodd" d="${p.outline.map(q=>'M'+q.map(t).join('L')+'z').join('')}"><title>${p.name}</title></path>`;
      const id='k'+(nk++),clip=`<clipPath id="${id}"><path clip-rule="evenodd" d="${p.outline.map(q=>'M'+q.map(t).join('L')+'z').join('')}"/></clipPath>`;if((big||s>.35)&&p.folds.length)o+=clip+`<g clip-path="url(#${id})">`+p.folds.map(f=>`<path d="M${f.pts.map(t).join('L')}" stroke="var(--edge)" stroke-width="${big?1.3:.8}" ${f.up?'stroke-dasharray="5 3"':'stroke-dasharray="1.5 2.5"'}/>`).join('')+'</g>'}}
  if(big&&flat(P))o+=`<text x="${w-12}" y="14" text-anchor="end">Dashed lines fold away from you when the outside faces you, dotted lines fold towards you</text>`;
  svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.innerHTML=o}
function draw2d(){drawing($('gtop'),0,2);drawing($('gside'),2,0);plates($('gplate'))}

function guide(){const g=$('guide');if(!R.angles){g.innerHTML='<p class="h live" style="margin:0">Full 3D stars need no folding. Glue the two halves on their flat faces.</p>';return}
  const nm={ridge:'Ridge along the arm',rim:'Outer edge, front to back',valley:'Valley between arms','Minor ridge':'Ridge, small points','Minor rim':'Outer edge, small points','Small star ridge':'Ridge, top layer','Small star valley':'Valley, top layer'};
  const ct={};R.pieces.forEach(p=>ct[p.name]=(ct[p.name]||0)+1);
  g.innerHTML=`<table class="ang"><tr><th>Line</th><th>Bend</th><th>Bevel</th></tr>${Object.entries(R.angles).map(([k,a])=>`<tr><td>${nm[k]||k}<br><span style="color:var(--mut)">${a.kind==='fold'?'fold':'glue seam'}, ${a.up?'outwards':'inwards'}</span></td><td>${a.bend.toFixed(1)}°</td><td>${a.bevel.toFixed(1)}°</td></tr>`).join('')}</table>
  <p class="h live" style="margin:8px 0 0">Bend is how far you fold from flat. Bevel is the slope cut into each side so the faces meet flush.</p>
  <ol><li>Print ${Object.entries(ct).map(([k,n])=>`${n} × ${k.toLowerCase()}`).join(', ')}.</li><li>Warm each fold with a hair dryer, then bend until the bevels touch. Cold PLA can snap; PETG is more forgiving.</li>${P.split==='halves'&&Math.abs(P.curve)<=2?'<li>Glue the sections into a front and a back.</li><li>Fit lights, then glue front to back around the rim.</li>':'<li>Close each arm along its open edge with a strip inside.</li><li>Glue the arms together along the valleys. Leave the last one off until the lights are in.</li>'}${P.mount==='funnel'?'<li>Push the funnel up from below until it wedges, then glue it.</li>':''}</ol>`}

/* ---------- build ---------- */
let lit=false;$('litbox').onchange=e=>{lit=e.target.checked;paint();ask()};
const paint=()=>mats.forEach((m,i)=>{m.color.set([P.c0,P.c1,P.c2][i]);Finish.apply(m,[P.f0,P.f1,P.f2][i],[.5,.02,0]);
  // light inside: thin panels glow, whatever lies behind them shows as a shadow
  const on=lit&&i<2,q=m.transparent;m.transparent=on;m.opacity=on?.5:1;m.depthWrite=!on;m.emissive.set(on?[P.c0,P.c1][i]:'#000000');m.emissiveIntensity=on?.55:0;if(lit&&i===2)m.color.multiplyScalar(.1);if(q!==m.transparent)m.needsUpdate=true});if(ren)scene.environment=Finish.light(ren,'y');Finish.onChange(()=>{paint();ask()});
function rebuild(){paint();if(!G)return;const k=geo();if(k===built){draw2d();ask();return}
  try{const r=G.build(P);R=r;built=k}catch(e){console.error(e);$('st').textContent='This combination could not be built. Try Undo.';return}
  R.p={...P};scene3();pose();render();draw2d();guide();
  $('st').textContent=`${R.pieces.length} part${R.pieces.length>1?'s':''} on ${R.plates} plate${R.plates>1?'s':''}, ${flat(P)||P.fill==='hollow'?'about':'up to'} ${(R.vol*.00124).toFixed(0)} g PLA`;Shell.tell('stars');
  const n=$('notes');n.textContent='';R.notes.forEach(t=>{const l=document.createElement('li');l.textContent=t;n.append(l)});
  const w=$('which'),o=w.value;w.innerHTML=(R.plates>1?`<option value="-1">All plates</option>`:'')+[...Array(R.plates)].map((_,i)=>`<option value="${i}">Plate ${i+1}</option>`).join('');if([...w.options].some(q=>q.value===o))w.value=o}

/* ---------- files ---------- */
let dl=null;const inClaude=!!(window.claude&&window.claude.use);if(inClaude)window.claude.use('downloads').then(d=>dl=d).catch(()=>{});else $('mf3').hidden=false;
const say=t=>$('msg').textContent=t;
async function save(name,data){try{if(dl)await dl.save({filename:name,data});else if(inClaude){say('Saving is not available in this view. Open the star maker in claude.ai.');return}else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}say(`Saved ${name}`)}
  catch(e){say(e&&e.code==='declined'?'Not saved.':e&&e.code==='rate_limited'?'One moment, then try again.':'The file could not be saved here.')}}
const base=()=>`star-${P.n}pt-${P.len*2}mm-${P.mode}`;
function out(ext){clearTimeout(tm);rebuild();if(!R)return;const i=+$('which').value,mk=j=>{const q=G.plateParts(R,j);return ext==='stl'?G.stl(q):ext==='step'?G.step(q,'Star plate '+(j+1),Math.abs(P.curve)>2?.06:.015):G.mf3(q,[P.bedX,P.bedY])};
  if(i>=0)save(`${base()}${R.plates>1?'-plate'+(i+1):''}.${ext}`,mk(i));else save(`${base()}-${ext}.zip`,G.zip([...Array(R.plates)].map((_,j)=>({name:`${base()}-plate${j+1}.${ext}`,data:mk(j)}))))}
$('stl').onclick=()=>out('stl');$('step').onclick=()=>out('step');$('mf3').onclick=()=>out('3mf');
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const o=JSON.parse(await smallText(f));if(!o||typeof o!=='object'||!('n' in o))throw 0;P=clean(o);changed(null,1);commit();say(`Opened ${f.name}`)}catch(x){say('That file is not a star design.')}};
sync();
Shell.add('stars',{base,json:()=>JSON.stringify(P,null,1),load:put,undo,redo,reset:()=>put(),openFile:()=>$('file').click(),say,save,vol:()=>R?R.vol:0,bed:o=>put({...P,...o}),home(){yaw=.5;pit=.16;zoom=1;ask()},canvas(){render();return ren&&ren.domElement},
  draw(){const c=Shell.color('--plate',$('views'));beds.children.forEach(b=>b.material.color.set(c));draw2d();render()}});
sharedManifold().then(w=>{G=StarGeom(THREE,w);rebuild()}).catch(e=>{console.error(e);$('st').textContent='The modeller could not start in this browser.'});
globalThis.__star={set:o=>{P=clean({...P,...o});changed(null,1)},fold:setFold,get R(){return R}};
}
