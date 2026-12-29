/* Rows that travel on their own and follow the hand: hold any picture or film and pull the whole row left or right.
   .run = rows of pictures, .rail = rows of films, .ring = a rail bent round the viewer. Runs before app.js, which then finds the copies too. */
window.RAILS=(()=>{
const R=[...document.querySelectorAll('.run,.rail')].map(el=>{
  const film=el.classList.contains('rail'),one=el.firstElementChild;
  /* enough copies to fill a very wide screen while one whole set slides past */
  if(film)for(let n=1+Math.ceil(3000/(one.children.length*150));n--;){
    const c=one.cloneNode(true);c.setAttribute('aria-hidden','true');c.querySelectorAll('button').forEach(b=>b.tabIndex=-1);el.append(c)}
  return{el,film,ring:el.classList.contains('ring'),sets:[...el.children],dir:el.classList.contains('back')?-1:1,x:0,v:0,w:0,on:false,over:false,held:false,cards:[]}});
const still=()=>document.body.classList.contains('still');
let raf=0,last=0;
const mid=(c,s)=>(c.offsetParent===s?c.offsetLeft:c.offsetLeft-s.offsetLeft)+c.offsetWidth/2;
function size(r){
  r.w=r.sets[0].offsetWidth;r.W=r.el.clientWidth;
  if(r.ring){r.arc=Math.max(620,r.W*.72);r.cards=r.sets.flatMap((s,i)=>[...s.children].map(c=>({c,x:i*r.w+mid(c,s)})))}
}
function put(r){
  if(!r.w)return;
  r.x=((r.x%r.w)+r.w)%r.w;
  const t=`translate3d(${-r.x}px,0,0)`;r.sets.forEach(s=>s.style.transform=t);
  if(r.ring)r.cards.forEach(k=>{const d=k.x-r.x-r.W/2,a=Math.max(-1.1,Math.min(1.1,d/r.arc));
    k.c.style.transform=`translate3d(${r.arc*Math.sin(a)-r.arc*a}px,0,${r.arc*(1-Math.cos(a))}px) rotateY(${-a}rad)`});
}
function step(t){
  raf=0;const dt=Math.min(.05,(t-last)/1000||.016);last=t;let go=false;
  R.forEach(r=>{if(!r.on||!r.w)return;
    if(!r.held){const aim=still()||r.over||document.querySelector('dialog[open]')?0:r.dir*(r.film?r.ring?22:38:r.w/90);
      r.v+=(aim-r.v)*(1-Math.exp(-dt*3.2));if(Math.abs(r.v)<.4&&!aim)r.v=0;r.x+=r.v*dt}
    put(r);if(r.held||r.v||!still())go=true});
  if(go)raf=requestAnimationFrame(step);
}
const wake=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(step)}};
const see=new IntersectionObserver(es=>{es.forEach(e=>{const r=R.find(r=>r.el===e.target);r.on=e.isIntersecting;if(r.on&&!r.w)size(r)});wake()},{rootMargin:'200px 0px'});
R.forEach(r=>{
  const{el}=r;let id=null,x0=0,px=0,pt=0,drag=false;
  size(r);put(r);see.observe(el);
  new ResizeObserver(()=>{size(r);put(r)}).observe(el);
  el.addEventListener('dragstart',e=>e.preventDefault());
  el.addEventListener('scroll',()=>{el.scrollLeft=0});
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')r.over=true});
  el.addEventListener('pointerleave',()=>{r.over=false;wake()});
  el.addEventListener('pointerdown',e=>{if(e.button||id!==null)return;id=e.pointerId;x0=px=e.clientX;pt=e.timeStamp;drag=false});
  el.addEventListener('pointermove',e=>{
    if(e.pointerId!==id)return;
    if(!drag){if(Math.abs(e.clientX-x0)<7)return;drag=r.held=true;r.v=0;try{el.setPointerCapture(id)}catch{}el.classList.add('held')}
    const d=px-e.clientX,s=Math.max(.008,(e.timeStamp-pt)/1000);r.x+=d;r.v=r.v*.6+Math.max(-2600,Math.min(2600,d/s))*.4;px=e.clientX;pt=e.timeStamp;wake()});
  const end=e=>{if(e.pointerId!==id)return;id=null;if(!drag)return;r.held=false;el.classList.remove('held');if(e.timeStamp-pt>90)r.v=0;wake();setTimeout(()=>{drag=false},0)};
  addEventListener('pointerup',end);addEventListener('pointercancel',end);
  /* a pull is not a press: the film under the hand does not open */
  el.addEventListener('click',e=>{if(drag){e.preventDefault();e.stopPropagation()}},true);
  el.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();r.x+=e.deltaX;put(r)}},{passive:false});
  el.addEventListener('focusin',e=>{if(!e.target.matches(':focus-visible'))return;const c=e.target;r.v=0;r.over=true;r.x=mid(c,r.sets[0])-r.W/2;el.scrollLeft=0;put(r)});
  el.addEventListener('focusout',()=>{r.over=false;wake()});
});
addEventListener('load',()=>R.forEach(r=>{size(r);put(r)}));
return{wake};
})();
