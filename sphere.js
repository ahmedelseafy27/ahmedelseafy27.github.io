/* The wall: every film on a curved cinema wall round the viewer. Drag turns it, a press brings a film to the middle and plays it. */
window.BALL=(()=>{
const ball=document.getElementById('ball'),cv=ball.querySelector('canvas'),tip=ball.querySelector('.hint'),box=document.getElementById('watch'),film=box.querySelector('video'),name=box.querySelector('b'),link=box.querySelector('a');
const N=FILMS.length,ROWS=Math.ceil(N/10),LIVE=innerWidth<760?1:(navigator.hardwareConcurrency||4)>=8?3:2,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
/* six rings of tiles; the camera stands a step behind the middle */
const COL=25,RINGS=6,STEP=2*Math.PI/COL,HW=.1168,HH=HW*4/3,RY=.327,C=.36,SEG=10,PACE=[.96,1,.88,1.08,.94,1.04],DRIFT=[-.018,.02,-.024,.017,-.02,.022],T=[];
for(let r=0;r<RINGS;r++)for(let i=0;i<COL;i++)T.push({r,a:(i+(r%2?.5:0))*STEP,y:(2.5-r)*RY,k:((r+5)%6*COL+i)*37%N});
/* more tiles than films: the top and bottom rings repeat films from the far side of the wall */
{const home={},far=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b))),used=new Set();
T.forEach(t=>{if(t.r>0&&t.r<5&&home[t.k]===undefined)home[t.k]=t.a;else t.k=-1});
T.forEach(t=>{if(t.k<0){let b=-1,z=-1;for(let k=0;k<N;k++)if(!used.has(k)){const d=home[k]===undefined?9:far(home[k],t.a);if(d>z){z=d;b=k}}t.k=b;used.add(b)}})}
let yaw=0,flow=0,pit=0,pitTo=0,vy=0,aim=null,zoom=1,zoomTo=1,dim=1,W=1,H=1,seen=true,still=calm,run=0,last=0,drag=null,hover=-1,lift=0,open=-1,ready=false,born=0,t0=0,sel=2;
const off=r=>yaw*PACE[r]+flow*DRIFT[r],wrap=a=>a-Math.round(a/(2*Math.PI))*2*Math.PI,at=t=>wrap(t.a+off(t.r));
const ar=()=>document.documentElement.lang==='ar';

if(!gl){ball.classList.add('flat');const u=document.createElement('div');u.className='strip';FILMS.forEach((f,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',f.ar);b.innerHTML=`<img src="v/${f.v}.jpg" alt="" loading="lazy">`;b.onclick=()=>show(i);u.append(b)});ball.append(u)}

/* ---- drawing: one instanced call, each tile bent to the wall ---- */
let P,U={},live=[];
function boot(){
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.log(gl.getShaderInfoLog(o));return o};
  P=gl.createProgram();
  gl.attachShader(P,sh(gl.VERTEX_SHADER,`#version 300 es
in vec2 q;in vec3 g;in vec2 k;uniform float off[6];uniform vec4 cam;uniform vec2 rot;uniform vec2 hov;uniform float born;out vec2 uv;out float ang;out float up;flat out int id;
void main(){up=k.y==hov.x?hov.y:0.;int r=int(g.z);float o=off[r];
float mid=g.x+o,late=smoothstep(0.,1.,clamp(born*1.7-abs(mod(mid+3.14159,6.28318)-3.14159)*.35,0.,1.));
float R=(1.-.13*up)*mix(1.7,1.,late),s=1.+.03*up,a=mid+q.x*${HW}*s;
vec3 p=vec3(sin(a)*R,g.y*mix(1.5,1.,late)+q.y*${HH.toFixed(4)}*s,-cos(a)*R-cam.x);
p=vec3(p.x,p.y*rot.x-p.z*rot.y,p.y*rot.y+p.z*rot.x);
uv=vec2(q.x,-q.y)*.5+.5;ang=mod(mid+3.14159,6.28318)-3.14159;id=int(k.x);float d=-p.z;gl_Position=vec4(p.x*cam.y,p.y*cam.z,(d*.5-1.)*d,d);}`));
  gl.attachShader(P,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec2 uv;in float ang;in float up;flat in int id;uniform sampler2D A,L0,L1,L2;uniform ivec3 on;uniform vec2 c0,c1,c2;uniform float dim,shade;out vec4 o;
void main(){vec2 g=abs(uv-.5)*vec2(3.,4.)-vec2(1.5,2.)+.24;float e=length(max(g,0.))+min(max(g.x,g.y),0.)-.24,w=fwidth(e),a=clamp(.5-e/w,0.,1.);if(a<.02)discard;
vec3 m;if(id==on.x)m=texture(L0,(uv-.5)*c0+.5).rgb;else if(id==on.y)m=texture(L1,(uv-.5)*c1+.5).rgb;else if(id==on.z)m=texture(L2,(uv-.5)*c2+.5).rgb;
else m=texture(A,(vec2(float(id%10),float(id/10))+clamp(uv,.004,.996))/vec2(10.,${ROWS}.)).rgb;
float f=mix(1.06,.82,smoothstep(.4,1.5,abs(ang)));f=mix(f*mix(1.,.6,shade),1.12,up);
m*=f;m+=.055*(1.-smoothstep(0.,.3,abs(uv.x+uv.y*.45-.72-ang*.9)));
float rim=smoothstep(-.028-w,-.028,e);m=mix(m,vec3(1.),rim*(mix(.34,.06,uv.y)+.5*up));o=vec4(m*dim*a,a);}`));
  gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))console.log(gl.getProgramInfoLog(P));gl.useProgram(P);
  for(const n of ['off','cam','rot','hov','born','A','L0','L1','L2','on','c0','c1','c2','dim','shade'])U[n]=gl.getUniformLocation(P,n);
  const buf=(n,d,size,div)=>{const l=gl.getAttribLocation(P,n);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,size,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(l,div)};
  const strip=[];for(let i=0;i<=SEG;i++){const x=i/SEG*2-1;strip.push(x,-1,x,1)}
  buf('q',strip,2,0);buf('g',T.flatMap(t=>[t.a,t.y,t.r]),3,1);buf('k',T.flatMap((t,i)=>[t.k,i]),2,1);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.clearColor(0,0,0,0);
  for(let u=0;u<4;u++){gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([40,12,22]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.uniform1i(U[['A','L0','L1','L2'][u]],u)}
  const im=new Image();im.onload=()=>createImageBitmap(im).then(b=>{gl.activeTexture(gl.TEXTURE0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,b);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)gl.texParameterf(gl.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,4);b.close();ready=true;wake()});im.src='img/wall.webp';
  live.forEach(l=>{l.v.pause();l.v.removeAttribute('src')});
  live=Array.from({length:LIVE},()=>{const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.preload='auto';return{v,k:-1,ok:false,t:-1}});
}
function size(){W=ball.clientWidth;H=ball.clientHeight;const d=Math.min(devicePixelRatio||1,2);cv.width=W*d;cv.height=H*d;if(gl)gl.viewport(0,0,cv.width,cv.height);wake()}
/* five rows and the edges of a sixth in the middle; a very wide window moves closer instead of seeing the back */
const focal=()=>Math.max(H*(1+C)/(RY*4.7),W/2/1.62)*zoom;
function paint(){
  const f=focal();gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform1fv(U.off,[0,1,2,3,4,5].map(off));gl.uniform4f(U.cam,C,f/(W/2),f/(H/2),0);gl.uniform2f(U.rot,Math.cos(pit),Math.sin(pit));gl.uniform2f(U.hov,hover,lift);gl.uniform1f(U.shade,hover<0?0:lift);gl.uniform1f(U.dim,dim);gl.uniform1f(U.born,born);
  const on=[-1,-1,-1];live.forEach((l,i)=>{let x=1,y=1;if(l.k>=0&&l.v.readyState>=2){if(l.v.currentTime!==l.t){l.t=l.v.currentTime;gl.activeTexture(gl.TEXTURE1+i);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,l.v);l.ok=true}const a=l.v.videoWidth/l.v.videoHeight;x=Math.min(1,.75/a);y=Math.min(1,a/.75)}if(l.ok)on[i]=l.k;gl.uniform2f(U['c'+i],x,y)});
  gl.uniform3i(U.on,...on);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(SEG+1)*2,T.length);
}
/* the films in the middle, and the one under the pointer, run live on their tiles */
let lt=0;
function lives(now){
  if(now-lt<450)return;lt=now;
  const go=seen&&!still&&!document.hidden&&open<0&&!document.querySelector('dialog[open]')&&!drag&&Math.abs(vy)<.05;
  if(!go){if(still||open>=0||!seen)live.forEach(l=>l.v.paused||l.v.pause());return}
  const want=[],d=(t,i)=>i===hover?-9:Math.abs(at(t))+(t.r===2||t.r===3?0:.2)-(live.some(l=>l.k===t.k)?.14:0);
  for(const t of T.map((t,i)=>[d(t,i),t.k]).sort((a,b)=>a[0]-b[0])){if(!want.includes(t[1]))want.push(t[1]);if(want.length===LIVE)break}
  live.forEach(l=>{if(want.includes(l.k)){want.splice(want.indexOf(l.k),1);if(l.v.paused)l.v.play().catch(()=>{})}else l.free=1});
  live.forEach(l=>{if(l.free&&want.length){l.k=want.shift();l.ok=false;l.t=-1;l.v.src=`v/${FILMS[l.k].v}.mp4`;l.v.play().catch(()=>{})}l.free=0});
}
function frame(now){
  run=0;const dt=Math.min(.05,(now-last)/1000||.016);last=now;const e=k=>still?1:1-Math.exp(-dt*k);
  if(ready&&born<1){t0||=now;born=still?1:Math.min(1,(now-t0)/1400)}
  if(aim!==null){yaw+=(aim-yaw)*e(6);if(Math.abs(aim-yaw)<.001)aim=null}
  else if(!drag){yaw+=vy*dt;vy*=Math.exp(-dt*2.2)}
  if(!still&&!drag&&aim===null&&open<0&&hover<0)flow+=dt;
  pit+=(pitTo-pit)*e(4);zoom+=(zoomTo-zoom)*e(5);dim+=((open<0?1:.32)-dim)*e(5);lift+=((hover<0?0:1)-lift)*e(10);
  lives(now);paint();
  if(seen&&(drag||aim!==null||ready&&born<1||Math.abs(vy)>.002||Math.abs(zoomTo-zoom)>.002||Math.abs(pitTo-pit)>.0005||hover>=0&&lift<.99||!still&&open<0))wake();
}
function wake(){if(gl&&!run&&seen&&!document.hidden)run=requestAnimationFrame(frame)}
/* which tile is under the pointer: follow the ray to the wall */
function hit(x,y){
  const r=cv.getBoundingClientRect(),f=focal(),X=(x-r.left-W/2)/f,Y=-(y-r.top-H/2)/f,c=Math.cos(pit),s=Math.sin(pit),dy=Y*c-s,dz=-c-Y*s;
  const A=X*X+dz*dz,B=C*dz,t=(-B+Math.sqrt(B*B+A*(1-C*C)))/A,a=Math.atan2(X*t,-(C+dz*t)),h=dy*t;
  return T.findIndex(q=>Math.abs(h-q.y)<HH&&Math.abs(wrap(q.a+off(q.r)-a))<HW)}
function face(i){aim=yaw-at(T[i])/PACE[T[i].r];vy=0;wake()}
let rest='';
function point(h){if(h===hover)return;if(hover<0)rest=tip.innerHTML;else if(h>=0)lift*=.4;hover=h;tip.classList.toggle('named',h>=0);if(h<0)tip.innerHTML=rest;else{const f=FILMS[T[h].k];tip.textContent=(ar()?f.ar:f.en)+(f.n?` · ${f.n}`:'')}lt=0;wake()}

cv.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,t:e.timeStamp,far:0};aim=null;vy=0;cv.setPointerCapture(e.pointerId);ball.classList.add('held');wake()};
cv.onpointermove=e=>{
  if(e.pointerType==='mouse'&&!still){pitTo=((e.clientY-cv.getBoundingClientRect().top)/H-.5)*.09}
  if(!drag){if(e.pointerType==='mouse'){const h=hit(e.clientX,e.clientY);cv.style.cursor=h<0?'':'pointer';point(h);wake()}return}
  const dx=e.clientX-drag.x,k=(1+C)/focal(),dt=Math.max(.008,(e.timeStamp-drag.t)/1000);drag.far+=Math.abs(dx)+Math.abs(e.clientY-drag.y);
  if(drag.far>6)point(-1);yaw+=dx*k;vy=vy*.6+dx*k/dt*.4;drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;wake()};
const up=(e,ok)=>{if(!drag)return;const d=drag;drag=null;ball.classList.remove('held');if(still||e.timeStamp-d.t>90)vy=0;if(ok&&d.far<8){const h=hit(e.clientX,e.clientY);if(h>=0){face(h);show(T[h].k)}}wake()};
cv.onpointerup=e=>up(e,true);cv.onpointercancel=e=>up(e,false);cv.onpointerleave=()=>{point(-1);pitTo=0;wake()};
/* keys: left and right along a row, up and down between rows, Enter plays */
const mid=r=>{let b=0,z=9;T.forEach((t,i)=>{const d=Math.abs(wrap(t.a+(aim===null?yaw:aim)*PACE[r]+flow*DRIFT[r]));if(t.r===r&&d<z){z=d;b=i}});return b};
cv.onkeydown=e=>{const s={ArrowLeft:-1,ArrowRight:1,ArrowUp:0,ArrowDown:0}[e.key];
  if(s!==undefined){e.preventDefault();if(e.key==='ArrowUp')sel=Math.max(0,sel-1);if(e.key==='ArrowDown')sel=Math.min(RINGS-1,sel+1);const m=mid(sel),i=sel*COL+(m-sel*COL+s+COL)%COL;point(i);face(i)}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();const i=hover<0?mid(sel):hover;face(i);show(T[i].k)}};
cv.onblur=()=>point(-1);

/* ---- the film in the middle ---- */
function words(){if(open<0)return;const f=FILMS[open];name.textContent=ar()?f.ar:f.en;link.hidden=!f.u;if(f.u){link.href=f.u;const y=/youtu/.test(f.u);link.textContent=ar()?`${f.n} مشاهدة على ${y?'يوتيوب':'تيك توك'}`:`${f.n} views on ${y?'YouTube':'TikTok'}`}box.querySelector('button').setAttribute('aria-label',ar()?'إغلاق':'Close')}
let from=0;film.addEventListener('volumechange',()=>{if(!film.muted)from=scrollY});
function show(k){const f=FILMS[k];from=scrollY;film.muted=false;point(-1);open=k;zoomTo=1.18;box.hidden=false;box.className=f.h?'wide':'';ball.classList.add('playing');film.poster=`v/${f.v}.jpg`;film.src=f.f?full(f.v):`v/${f.v}.mp4`;film.loop=!f.f;words();box.style.animation='none';box.offsetWidth;box.style.animation='';film.play().catch(()=>{});wake();window.PLAY&&PLAY()}
function shut(){if(open<0)return;open=-1;zoomTo=1;box.hidden=true;ball.classList.remove('playing');film.pause();film.removeAttribute('src');film.load();wake();window.PLAY&&PLAY()}
box.querySelector('button').onclick=()=>{shut();cv.focus({preventScroll:true})};
addEventListener('keydown',e=>{if(e.key==='Escape'&&open>=0&&!document.querySelector('dialog[open]'))shut()});
new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen){last=performance.now();wake()}else{film.pause();live.forEach(l=>l.v.pause())}}).observe(ball);
document.addEventListener('visibilitychange',()=>{if(document.hidden)live.forEach(l=>l.v.pause());else wake()});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false});cv.addEventListener('webglcontextrestored',()=>{boot();size()});
if(gl){boot();new ResizeObserver(size).observe(ball);size()}
return{set(v){still=!v;if(still){vy=0;pitTo=0;live.forEach(l=>l.v.pause())}wake()},words,pause(){film.pause()},mute(){if(open>=0&&Math.abs(scrollY-from)>40)film.muted=true},busy:()=>open>=0&&!film.paused,at:i=>{const t=T[i],a=at(t),f=focal(),r=cv.getBoundingClientRect(),c=Math.cos(pit),s=Math.sin(pit),z=-Math.cos(a)-C,d=-(t.y*s+z*c);return{k:t.k,z:Math.cos(a),x:r.left+W/2+Math.sin(a)/d*f,y:r.top+H/2-(t.y*c-z*s)/d*f,hit:hit(r.left+W/2+Math.sin(a)/d*f,r.top+H/2-(t.y*c-z*s)/d*f)}},n:T.length}
})();
