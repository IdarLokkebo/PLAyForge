/* Panel columns and hints, shared by the tools */
globalThis.Panels=(()=>{
 const subs=new Set(),get=(k,d)=>{try{return localStorage.getItem(k)??d}catch(e){return d}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
 let want=get('maker-cols','auto'),hints=get('maker-hints','0')==='1',n=0;const bar=document.getElementById('colpick'),hb=document.getElementById('hints');
 const most=()=>innerWidth>=1360?3:innerWidth>=1000?2:1,auto=()=>innerWidth>=1900?3:innerWidth>=1440?2:1;
 const apply=()=>{const m=most(),k=want==='auto'?auto():Math.min(+want||1,m);bar.hidden=m<2;bar.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.n===want);b.disabled=+b.dataset.n>m;b.title=b.disabled?'Needs a wider window':''});
  hb.setAttribute('aria-pressed',hints);document.body.classList.toggle('hints',hints);if(k!==n){n=k;document.body.dataset.n=n;document.body.style.setProperty('--n',n);subs.forEach(f=>f())}};
 bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;want=b.dataset.n;set('maker-cols',want);apply()});
 hb.addEventListener('click',()=>{hints=!hints;set('maker-hints',hints?'1':'0');apply()});addEventListener('resize',apply);apply();
 return {get n(){return n},onChange:f=>subs.add(f),
  // which sections are open, remembered per tool
  open(key,def){let o={};try{o=JSON.parse(get(key,'{}'))||{}}catch(e){}return {is:t=>t in o?!!o[t]:def.includes(t),watch(root){root.addEventListener('toggle',e=>{const t=e.target.dataset&&e.target.dataset.t;if(t){o[t]=e.target.open;set(key,JSON.stringify(o))}},true)}}}}
})();
