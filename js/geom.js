/* Star geometry engine. All units mm. World: x right, y up, z towards the viewer (front).
   Every face carries a local frame: local z=0 is the OUTER surface, z=t the inner surface. */
globalThis.StarGeom=(THREE,wasm)=>{
const {Manifold}=wasm, V3=THREE.Vector3, M4=THREE.Matrix4, EPS=0.01;
const v3=(x,y,z)=>new V3(x,y,z), key=p=>[p.x,p.y,p.z].map(c=>Math.round(c*200)).join();
const deg=a=>a*180/Math.PI;
let pool=[]; const K=m=>(pool.push(m),m);

/* ---------- 1. the shape ---------- */
function layout(P){
  const notes=[], N=P.n, phi=Math.PI/N, R=P.len;
  let W=P.wid, w=P.mWid, r, al, Rm=P.mLen;
  const between=P.minor==='between', atop=P.minor==='atop';
  const solve=()=>{ if(between){al=Math.atan2(W*Math.sin(phi),w+W*Math.cos(phi)); r=W/(2*Math.sin(al))} else {al=phi; r=W/(2*Math.sin(phi))} };
  solve();
  let f=Math.min(1, .85*R/(r*Math.cos(al))); if(between) f=Math.min(f,.85*Rm/(r*Math.cos(phi-al)));
  if(f<.999){W*=f;w*=f;solve();notes.push(`Arms are limited to ${W.toFixed(0)} mm wide here, so they keep a point.`)}
  const H=P.dep/2, start=Math.PI/2+(P.up==='gap'?phi:0);
  const arms=[];
  for(let i=0;i<N;i++){
    arms.push({dir:start+i*2*phi,R,al,r,minor:false});
    if(between) arms.push({dir:start+(2*i+1)*phi,R:Rm,al:phi-al,r,minor:true});
  }
  const p=Math.pow(2.3,P.curve/100), b=(1-P.sharp/100)*.45;
  const g=p===1?null:p;
  const prof=a=>{ // ridge height / half-width along one arm
    const x0=a.r*Math.cos(a.al), y0=a.r*Math.sin(a.al), f=u=>b+(1-b)*Math.pow(Math.max(0,1-u),p);
    return {x0,y0,f,b};
  };
  let over=null;
  if(atop){
    let w2=P.mWid, r2=w2/(2*Math.sin(phi)), lim=Math.min(1,.85*Rm/(r2*Math.cos(phi)),.7*R/r2);
    if(lim<.999){w2*=lim;r2*=lim;notes.push(`Minor points are limited to ${w2.toFixed(0)} mm wide here.`)}
    const a=arms[0], q=prof(a), zb=H/(b+(1-b)*R/(R-q.x0));
    const ridge=x=>x<q.x0?H+(zb-H)*x/q.x0:zb*q.f((x-q.x0)/(R-q.x0));
    const h0=H-ridge(r2), h2=h0+P.t*2+P.lift, beta=Math.atan2(h2,r2);
    const inset=Math.min(r2*.6,P.t/Math.tan(beta)+.2);
    over={z0:P.mode==='flat'?ridge(r2-inset)+.1:ridge(r2)-P.t*.8,h2,arms:[]};
    for(let i=0;i<N;i++) over.arms.push({dir:start+(2*i+1)*phi,R:Rm,al:phi,r:r2,minor:true});
  }
  return {arms,over,H,p,b,prof,phi,notes,W,r,al,N};
}

function armFaces(L,a,ai,obj,H,z0,zs,curved){
  const out=[], q=L.prof(a), {x0,y0,f,b}=q;
  const zb=H/(b+(1-b)*a.R/(a.R-x0)), ux=Math.cos(a.dir), uy=Math.sin(a.dir);
  const at=(x,y,z,s)=>v3(ux*x-uy*y*s, uy*x+ux*y*s, zs*(z0+z));
  const st=curved?[0,.12,.25,.4,.55,.7,.85,1]:[0,1];
  const X=u=>x0+(a.R-x0)*u;
  for(const s of [1,-1]){
    const add=(pts,seg)=>{
      const v=[];pts.forEach(p=>{if(!v.length||v[v.length-1].distanceTo(p)>1e-3)v.push(p)});
      if(v[0].distanceTo(v[v.length-1])<1e-3)v.pop();
      if(v.length<3)return;
      let n=new V3(); for(let i=0;i<v.length;i++)n.add(new V3().crossVectors(v[i],v[(i+1)%v.length])); 
      const e1=v[1].clone().sub(v[0]),e2=v[2].clone().sub(v[0]); n.crossVectors(e1,e2).normalize();
      if(n.z*zs<0){v.reverse();n.negate()}
      out.push({v,n,arm:ai,obj,s,zs,seg,minor:a.minor,axis:v3(ux,uy,0)});
    };
    const A=at(0,0,H,s), V=at(x0,y0,0,s);
    if(!curved) add([A,at(a.R,0,zb*f(1),s),at(a.R,y0*f(1),0,s),V],0);
    else{
      add([A,at(x0,0,zb,s),V],0);
      for(let j=0;j<st.length-1;j++){const u=st[j],w=st[j+1];
        add([at(X(u),0,zb*f(u),s),at(X(w),0,zb*f(w),s),at(X(w),y0*f(w),0,s),at(X(u),y0*f(u),0,s)],j+1)}
    }
  }
  return out;
}

function frame(F){
  const o=F.v[0],u=F.v[1].clone().sub(o).normalize(),z=F.n.clone().negate(),y=new V3().crossVectors(z,u);
  F.T=new M4().makeBasis(u,y,z).setPosition(o); F.Ti=F.T.clone().invert();
  F.p=F.v.map(q=>{const l=q.clone().applyMatrix4(F.Ti);return [l.x,l.y]});
  const c=F.p.reduce((s,q)=>[s[0]+q[0]/F.p.length,s[1]+q[1]/F.p.length],[0,0]);
  F.e=F.p.map((a,i)=>{const b=F.p[(i+1)%F.p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);let w=[-(b[1]-a[1])/l,(b[0]-a[0])/l];
    if((c[0]-a[0])*w[0]+(c[1]-a[1])*w[1]<0)w=[-w[0],-w[1]];return {a,b,w,len:l,kind:'free',k:0,ang:0}});
  return F;
}
function link(faces){
  const map=new Map();
  faces.forEach((F,fi)=>F.v.forEach((q,i)=>{
    const a=key(q),b=key(F.v[(i+1)%F.v.length]),id=F.obj+(a<b?a+'|'+b:b+'|'+a);
    const o=map.get(id); if(!o){map.set(id,[fi,i]);return}
    const G=faces[o[0]],e=F.e[i],g=G.e[o[1]];
    e.nb=o[0];e.ne=o[1];g.nb=fi;g.ne=i;
    const th=Math.acos(Math.min(1,Math.max(-1,F.n.dot(G.n)))), c=G.v.reduce((s,x)=>s.add(x),new V3()).divideScalar(G.v.length).sub(q);
    const cvx=F.n.dot(c)<0; e.ang=g.ang=cvx?th:-th; e.k=g.k=(cvx?1:-1)*Math.tan(th/2);
    const cls=F.zs!==G.zs?'rim':F.arm!==G.arm?'valley':F.s!==G.s?'ridge':'curve'; e.cls=g.cls=cls; e.kind=g.kind='seam';
  }));
  faces.forEach(F=>F.e.forEach((e,i)=>{ if(e.nb!==undefined)return; // free edge: bevel it to lie in a given plane
    const m=F.obj==='main'?F.axis:v3(0,0,1), d=F.v[(i+1)%F.v.length].clone().sub(F.v[i]), q=new V3().crossVectors(d,m).transformDirection(F.Ti);
    const iw=q.x*e.w[0]+q.y*e.w[1]; e.k=Math.abs(q.z)>1e-6?Math.max(-2,Math.min(4,iw/q.z)):0; e.cls=F.obj==='main'?'tip':'base';
  }));
}

/* ---------- 2. one panel as a solid, bevelled on every edge ---------- */
function slab(F,t,z0,z1,off){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;F.p.forEach(q=>{x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])});
  const g=5*t+3; let m=K(K(Manifold.cube([x1-x0+2*g,y1-y0+2*g,z1-z0],false)).translate([x0-g,y0-g,z0]));
  for(const e of F.e){const [k,o]=off(e),n=Math.hypot(1,k); m=K(m.trimByPlane([e.w[0]/n,e.w[1]/n,-k/n],(e.w[0]*e.a[0]+e.w[1]*e.a[1]+o)/n))}
  return m;
}
function panel(F,P,t,h,cuts){
  const c=P.gap, body=e=>[e.k,e.kind==='fold'?c:e.kind==='seam'?c/2:0];
  let B=slab(F,t,0,t,body), Wb=[];
  if(F.e.some(e=>e.kind==='fold'&&e.k>=0)) Wb.push(slab(F,t,0,h,e=>e.kind==='fold'&&e.k>=0?[0,-EPS]:body(e)));
  if(F.e.some(e=>e.kind==='fold'&&e.k<0)) Wb.push(slab(F,t,t-h,t,e=>e.kind==='fold'&&e.k<0?[0,e.k*t-EPS]:body(e)));
  let A=Wb.length?K(Manifold.union([B,...Wb])):B;
  if(cuts&&cuts.length) for(const q of cuts){const l=K(q.transform(F.Ti.elements)); B=K(B.subtract(l)); A=K(A.subtract(l))}
  return {B,A};
}

/* ---------- 3. unfolding ---------- */
const local=(p,z)=>v3(p[0],p[1],z);
function hinge(F,G,e,g,t){ // child G relative to parent F: s=0 flat, s=1 folded
  const sh=e.k<0?t*Math.abs(e.k):0, zp=e.k<0?t:0;
  const same=key(F.v[F.e.indexOf(e)])===key(G.v[G.e.indexOf(g)]);
  const pa=local(e.a,zp),pb=local(e.b,zp),o=v3(-e.w[0],-e.w[1],0).multiplyScalar(sh); pa.add(o);pb.add(o);
  const ca=local(same?g.a:g.b,zp),o2=v3(-g.w[0],-g.w[1],0).multiplyScalar(sh); ca.add(o2);
  const cb=local(same?g.b:g.a,zp).add(o2);
  const ap=Math.atan2(pb.y-pa.y,pb.x-pa.x),ac=Math.atan2(cb.y-ca.y,cb.x-ca.x);
  const flat=new M4().makeTranslation(pa.x,pa.y,pa.z).multiply(new M4().makeRotationZ(ap-ac)).multiply(new M4().makeTranslation(-ca.x,-ca.y,-ca.z));
  const ax=pb.clone().sub(pa).normalize(), goal=F.Ti.clone().multiply(G.T);
  const mk=ang=>new M4().makeTranslation(pa.x,pa.y,pa.z).multiply(new M4().makeRotationAxis(ax,ang)).multiply(new M4().makeTranslation(-pa.x,-pa.y,-pa.z)).multiply(flat);
  const err=m=>m.elements.reduce((s,x,i)=>s+Math.abs(x-goal.elements[i]),0), th=Math.abs(e.ang), sg=err(mk(th))<err(mk(-th))?1:-1;
  return {at:s=>mk(sg*th*s),flat,err:err(mk(sg*th)),ang:deg(th)};
}

function cone(r0,r1,y0,y1,seg=72){ // along world y, r0 at y0 (low) to r1 at y1 (high)
  return K(K(Manifold.cylinder(y1-y0,r0,r1,seg,false)).transform(new M4().makeTranslation(0,y0,0).multiply(new M4().makeRotationX(-Math.PI/2)).elements));
}

function packer(bed,gap){
  const G=2, nx=Math.floor((bed[0]-8)/G), ny=Math.floor((bed[1]-8)/G), W=Math.ceil(nx/32), plates=[], masks=new Map();
  const mask=(pc,ang)=>{const id=pc.sig+ang; if(masks.has(id))return masks.get(id);
    const c=Math.cos(ang),s=Math.sin(ang),off=gap/2+G*.71;
    const polys=pc.grown(off).map(q=>q.map(([x,y])=>[x*c-y*s,x*s+y*c]));
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;polys.forEach(q=>q.forEach(([x,y])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}));
    const w=Math.ceil((x1-x0)/G),h=Math.ceil((y1-y0)/G),rows=[];
    for(let j=0;j<h;j++){const y=y0+(j+.5)*G,xs=[];
      for(const q of polys)for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];if((a[1]>y)!==(b[1]>y))xs.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]))}
      xs.sort((a,b)=>a-b);const r=[];for(let i=0;i+1<xs.length;i+=2){const a=Math.max(0,Math.floor((xs[i]-x0)/G)),b=Math.min(w,Math.ceil((xs[i+1]-x0)/G));if(b>a)r.push([a,b])}
      rows.push(r)}
    const m={x0,y0,w,h,rows,ok:w<=nx&&h<=ny};masks.set(id,m);return m};
  const free=(pl,m,x,y)=>{for(let j=0;j<m.h;j++){const R=(y+j)*nx;for(const [a,b] of m.rows[j]){ // ends first: quick reject
      if(pl[R+x+a]||pl[R+x+b-1])return false}} 
    for(let j=0;j<m.h;j++){const R=(y+j)*nx;for(const [a,b] of m.rows[j])for(let i=a+1;i<b-1;i++)if(pl[R+x+i])return false}return true};
  const ANG=[...Array(24)].map((_,i)=>i*Math.PI/12);
  const place=(pl,pc)=>{let best=null;
    for(const a of ANG){const m=mask(pc,a);if(!m.ok)continue;
      for(let y=0;y<=ny-m.h;y++){ if(best&&y+m.h>=best.s+1)break; let hit=-1;
        for(let x=0;x<=nx-m.w;x++)if(free(pl,m,x,y)){hit=x;break}
        if(hit>=0){const s=y+m.h+hit*.004;if(!best||s<best.s)best={s,a,m,x:hit,y};break}}}
    if(!best)return null;
    for(let j=0;j<best.m.h;j++)for(const [a,b] of best.m.rows[j])pl.fill(1,(best.y+j)*nx+best.x+a,(best.y+j)*nx+best.x+b);
    return {ang:best.a,x:4+best.x*G-best.m.x0-bed[0]/2,y:4+best.y*G-best.m.y0-bed[1]/2}};
  return {fits:pc=>ANG.some(a=>mask(pc,a).ok),
    add(pc){const full=new Set();
      if(!ANG.some(a=>mask(pc,a).ok)){const m=mask(pc,0);plates.push({full:true,big:true});return {plate:plates.length-1,ang:0,x:-m.x0-m.w,y:-m.y0-m.h,big:true}}
      for(let i=0;i<plates.length;i++){const p=plates[i];if(p.full||p['no'+pc.sig])continue;const r=place(p.g,pc);if(r)return {plate:i,...r};p['no'+pc.sig]=1}
      const p={g:new Uint8Array(nx*ny)};plates.push(p);return {plate:plates.length-1,...place(p.g,pc)}},
    get count(){return plates.length}};
}

/* ---------- 4. everything together ---------- */
function solidFromFaces(faces,caps){ // faces: polygons CCW from outside
  const pts=[],idx=new Map(),tri=[],id=p=>{const q=key(p);if(!idx.has(q)){idx.set(q,pts.length/3);pts.push(p.x,p.y,p.z)}return idx.get(q)};
  const edges=new Map();
  for(const F of faces){const i=F.v.map(id);for(let j=1;j+1<i.length;j++)tri.push(i[0],i[j],i[j+1]);
    for(let j=0;j<i.length;j++){const a=i[j],b=i[(j+1)%i.length];if(edges.get(b+'_'+a))edges.delete(b+'_'+a);else edges.set(a+'_'+b,[b,a])}}
  // close open loops (blunt tips, underside of the layered star)
  const nx=new Map([...edges.values()]);
  while(nx.size){const s=nx.keys().next().value,loop=[];let c=s;while(nx.has(c)){loop.push(c);const n=nx.get(c);nx.delete(c);c=n}
    const ct=loop.reduce((q,i)=>[q[0]+pts[3*i]/loop.length,q[1]+pts[3*i+1]/loop.length,q[2]+pts[3*i+2]/loop.length],[0,0,0]),ci=pts.length/3;pts.push(...ct);
    for(let j=0;j<loop.length;j++)tri.push(ci,loop[j],loop[(j+1)%loop.length])}
  const m=new wasm.Mesh({numProp:3,vertProperties:new Float32Array(pts),triVerts:new Uint32Array(tri)});m.merge();
  return K(new Manifold(m));
}
function getTris(m){const g=m.getMesh(),np=g.numProp,vp=g.vertProperties,id=new Map(),ix=[],T=new Map();
  for(let i=0;i<vp.length/np;i++){const k=vp[i*np]+','+vp[i*np+1]+','+vp[i*np+2];if(!id.has(k))id.set(k,i);ix.push(id.get(k))}
  for(let i=0;i<g.triVerts.length;i+=3){const a=ix[g.triVerts[i]],b=ix[g.triVerts[i+1]],c=ix[g.triVerts[i+2]];if(a===b||b===c||a===c)continue;
    const r=(x,y,z)=>x<y&&x<z?[x,y,z]:y<z?[y,z,x]:[z,x,y],k=r(a,b,c).join(),o=r(a,c,b).join();if(T.has(o))T.delete(o);else T.set(k,[a,b,c])} // drops zero-thickness flaps
  const o=new Float32Array(T.size*9);let j=0;for(const q of T.values())for(const a of q){o[j++]=vp[a*np];o[j++]=vp[a*np+1];o[j++]=vp[a*np+2]}return o}

function build(P){
  try{return build2(P)}finally{pool.forEach(m=>{try{m.delete()}catch(e){}});pool=[]}
}
function build2(P){
  const L=layout(P),notes=L.notes.slice(),curved=Math.abs(P.curve)>2,t=P.t,h=Math.min(P.hinge,t*.8);
  const faces=[];
  L.arms.forEach((a,i)=>{for(const zs of [1,-1])faces.push(...armFaces(L,a,i,'main',L.H,0,zs,curved))});
  if(L.over){const O=L.over;O.arms.forEach((a,i)=>{faces.push(...armFaces(L,a,i,'front',O.h2,O.z0,1,curved)); if(P.mBack)faces.push(...armFaces(L,a,i,'back',O.h2,O.z0,-1,curved))})}
  faces.forEach(frame);link(faces);
  const halfT=L.over?L.over.z0+L.over.h2:L.H, reach=Math.max(...L.arms.map(a=>a.R),L.over?P.mLen:0);
  let yCut=null; // where a downward arm disappears into the funnel (for the drawings)
  if(P.mount==='funnel'){const d=L.arms.find(a=>Math.sin(a.dir)<-.999);if(d)for(let x=Math.max(0,P.fIn);x<d.R;x+=.5){const r=P.fWall+P.fTop/2+(P.fBot-P.fTop)/2*Math.min(1,(x-P.fIn)/P.fLen);if(L.H*(1-x/d.R)<r){yCut=-x;break}}}
  const below=(v,y)=>{const o=[];v.forEach((a,i)=>{const b=v[(i+1)%v.length];if(a[1]>=y)o.push(a);if((a[1]>=y)!==(b[1]>=y)){const k=(y-a[1])/(b[1]-a[1]);o.push(a.map((c,j)=>c+(b[j]-c)*k))}});return o};
  const sil=faces.map(F=>({v:F.v.map(p=>[p.x,p.y,p.z]),n:[F.n.x,F.n.y,F.n.z],minor:F.minor,obj:F.obj,dn:F.obj==='main'&&F.axis.y<-.999})).map(q=>yCut!==null&&q.dn?{...q,v:below(q.v,yCut)}:q).filter(q=>q.v.length>2);

  /* openings */
  const cuts=[];let funnel=null;
  if(P.mount==='funnel'){
    const top=-P.fIn,bot=top-P.fLen,w=P.fWall,r0=P.fBot/2,r1=P.fTop/2;
    const outer=cone(r0+w,r1+w,bot,top),bore=cone(r0+.002,r1+.002,bot-.01,top+.01);
    funnel=K(outer.subtract(bore));
    const c=P.mode==='flat'?P.gap:-.3;
    cuts.push(K(cone(r0+w+c,r1+w+c,bot,top).add(cone(r0+w+c,r0+w+c,-2*reach-9,bot+.01))));
    // does the funnel poke out through the faces at its top end?
    const a=L.arms.reduce((b,q)=>Math.sin(q.dir)<Math.sin(b.dir)?q:b),bar=Math.sin(a.dir)<-.999, x=P.fIn;
    const z=bar?L.H*(1-x/a.R):L.H*(1-x/a.r);
    if(z<r1+w) notes.push('The funnel top is wider than the star is deep there. Make the star deeper, the funnel slimmer, or move it closer to the centre.');
    if(-bot<(bar?0:a.r)) notes.push('The funnel ends inside the star. Make it longer so the treetop can reach it.');
    if(2*(r0+w)>L.W*1.3) notes.push('The funnel is much wider than an arm, so it will cut into its neighbours.');
  }else if(P.mount==='cable') cuts.push(cone(P.cable/2,P.cable/2,-2*reach,0));
  if(P.back>0) cuts.push(K(K(Manifold.cylinder(halfT+40,P.back/2,P.back/2,72,false)).translate([0,0,-halfT-40])));
  if(P.cord>0) cuts.push(cone(P.cord/2,P.cord/2,0,2*reach));
  const boxes=cuts.map(c=>c.boundingBox());
  const hits=F=>cuts.filter((c,i)=>{const b=boxes[i];for(let a=0;a<3;a++){const q=F.v.map(p=>p.getComponent(a));if(Math.max(...q)+t<b.min[a]||Math.min(...q)-t>b.max[a])return false}return true});

  const pieces=[],out={notes,L,sil,halfT,reach,faces:faces.length};
  const finish=(name,sig,m,x={})=>{m=K(m.setTolerance(.004)); // m lies on z=0 already
    const bb=m.boundingBox(),pr=K(m.project()),hull=pr;
    return {name,sig,m,tris:getTris(m),vol:m.volume(),size:[0,1,2].map(a=>bb.max[a]-bb.min[a]),outline:pr.toPolygons(),grown:o=>{const q=pr.offset(o,'Round',2,16),r=q.toPolygons();q.delete();return r},folds:[],...x}};

  if(P.mode==='flat'){
    /* which edges stay as folds */
    const halves=P.split==='halves'&&!curved;
    const apexSum={};
    if(halves) for(const F of faces){const A=F.v.findIndex(q=>Math.hypot(q.x,q.y)<1e-6),n=F.v.length,a=F.v[(A+1)%n].clone().sub(F.v[A]),b=F.v[(A+n-1)%n].clone().sub(F.v[A]),k=F.obj+F.zs;apexSum[k]=(apexSum[k]||0)+deg(a.angleTo(b))}
    const runs=chunks=>{
      faces.forEach(F=>{const cnt=F.obj==='main'?L.arms.length:L.over.arms.length;F.e.forEach(e=>{ if(e.nb===undefined)return;const G=faces[e.nb];let fold=false;
        if(e.cls==='curve')fold=true; else if(curved)fold=false;
        else if(e.cls==='ridge')fold=true;
        else if(e.cls==='rim')fold=!halves&&F.s===1;
        else if(e.cls==='valley'&&halves){const c=chunks[F.obj+F.zs],of=Math.ceil(cnt/2),q=i=>Math.floor(((i-of+cnt)%cnt)*c/cnt);const i=F.arm,j=G.arm;
          const wrap=(a,b)=>((a-of+cnt)%cnt)===cnt-1&&((b-of+cnt)%cnt)===0; fold=q(i)===q(j)&&!(wrap(i,j)||wrap(j,i))}
        e.kind=fold?'fold':'seam'})})};
    const chunks={};for(const k in apexSum)chunks[k]=Math.max(1,Math.ceil(apexSum[k]/340));
    const unfold=()=>{ // connected groups of folded panels
      const seen=new Set(),gs=[];
      faces.forEach((F,i)=>{if(seen.has(i))return;const g=[{i,parent:-1}];seen.add(i);
        for(let q=0;q<g.length;q++){const A=faces[g[q].i];A.e.forEach(e=>{if(e.kind!=='fold'||seen.has(e.nb))return;seen.add(e.nb);const G=faces[e.nb];g.push({i:e.nb,parent:q,h:hinge(A,G,e,G.e[e.ne],t),e})})}
        g.forEach(n=>n.flat=n.parent<0?new M4():g[n.parent].flat.clone().multiply(n.h.flat));gs.push(g)});return gs};
    let groups;
    for(let tr=0;tr<8;tr++){ runs(chunks);groups=unfold(); if(!halves)break; let ok=true;
      for(const g of groups){const pts=[];g.forEach(n=>faces[n.i].p.forEach(q=>{const a=local(q,0).applyMatrix4(n.flat);pts.push([a.x,a.y])}));
        let fit=false;for(let a=0;a<12&&!fit;a++){const c=Math.cos(a*Math.PI/12),s=Math.sin(a*Math.PI/12),X=pts.map(q=>q[0]*c-q[1]*s),Y=pts.map(q=>q[0]*s+q[1]*c);fit=Math.max(...X)-Math.min(...X)<P.bedX-14&&Math.max(...Y)-Math.min(...Y)<P.bedY-14}
        const F=faces[g[0].i],k=F.obj+F.zs;if(!fit&&chunks[k]<(F.obj==='main'?L.arms.length:L.N)){chunks[k]++;ok=false;break}}
      if(ok)break}
    if(halves&&Object.values(chunks).some(c=>c>1))notes.push(`Each half is cut into ${Math.max(...Object.values(chunks))} sections, so it unfolds without overlapping and fits the bed.`);
    if(curved)notes.push('Curved arms cannot fold along the ridge, so each arm prints as separate strips that bend gently and glue together.');

    const cache=new Map();let foldErr=0;
    const makePiece=(g,FF,tt,hh,name,base,color)=>{
      const cut=g.map(n=>hits(FF[n.i])),isCut=cut.some(c=>c.length);if(isCut&&base[0]==='s')return; // no strips where the funnel passes
      const sig=base+g.map(n=>FF[n.i].p.map(q=>q.map(x=>Math.round(x*20))).join()).join(';')+(isCut?'#'+pieces.length:'');let c=cache.get(sig);
      if(!c){const ps=g.map((n,j)=>{const q=panel(FF[n.i],P,tt,hh,cut[j]),s=FF[n.i].trim;if(!s)return q;const x=K(K(new wasm.CrossSection([s],'NonZero').extrude(tt+2)).translate([0,0,-1]));return {B:K(q.B.intersect(x)),A:K(q.A.intersect(x))}});
        let m=K(Manifold.union(ps.map((p,j)=>K(p.A.transform(g[j].flat.elements)))));
        if(isCut){const parts=m.decompose();parts.forEach(K);const big=parts.filter(p=>p.volume()>Math.max(25*tt,m.volume()*.04));if(big.length&&big.length<parts.length)m=K(Manifold.compose(big))}
        if(m.isEmpty())return;
        const flip=P.down==='in'?new M4().makeTranslation(0,0,tt).multiply(new M4().makeRotationX(Math.PI)):new M4();
        m=K(m.transform(flip.elements));
        c=finish(name,sig,m,{flip,t:tt,bodies:ps.map(p=>getTris(p.B)),webs:ps.map(p=>getTris(p.A))});
        c.folds=g.filter(n=>n.parent>=0).map(n=>{const par=g[n.parent],sh=n.e.k<0?tt*-n.e.k:0;return {ang:n.h.ang,up:n.e.k>0,cls:n.e.cls,pts:[n.e.a,n.e.b].map(q=>{const a=v3(q[0]-n.e.w[0]*sh,q[1]-n.e.w[1]*sh,0).applyMatrix4(par.flat).applyMatrix4(flip);return [a.x,a.y]})}});
        cache.set(sig,c)}
      g.forEach(n=>{if(n.h)foldErr=Math.max(foldErr,n.h.err)});
      pieces.push({...c,name,color,nodes:g.map(n=>({parent:n.parent,at:n.h&&n.h.at})),rootT:FF[g[0].i].T});
    };
    const cntN={};
    groups.forEach(g=>{const F=faces[g[0].i],o=F.obj==='main'?'':' layer';
      const name=halves?(F.zs>0?'Front':'Back')+(F.obj==='main'?' half':' small star'):(curved?(F.minor?'Minor strip':'Arm strip'):(F.minor?'Minor point':'Arm'));
      makePiece(g,faces,t,h,name,[F.obj==='main'?'m':'o',F.minor,g.length,halves?F.zs+'_'+F.arm:'',curved?F.s*F.zs:''].join('/'),F.minor?1:0)});
    out.armPieces=pieces.length;

    /* joining strips: a folded pair of lands glued inside each seam */
    if(P.strips){
      const ts=P.stripT,done=new Set();
      faces.forEach((F,fi)=>F.e.forEach((e,ei)=>{ if(e.kind!=='seam'||e.nb<fi||e.cls==='curve'||e.len<18||Math.abs(e.ang)<.15)return;
        const G=faces[e.nb],g=G.e[e.ne],n1=F.n,n2=G.n;
        const a=F.v[ei],b=F.v[(ei+1)%F.v.length],len=e.len;
        // keep clear of the folds and strips that meet at each end of the seam
        const sw=Math.min(P.stripW,len*.16), T=t+P.stripT+.1,q0=T*e.k,sE=sw+Math.max(0,q0);
        let s0=3,s1=len-3;
        for(const [Q,q,p0] of [[F,e,e.a],[G,g,key(G.v[e.ne])===key(a)?g.a:g.b]]){const p1=p0===q.a?q.b:q.a,ux=(p1[0]-p0[0])/len,uy=(p1[1]-p0[1])/len;
          for(const o of Q.e){if(o===q)continue;const need=Math.max(T*Math.max(0,o.k)+.6,o.kind==='seam'?sE+1:0);
            for(const z of [q0,sE]){const al=o.w[0]*(p0[0]+q.w[0]*z-o.a[0])+o.w[1]*(p0[1]+q.w[1]*z-o.a[1])-need,be=o.w[0]*ux+o.w[1]*uy;
              if(be>1e-6)s0=Math.max(s0,-al/be);else if(be<-1e-6)s1=Math.min(s1,-al/be)}}}
        {const cut=(s1-s0)*(1-P.stripL/100)/2;s0+=cut;s1-=cut}
        if(s1-s0<8)return;
        const d=b.clone().sub(a).normalize(),li=w=>v3(w[0],w[1],0), wi=li(e.w).transformDirection(F.T),wj=li(g.w).transformDirection(G.T), tt=t+.1;
        const base=a.clone().addScaledVector(n1,-tt).addScaledVector(wi,tt*e.k),p0=base.clone().addScaledVector(d,s0),p1=base.clone().addScaledVector(d,s1);
        const mk=(n,w)=>{let v=[p0.clone(),p1.clone(),p1.clone().addScaledVector(w,sw),p0.clone().addScaledVector(w,sw)];const c=new V3().crossVectors(d,w);if(c.dot(n)<0)v.reverse();return frame({v,n:n.clone(),obj:'s'+fi+'_'+ei,arm:0,s:w===wi?1:2,zs:1,axis:d})};
        const S=[mk(n1,wi),mk(n2,wj)];link(S);S.forEach(Q=>Q.e.forEach(x=>{if(x.nb!==undefined)x.kind='fold';else x.k=0}));
        const x=S[0].e.find(q=>q.nb!==undefined);if(!x)return;
        // outline of each land, measured from the fold: width along the seam, 0 at both ends
        if(P.stripShape!=='straight')S.forEach(Q=>{const f=Q.e.find(q=>q.nb!==undefined),u=[(f.b[0]-f.a[0])/f.len,(f.b[1]-f.a[1])/f.len],at=(s,h)=>[f.a[0]+u[0]*s+f.w[0]*h,f.a[1]+u[1]*s+f.w[1]*h],N=P.stripShape==='waves'?56:28,ex=2/Math.max(.04,P.stripRound/100),pl=[at(0,-3)],pt=[];
          for(let i=0;i<=N;i++){const y=-Math.cos(i/N*Math.PI),m=Math.abs(y),s=(y+1)/2*f.len,oval=Math.pow(Math.max(0,1-Math.pow(m,2)),.5);
            const w=P.stripShape==='oval'?Math.pow(Math.max(0,1-Math.pow(m,ex)),1/ex):P.stripShape==='leaf'?1-m*m:P.stripShape==='diamond'?1-m:Math.min(1,oval*1.5)*(.7+.3*Math.abs(Math.sin(s/f.len*Math.PI*Math.max(2,Math.round(f.len/7)))));
            pt.push([s,Math.max(w*sw,.4)])}
          // blunt tips and no tiny facets: cleaner to print and to open in CAD
          pt.forEach((q,i)=>{const l=pt.last;if(i===N){if(Math.hypot(q[0]-l[0],q[1]-l[1])<.3)pl.pop()}else if(l&&Math.hypot(q[0]-l[0],q[1]-l[1])<.3)return;pt.last=q;pl.push(at(...q))});
          pl.push(at(f.len,-3));let ar=0;pl.forEach((q,i)=>{const z=pl[(i+1)%pl.length];ar+=q[0]*z[1]-z[0]*q[1]});Q.trim=ar<0?pl.reverse():pl});
        const gr=[{i:0,parent:-1,flat:new M4()}],hh=hinge(S[0],S[1],x,S[1].e[x.ne],ts);gr.push({i:1,parent:0,h:hh,e:x,flat:hh.flat.clone()});
        makePiece(gr,S,ts,Math.min(h,ts*.6),(e.cls==='valley'?'Valley':e.cls==='rim'?'Rim':'Ridge')+' strip',['s',e.cls,F.obj,Math.round(len*10),Math.round(e.ang*500)].join('/'),2)}));
    }
    if(funnel){const m=K(funnel.transform(new M4().makeRotationX(Math.PI/2).multiply(new M4().makeTranslation(0,P.fIn+P.fLen,0)).elements));
      pieces.push({...finish('Treetop funnel','funnel',m),color:2,bodies:[getTris(funnel)],webs:null,nodes:[{parent:-1}],rootT:new M4(),toPlate:new M4().makeRotationX(Math.PI/2).multiply(new M4().makeTranslation(0,P.fIn+P.fLen,0))})}
    out.foldErr=foldErr;
    const an={};faces.forEach(F=>F.e.forEach(e=>{if(e.nb===undefined||e.cls==='curve'||curved&&e.cls!=='valley')return;const k=(F.obj==='main'?(F.minor&&e.cls!=='valley'?'Minor ':''):'Small star ')+e.cls;an[k]={bend:Math.abs(deg(e.ang)),inside:180-deg(e.ang),bevel:deg(Math.atan(Math.abs(e.k))),up:e.k>0,kind:e.kind}}));
    out.angles=an;
  }else{
    /* full 3D star */
    const main=faces.filter(F=>F.obj==='main'),dmin=Math.min(...main.map(F=>Math.abs(F.n.dot(F.v[0]))));
    let S=solidFromFaces(main), inner=null;
    const scl=(m,k,z)=>K(m.transform(new M4().makeTranslation(0,0,z).multiply(new M4().makeScale(k,k,k)).multiply(new M4().makeTranslation(0,0,-z)).elements));
    if(P.fill==='hollow'){ if(dmin>t*1.5)inner=scl(S,1-t/dmin,0); else notes.push('The star is too thin to hollow out at this wall thickness, so it is solid.') }
    for(const o of ['front','back']){const f=faces.filter(F=>F.obj===o);if(!f.length)continue;const z=L.over.z0*(o==='front'?1:-1),d=Math.min(...f.map(F=>Math.abs(F.n.dot(F.v[0].clone().setZ(F.v[0].z-z)))));
      let m=solidFromFaces(f);if(inner&&d>t*1.5)m=K(m.subtract(scl(m,1-t/d,z)));S=K(S.add(m))}
    if(inner)S=K(S.subtract(inner));
    if(funnel){S=K(S.subtract(cuts[0]));const k=cuts.slice(1);k.forEach(c=>S=K(S.subtract(c)));S=K(S.add(funnel))}
    else cuts.forEach(c=>S=K(S.subtract(c)));
    if(cuts.length){const parts=S.decompose();parts.forEach(K);const big=parts.filter(p=>p.volume()>S.volume()*.03);if(big.length<parts.length)S=K(Manifold.compose(big))}
    const add=(name,m,M,col)=>pieces.push({...finish(name,name,K(m.transform(M.elements))),color:0,bodies:[getTris(m)],webs:null,nodes:[{parent:-1}],rootT:new M4(),toPlate:M});
    if(P.part==='halves'){
      const a=K(S.trimByPlane([0,0,1],0)),b=K(S.trimByPlane([0,0,-1],0));
      add('Front half',a,new M4());add('Back half',b,new M4().makeRotationX(Math.PI));
      notes.push(L.over?'The layered points hang over the star below, so turn on supports for them.':P.fill==='hollow'?'The halves print cut side down. Shallow stars have flat-ish ceilings, so check the slicer preview for supports.':'The halves print cut side down and need no supports.');
    }else{const bb=S.boundingBox();add('Whole star',S,new M4().makeRotationX(Math.PI/2).premultiply(new M4().makeTranslation(0,0,-bb.min[1])));notes.push('A whole star prints standing up and needs supports under the arms. Two halves are usually easier.')}
  }

  /* plates */
  const pk=packer([P.bedX,P.bedY],P.space);
  const area=p=>p.size[0]*p.size[1];
  [...pieces].sort((a,b)=>area(b)-area(a)).forEach(p=>{p.pos=pk.add(p)});
  if(pieces.some(p=>p.pos.big))notes.push(`A part is larger than the ${P.bedX} × ${P.bedY} mm bed. Shorten the arms${P.mode==='flat'&&P.split==='halves'?' or print one piece per arm':''}.`);
  if(pieces.some(p=>p.size[2]>P.bedZ))notes.push('A part is taller than the printer.');
  out.plates=pk.count;
  pieces.forEach(p=>{p.M=new M4().makeTranslation(p.pos.x,p.pos.y,0).multiply(new M4().makeRotationZ(p.pos.ang)); // piece -> plate
    p.plateRoot=p.M.clone().multiply(p.toPlate||p.flip); delete p.m; delete p.grown});
  out.pieces=pieces;out.vol=pieces.reduce((s,p)=>s+p.vol,0);
  return out;
}

/* ---------- 5. files ---------- */
function plateParts(R,i){return R.pieces.filter(p=>i<0||p.pos.plate===i).map(p=>{const o=new Float32Array(p.tris.length),v=new V3();for(let j=0;j<o.length;j+=3){v.set(p.tris[j],p.tris[j+1],p.tris[j+2]).applyMatrix4(p.M);o[j]=v.x;o[j+1]=v.y;o[j+2]=v.z}return {name:p.name,tris:o}})}
function stl(parts){const n=parts.reduce((s,p)=>s+p.tris.length/9,0),b=new ArrayBuffer(84+50*n),d=new DataView(b);d.setUint32(80,n,true);let o=84;
  for(const {tris:q} of parts)for(let i=0;i<q.length;i+=9){const a=[q[i+3]-q[i],q[i+4]-q[i+1],q[i+5]-q[i+2]],c=[q[i+6]-q[i],q[i+7]-q[i+1],q[i+8]-q[i+2]];let m=[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]],l=Math.hypot(...m)||1;
    m.forEach((x,j)=>d.setFloat32(o+4*j,x/l,true));for(let j=0;j<9;j++)d.setFloat32(o+12+4*j,q[i+j],true);o+=50}
  return new Uint8Array(b)}
function indexed(q){const id=new Map(),v=[],f=[];for(let i=0;i<q.length;i+=3){const k=[0,1,2].map(j=>Math.round(q[i+j]*1e4)).join();let n=id.get(k);if(n===undefined){n=v.length;id.set(k,n);v.push([q[i],q[i+1],q[i+2]])}f.push(n)}
  const t=[];for(let i=0;i<f.length;i+=3)if(f[i]!==f[i+1]&&f[i+1]!==f[i+2]&&f[i]!==f[i+2])t.push([f[i],f[i+1],f[i+2]]);return {v,t}}
function step(parts,title,tol=.015,flat=.99999,dist=1.5e-3){
  const L=[];const A=s=>(L.push(s),'#'+L.length),n=x=>{const s=(Math.abs(x)<1e-9?0:x).toFixed(6);return s},pt=p=>A(`CARTESIAN_POINT('',(${p.map(n)}))`),dir=p=>A(`DIRECTION('',(${p.map(x=>(Math.abs(x)<1e-12?0:x).toFixed(9))}))`);
  const ac=A(`APPLICATION_CONTEXT('automotive design')`);A(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${ac})`);
  const pc=A(`PRODUCT_CONTEXT('',${ac},'mechanical')`),pd=A(`PRODUCT_DEFINITION_CONTEXT('part definition',${ac},'design')`),pr=A(`PRODUCT('${title}','${title}','',(${pc}))`);A(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(${pr}))`);
  const pf=A(`PRODUCT_DEFINITION_FORMATION('','',${pr})`),df=A(`PRODUCT_DEFINITION('design','',${pf},${pd})`),ps=A(`PRODUCT_DEFINITION_SHAPE('','',${df})`);
  const lu=A(`(LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.))`),au=A(`(NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.))`),su=A(`(NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT())`);
  const un=A(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-3),${lu},'distance_accuracy_value','')`),ctx=A(`(GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${un})) GLOBAL_UNIT_ASSIGNED_CONTEXT((${lu},${au},${su})) REPRESENTATION_CONTEXT('','3D'))`);
  const o0=A(`AXIS2_PLACEMENT_3D('',${pt([0,0,0])},${dir([0,0,1])},${dir([1,0,0])})`),sol=[],sty=[];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
  for(const p of parts){const {v,t}=indexed(p.tris);
    const N=t.map(q=>cr(sub(v[q[1]],v[q[0]]),sub(v[q[2]],v[q[0]]))),ar=N.map(q=>Math.hypot(...q));N.forEach((q,i)=>N[i]=nm(q));
    const em=new Map();t.forEach((q,i)=>{for(let j=0;j<3;j++)em.set(q[j]+'_'+q[(j+1)%3],i)});
    // connected bodies
    const comp=new Int32Array(t.length).fill(-1);let nc=0;for(let i=0;i<t.length;i++){if(comp[i]>=0)continue;const st=[i];comp[i]=nc;while(st.length){const a=st.pop();for(let j=0;j<3;j++){const b=em.get(t[a][(j+1)%3]+'_'+t[a][j]);if(b!==undefined&&comp[b]<0){comp[b]=nc;st.push(b)}}}nc++}
    const reg=new Int32Array(t.length).fill(-1),regs=[],ord=[...t.keys()].sort((a,b)=>ar[b]-ar[a]);
    for(const i of ord){if(reg[i]>=0)continue;const r=regs.length,m=N[i],d=dt(m,v[t[i][0]]),st=[i],mem=[];reg[i]=r;while(st.length){const a=st.pop();mem.push(a);for(let j=0;j<3;j++){const b=em.get(t[a][(j+1)%3]+'_'+t[a][j]);if(b===undefined||reg[b]>=0)continue;
        if((dt(N[b],m)>flat||ar[b]<1e-3)&&t[b].every(x=>Math.abs(dt(m,v[x])-d)<dist)){reg[b]=r;st.push(b)}}}
      // tiny slivers on the border upset CAD kernels when merged, so keep those as plain triangles
      const tiny=mem.length>1&&mem.some(a=>[0,1,2].some(j=>{const x=t[a][j],y=t[a][(j+1)%3];return reg[em.get(y+'_'+x)]!==r&&Math.hypot(...sub(v[x],v[y]))<tol}));
      if(tiny)mem.forEach(a=>{reg[a]=regs.length;regs.push({m:N[a],mem:[a],c:comp[i]})});else regs.push({m,mem,c:comp[i]})}
    const vp=new Map(),vx=i=>{if(!vp.has(i)){const c=pt(v[i]);vp.set(i,[c,A(`VERTEX_POINT('',${c})`)])}return vp.get(i)},ec=new Map();
    const edge=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(!ec.has(k)){const [p0,q0]=vx(Math.min(a,b)),q1=vx(Math.max(a,b))[1],x=v[Math.min(a,b)],y=v[Math.max(a,b)];
      ec.set(k,A(`EDGE_CURVE('',${q0},${q1},${A(`LINE('',${p0},${A(`VECTOR('',${dir(nm(sub(y,x)))},1.)`)})`)},.T.)`))}return A(`ORIENTED_EDGE('',*,*,${ec.get(k)},${a<b?'.T.':'.F.'})`)};
    const fs=[...Array(nc)].map(()=>[]);
    for(const g of regs){const nx=new Map();for(const a of g.mem)for(let j=0;j<3;j++){const x=t[a][j],y=t[a][(j+1)%3],b=em.get(y+'_'+x);if(b===undefined||reg[b]!==reg[a])(nx.get(x)||nx.set(x,[]).get(x)).push(y)}
      const loops=[];while(nx.size){const s=nx.keys().next().value,lp=[];let c=s;do{lp.push(c);const q=nx.get(c);if(!q)break;const n2=q.pop();if(!q.length)nx.delete(c);c=n2}while(c!==s);if(lp.length>2)loops.push(lp)}
      if(!loops.length)continue;
      const sz=lp=>{let s=[0,0,0];for(let i=1;i+1<lp.length;i++){const c=cr(sub(v[lp[i]],v[lp[0]]),sub(v[lp[i+1]],v[lp[0]]));s=s.map((x,j)=>x+c[j])}return dt(s,g.m)};
      loops.sort((a,b)=>sz(b)-sz(a));const lp0=loops[0],ref=nm(sub(v[lp0[1]],v[lp0[0]]));let rx=sub(ref,g.m.map(x=>x*dt(ref,g.m)));rx=nm(rx);
      const bd=loops.map((lp,i)=>A(`${i?'FACE_BOUND':'FACE_OUTER_BOUND'}('',${A(`EDGE_LOOP('',(${lp.map((x,j)=>edge(x,lp[(j+1)%lp.length]))}))`)},.T.)`));
      fs[g.c].push(A(`ADVANCED_FACE('',(${bd}),${A(`PLANE('',${A(`AXIS2_PLACEMENT_3D('',${vx(lp0[0])[0]},${dir(g.m)},${dir(rx)})`)})`)},.T.)`))}
    fs.forEach(f=>{if(f.length>3){const b=A(`MANIFOLD_SOLID_BREP('${p.name}',${A(`CLOSED_SHELL('',(${f}))`)})`);sol.push(b);if(p.rgb)sty.push(A(`STYLED_ITEM('color',(${A(`PRESENTATION_STYLE_ASSIGNMENT((${A(`SURFACE_STYLE_USAGE(.BOTH.,${A(`SURFACE_SIDE_STYLE('',(${A(`SURFACE_STYLE_FILL_AREA(${A(`FILL_AREA_STYLE('',(${A(`FILL_AREA_STYLE_COLOUR('',${A(`COLOUR_RGB('',${p.rgb.map(x=>x.toFixed(4))})`)})`)}))`)})`)}))`)})`)}))`)}),${b})`))}})}
  if(sty.length)A(`MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION('',(${sty}),${ctx})`);
  const sr=A(`ADVANCED_BREP_SHAPE_REPRESENTATION('',(${[o0,...sol]}),${ctx})`);A(`SHAPE_DEFINITION_REPRESENTATION(${ps},${sr})`);
  return `ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION((''),'2;1');\nFILE_NAME('${title}','${new Date().toISOString().slice(0,19)}',(''),(''),'Star maker','Star maker','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\nENDSEC;\nDATA;\n${L.map((s,i)=>`#${i+1}=${s};`).join('\n')}\nENDSEC;\nEND-ISO-10303-21;\n`}
const CT=(()=>{const c=new Uint32Array(256);for(let i=0;i<256;i++){let x=i;for(let j=0;j<8;j++)x=x&1?0xedb88320^(x>>>1):x>>>1;c[i]=x}return c})();
function zip(files){const te=new TextEncoder(),o=[],cd=[];let off=0;const H=(n,f)=>{const b=new Uint8Array(n);f(new DataView(b.buffer));return b};
  for(const f of files){const d=typeof f.data==='string'?te.encode(f.data):f.data,nm=te.encode(f.name);let c=~0;for(let i=0;i<d.length;i++)c=CT[(c^d[i])&255]^(c>>>8);c=(~c)>>>0;
    const com=(v,p)=>{v.setUint16(p,20,true);v.setUint16(p+8,0x5c21,true);v.setUint32(p+10,c,true);v.setUint32(p+14,d.length,true);v.setUint32(p+18,d.length,true);v.setUint16(p+22,nm.length,true)};
    o.push(H(30,v=>{v.setUint32(0,0x04034b50,true);com(v,4)}),nm,d);cd.push(H(46,v=>{v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);com(v,6);v.setUint32(42,off,true)}),nm);off+=30+nm.length+d.length}
  const sz=cd.reduce((s,b)=>s+b.length,0);const all=[...o,...cd,H(22,v=>{v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,sz,true);v.setUint32(16,off,true)})];
  const r=new Uint8Array(all.reduce((s,b)=>s+b.length,0));let p=0;all.forEach(b=>{r.set(b,p);p+=b.length});return r}
function mf3(parts,bed){const ob=parts.map((p,i)=>{const {v,t}=indexed(p.tris);return `<object id="${i+1}" type="model" name="${p.name}"><mesh><vertices>${v.map(q=>`<vertex x="${(q[0]+bed[0]/2).toFixed(4)}" y="${(q[1]+bed[1]/2).toFixed(4)}" z="${q[2].toFixed(4)}"/>`).join('')}</vertices><triangles>${t.map(q=>`<triangle v1="${q[0]}" v2="${q[1]}" v3="${q[2]}"/>`).join('')}</triangles></mesh></object>`});
  return zip([{name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'},
   {name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="r0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'},
   {name:'3D/3dmodel.model',data:`<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>${ob.join('')}</resources><build>${parts.map((p,i)=>`<item objectid="${i+1}"/>`).join('')}</build></model>`}])}
return {build,layout,plateParts,getTris,stl,step,zip,mf3,Manifold};
};
globalThis.STAR_DEFAULTS={mode:'flat',n:5,len:100,wid:50,dep:60,sharp:97,curve:0,up:'point',minor:'none',mLen:60,mWid:22,lift:8,mBack:true,
 t:1,hinge:.4,gap:.15,down:'out',split:'arms',strips:true,stripShape:'oval',stripRound:100,stripL:100,stripW:6,stripT:.8,fill:'hollow',part:'halves',
 mount:'funnel',fBot:24,fTop:16,fLen:60,fIn:14,fWall:1.6,cable:6,back:0,cord:0,bedX:256,bedY:256,bedZ:256,space:2};
globalThis.STAR_PRESETS={
 'Classic five':{n:5,len:100,wid:50,dep:60},
 'Paper seven':{n:7,len:125,wid:46,dep:64,mount:'cable',cable:8,cord:4,split:'arms'},
 'North star':{n:4,len:125,wid:34,dep:52,minor:'between',mLen:78,mWid:30,fBot:22,fTop:14,fIn:22,fLen:62},
 'Copper sixteen':{n:8,len:115,wid:36,dep:44,minor:'between',mLen:62,mWid:15,mount:'cable',cable:8,cord:4},
 'Retro double':{n:8,len:105,wid:34,dep:44,minor:'atop',mLen:68,mWid:24,lift:8,fBot:22,fTop:14,fIn:30,fLen:55},
 'Flared compass':{n:8,len:110,wid:36,dep:50,curve:45,sharp:96,fBot:20,fTop:13,fIn:26,fLen:55}};
