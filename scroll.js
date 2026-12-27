/* Scroll-driven scenes: the work itself grows, shrinks and flips as the page moves. */
window.SCENES=(()=>{
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
let on=false,raf=0;

/* showreel opens from a tilted card to the full width, then folds away */
function open(el,r,vh){
  const t=ease(cl((vh-r.top)/(vh*.8))),out=ease(cl(-(r.top+r.height*.25)/(r.height*.75)));
  el.firstElementChild.style.cssText=`transform:perspective(1400px) rotateX(${mix(16,0,t)-out*24}deg) scale(${mix(.7,1,t)-out*.3})`;
}
/* four films side by side: one after the other they tumble over to four more */
function flip(el,r,vh){
  let swap=0;const S=G(el,()=>$$('.slot',el).map(s=>[...s.children])),t=cl(-r.top/(r.height-vh))*(S.length+.5)-.3;
  S.forEach((f,i)=>{const u=ease(cl((t-i)/.9)),spin=i%2?'X':'Y',z=1-.24*Math.sin(Math.PI*u);
    f.forEach((c,j)=>{const off=(u>.5)!==!!j;c.style.transform=`rotate${spin}(${off?90:(j-u)*180}deg) scale(${z})`;if(c.classList.contains('off')!==off){c.classList.toggle('off',off);swap=1}})});
  if(swap&&window.PLAY)PLAY();
}
/* a camera over the wall of posts: in on one, back to all of them, in on the next */
const stops=[0,-1,6,8,16,-1];
function wall(el,r,vh){
  const{w,cs,c0,W,H,cw}=G(el,()=>{const w=el.querySelector('.wall'),c=[...w.children];return{w,cs:c.map(c=>({offsetLeft:c.offsetLeft,offsetTop:c.offsetTop})),c0:c[0].offsetWidth,W:w.offsetWidth,H:w.offsetHeight,cw:el.clientWidth}});
  const big=Math.min(vh-120,cw-32)/c0,at=s=>s<0?[W/2,H/2,1]:[cs[s].offsetLeft+c0/2,cs[s].offsetTop+c0/2,big];
  const p=cl(-r.top/(r.height-vh))*(stops.length-1),k=Math.min(stops.length-2,Math.floor(p)),u=ease(cl((p-k-.15)/.7));
  const a=at(stops[k]),b=at(stops[k+1]),both=stops[k]>=0&&stops[k+1]>=0;
  const z=Math.exp(mix(Math.log(a[2]),Math.log(b[2]),u))*(both?1-.5*Math.sin(Math.PI*u):1);
  /* pan follows the zoom, so the focused post stays put on screen */
  const g=both||a[2]===b[2]?u:(1/z-1/a[2])/(1/b[2]-1/a[2]),x=mix(a[0],b[0],g),y=mix(a[1],b[1],g);
  w.style.transform=`translate(${(W/2-x)*z}px,${(H/2-y)*z}px) scale(${z}) rotate(${Math.sin(Math.PI*u)*(k%2?4:-4)}deg)`;
}
function jars(el,r,vh){
  const t=ease(cl((vh-r.top)/(vh*.75)));
  $$('img',el).forEach((j,i)=>j.style.transform=`translate(${(1-i)*mix(60,0,t)}%,${mix(50,i===1?0:6,t)}%) rotate(${mix([-150,120,170][i],[-22,-14,-4][i],t)}deg) scale(${mix(.25,i===1?1.12:.9,t)})`);
}
function spice(el,r,vh){
  const t=cl((vh-r.top)/(vh+r.height)),c=el.querySelector('.card');
  c.style.transform=`rotateX(${mix(26,-8,t)}deg) rotateY(${mix(-34,20,t)}deg) scale(${mix(.72,1.06,ease(cl(t*1.8)))})`;c.style.setProperty('--k',mix(0,1.7,ease(cl(t*1.5))));
}
/* four cards dealt from one deck in the middle out to their places */
function fan(el,r,vh){
  const m=G(el,()=>[...el.children].map(c=>[c,el.clientWidth/2-(c.offsetLeft-el.offsetLeft)-c.offsetWidth/2,el.clientHeight/2-(c.offsetTop-el.offsetTop)-c.offsetHeight/2]));
  const t=ease(cl((vh-r.top)/(vh*.85)));
  m.forEach(([c,x,y],i)=>c.style.transform=t===1?'none':`translate(${x*(1-t)}px,${y*(1-t)+60*(1-t)}px) rotate(${(x>0?-1:1)*(8+i*3)*(1-t)}deg) scale(${mix(.72,1,t)})`);
}
/* the camera moves into the CGI set and round it */
function dive(el,r,vh){
  const c=G(el,()=>el.querySelector('.card')),p=cl(-r.top/(r.height-vh)),a=cl((vh-r.top)/vh),t=ease(p);
  c.style.transform=`rotateX(${mix(16,-3,t)}deg) rotateY(${mix(-28,17,p)}deg) scale(${mix(.5,.84,ease(a))+t*.14})`;c.style.setProperty('--k',mix(.1,1.45,Math.sin(Math.PI*Math.min(1,p*.62+.02))));
}
const S=[['.fan',fan],['.dive',dive],['.reel',open],['.flip',flip],['.tour',wall],['.jars',jars],['.spice .stage2',spice]].flatMap(([q,f])=>$$(q).map(e=>[e,f]));
/* geometry is read once per layout, never during a scroll */
let memo=new Map(),box=[],vh=innerHeight;
function G(el,f){let m=memo.get(el);if(!m)memo.set(el,m=f());return m}
function measure(){memo=new Map();vh=innerHeight;box=S.map(([e])=>{const r=e.getBoundingClientRect();return{y:r.top+scrollY,h:r.height}})}
const paint=all=>S.forEach(([e,f],i)=>{const top=box[i].y-scrollY,h=box[i].h;if(all||top+h>-vh*.3&&top<vh*1.3)f(e,{top,height:h,bottom:top+h},vh)});
function draw(){raf=0;if(on)paint()}
const ask=()=>{raf||=requestAnimationFrame(draw)};
const again=()=>{if(on){measure();paint(true)}};
addEventListener('scroll',ask,{passive:true});addEventListener('resize',again);addEventListener('load',again);new ResizeObserver(again).observe(document.body);
/* turning motion off lays every scene out flat, and keeps the reader's place */
function set(v){
  if(v===on)return;
  const mark=$$('h2,h3,.clip,.steps li').find(e=>e.getBoundingClientRect().top>70&&e.offsetParent),y=mark&&mark.getBoundingClientRect().top,was=scrollY;
  on=v;document.body.classList.toggle('moving',v);
  if(!v)$$('.reel>*,.face,.wall,.jars img,.stage2 .card,.fan>*,.stage3 .card').forEach(e=>e.removeAttribute('style')),$$('.face.off').forEach(e=>e.classList.remove('off'));
  if(v)again();
  if(mark&&was>10)scrollBy({top:mark.getBoundingClientRect().top-y,behavior:'instant'});
}
return{set,draw:again};
})();
