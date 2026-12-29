/* Panel columns, hints and section headers, shared by the tools */
globalThis.Panels=(()=>{
 const subs=new Set(),get=(k,d)=>{try{return localStorage.getItem(k)??d}catch(e){return d}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
 let want=get('maker-cols','auto'),hints=get('maker-hints','0')==='1',n=0;const hb=document.getElementById('hints');
 const most=()=>innerWidth>=1360?3:innerWidth>=1000?2:1,auto=()=>innerWidth>=1900?3:innerWidth>=1500?2:1;
 const ONE=['align'],apply=()=>{const k=want==='auto'?(ONE.includes(document.body.dataset.tool)?1:auto()):Math.min(+want||1,most());hb.setAttribute('aria-pressed',hints);document.body.classList.toggle('hints',hints);if(k!==n){n=k;document.body.dataset.n=n;document.body.style.setProperty('--n',n);subs.forEach(f=>f())}};
 const setHints=v=>{hints=v;set('maker-hints',v?'1':'0');apply()};
 hb.addEventListener('click',()=>setHints(!hints));addEventListener('resize',apply);addEventListener('hashchange',()=>setTimeout(apply,0));apply();
 // sections about making the thing sit under Print, the rest under Design
 const PRINT=['print','fit','parts','printer','Print','Fold and glue guide','Printer'];
 return {get n(){return n},get most(){return most()},onChange:f=>subs.add(f),get want(){return want},get hints(){return hints},setHints,setCols(v){want=v;set('maker-cols',v);apply()},
  attr:id=>`data-t="${id}" data-g="${PRINT.includes(id)?'print':'design'}"`,head:(id,t)=>`<summary>${Icon(id)}<span>${t}</span>`,
  // which sections are open, remembered per tool
  open(key,def){let o={};try{o=JSON.parse(get(key,'{}'))||{}}catch(e){}return {is:t=>t in o?!!o[t]:def.includes(t),watch(root){root.addEventListener('toggle',e=>{const t=e.target.dataset&&e.target.dataset.t;if(t){o[t]=e.target.open;set(key,JSON.stringify(o))}},true)}}}}
})();
