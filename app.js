{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const isAr=()=>document.documentElement.lang==='ar';

let still=calm;

/* ---- titles rise word by word, figures count up: once each, when they come on screen ---- */
const seenOnce=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){seenOnce.unobserve(e.target);e.target.go()}}),{rootMargin:'0px 0px -8% 0px'});
function words(){
  if(still)return;
  $$('h1,.band h2').forEach(h=>{
    if(h.done)return;
    /* in Arabic a Latin name stays one piece, or its words would swap places */
    h.innerHTML=h.textContent.trim().match(isAr()?/[!-~]+(?:\s+[!-~]+)*|\S+/g:/\S+/g).map((w,i)=>`<span class="w"><span style="--i:${i}">${w}</span></span>`).join(' ');
    h.classList.remove('up');h.go=()=>{h.classList.add('up')};seenOnce.observe(h)});
}
if(!calm)$$('.big').forEach(b=>{
  const n=b.firstChild,m=n&&n.nodeType===3&&n.data.match(/^([\d.]+)(.*)$/);if(!m)return;
  const end=n.data,dec=(m[1].split('.')[1]||'').length;
  b.go=()=>{if(still)return;let s=0;const f=ts=>{s||=ts;const p=Math.min(1,(ts-s)/1500);if(p<1&&!still){n.data=(m[1]*(1-(1-p)**4)).toFixed(dec)+m[2];requestAnimationFrame(f)}else n.data=end};requestAnimationFrame(f)};
  seenOnce.observe(b)});

/* ---- language ---- */
const texts=$$('[data-en]').map(e=>({e,ar:e.innerHTML,en:e.dataset.en}));
const idea=$('#idea'),ph=idea.placeholder;
function lang(l){
  const d=document.documentElement;d.lang=l;d.dir=l==='ar'?'rtl':'ltr';
  texts.forEach(t=>{t.e.innerHTML=t[l]});words();SCENES.draw();BALL.words();
  idea.placeholder=l==='ar'?ph:idea.dataset.ph;
  const b=$('#lang');b.textContent=l==='ar'?'EN':'ع';b.setAttribute('aria-label',l==='ar'?'Switch to English':'التحويل للعربية');
  brief();stillness();
  $('#shut').setAttribute('aria-label',l==='ar'?'إغلاق':'Close');
}
$('#lang').onclick=()=>{const l=isAr()?'en':'ar';lang(l);try{localStorage.setItem('lang',l)}catch{}};

/* ---- WhatsApp brief ---- */
function brief(){
  const [a,e]=$('[name=kind]:checked').value.split('|'),t=idea.value.trim();
  const msg=isAr()?`مرحبًا أحمد، أرغب في ${a}.`:`Hi Ahmed, I need: ${e}.`;
  $('#wa').href='https://wa.me/201101009827?text='+encodeURIComponent(msg+(t?'\n'+t:''));
}
$('.brief').addEventListener('input',brief);
$$('[data-copy]').forEach(b=>b.onclick=async()=>{
  try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent=isAr()?'تم النسخ':'Copied'}
  catch{b.textContent=isAr()?'انسخه يدويًا':'Copy it by hand'}
  setTimeout(()=>b.textContent=isAr()?'نسخ':'Copy',1800)});

/* ---- every clip is a silent loop. Only the row in the middle of the screen plays, and a film
   that is far away gives its memory back, so the page never holds dozens of decoders ---- */
const reel=$('#reel'),vids=$$('.clip video'),on=new Set(),cores=navigator.hardwareConcurrency||4;
let cap=innerWidth<760?2:cores>=8?5:cores>=6?4:3,hot=null,busy=0,lastPick=0;
const halt=()=>still||$('#player').open||document.hidden||BALL.busy();
const start=v=>{if(!v.src)v.src=`v/${v.closest('.clip').dataset.v}.mp4`;if(v.paused)v.play().catch(()=>{})};
const stop=v=>{if(!v.paused)v.pause()};
function pick(){
  busy=0;lastPick=performance.now();
  const h=halt(),mid=innerHeight/2,cx=innerWidth/2;
  if(h||!on.has(reel))stop(reel);else if(reel.paused){if(!reel.src)reel.src=reel.dataset.src;reel.play().catch(()=>{})}
  const near=h?[]:[...on].filter(v=>v!==reel&&!v.closest('.off')).map(v=>{const r=v.parentNode.getBoundingClientRect();return[v,Math.round(Math.abs(r.top+r.height/2-mid)/60)*1e4+Math.abs(r.left+r.width/2-cx)-(v===hot?1e7:0)-(v.closest('.lead1')?1e6:0)]}).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
  /* in a moving row every film on screen plays */
  near.length=Math.min(near.length,near[0]?.closest('.rail')?cap+(innerWidth<760?1:3):cap);
  vids.forEach(v=>near.includes(v)?start(v):stop(v));
}
const later=()=>{if(performance.now()-lastPick>500)pick();else{clearTimeout(busy);busy=setTimeout(pick,140)}};
window.PLAY=pick;
const eye=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting)on.add(e.target);else{on.delete(e.target);stop(e.target)}});later()});
const far=new IntersectionObserver(es=>es.forEach(({target:v,isIntersecting:x})=>{if(!x&&v.src){v.classList.remove('live');v.removeAttribute('src');v.load()}}),{rootMargin:'90% 0px'});
vids.forEach(v=>{v.muted=true;v.addEventListener('playing',()=>v.classList.add('live'));eye.observe(v);far.observe(v);
  const c=v.closest('.clip');c.onpointerenter=e=>{if(e.pointerType==='mouse'){hot=v;pick()}};c.onpointerleave=()=>{hot=null}});
reel.muted=true;eye.observe(reel);
addEventListener('scroll',later,{passive:true});document.addEventListener('visibilitychange',pick);
/* a device that drops frames while scrolling gets fewer films at a time */
let fT=0,fN=0,fS=0,lastScroll=-1e9;
const watch=t=>{if(fT&&t-fT<400){fS+=t-fT;fN++}fT=t;if(fN>=70){if(fS/fN>26&&cap>1)cap--;fN=fS=0}if(performance.now()-lastScroll<200)requestAnimationFrame(watch);else fT=0};
addEventListener('scroll',()=>{const n=performance.now(),idle=n-lastScroll>=200;lastScroll=n;if(idle&&!fT)requestAnimationFrame(watch)},{passive:true});

/* ---- the design rows fetch their pictures only when the reader is close to them ---- */
const rows=new IntersectionObserver(es=>es.forEach(({target:r,isIntersecting:x})=>{if(x){rows.unobserve(r);r.querySelectorAll('img[data-src]').forEach(i=>{i.loading='eager';i.src=i.dataset.src;i.removeAttribute('data-src')})}}),{rootMargin:'1400px 0px'});
$$('.run').forEach(r=>rows.observe(r));

/* ---- layered covers assemble once ---- */
const deep=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.firstChild.classList.add('go');deep.unobserve(e.target)}}),{rootMargin:'0px 0px -20% 0px'});
$$('.stage').forEach(s=>deep.observe(s));

/* ---- stop / start all motion ---- */
function stillness(){
  document.body.classList.toggle('still',still);SCENES.set(!still);BALL.set(!still);RAILS.wake();
  const b=$('#still');b.setAttribute('aria-pressed',still);
  b.setAttribute('aria-label',still?(isAr()?'تشغيل الحركة':'Play all motion'):(isAr()?'إيقاف الحركة':'Pause all motion'));
  b.querySelector('path').setAttribute('d',still?'M5 2l16 10L5 22z':'M5 3h5v18H5zM14 3h5v18h-5z');
}
$('#still').onclick=()=>{still=!still;stillness();pick()};

/* ---- the full film, with sound ---- */
const dlg=$('#player'),film=dlg.querySelector('video');
const hush=()=>{BALL.pause();$$('.screen video[controls]').forEach(v=>{v.muted=true})};
$$('button.clip').forEach(c=>c.onclick=()=>{
  const s=c.closest('.show');if(s)return screen(s,c);
  hush();film.poster=`v/${c.dataset.v}.webp`;film.src=full(c.dataset.v);dlg.className=c.classList.contains('h')?'wide':'';
  $('#pt').textContent=c.querySelector('b').textContent;$('#pd').textContent=c.querySelector('small').textContent;
  dlg.showModal();pick();film.play().catch(()=>{});
});
/* two sides face to face: the reel you press takes its side's screen and plays there with its sound */
let from=0;
function screen(s,c){
  hush();const box=s.querySelector('.screen'),k=c.dataset.v;let v=box.querySelector('video[controls]');
  if(!v){box.innerHTML='<video controls playsinline loop></video>';v=box.firstChild;v.onvolumechange=()=>{if(!v.muted){from=scrollY;$$('.screen video[controls]').forEach(o=>{if(o!==v)o.muted=true})}}}
  v.muted=false;v.volume=.7;v.poster=`v/${k}.webp`;v.src=full(k);from=scrollY;
  s.querySelectorAll('.thumbs .clip').forEach(t=>t.setAttribute('aria-pressed',t.dataset.v===k));
  v.play().catch(()=>{});
  const r=box.getBoundingClientRect(),hh=$('header').offsetHeight;
  if(r.top<hh-60||r.bottom>innerHeight+60){const to=scrollY+r.top-hh-12;from=to;scrollTo({top:to,behavior:'instant'})}
  pick();
}
/* scrolling away silences whatever is playing; the picture carries on */
addEventListener('scroll',()=>{if(Math.abs(scrollY-from)<40)return;$$('.screen video[controls]').forEach(v=>{v.muted=true});BALL.mute()},{passive:true});
$$('.show').forEach(s=>{const b=s.querySelector('.screen');new IntersectionObserver(([e])=>{const f=b.querySelector('video[controls]');if(!f)return;if(!e.isIntersecting)f.pause();else if(f.muted&&!still)f.play().catch(()=>{})}).observe(b)});
$('#shut').onclick=()=>dlg.close();
dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
dlg.onclose=()=>{RAILS.wake();film.pause();film.removeAttribute('src');film.load();pick()};

/* the bar on top wears the colour of the section under it and marks its name */
const nav=$('header nav'),bar=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;
  $('header').style.setProperty('--hb',getComputedStyle(e.target).getPropertyValue('--s'));
  nav.querySelectorAll('a').forEach(a=>{if(a.hash==='#'+e.target.id){a.setAttribute('aria-current','true');const x=a.getBoundingClientRect(),n=nav.getBoundingClientRect();nav.scrollBy({left:x.left+x.width/2-n.left-n.width/2,behavior:still?'instant':'smooth'})}else a.removeAttribute('aria-current')})}),{rootMargin:'-120px 0px -84% 0px'});
$$('main>section').forEach(s=>bar.observe(s));

let saved='ar';try{saved=localStorage.getItem('lang')==='en'?'en':'ar'}catch{}
lang(saved);
}
