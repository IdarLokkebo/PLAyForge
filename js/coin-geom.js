/* Coin geometry engine. mm. World: coin lies flat, z up, z=0 underside. Side designs are drawn as you look at that side. */
globalThis.COIN_SHAPES={ // 100 x 100 drawings, y down, as in SVG
 Star:'M50 2L61.8 35.8L97.6 36.5L69 58.2L79.4 92.5L50 72L20.6 92.5L31 58.2L2.4 36.5L38.2 35.8z',
 'Compass star':'M50 0L57 43L78 22L57 43L100 50L57 57L78 78L57 57L50 100L43 57L22 78L43 57L0 50L43 43L22 22L43 43z',
 Heart:'M50 92C20 66 4 50 4 31C4 16 15 7 27 7C37 7 46 13 50 22C54 13 63 7 73 7C85 7 96 16 96 31C96 50 80 66 50 92z',
 Crown:'M8 82L2 28L28 50L50 14L72 50L98 28L92 82zM8 87H92V96H8zM50 5m-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0',
 Moon:'M66 6A46 46 0 1 0 94 66A38 38 0 0 1 66 6z',
 Sun:'M50 26A24 24 0 1 0 50 74A24 24 0 1 0 50 26zM45 20L50 0L55 20zM45 80L50 100L55 80zM20 45L0 50L20 55zM80 45L100 50L80 55zM25.3 32.3L14.6 14.6L32.3 25.3zM74.7 32.3L85.4 14.6L67.7 25.3zM25.3 67.7L14.6 85.4L32.3 74.7zM74.7 67.7L85.4 85.4L67.7 74.7z',
 Shield:'M50 3C62 12 78 15 92 14V48C92 74 72 90 50 98C28 90 8 74 8 48V14C22 15 38 12 50 3z',
 Bolt:'M62 0L16 56H44L34 100L84 40H54z',
 Leaf:'M50 2C82 22 92 52 56 82L54 98H46L44 82C8 52 18 22 50 2z',
 Skull:'M50 4C22 4 6 22 6 46C6 60 12 70 24 76V94H36V84H44V94H56V84H64V94H76V76C88 70 94 60 94 46C94 22 78 4 50 4zM32 40A11 11 0 1 1 31.9 40zM68 40A11 11 0 1 1 67.9 40zM50 60L57 74H43z',
 Sword:'M50 0L57 10V62H74V70H56V86A8 8 0 1 1 44 86V70H26V62H43V10z',
 Anchor:'M50 2A11 11 0 0 1 56 22V32H72V42H56V82C70 80 80 72 83 62L74 64L88 44L98 66L91 63C88 82 72 96 50 97C28 96 12 82 9 63L2 66L12 44L26 64L17 62C20 72 30 80 44 82V42H28V32H44V22A11 11 0 0 1 50 2zM50 8A5 5 0 1 0 50.1 8z',
 Key:'M50 2A24 24 0 0 1 56 49V74H70V83H56V88H66V97H44V49A24 24 0 0 1 50 2zM50 14A12 12 0 1 0 50.1 14z',
 Flower:'M50 50m0 -50a17 17 0 0 1 17 20a17 17 0 1 1 13 28a17 17 0 1 1 -14 30a17 17 0 1 1 -32 0a17 17 0 1 1 -14 -30a17 17 0 1 1 13 -28a17 17 0 0 1 17 -20zM50 39A11 11 0 1 0 50.1 39z',
 Paw:'M50 48C66 48 82 68 80 82C78 96 62 94 50 90C38 94 22 96 20 82C18 68 34 48 50 48zM36 6C45 6 48 18 46 28C44 38 34 38 29 29C25 20 27 6 36 6zM64 6C73 6 75 20 71 29C66 38 56 38 54 28C52 18 55 6 64 6zM12 30C20 28 27 38 26 48C25 56 15 58 9 50C3 42 5 32 12 30zM88 30C95 32 97 42 91 50C85 58 75 56 74 48C73 38 80 28 88 30z',
 Circle:'M50 0A50 50 0 1 0 50 100A50 50 0 1 0 50 0z',Ring:'M50 0A50 50 0 1 0 50 100A50 50 0 1 0 50 0zM50 12A38 38 0 1 1 50 88A38 38 0 1 1 50 12z',
 Square:'M0 0H100V100H0z',Diamond:'M50 0L86 50L50 100L14 50z',Hexagon:'M25 6.7H75L100 50L75 93.3H25L0 50z'};
globalThis.CoinGeom=(THREE,wasm,tris)=>{
const {Manifold,CrossSection:CS}=wasm,TAU=Math.PI*2;let pool=[];const K=m=>(pool.push(m),m);
const free=()=>{pool.forEach(m=>{try{m.delete()}catch(e){}});pool=[]};
const cs=(p,r='NonZero')=>K(new CS(p.filter(q=>q.length>2),r)),ell=(a,b,n=144)=>[...Array(n)].map((_,i)=>[a*Math.cos(i/n*TAU),b*Math.sin(i/n*TAU)]);
const area=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const deg=a=>a*180/Math.PI,r3=x=>Math.round(x*1e4)/1e4;

/* ---------- drawings: every drawing becomes {w,h,layers:[{color,polys}]}, longest side 1, centred, y up ---------- */
function parseSvg(text){
  const L=new SvgLoader(),d=L.parse(text),raw=[];
  for(const p of d.paths){const st=p.userData.style||{},f=st.fill,so=st.stroke;
    const take=(polys,rule,col)=>{const c=cs(polys,rule);if(!c.isEmpty())raw.push({c,col})};
    if(f!=='none'&&f!=='transparent'&&st.fillOpacity!==0)take(p.subPaths.map(s=>s.getPoints(10).map(v=>[v.x,-v.y])),st.fillRule==='evenodd'?'EvenOdd':'NonZero','#'+p.color.getHexString());
    if(so&&so!=='none'&&so!=='transparent'&&st.strokeOpacity!==0&&st.strokeWidth>0){const tr=[];for(const s of p.subPaths){const g=SvgLoader.pointsToStroke(s.getPoints(10),st);if(!g)continue;const a=g.attributes.position.array;for(let i=0;i<a.length;i+=9){const t=[[a[i],-a[i+1]],[a[i+3],-a[i+4]],[a[i+6],-a[i+7]]];const q=area(t);if(Math.abs(q)<1e-9)continue;tr.push(q>0?t:t.reverse())}g.dispose()}
      if(tr.length){const c=new THREE.Color();try{c.setStyle(so)}catch(e){}take(tr,'NonZero','#'+c.getHexString())}}}
  if(!raw.length)return null;
  // what is painted later covers what is under it
  const by=new Map();let top=null;for(let i=raw.length-1;i>=0;i--){let {c,col}=raw[i],v=top?K(c.subtract(top)):c;top=top?K(top.add(c)):c;if(v.isEmpty())continue;by.set(col,by.has(col)?K(by.get(col).add(v)):v)}
  const b=top.bounds(),w=b.max[0]-b.min[0],h=b.max[1]-b.min[1],s=1/Math.max(w,h),ox=(b.min[0]+b.max[0])/2,oy=(b.min[1]+b.max[1])/2;
  const out=c=>K(K(c.translate([-ox,-oy])).scale([s,s])).simplify(4e-4).toPolygons().map(p=>p.map(([x,y])=>[r3(x),r3(y)]));
  return {w:w*s,h:h*s,layers:[...by].reverse().map(([color,c])=>({color,polys:out(c)})).filter(l=>l.polys.length),all:out(top)};
}
const lib={};const builtin=n=>lib[n]||(lib[n]=parseSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill-rule="${['Flower'].includes(n)?'evenodd':'evenodd'}" d="${COIN_SHAPES[n]||COIN_SHAPES.Circle}"/></svg>`));
function glyphPolys(cmds,dx,dy,rot,s){const o=[];let c=null,x=0,y=0;const co=Math.cos(rot),si=Math.sin(rot),T=(a,b)=>{a*=s;b*=-s;return [a*co-b*si+dx,a*si+b*co+dy]},add=(a,b)=>{c.push(T(a,b));x=a;y=b};
  for(const k of cmds){if(k.type==='M'){c=[];o.push(c);add(k.x,k.y)}else if(k.type==='L')add(k.x,k.y);else if(k.type==='Q'){const a=x,b=y;for(let i=1;i<=6;i++){const t=i/6,u=1-t;add(u*u*a+2*u*t*k.x1+t*t*k.x,u*u*b+2*u*t*k.y1+t*t*k.y)}}else if(k.type==='C'){const a=x,b=y;for(let i=1;i<=8;i++){const t=i/8,u=1-t;add(u*u*u*a+3*u*u*t*k.x1+3*u*t*t*k.x2+t*t*t*k.x,u*u*u*b+3*u*u*t*k.y1+3*u*t*t*k.y2+t*t*t*k.y)}}}return o}
function textCS(q){const f=coinFont(q.font),H=f.charToGlyph('H').getBoundingBox().y2||700,s=q.size/H,gs=[...(q.text||' ')].map(c=>f.charToGlyph(c)),ad=gs.map((g,i)=>(g.advanceWidth+(i+1<gs.length?f.getKerningValue(g,gs[i+1]):0))*s+(q.space||0)),tot=ad.reduce((a,b)=>a+b,0)-(q.space||0),o=[];
  let x=-tot/2;const R=Math.max(1,q.arcR);gs.forEach((g,i)=>{const w=g.advanceWidth*s,c=g.getPath(0,0,f.unitsPerEm).commands;
    if(q.arc==='none')o.push(...glyphPolys(c,x,-q.size/2,0,s));
    else{const a=(x+w/2)/R,t=q.arc==='top'?Math.PI/2-a:-Math.PI/2+a,rot=q.arc==='top'?t-Math.PI/2:t+Math.PI/2,br=q.arc==='top'?R-q.size/2:R+q.size/2,co=Math.cos(rot),si=Math.sin(rot);o.push(...glyphPolys(c,br*Math.cos(t)-w/2*co,br*Math.sin(t)-w/2*si,rot,s))}
    x+=ad[i]});
  return cs(o,'NonZero')}

function pattern(q,R){const g=Math.max(.4,q.gap),l=Math.max(.2,Math.min(q.line,q.pat==='dots'?g*1.2:g*.95)),P=[],bar=(y,a,b)=>[[a,y-l/2],[b,y-l/2],[b,y+l/2],[a,y+l/2]],rot=(c,d)=>K(c.rotate(d));
  const lines=()=>{const p=[];for(let y=-Math.ceil(R/g)*g;y<=R;y+=g)p.push(bar(y,-R,R));return cs(p)};
  switch(q.pat){
   case 'rays':{const n=Math.max(3,q.count|0);for(let i=0;i<n;i++){const a=i/n*TAU+Math.PI/2,d=TAU/n/4;P.push([[0,0],[2*R*Math.cos(a-d),2*R*Math.sin(a-d)],[2*R*Math.cos(a+d),2*R*Math.sin(a+d)]])}return cs(P)}
   case 'rings':{for(let r=g;r<R+g;r+=g){P.push(ell(r+l/2,r+l/2,96),ell(r-l/2,r-l/2,96).reverse())}return cs(P)}
   case 'lines':return rot(lines(),q.rot);
   case 'grid':{const a=lines();return rot(K(a.add(rot(a,90))),q.rot)}
   case 'dots':{let k=0;for(let y=-R;y<=R;y+=g*.866,k++)for(let x=-R+(k%2)*g/2;x<=R;x+=g)if(x*x+y*y<R*R)P.push(ell(l/2,l/2,16).map(([a,b])=>[a+x,b+y]));return rot(cs(P),q.rot)}
   case 'hex':{let k=0;const c=(g-l)/2/.866;for(let y=-R;y<=R;y+=g*.866,k++)for(let x=-R+(k%2)*g/2;x<=R;x+=g)P.push([...Array(6)].map((_,i)=>[x+c*Math.cos((i+.5)*TAU/6),y+c*Math.sin((i+.5)*TAU/6)]));return rot(K(cs([ell(R,R)]).subtract(cs(P))),q.rot)}
   case 'scales':{let k=0,acc=null;const r=g*.62;for(let y=-R;y<=R;y+=g*.5,k++){const D=[],I=[];for(let x=-R+(k%2)*g/2;x<=R;x+=g){D.push(ell(r,r,28).map(([a,b])=>[a+x,b+y]));I.push(ell(r-l,r-l,28).map(([a,b])=>[a+x,b+y]))}const d=cs(D),i=cs(I.map(p=>r-l>.05?p:[])),ring=K(d.subtract(i));acc=acc?K(K(acc.subtract(d)).add(ring)):ring}return rot(acc,q.rot)}
   case 'waves':{for(let y=-R-g;y<=R+g;y+=g){const a=[],b=[];for(let x=-R;x<=R;x+=.5){const v=y+Math.sin(x/g*Math.PI*.6)*g*.55;a.push([x,v-l/2]);b.push([x,v+l/2])}P.push([...a,...b.reverse()])}return rot(cs(P),q.rot)}
   case 'guilloche':{const n=Math.max(3,q.count|0);let acc=[];for(let i=0;i<n;i++){const e=cs([ell(R*.97,R*.42,120)]),o=K(e.subtract(K(e.offset(-l,'Round',2,24))));acc.push(rot(o,i*180/n))}return K(CS.union(acc))}
  }return cs([ell(1,1)])}

const convex=p=>{let m=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],c=p[(i+2)%p.length],z=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(z<-1e-5)return false}return true};
function outline(P){const a=P.w/2,b=P.h/2,n=P.sides,f=r=>{const N=n*Math.max(12,Math.ceil(180/n));return [...Array(N)].map((_,i)=>{const t=i/N*TAU;return [a*r(t)*Math.sin(t),b*r(t)*Math.cos(t)]}).reverse()};
  const pol=t=>{const s=TAU/n,u=((t%s)+s)%s-s/2;return Math.cos(s/2)/Math.cos(u)};let p;
  switch(P.shape){case 'poly':p=[...Array(n)].map((_,i)=>[a*Math.sin(i/n*TAU),b*Math.cos(i/n*TAU)]).reverse();break;case 'curved':p=f(t=>(pol(t)+1.2)/2.2);break;
   case 'scallop':p=f(t=>1-P.wave/100*(1-Math.abs(Math.cos(t*n/2))));break;case 'rect':p=[[-a,-b],[a,-b],[a,b],[-a,b]];break;
   case 'own':{const s=P.own&&P.own.all.length?P.own:builtin('Shield'),big=s.all.filter(q=>area(q)>0);let c=cs(big);c=K(c.scale([P.w/s.w,P.h/s.h]));const parts=c.decompose();parts.forEach(K);p=null;c=parts.sort((x,y)=>y.area()-x.area())[0]||cs([ell(a,b)]);return soft(c,P)}
   default:p=ell(a,b,180)}
  return soft(cs([p]),P)}
function soft(c,P){c=K(c.rotate(P.turn));const r=P.shape==='circle'?0:P.soft;if(r>.05){const o=K(K(c.offset(-r,'Round',2,48)).offset(r,'Round',2,48));if(!o.isEmpty())c=K(K(o.offset(r*.6,'Round',2,48)).offset(-r*.6,'Round',2,48))}return K(c.simplify(.004))}
// skin between insets of a wavy outline, vertex by vertex; null when the corners are too tight for it
function loft(p,ring){const n=p.length,nr=p.map((b,i)=>{const a=p[(i+n-1)%n],c=p[(i+1)%n],u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]],l=Math.hypot(...u),m=Math.hypot(...v);const x=[-u[1]/l,u[0]/l],y=[-v[1]/m,v[0]/m],d=1+x[0]*y[0]+x[1]*y[1];return d<.5?null:[(x[0]+y[0])/d,(x[1]+y[1])/d]});if(nr.includes(null))return null;
  const base=cs([p]);let ok=true;const rs=ring.map(([z,i])=>{const q=p.map((a,j)=>[a[0]+nr[j][0]*i,a[1]+nr[j][1]*i]);if(i>1e-4){for(let j=0;j<n&&ok;j++){const k=(j+1)%n;if((q[k][0]-q[j][0])*(p[k][0]-p[j][0])+(q[k][1]-q[j][1])*(p[k][1]-p[j][1])<=0)ok=false}if(ok&&Math.abs(K(base.offset(-i,'Round',2,48)).area()/area(q)-1)>.003)ok=false}return q});if(!ok)return null;
  const v=[],t=[];rs.forEach((q,r)=>q.forEach(a=>v.push(a[0],a[1],ring[r][0])));for(let r=0;r+1<rs.length;r++)for(let j=0;j<n;j++){const k=(j+1)%n,a=r*n+j,b=r*n+k,c=a+n,d=b+n;t.push(a,b,d,a,d,c)}
  const cap=(q,o,f)=>THREE.ShapeUtils.triangulateShape(q.map(a=>new THREE.Vector2(a[0],a[1])),[]).forEach(x=>f?t.push(o+x[0],o+x[1],o+x[2]):t.push(o+x[0],o+x[2],o+x[1]));cap(rs[0],0,false);cap(rs[rs.length-1],(rs.length-1)*n,true);
  try{const m=new wasm.Mesh({numProp:3,vertProperties:new Float32Array(v),triVerts:new Uint32Array(t)});const s=K(new Manifold(m));return s.isEmpty()||s.volume()<=0?null:s}catch(e){return null}}
const dust=m=>{const p=m.decompose();p.forEach(K);const g=p.filter(q=>q.volume()>.02);return g.length===p.length||!g.length?m:K(Manifold.compose(g))}; // drops specks left by cutting
// solid of revolution around z from [height, radius] points
const turn=(pr,n=180)=>{const v=[],t=[],m=pr.length;for(const [z,r] of pr)for(let i=0;i<n;i++)v.push(r*Math.cos(i/n*TAU),r*Math.sin(i/n*TAU),z);const lo=m*n,hi=lo+1;v.push(0,0,pr[0][0],0,0,pr[m-1][0]);
  for(let i=0;i<n;i++){const j=(i+1)%n;t.push(lo,j,i,hi,(m-1)*n+i,(m-1)*n+j);for(let k=0;k+1<m;k++){const a=k*n+i,b=k*n+j;t.push(a,b,b+n,a,b+n,a+n)}}
  const q=new wasm.Mesh({numProp:3,vertProperties:new Float32Array(v),triVerts:new Uint32Array(t)});return K(new Manifold(q))};
const ext=(c,z0,z1)=>K(K(c.extrude(z1-z0)).translate([0,0,z0]));
const SIDE={top:'Front',bot:'Back'};let oneRim=false;const rimName=k=>oneRim?'Rim':SIDE[k]+' rim';

function build(P){try{return run(P)}finally{free()}}
function run(P){
  // one rim for both sides: same width and height, so the coin sits in the middle of the ring
  oneRim=P.rimMode==='both';if(P.rimMode==='none')P={...P,top:{...P.top,rimOn:false},bot:{...P.bot,rimOn:false}};
  if(P.rimMode==='both'){const {rimW,rimH,rimSlot,rimThru,rimD,fit}=P.top,q={rimOn:true,rimW,rimH,rimSlot,rimD,fit};P={...P,top:{...P.top,...q,rimThru},bot:{...P.bot,...q,rimThru:false}}}
  // only the rim comes apart: it becomes one ring, everything inside it stays one print
  const rimSep=P.make==='parts'&&P.rimOnly&&(P.top.rimOn||P.bot.rimOn);
  if(rimSep){oneRim=true;const k=P.top.rimOn?'top':'bot';P={...P,top:{...P.top,rimThru:k==='top'},bot:{...P.bot,rimThru:k==='bot'}}}
  // a rim that turns: it always uses the front rim's settings
  const spin=P.make==='spin'?P.spinHow:null,apart=rimSep||!!spin,two=rimSep||spin==='drop';
  if(spin){oneRim=true;const {rimW,rimH,rimSlot}=P.top,q={rimOn:true,rimW,rimSlot,rimD:0,fit:0},plate=P.down==='top'?'top':'bot',hi=k=>spin==='place'&&k===plate?0:rimH;
    P={...P,holeRim:false,ipOut:false,ip:spin==='drop'?'none':P.ip,top:{...P.top,...q,rimThru:true,rimH:hi('top')},bot:{...P.bot,...q,rimThru:false,rimH:hi('bot')}}}
  const notes=[],lh=P.layer,sn=(v,min=0)=>{if(P.snap)v=Math.round(v/lh)*lh;return v<=0?0:Math.max(min?lh:0,Math.round(v*1e4)/1e4)};
  const T=Math.max(sn(P.t,1),lh*2),O=outline(P),ob=O.bounds(),W=ob.max[0]-ob.min[0],H=ob.max[1]-ob.min[1],mn=Math.min(W,H);
  /* rim and field */
  const S={};for(const k of ['top','bot']){const s=P[k];S[k]={rh:s.rimOn&&s.rimH>0?Math.min(sn(s.rimH,1),T*.35):0,rw:s.rimOn?Math.min(s.rimW,mn*.3):0}}
  if(P.snap)for(const k in S)S[k].rh=Math.floor(S[k].rh/lh+1e-6)*lh;
  const zt=T-S.top.rh,zb=S.bot.rh,core=zt-zb;
  /* colour layers through the thickness */
  let capT=core,capB=0;if(P.body!=='one'){capT=sn(P.capT,1);capB=P.body==='three'?sn(P.capB,1):0;const room=P.body==='three'?lh:0,most=Math.max(0,core-(P.body==='two'?lh:room));
    if(capT+capB>most+1e-6){const k=most/(capT+capB);capT=Math.max(lh,Math.floor(capT*k/lh+1e-6)*lh);capB=P.body==='three'?Math.max(lh,Math.floor(capB*k/lh+1e-6)*lh):0;notes.push('The colour layers are thicker than the coin, so they were made thinner.')}
    if(P.body==='two')capB=core-capT}
  const z1=zt-capT,z2=zb+capB,slotAt=z=>P.body==='one'||z>z1?P.slot:z<z2?P.slotB:P.slotC,faceSlot=k=>k==='top'||P.body==='one'?P.slot:P.slotB,sep=P.make==='parts'&&!P.rimOnly;
  if(P.make==='parts'&&P.rimOnly&&!rimSep)notes.push('This coin has no rim, so there is nothing to separate. Add a rim, or turn off "Separate the rim only".');
  let hole=null;if(P.hole!=='none'){const r=Math.min(P.holeD,mn*.7)/2;hole=P.hole==='circle'?cs([ell(r,r,72)]):K(cs([[[-r,-r],[r,-r],[r,r],[-r,r]]]).rotate(P.hole==='diamond'?45:0));
    if(P.hole==='hex')hole=cs([[...Array(6)].map((_,i)=>[r*1.1547*Math.cos(i*TAU/6),r*1.1547*Math.sin(i*TAU/6)])])}
  const op=O.toPolygons().sort((a,b)=>area(b)-area(a));let track=null;
  if(spin){let Ro=1e9;op[0].forEach((a,i)=>{const b=op[0][(i+1)%op[0].length],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/(dx*dx+dy*dy||1)));Ro=Math.min(Ro,Math.hypot(a[0]+dx*t,a[1]+dy*t))});
    const g=P.spG,rw=S.top.rw,cutIn=P.ep!=='none'&&P.ep!=='blocks'&&!P.epOut?P.epD:0,wall=rw-cutIn-.8,Ra=Ro-rw;let p;
    if(spin==='place'){const Rc=Ra-g,q=g*.414,zm=(zt+zb)/2,foot=.25,lowTop=P.down==='top';p=Math.max(0,Math.min(P.spP,core/2-.4,wall-q));
      const up=[[zb,Rc],[zm-p,Rc],[zm,Rc+p],[zm+p,Rc],[zt,Rc]],rg=[[-1,Ra],[zm-p-q,Ra],[zm,Ra+p+q],[zm+p+q,Ra],[T+1,Ra]];
      // room for the first layers to spread without welding the gap shut
      const c2=lowTop?[...up.slice(0,4),[zt-foot,Rc],[zt,Rc-foot]]:[[zb,Rc-foot],[zb+foot,Rc],...up.slice(1)];track={Ra,Rc,p,g,core:c2,ring:rg,zm}}
    else{const rh=Math.min(S.top.rh,S.bot.rh);p=Math.max(0,Math.min(P.spP,rh*1.2,wall));const Rp=Ra+p;track={Ra,Rc:Rp-g,p,g,core:[[zb,Rp-g],[zt,Rp-g]],ring:[[-1,Ra],[0,Ra],[zb,Rp],[zt,Rp],[T,Ra],[T+1,Ra]],zm:zt,pause:Math.ceil(zt/lh-1e-6)*lh}}
    track.hold=p-g}
  const field=k=>{let f=track?cs([ell(track.Ra-.02,track.Ra-.02,180)]):S[k].rw?K(O.offset(-S[k].rw,'Round',2,64)):K(O.offset(-Math.max(P.edge==='square'?0:Math.min(P.edgeS,T/2),.01),'Round',2,64));
    if(S[k].rw&&P.ip!=='none')f=inner2(f,S[k].rw);if(hole)f=K(f.subtract(P.holeRim&&S[k].rw?K(hole.offset(S[k].rw,'Round',2,48)):hole));return f};
  /* pattern on the inner edge of the rim: bumps standing into the field, or notches cut into the rim */
  function inner2(f,rw){const path=f.toPolygons().sort((a,b)=>area(b)-area(a))[0];if(!path)return f;let per=0;const sg=path.map((a,i)=>{const b=path[(i+1)%path.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),o=per;per+=l;return [a,b,l,o]});
    const n=Math.max(2,Math.round(P.ipN)),pitch=per/n,full=P.ip==='waves'||P.ip==='teeth',w=(full?pitch*.96:Math.min(P.ipW,pitch*.9))/2,out=P.ipOut,d=out?Math.min(P.ipD,mn*.2):Math.min(P.ipD,Math.max(0,rw-.7)),s=out?-1:1,ps=[];if(d<.05)return f;
    const base=P.ip==='teeth'?[[-w,-.3],[w,-.3],[w,0],[0,d],[-w,0]]:P.ip==='squares'?[[-w,-.3],[w,-.3],[w,d],[-w,d]]:[[-w,-.3],[w,-.3],...[...Array(17)].map((_,i)=>[w*Math.cos(i/16*Math.PI),d*Math.sin(i/16*Math.PI)])];
    for(let i=0;i<n;i++){const at=(i+.5)*pitch;let g=sg[0];for(const q of sg)if(q[3]<=at)g=q;const [a,b,l,o]=g,t=(at-o)/l,u=[(b[0]-a[0])/l,(b[1]-a[1])/l],m=[u[1]*s,-u[0]*s],x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,q=base.map(([e,h])=>[x+u[0]*e+m[0]*h,y+u[1]*e+m[1]*h]);ps.push(area(q)<0?q.reverse():q)}
    const add=cs(ps);return out?K(f.subtract(add)):K(f.add(add))}
  const F={top:field('top'),bot:field('bot')};
  /* body with its edge profile */
  const es=P.edge==='square'?0:P.edge==='full'?T/2:Math.min(P.edgeS,T/2,mn*.2),ring=[];
  if(!es)ring.push([0,0],[T,0]);else if(P.edge==='chamfer')ring.push([0,es],[es,0],[T-es,0],[T,es]);else if(P.edge==='vee')ring.push([0,es],[T/2,0],[T,es]);
  else{for(let i=0;i<=7;i++){const a=i/7*Math.PI/2;ring.push([es-es*Math.cos(a),es-es*Math.sin(a)])}for(let i=0;i<=7;i++){const a=i/7*Math.PI/2;ring.push([T-es+es*Math.sin(a),es-es*Math.cos(a)])}}
  let B;
  if(!es)B=ext(O,0,T);
  else if(op.length===1&&convex(op[0])){const pts=[];ring.forEach(([z,i])=>{const c=i>1e-4?K(O.offset(-i,'Miter',4,64)):O;c.toPolygons()[0]?.forEach(q=>pts.push([q[0],q[1],z]))});B=K(Manifold.hull(pts))}
  else if(op.length===1&&(B=loft(op[0],ring.filter((r,i)=>!i||r[0]-ring[i-1][0]>1e-4)))){}
  else{const at=z=>{for(let i=0;i+1<ring.length;i++)if(z<=ring[i+1][0])return ring[i][1]+(ring[i+1][1]-ring[i][1])*(z-ring[i][0])/Math.max(1e-6,ring[i+1][0]-ring[i][0]);return 0},st=Math.max(.06,Math.min(lh/2,.1)),sl=[];let z=0;
    while(z<T-1e-6){let z1=Math.min(T,z+st);const i=at((z+z1)/2);if(i<1e-4)while(z1<T-1e-6&&at(Math.min(T,z1+st/2))<1e-4)z1=Math.min(T,z1+st);sl.push(ext(i>1e-4?K(O.offset(-i,'Round',2,48)):O,z,z1));z=z1}B=K(Manifold.union(sl))}
  if(S.top.rh)B=K(B.subtract(ext(F.top,zt,T+1)));if(S.bot.rh)B=K(B.subtract(ext(F.bot,-1,zb)));
  if(hole)B=K(B.subtract(ext(hole,-1,T+1)));
  /* pattern around the edge */
  /* snap keys on the walls between separate parts. I = outline of the part that goes in, its pocket is I grown by the clearance */
  const sepP=sep||rimSep,coreIn={},shallow=new Set(),weak=new Set(),tight=[],gapOf=(x,name)=>{const g=Math.round((P.clr+x)*1e3)/1e3;if(g<-.1)tight.push(name);return g},far9=[-20,T+20];
  const wall=[],inside=(x,y)=>{let f=false;const q=op[0];for(let i=0,j=q.length-1;i<q.length;j=i++)if((q[i][1]>y)!==(q[j][1]>y)&&x<(q[j][0]-q[i][0])*(y-q[i][1])/(q[j][1]-q[i][1])+q[i][0])f=!f;return f};
  function sideKeys(I,za,zb,ext0,name,cl){if(!sepP||P.sk==='none')return null;const H=zb-za,p=P.skP,rib=P.sk==='ribs';if(H<(rib?2:3)*lh-1e-6){if(H>1e-6)shallow.add(name);return null}if(P.sk!=='ribs'&&p<=cl)weak.add(name);
    let h=rib?H:Math.max(lh,Math.min(P.skH,H-2*lh));if(!rib&&P.snap){const N=Math.round(H/lh);let m=Math.max(1,Math.round(h/lh));if((N-m)%2)m=N-m-1>=2?m+1:m>1?m-1:m;h=m*lh}let a=rib?za:za+(H-h)/2;if(!rib&&P.snap)a=za+Math.max(1,Math.round((a-za)/lh))*lh;const b=a+h;
    let spot=null;const see=(q,s,t)=>{if(spot)return;const l=Math.hypot(s[0]-q[0],s[1]-q[1]),n=[(s[1]-q[1])/l,(q[0]-s[0])/l],x=q[0]+(s[0]-q[0])*t,y=q[1]+(s[1]-q[1])*t;if(inside(x+n[0]*.4,y+n[1]*.4))spot={q:[x,y],n}};
    if(P.sk==='line')for(const c of I.toPolygons())c.forEach((q,i)=>see(q,c[(i+1)%c.length],.5));
    const marks=g=>{if(P.sk==='line')return null;const o=[];for(const c of I.toPolygons()){let per=0;const sg=c.map((q,i)=>{const s=c[(i+1)%c.length],l=Math.hypot(s[0]-q[0],s[1]-q[1]),t=per;per+=l;return [q,s,l,t]});const n=Math.min(Math.round(P.skN),Math.floor(per/(P.skW*2)));if(n<1)continue;
        for(let i=0;i<n;i++){const s=(i+.5+(P.skOne&&!i&&n>1?.28:0))/n*per;let e=sg[0];for(const q of sg)if(q[3]<=s)e=q;const t=(s-e[3])/e[2];see(e[0],e[1],t);o.push(ell(P.skW/2+g,P.skW/2+g,28).map(([x,y])=>[x+e[0][0]+(e[1][0]-e[0][0])*t,y+e[0][1]+(e[1][1]-e[0][1])*t]))}}return o.length?cs(o):cs([])};
    const G=d=>Math.abs(d)<1e-6?I:K(I.offset(d,'Round',2,48)),M=marks(0),Mw=marks(cl),on=(q,m)=>m?K(q.intersect(m)):q,A=(q)=>q.isEmpty()?null:ext(q,a,b),B2=q=>q.isEmpty()?null:rib?ext(q,ext0[0],ext0[1]):ext(q,a-.01,b+.01),lim=K(O.offset(-Math.min(es0,T/2)-.15,'Round',2,48));
    {const y=P.cutY||0,xs=[];for(const c of I.toPolygons())c.forEach((q,i)=>{const s=c[(i+1)%c.length];if((q[1]>y)!==(s[1]>y))xs.push(q[0]+(y-q[1])/(s[1]-q[1])*(s[0]-q[0]))});xs.sort((m,n)=>m-n);if(spot)wall.push({name,a,b,p,...spot,w:3,xs:xs.map((x,i)=>[x,i%2?1:-1])})}
    if(P.skOn==='in')return {insA:A(K(on(K(G(p).subtract(G(-.05))),M).intersect(lim))),pocA:B2(on(K(G(p+cl).subtract(G(0))),Mw))};
    return {pocS:A(on(K(G(cl+.25).subtract(G(-(p-cl)))),M)),insS:B2(on(K(G(.05).subtract(G(-p))),Mw))}}
  const plus=(m,x)=>x?K(m.add(x)):m,minus=(m,x)=>x?K(m.subtract(x)):m,es0=P.edge==='square'?0:P.edge==='full'?T/2:P.edgeS;
  const solids=[],zones=[];let blocks=null; // zones: which colour owns which part of the body, first one wins
  if(P.ep!=='none'){const d=P.epD,c=op[0],seg=[];let per=0;c.forEach((a,i)=>{const b=c[(i+1)%c.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);seg.push([a,b,l,per]);per+=l});
    const at=s=>{s=((s%per)+per)%per;let g=seg[0];for(const q of seg)if(q[3]<=s)g=q;const [a,b,l,o]=g,t=(s-o)/l,u=[(b[0]-a[0])/l,(b[1]-a[1])/l];return {p:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],u,n:[u[1],-u[0]]}};
    const n=Math.round(P.epN),w=Math.min(P.epW,per/n*(P.ep==='notch'||P.ep==='blocks'?.9:.96)),r=Math.max(w/2,(w*w/4+d*d)/(2*d)),out=P.epOut,sg=out?-1:1;
    const on=i=>!P.epGroup||Math.floor(i/n*P.epGroup*2+1e-9)%2===0;
    if(P.ep==='reeds'||P.ep==='notch'){const ps=[];for(let i=0;i<n;i++){if(P.ep==='reeds'&&!on(i))continue;const q=at(i/n*per),e=sg*(r-d);ps.push(ell(r,r,P.ep==='notch'?48:20).map(([x,y])=>[x+q.p[0]+q.n[0]*e,y+q.p[1]+q.n[1]*e]))}
      if(ps.length){const c=cs(ps);B=out?K(B.add(ext(c,Math.min(es,T*.4),T-Math.min(es,T*.4)))):K(B.subtract(ext(c,-1,T+1)))}}
    else if(P.ep==='rope'||P.ep==='dots'){const L=3*T+4,unit=P.ep==='rope'?K(K(Manifold.cylinder(L,r,r,14,true)).rotate([0,0,0])):K(Manifold.sphere(r,20)),ms=[];
      for(let i=0;i<n;i++){if(!on(i))continue;const q=at(i/n*per),e=sg*(r-d),m=new THREE.Matrix4(),a=P.ep==='rope'?Math.PI/5:0,ca=Math.cos(a),sa=Math.sin(a);m.makeBasis(new THREE.Vector3(q.n[0],q.n[1],0),new THREE.Vector3(q.u[0]*ca,q.u[1]*ca,-sa),new THREE.Vector3(q.u[0]*sa,q.u[1]*sa,ca)).setPosition(q.p[0]+q.n[0]*e,q.p[1]+q.n[1]*e,T/2);ms.push(K(unit.transform(m.elements)))}
      if(ms.length){let u=K(Manifold.union(ms));if(out){const z=Math.min(es,T*.4);u=K(K(u.trimByPlane([0,0,1],z)).trimByPlane([0,0,-1],-(T-z)));B=K(B.add(u))}else B=K(B.subtract(u))}}
    else if(P.ep==='band'){const bw=Math.min(w,T*.8),a=sn(T/2-bw/2),b=Math.max(a+lh,sn(T/2+bw/2));const shell=out?K(K(O.offset(d,'Round',2,64)).subtract(K(O.offset(-.5)))):K(K(O.offset(3,'Round',2,64)).subtract(K(O.offset(-d,'Round',2,64))));B=out?K(B.add(ext(shell,a,b))):K(B.subtract(ext(shell,a,b)))}
    else if(P.ep==='blocks'){const ps=[],R=W+H;for(let i=0;i<n;i++){const a=i/n*TAU+Math.PI/2,h=w/mn;ps.push([[0,0],[R*Math.cos(a-h),R*Math.sin(a-h)],[R*Math.cos(a),R*Math.sin(a)],[R*Math.cos(a+h),R*Math.sin(a+h)]])}
      blocks=K(cs(ps).intersect(K(K(O.offset(2)).subtract(K(O.offset(-d,'Round',2,64))))));const g=sep?gapOf(P.epFit,'Edge blocks'):0,sk=sep&&sideKeys(blocks,zb,zt,far9,'Edge blocks',g)||{};zones.push({id:sep?'blocks':'s'+P.epSlot,slot:P.epSlot,name:'Edge blocks',kind:'block',reg:minus(plus(ext(blocks,-1,T+1),sk.insA),sk.insS),wide:sep?minus(plus(ext(g?K(blocks.offset(g)):blocks,-1,T+1),sk.pocA),sk.pocS):null})}
    if(!out&&P.ep!=='blocks')for(const k of ['top','bot'])if(S[k].rw&&d>=S[k].rw-.3){notes.push('The edge pattern cuts almost through the rim. Make it shallower or the rim wider.');break}
  }
  const bodyMid=K(B.slice((zt+zb)/2)).toPolygons();
  const thru={top:S.top.rw>0&&P.top.rimThru,bot:S.bot.rw>0&&P.bot.rimThru},part=k=>P.body==='one'||k==='top'?'F':'B',idOf=(slot,p)=>sep?p:'s'+slot;let un=0;
  if(track){const all=ext(K(O.offset(12)),-1,T+1),at=track.Rc,I=cs([ell(spin==='drop'?track.Ra-track.g-.1:track.Rc,spin==='drop'?track.Ra-track.g-.1:track.Rc,180)]);coreIn.top=coreIn.bot=I;
    zones.push({id:'ring',slot:P.top.rimSlot,name:'Rim',kind:'rim',top:true,reg:K(all.subtract(turn(track.ring))),wide:K(all.subtract(turn(track.core)))});
    wall.push({name:'Spinning track',q:[at,0],n:[1,0],a:spin==='drop'?zt-1:track.zm-.01,b:spin==='drop'?zt+.2:track.zm+.01,w:Math.max(4,2*track.p+2.6),xs:[]});
    if(track.hold<.25)notes.push(`The track holds the coin by only ${Math.max(0,track.hold).toFixed(2)} mm, so it may fall out. ${spin==='drop'?'Make the rim higher or wider, or the gap smaller.':'Make the rim wider, the coin thicker, or the gap smaller.'}`);
    if(spin==='place'&&P.spG<.2)notes.push('A gap under 0.2 mm often welds shut when the coin and rim print together.');
    if(spin==='place'&&P.top.rimH+P.bot.rimH>0)notes.push(`Printed together, the rim can only stand up on the ${P.down==='top'?'back':'front'}. The side on the plate is flat, so the coin does not print over air.`);
    if(spin==='drop'){notes.push(`Print the coin first. Pause the rim when it is ${track.pause.toFixed(2)} mm high, after layer ${Math.round(track.pause/lh)}. Drop the coin in, check that nothing sticks up, then resume.`);if(P.top.items.some(q=>!q.hide&&q.mode==='raise')||P.down==='top'&&P.bot.items.some(q=>!q.hide&&q.mode==='raise'))notes.push('Raised shapes stick up above the pause height, so the nozzle can hit them. Use flush, sunken or engraved shapes on the side facing up.')}}
  for(const k of track?[]:['top','bot'].sort((a,b)=>thru[b]-thru[a])){if(!S[k].rw)continue;const up=k==='top',d=thru[k]?0:Math.min(sn(P[k].rimD),core),sl=P[k].rimSlot;
    if(!thru[k]&&S[k].rh+d<1e-6)continue;
    const z=thru[k]?(up?-1:T+1):(up?zt-d:zb+d),e=up?T+1:-1,big=K(O.offset(12)),cut=f=>ext(K(big.subtract(f)),Math.min(z,e),Math.max(z,e)),own=sl!==faceSlot(k)||thru[k];
    const walls=(sep&&own||rimSep)&&(d||thru[k])&&(sep||thru[k]),g=walls?gapOf(P[k].fit,rimName(k)):0,I=g?K(F[k].offset(-g,'Round',2,64)):F[k],sk=walls&&sideKeys(I,thru[k]?zb:up?zt-d:zb,thru[k]?zt:up?zt:zb+d,far9,rimName(k),g)||{};
    if(walls)for(const q of thru[k]?['top','bot']:[k])coreIn[q]=coreIn[q]?K(coreIn[q].intersect(I)):I;
    // here the field goes in and the rim is the pocket
    zones.push({id:rimSep&&thru[k]?'ring':idOf(sl,own?'rim'+k:part(k)),slot:sl,name:rimName(k),kind:'rim',top:up,reg:plus(minus(cut(F[k]),sk.pocA),sk.pocS),wide:plus(minus([thru[k]||up?[zt,T+1]:0,thru[k]||!up?[-1,zb]:0].filter(Boolean).reduce((m,[z0,z9])=>K(m.add(ext(K(big.subtract(K(F[k].offset(-.02,'Round',2,64)))),z0,z9))),cut(I)),sk.insA),sk.insS)})} // outside the field the cut reaches a hair further in, so no skin is left standing along the rim wall
  if(apart&&blocks){const i=zones.findIndex(z=>z.kind==='block'),b=zones[i],ring=zones.find(z=>z.id==='ring'); // colour blocks belong to the ring, or to the coin where they reach inside it
    zones.splice(i,1,{...b,id:'ringb',reg:K(b.reg.intersect(ring.reg))},{...b,reg:K(b.reg.subtract(ring.wide||ring.reg))})}
  const slabs=(id,slot,name,a,b,top)=>zones.push({id:idOf(slot,id),slot,name,kind:'base',top,layer:true,reg:K(K(Manifold.cube([4*R0,4*R0,b-a],true)).translate([0,0,(a+b)/2]))}),R0=W+H+40;
  if(P.body==='one')slabs('F',P.slot,'Coin',-1,T+1);else{slabs('F',P.slot,'Front layer',z1,T+1,true);if(P.body==='three')slabs('C',P.slotC,'Centre layer',z2,z1);slabs('B',P.slotB,'Back layer',-1,z2)}
  for(const id of [...new Set(zones.map(z=>z.id))]){const me=zones.filter(z=>z.id===id),others=[];
    zones.forEach((z,i)=>{if(z.id===id)return;let g=z.wide||z.reg;zones.slice(0,i).filter(q=>q.id===id).forEach(q=>g=K(g.subtract(q.reg)));others.push(g)});
    const f=me.find(z=>z.kind==='base')||me[0],at=zones.indexOf(me[0]),first=zones.slice(0,at).map(z=>z.wide||z.reg),cutAll=(m,l)=>l.reduce((a,q)=>K(a.subtract(q)),m);
    const m=me.length===1?cutAll(K(B.intersect(me[0].reg)),first):others.length?K(B.subtract(K(Manifold.union(others)))):B;if(!m.isEmpty())solids.push({id,slot:f.slot,m,name:f.name,kind:f.kind,top:f.top})}
  solids.sort((a,b)=>(a.kind!=='base')-(b.kind!=='base'));

  /* layers drawn on each side */
  const view={top:[],bot:[]},R=Math.hypot(W,H)/2+1,flat2=(q,k)=>{let c;
    if(q.kind==='pattern')c=pattern(q,R);
    else if(q.kind==='beads'){const path=K((k==='top'?F.top:mir(F.bot)).offset(-(q.inset+q.size/2),'Round',2,64)).toPolygons().sort((a,b)=>area(b)-area(a))[0],ps=[];if(!path)return null;let per=0;const sg=path.map((a,i)=>{const b=path[(i+1)%path.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),o=per;per+=l;return [a,b,l,o]});const n=Math.max(3,q.count|0);for(let i=0;i<n;i++){const s=i/n*per;let g=sg[0];for(const e of sg)if(e[3]<=s)g=e;const t=(s-g[3])/g[2];ps.push(ell(q.size/2,q.size/2,20).map(([x,y])=>[x+g[0][0]+(g[1][0]-g[0][0])*t,y+g[0][1]+(g[1][1]-g[0][1])*t]))}c=cs(ps)}
    else{if(q.kind==='text')c=textCS(q);else{const s=q.svg||builtin(q.shape),pl=q.svg&&q.only>=0&&s.layers[q.only]?s.layers[q.only].polys:s.all;c=K(cs(pl).scale([q.size,q.size]))}
      if(q.flip)c=K(c.mirror([1,0]));if(q.rot)c=K(c.rotate(q.rot));if(q.grow)c=K(c.offset(q.grow,'Round',2,24));
      const n=q.rep|0;if(n>1){const a=[];for(let i=0;i<n;i++)a.push(K(K(c.translate([0,q.repR])).rotate(-i*360/n)));c=K(CS.union(a))}
      if(q.x||q.y)c=K(c.translate([q.x,q.y]))}
    return K(c.intersect(k==='top'?Fx.top:mir(Fx.bot)))},mir=c=>K(c.mirror(P.turnBack==='coin'?[0,1]:[1,0]));
  const Fx={},other={top:'bot',bot:'top'};for(const k in F){Fx[k]=S[k].rw?K(F[k].offset(.02,'Miter',2,8)):F[k];if(thru[other[k]])Fx[k]=K(Fx[k].intersect(K(F[other[k]].offset(.02,'Miter',2,8))));if(coreIn[k])Fx[k]=K(Fx[k].intersect(coreIn[k]))} // a hair under the rim, so the two fuse
  const items=[];
  for(const k of ['bot','top']){const L=P[k].items.filter(q=>!q.hide).map(q=>({q,c:flat2(q,k)})).filter(x=>x.c&&!x.c.isEmpty());
    const solid=L.filter(x=>x.q.kind!=='pattern'&&x.q.kind!=='beads');
    L.forEach(x=>{if(x.q.kind==='pattern'){const cl=solid.map(s=>s.c);if(cl.length&&x.q.clear>=0)x.c=K(x.c.subtract(K(K(CS.union(cl)).offset(x.q.clear,'Round',2,24))));const bd=L.filter(s=>s.q.kind==='beads').map(s=>s.c);if(bd.length)x.c=K(x.c.subtract(K(K(CS.union(bd)).offset(.4,'Round',2,16))))}});
    L.forEach(x=>{if(x.c.isEmpty())return;view[k].push({id:x.q.id,polys:x.c.toPolygons(),slot:x.q.slot,mode:x.q.mode,thru:x.q.thru,kind:x.q.kind});items.push({k,q:x.q,c:k==='top'?x.c:mir(x.c),v:view[k][view[k].length-1]})})}
  let deep={top:0,bot:0};
  // later wins. A shape that goes right through must not swallow what is drawn on the other side, and open holes stay open
  const hol=i=>i.q.thru&&i.q.mode==='engrave',tops=items.filter(i=>i.k==='top'&&!hol(i)),lead=tops.reduce((n,i,j)=>i.q.thru?j+1:n,0);
  for(const {k,q,c,v} of [...tops.slice(0,lead),...items.filter(i=>i.k==='bot'&&!hol(i)),...tops.slice(lead),...items.filter(hol)]){const top=k==='top';
    const raise=q.mode==='raise',h=raise?sn(q.h,1):q.mode==='sink'?-sn(q.recess,1):0;let d=sn(q.d,raise?0:1);
    if(!q.thru)d=Math.min(d,core);const fill=q.mode!=='engrave'&&(q.thru||d+h>1e-6);
    if(q.mode==='sink'&&!fill)notes.push(`${q.name}: the colour sits deeper than the pocket, so only an empty pocket is left. Make "Depth inside" larger.`);
    if(!q.thru)deep[k]=Math.max(deep[k],d);
    const z=top?zt:zb,s=top?1:-1,a=q.thru?(top?zb:zt):z-s*d,b=z+s*h,far=top?T+20:-20,aa=q.thru&&!fill?(top?-20:T+20):a;
    const X=(c,p,e)=>ext(c,Math.min(p,e),Math.max(p,e)),same=q.slot===faceSlot(k)&&!q.thru,clr=fill&&sep&&!same&&(d>0||q.thru)?gapOf(q.fit,q.name):0;v.floor=slotAt(z-s*(d+1e-4));const id=idOf(q.slot,same?part(k):'i'+un++);
    const e=q.mode==='sink'?b:z,sk=fill&&!same&&sep&&(d>0||q.thru)&&sideKeys(c,Math.min(a,e),Math.max(a,e),q.thru?far9:top?[a,T+20]:[-20,a],q.name,clr)||{};
    if(d>0||q.thru||raise){const cut=minus(plus(X(clr?K(c.offset(clr,'Round',2,24)):c,aa,far),sk.pocA),sk.pocS);solids.forEach(o=>{if(fill&&o.id===id){o.m=K(o.m.subtract(X(c,b,far)));return}o.m=K(o.m.subtract(cut))})}
    if(fill&&Math.abs(b-a)>1e-6){const m=minus(plus(X(c,a,b),sk.insA),sk.insS),o=solids.find(x=>x.id===id);if(o)o.m=K(o.m.add(m));else solids.push({id,slot:q.slot,m,name:`${SIDE[k]} ${q.name}`,kind:'item',top})}
  }
  if(items.some(i=>i.k==='top'&&!i.q.thru)&&items.some(i=>i.k==='bot'&&!i.q.thru)&&deep.top+deep.bot>=core-1e-6)notes.push(`Front and back shapes meet in the middle (${deep.top.toFixed(1)} + ${deep.bot.toFixed(1)} mm in a ${core.toFixed(1)} mm core). Make them shallower or the coin thicker.`);
  const thin=items.find(i=>i.q.kind==='pattern'&&!['rays'].includes(i.q.pat)&&(i.q.line<.42||(i.q.gap-i.q.line<.42&&i.q.pat!=='dots')));if(thin)notes.push(`${thin.q.name}: lines or gaps under 0.42 mm may vanish with a 0.4 mm nozzle.`);

  /* merge what shares a filament */
  let bodies=solids.filter(s=>!s.m.isEmpty()&&s.m.volume()>.02).map(s=>({...s,side:s.top,m:dust(K(s.m.setTolerance(.002)))}));
  const bb=bodies.reduce((a,b)=>{const q=b.m.boundingBox();return [Math.min(a[0],q.min[2]),Math.max(a[1],q.max[2])]},[9,0]);
  const zMid=P.body==='two'&&P.splitAt?z1:P.snap?Math.round(T/2/lh)*lh:T/2;
  /* how it goes on the plate */
  const I=new THREE.Matrix4(),flip=new THREE.Matrix4().makeRotationX(Math.PI),units=[],low=(ms,M)=>{const t=ms.map(b=>({...b,m:K(b.m.transform(M.elements))})).filter(b=>!b.m.isEmpty()&&b.m.volume()>.005);let z=1e9;t.forEach(b=>z=Math.min(z,b.m.boundingBox().min[2]));return t.map(b=>({...b,m:K(b.m.translate([0,0,-z]))}))};
  run.key=null;const half=P.halves&&P.make==='ams',inRing=b=>b.id==='ring'||b.id==='ringb';
  if(shallow.size)notes.push(`Too shallow for snap keys: ${[...shallow].join(', ')}. ${P.sk==='ribs'?'Upright ribs need walls of at least 2 layers':'Snap keys need walls of at least 3 layers'}, so make them deeper or let them go right through.`);
  if(weak.size)notes.push(`The keys on ${[...weak].join(', ')} stick out less than the gap, so they will not click. Let them stick out more, or make the gap smaller.`);
  if(tight.length)notes.push(`Very tight: ${tight.join(', ')} ${tight.length>1?'are':'is'} more than 0.1 mm larger than the pocket on every side and may not go in.`);
  let open=null,parted=null;
  if((sep||apart)&&bodies.length>1){const st=Math.max(5,mn*.2),lv=b=>apart?(inRing(b)?1.6:0):b.id==='rimtop'?3:b.id==='rimbot'?-3:b.id==='blocks'?4:b.kind==='item'?(b.top?2:-2):b.id==='F'&&P.body!=='one'?1:b.id==='B'?-1:0;open=bodies.map(b=>({slot:b.slot,tris:tris(K(b.m.translate([0,0,lv(b)*st-T/2])))}))}
  if(half){
    const t=bodies.map(b=>({...b,m:K(b.m.trimByPlane([0,0,1],zMid))})),b=bodies.map(b=>({...b,m:K(b.m.trimByPlane([0,0,-1],-zMid))})),H2={top:t,bot:b},loose=[];
    const kind=P.key,fil=kind==='filament',fixed=!fil&&(kind==='dimples'||P.keyHow==='fixed'),male=P.keyOn,female=male==='top'?'bot':'top';let stands=null;
    if(kind!=='none'){
      const room={top:zt-deep.top-zMid-.4,bot:zMid-zb-deep.bot-.4},cl=P.keyClr;let h=Math.min(P.keyH,(fixed?room[female]:Math.min(room.top,room.bot))-Math.max(cl,.1));if(P.snap&&kind!=='dimples')h=Math.floor(h/lh+1e-6)*lh;
      if(h<(kind==='dimples'?.3:Math.min(.4,lh*2)))notes.push('There is no room for registration keys between the two faces, so the halves are plain. Make the coin thicker or the shapes shallower.');
      else{
        const hr=mn/2,R=hr*P.keyR/100,r=(fil?1.75:P.keyD)/2,n=Math.round(P.keyN),one=P.keyOne;
        let clipTo=K(O.offset(-1.2,'Round',2,48));if(hole)clipTo=K(clipTo.subtract(K(hole.offset(1.2,'Round',2,24))));
        const round=kind==='ring'||kind==='tracks'?[]:[...Array(n)].map((_,i)=>{const a=Math.PI/2+i*TAU/n+(one&&!i&&n>1?TAU/n*.22:0);return [R*Math.cos(a),R*Math.sin(a),a]});
        const base=kind==='ring'?[(()=>{let g=K(cs([ell(R+r,R+r,120)]).subtract(cs([ell(Math.max(.2,R-r),Math.max(.2,R-r),120)])));if(one)g=K(g.subtract(cs([[[0,0],[4*hr*Math.cos(1.35),4*hr*Math.sin(1.35)],[4*hr*Math.cos(1.8),4*hr*Math.sin(1.8)]]])));return g})()]
          :kind==='tracks'?[...Array(n)].map((_,i)=>{let y=n===1?0:-R+i*2*R/(n-1);if(one&&i===n-1)y-=n===1?-R*.4:R*Math.min(.3,.8/(n-1));const l=Math.sqrt(Math.max(1,hr*hr-y*y))-2.4;return cs([[[-l,y-r],[l,y-r],[l,y+r],[-l,y+r]]])})
          :kind==='spokes'?round.map(([x,y,a])=>K(cs([[[R*.35,-r],[R+r,-r],[R+r,r],[R*.35,r]]]).rotate(deg(a))))
          :kind==='blocks'?round.map(([x,y,a])=>K(K(cs([[[-r,-r],[r,-r],[r,r],[-r,r]]]).rotate(deg(a))).translate([x,y])))
          :round.map(([x,y])=>cs([ell(r,r,32).map(([a,b])=>[a+x,b+y])]));
        const prism=(list,g,z0,z1)=>{const q=K(K(CS.union(list.map(s=>g?K(s.offset(g,'Round',2,24)):s))).intersect(clipTo));return q.isEmpty()?null:ext(q,Math.min(z0,z1),Math.max(z0,z1))};
        const dome=(g,up)=>{const a=r+g,y=h+g,Q=(a*a+y*y)/(2*y),s=up?1:-1;return K(K(Manifold.union(round.map(([x,yy])=>K(K(Manifold.sphere(Q,72)).translate([x,yy,zMid-s*(Q-y)]))))).intersect(ext(clipTo,up?zMid:zMid-9,up?zMid+9:zMid)))};
        const drill=(k,m)=>{if(m)H2[k].forEach(b=>b.m=K(b.m.subtract(m)))};
        if(fixed){const up=male==='bot',s=up?1:-1;drill(female,kind==='dimples'?dome(cl,up):prism(base,cl,zMid-s*.01,zMid+s*(h+Math.max(cl,.1))));
          const m=kind==='dimples'?dome(0,up):prism(base,0,zMid,zMid+s*h);stands=male;
          if(m){const sl=slotAt(zMid-s*1e-3),o=H2[male].find(b=>b.slot===sl&&!b.m.isEmpty());if(o)o.m=K(o.m.add(m));else H2[male].push({slot:sl,name:'Keys',m})}}
        else{const dp=h+.1;drill('top',prism(base,cl,zMid-.01,zMid+dp));drill('bot',prism(base,cl,zMid-dp,zMid+.01));
          if(!fil)base.forEach(q=>{const m=prism([q],0,zMid-h,zMid+h);if(m)loose.push({slot:slotAt(zMid-1e-3),name:'Loose key',m})})}
        wall.push({name:'Between the halves',a:zMid,b:zMid+h,w:Math.max(4,2*r+2.5),xs:[],...(kind==='ring'?{q:[0,-R],n:[0,-1]}:kind==='tracks'?{q:[0,n===1?(one?R*.4:0):-R],n:[0,1]}:{q:[round[0][0],round[0][1]],n:[Math.cos(round[0][2]),Math.sin(round[0][2])]})});
        run.key={h,n:kind==='ring'?1:n,fixed,fil}}}
    const face=k=>stands===k?true:P.down==='top'; // keys cannot stand against the plate
    units.push({name:'Front half',k:'top',faceDown:face('top'),b:low(t,face('top')?flip:I)},{name:'Back half',k:'bot',faceDown:face('bot'),b:low(b,face('bot')?I:flip)});loose.forEach(q=>units.push({name:'Loose key',b:low([q],I)}));
    const sh=W/2+2,tr=(m,M)=>tris(K(m.transform(M.elements)));parted=[...t,...b,...loose].filter(q=>!q.m.isEmpty());
    open=[...b,...loose].filter(q=>!q.m.isEmpty()).map(q=>({slot:q.slot,tris:tr(q.m,new THREE.Matrix4().makeTranslation(-sh,0,-zMid))})).concat(t.filter(q=>!q.m.isEmpty()).map(q=>({slot:q.slot,tris:tr(q.m,new THREE.Matrix4().makeTranslation(sh,0,zMid).multiply(flip))})));
  }
  else if(two){const M=P.down==='top'?flip:I;units.push({name:'Coin',b:low(bodies.filter(b=>!inRing(b)),M)},{name:'Rim',b:low(bodies.filter(inRing),M)})}
  else if(sep)bodies.forEach(b=>units.push({name:b.name,b:low([b],b.kind==='item'?(b.side?I:flip):P.down==='top'?flip:I)}));
  else units.push({name:'Coin',b:low(bodies,P.down==='top'?flip:I)});
  /* relief that would print over air */
  if(!half){const k=P.down==='top'?'top':'bot',s=S[k],own=P[k].rimSlot!==faceSlot(k)||thru.top||thru.bot,rimUp=s.rh&&!(sep&&own)&&!apart,ra=items.some(i=>i.k===k&&i.q.mode==='raise'&&!(sep&&i.q.slot!==faceSlot(k)));
    if(rimUp||ra)notes.push(`The ${SIDE[k].toLowerCase()} lies on the plate and has ${rimUp?'a rim':'raised shapes'}, so the field above prints over air. ${apart?'Use flush or engraved shapes on that side, or turn the coin over if the other side is flat.':sep?rimUp?'Let the rim go right through, so it becomes its own ring.':'Give the raised shapes their own colour, or use supports.':'Choose "Two halves" or "Separate parts", or use flush or engraved shapes there.'}`)}
  else for(const u of units)if(u.faceDown&&(S[u.k].rh||items.some(i=>i.k===u.k&&i.q.mode==='raise')))notes.push(`The ${SIDE[u.k].toLowerCase()} half prints with its face on the plate${P.down==='top'?'':' because the keys stand on it'}, but that face has a rim or raised shapes, so the field prints over air. ${P.down==='top'?'Put the cut faces down, or use flat faces.':'Put the keys on the other half, or use loose keys.'}`);
  const count=us=>{const q=us.flatMap(u=>u.b.map(b=>({slot:b.slot,m:b.m,bb:b.m.boundingBox()}))),layers=[],nL=Math.ceil(Math.max(...q.map(b=>b.bb.max[2]))/lh-1e-4);
    for(let i=0;i<nL;i++){const z=(i+.5)*lh,set=new Set();for(const b of q){if(set.has(b.slot)||b.bb.max[2]<=z||b.bb.min[2]>=z)continue;if(K(b.m.slice(z)).area()>.03)set.add(b.slot)}layers.push([...set].sort())}
    let sw=0,last=null;layers.forEach((s,i)=>{if(!s.length)return;sw+=last===null?s.length-1:s.includes(last)?s.length-1:s.length;const nx=layers[i+1]||[],c=s.filter(x=>x!==last||s.length===1);last=c.find(x=>nx.includes(x))??c[0]});return {layers,sw}};
  const {layers,sw}=count(two?units.slice(0,1):units),swAll=sw+(two?count(units.slice(1)).sw:0); // the rim has a plate of its own
  const sec=(parted||bodies).map(b=>{const c=K(b.m.rotate([90,0,0]));return {slot:b.slot,polys:K(c.slice(P.cutY||0)).toPolygons().map(p=>p.map(([x,y])=>[x,-y]))}});
  /* close-ups of one key on each wall, cut straight across it */
  const close=wall.slice(0,4).map(k=>{const M=new THREE.Matrix4().makeRotationX(Math.PI/2).multiply(new THREE.Matrix4().makeRotationZ(-Math.atan2(k.n[1],k.n[0]))).multiply(new THREE.Matrix4().makeTranslation(-k.q[0],-k.q[1],0)),e=k.w/2+1,win=cs([[[-e,-30],[e,-30],[e,30],[-e,30]]]);
    return {name:k.name,w:k.w,z:(k.a+k.b)/2,polys:(parted||bodies).map(b=>({slot:b.slot,polys:K(K(K(b.m.transform(M.elements)).slice(0)).intersect(win)).toPolygons().map(p=>p.map(([x,y])=>[x,-y]))})).filter(b=>b.polys.length)}});
  const inner=k=>thru[other[k]]?K(F[k].intersect(F[other[k]])):F[k],edgeSlot=k=>thru.top?P.top.rimSlot:thru.bot?P.bot.rimSlot:S[k].rw&&(S[k].rh>0||sn(P[k].rimD)>0)?P[k].rimSlot:null;
  const out={notes,close,wall:wall.map(({xs,a,b,p})=>({xs,a,b,p})),W,H,T,zt,zb,total:bb[1]-bb[0],z0:bb[0],layers,swaps:sep?0:sw,swapsAll:sep?0:swAll,sec,half,sep,rimSep:two,apart,spin:spin&&{how:spin,hold:track.hold,pause:track.pause,p:track.p,Ra:track.Ra,Rc:track.Rc},key:run.key,open,capT,capB,
    bodies:bodies.map(b=>({ring:inRing(b),slot:b.slot,name:b.name,vol:b.m.volume(),tris:tris(b.m)})),
    units:units.map(u=>({name:u.name,bodies:u.b.map(b=>({slot:b.slot,name:b.name,tris:tris(b.m),vol:b.m.volume()})),bb:u.b.reduce((a,b)=>{const q=b.m.boundingBox();return {min:a.min.map((v,i)=>Math.min(v,q.min[i])),max:a.max.map((v,i)=>Math.max(v,q.max[i]))}},{min:[1e9,1e9,1e9],max:[-1e9,-1e9,-1e9]}),shadow:[...u.b].sort((a,b)=>(P.body==='one'?0:a.m.boundingBox().max[2]-b.m.boundingBox().max[2])||b.m.volume()-a.m.volume()).map(b=>({slot:b.slot,polys:K(b.m.project()).toPolygons()}))})),
    view:{top:{items:view.top,slot:faceSlot('top'),edge:edgeSlot('top'),sunk:S.top.rh>0,field:inner('top').toPolygons(),body:bodyMid},bot:{items:view.bot,slot:faceSlot('bot'),edge:edgeSlot('bot'),sunk:S.bot.rh>0,field:mir(inner('bot')).toPolygons(),body:K(mir(cs(bodyMid,'EvenOdd'))).toPolygons()}},blocks:blocks?{top:K(blocks.intersect(O)).toPolygons(),bot:K(mir(K(blocks.intersect(O)))).toPolygons()}:null};
  for(const i of items)if(i.q.thru){const o=i.k==='top'?'bot':'top';out.view[o].items[i.q.mode==='engrave'?'push':'unshift']({id:null,polys:K(i.k==='top'?mir(i.c):i.c).toPolygons(),slot:i.q.slot,mode:i.q.mode==='engrave'?'engrave':'flush',thru:true,ghost:true})}
  /* plates */
  const place=[];let pl=0,x=4,y=4,row=0,key=null;const g=P.space;
  const jobs=[];units.forEach((u,i)=>{for(let n=0;n<P.qty;n++)jobs.push(i)});if(two)jobs.sort((a,b)=>a-b);if(sep)jobs.sort((a,b)=>units[a].b[0].slot-units[b].b[0].slot||a-b);
  let big=false;for(const i of jobs){const b=out.units[i].bb,w=b.max[0]-b.min[0],h=b.max[1]-b.min[1],k=sep?units[i].b[0].slot:two?i:0;if(w>P.bedX-8||h>P.bedY-8)big=true;
    if(key!==null&&k!==key){pl++;x=y=4;row=0}key=k;if(x+w>P.bedX-4&&x>4){x=4;y+=row+g;row=0}if(y+h>P.bedY-4&&y>4){pl++;x=y=4;row=0}
    place.push({u:i,plate:pl,x:x-b.min[0]-P.bedX/2,y:y-b.min[1]-P.bedY/2});x+=w+g;row=Math.max(row,h)}
  // centre each plate
  for(let p=0;p<=pl;p++){const q=place.filter(o=>o.plate===p);let a=1e9,b=-1e9,c=1e9,d=-1e9;q.forEach(o=>{const z=out.units[o.u].bb;a=Math.min(a,o.x+z.min[0]);b=Math.max(b,o.x+z.max[0]);c=Math.min(c,o.y+z.min[1]);d=Math.max(d,o.y+z.max[1])});q.forEach(o=>{o.x-=(a+b)/2;o.y-=(c+d)/2})}
  if(big)notes.push('The coin is larger than the bed.');out.place=place;out.plates=pl+1;
  out.vol=out.units.reduce((s,u)=>s+u.bodies.reduce((a,b)=>a+b.vol,0),0)*P.qty;
  return out;
}
const parse=t=>{try{return parseSvg(t)}finally{free()}};
Object.keys(COIN_SHAPES).forEach(n=>{try{builtin(n)}finally{free()}});
// shared with the plaque maker
return {build,parseSvg:parse,builtin:n=>lib[n],h:{outline,textCS,pattern,builtin,free}};
};
