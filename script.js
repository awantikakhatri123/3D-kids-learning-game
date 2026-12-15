const S=[
 {n:'Cube',c:0xff6b5b,f:'6',e:'12',v:'8',i:'dice',r:'A dice is a cube!',edge:1,g:()=>new THREE.BoxGeometry(1.5,1.5,1.5)},
 {n:'Cuboid',c:0x4d9bff,f:'6',e:'12',v:'8',i:'book',r:'A book or a brick is a cuboid!',edge:1,g:()=>new THREE.BoxGeometry(2.2,1.2,1.3)},
 {n:'Sphere',c:0xffc233,f:'1 curved',e:'0',v:'0',i:'ball',r:'A ball is a sphere!',g:()=>new THREE.SphereGeometry(1.05,48,32)},
 {n:'Cylinder',c:0x2ec4a6,f:'3',e:'2',v:'0',i:'can',r:'A tin can is a cylinder!',g:()=>new THREE.CylinderGeometry(.85,.85,1.8,48)},
 {n:'Cone',c:0xb06bff,f:'2',e:'1',v:'1',i:'icecream',r:'An ice-cream cone is a cone!',g:()=>new THREE.ConeGeometry(1,2,48)},
 {n:'Pyramid',c:0xff9a3c,f:'5',e:'8',v:'5',i:'pyramid',r:'The pyramids of Egypt!',edge:1,g:()=>{const g=new THREE.ConeGeometry(1.3,1.9,4);g.rotateY(Math.PI/4);return g}}
];
const $=id=>document.getElementById(id);
const ic=(n,c='')=>`<svg class="ic ${c}"><use href="#i-${n}"/></svg>`;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;

let soundOn=true,actx=null;
function beep(freqs,d=.14){
  if(!soundOn)return;
  try{
    actx=actx||new (window.AudioContext||window.webkitAudioContext)();
    freqs.forEach((f,i)=>{const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime+i*d;
      o.type='triangle';o.frequency.value=f;o.connect(g);g.connect(actx.destination);
      g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.start(t);o.stop(t+d)});
  }catch(e){}
}
function speak(t){
  if(!soundOn||!window.speechSynthesis)return;
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(t);u.rate=.9;u.pitch=1.2;speechSynthesis.speak(u);
}
$('snd').onclick=()=>{soundOn=!soundOn;$('snd').setAttribute('aria-pressed',soundOn);
  $('snd').innerHTML=ic(soundOn?'sound':'mute');if(!soundOn)window.speechSynthesis&&speechSynthesis.cancel();else beep([660])};

function makeShape(s){
  const g=new THREE.Group(),geo=s.g();geo.computeBoundingSphere();const k=1.35/geo.boundingSphere.radius;geo.scale(k,k,k);
  g.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:new THREE.Color(s.c).convertSRGBToLinear(),roughness:.35,metalness:.1,flatShading:!!s.edge})));
  if(s.edge)g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({color:0xffffff})));
  return g;
}
const views=[];
function View(el,z){
  const v={el,scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(40,1,.1,60),root:new THREE.Group()};
  v.cam.position.set(0,.6,z);v.cam.lookAt(0,0,0);
  v.rend=new THREE.WebGLRenderer({antialias:true,alpha:true});
  v.rend.setPixelRatio(Math.min(devicePixelRatio,2));v.rend.outputEncoding=THREE.sRGBEncoding;
  el.prepend(v.rend.domElement);
  v.scene.add(new THREE.AmbientLight(0xffffff,.5),v.root);
  const a=new THREE.DirectionalLight(0xffffff,.9);a.position.set(3,5,4);
  const b=new THREE.DirectionalLight(0xffe0b0,.35);b.position.set(-4,-2,2);const c=new THREE.DirectionalLight(0xbfe3ff,.5);c.position.set(0,3,-5);v.scene.add(a,b,c);
  new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
    v.rend.setSize(w,h,false);v.cam.aspect=w/h;
    if(v.fit)v.fit(w/h);v.cam.updateProjectionMatrix()}).observe(el);
  views.push(v);return v;
}
let last=0;
requestAnimationFrame(function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min((now-last)/16.67,3);last=now;
  views.forEach(v=>{if(!v.el.offsetParent)return;v.tick&&v.tick(now,dt);v.rend.render(v.scene,v.cam)});
});

const home=View($('homeStage'),9);
const items=S.map((s,i)=>{const g=makeShape(s),a=i/S.length*Math.PI*2;
  g.userData={x:Math.cos(a)*3.3,y:Math.sin(a)*1.5};g.position.set(g.userData.x,g.userData.y,0);g.scale.setScalar(.75);
  home.root.add(g);return g});
/* keep every shape in view on any aspect ratio */
home.fit=r=>{home.cam.position.z=Math.max(9,9*1.5/r)};
home.tick=(now,dt)=>items.forEach((g,i)=>{g.rotation.y+=.012*dt;g.rotation.x+=.007*dt;
  g.position.y=g.userData.y+(reduce?0:Math.sin(now/600+i)*.3)});

function Viewer(el,onTap){
  const v=View(el,6);
  const cv=document.createElement('canvas');cv.width=cv.height=64;const cx=cv.getContext('2d'),gr=cx.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(43,45,110,.35)');gr.addColorStop(1,'rgba(43,45,110,0)');cx.fillStyle=gr;cx.fillRect(0,0,64,64);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(3.2,3.2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=-1.6;v.scene.add(sh);
  let mesh=null,spawn=0,vx=0,vy=.012,drag=false,lx=0,ly=0,moved=0,t0=performance.now();
  /* wide-ish shapes need more distance on narrow stages */
  v.fit=r=>{v.cam.position.z=r<1?6/r*.95:6};
  v.set=s=>{if(mesh){v.root.remove(mesh);mesh.traverse(o=>o.geometry&&o.geometry.dispose())}
    mesh=makeShape(s);v.root.add(mesh);v.root.rotation.set(.35,-.5,0);spawn=performance.now()};
  v.pop=()=>{spawn=performance.now()};
  el.addEventListener('pointerdown',e=>{drag=true;moved=0;lx=e.clientX;ly=e.clientY;el.setPointerCapture(e.pointerId)});
  el.addEventListener('pointermove',e=>{if(!drag)return;vy=(e.clientX-lx)*.01;vx=(e.clientY-ly)*.01;
    moved+=Math.abs(e.clientX-lx)+Math.abs(e.clientY-ly);lx=e.clientX;ly=e.clientY;v.root.rotation.y+=vy;v.root.rotation.x+=vx});
  el.addEventListener('pointerup',()=>{drag=false;vx=0;if(Math.abs(vy)<.005)vy=.012;if(moved<6&&onTap)onTap()});
  el.addEventListener('pointercancel',()=>{drag=false});
  el.addEventListener('keydown',e=>{const d={ArrowLeft:[0,-.3],ArrowRight:[0,.3],ArrowUp:[-.3,0],ArrowDown:[.3,0]}[e.key];if(d){e.preventDefault();v.root.rotation.x+=d[0];v.root.rotation.y+=d[1]}});
  v.tick=(now,dt)=>{
    if(!drag){v.root.rotation.y+=vy*dt;vy+=((.012*(vy<0?-1:1))-vy)*.02*dt;v.root.rotation.x+=vx*dt;vx*=Math.pow(.92,dt)}
    const k=Math.min((now-spawn)/700,1),el_=k===1?1:1-Math.pow(2,-10*k)*Math.cos(k*Math.PI*3);
    v.root.scale.setScalar(Math.max(el_,.001));v.root.position.y=reduce?0:Math.sin((now-t0)/700)*.12};
  return v;
}

function go(id){
  document.querySelectorAll('.screen').forEach(s=>s.hidden=s.id!==id);
  window.speechSynthesis&&speechSynthesis.cancel();
}
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));

let li=0;
const lv=Viewer($('learnStage'),()=>{lv.pop();speak(S[li].n);beep([700,880],.08)});
const chips=$('chips');
S.forEach((s,i)=>{const b=document.createElement('button');b.className='chip';
  b.innerHTML=`<span class="dot" style="background:#${s.c.toString(16).padStart(6,'0')}"></span>${s.n}`;
  b.onclick=()=>learn(i,true);chips.appendChild(b)});
function learn(i,say){
  li=i;const s=S[i];lv.set(s);
  $('nm').textContent=s.n;$('fF').textContent=s.f;$('fE').textContent=s.e;$('fV').textContent=s.v;
  $('ico').innerHTML=ic(s.i);$('rl').textContent=s.r;
  [...chips.children].forEach((c,j)=>c.setAttribute('aria-pressed',j===i));
  if(say)speak(s.n);
}
$('hear').onclick=()=>{const s=S[li];speak(`${s.n}. ${s.r}`);lv.pop()};
$('startBtn').onclick=()=>{go('learn');learn(0)};
$('toQuiz').onclick=()=>{go('quiz');newRound()};
$('howBtn').onclick=()=>$('dlg').showModal();
$('closeDlg').onclick=()=>$('dlg').close();

const TOTAL=10,praise=['Super!','Great job!','Perfect!','You are a star!'];
const qv=Viewer($('quizStage'));
let score=0,q=0,cur=null,locked=false,missed=false;
function newRound(){score=0;q=0;cur=null;$('sc').textContent=0;ask()}
function ask(){
  q++;locked=false;missed=false;
  $('qn').textContent=q;$('pbar').style.width=((q-1)/TOTAL*100)+'%';$('prog').setAttribute('aria-valuenow',q-1);
  $('fb').textContent='';$('fb').className='fb';$('nx').hidden=true;
  let s;do{s=S[Math.floor(Math.random()*S.length)]}while(s===cur);cur=s;qv.set(s);
  const opts=[s,...S.filter(x=>x!==s).sort(()=>Math.random()-.5).slice(0,2)].sort(()=>Math.random()-.5);
  $('opts').innerHTML='';
  opts.forEach(x=>{const b=document.createElement('button');b.className='opt';b.textContent=x.n;
    b.onclick=()=>pick(b,x);$('opts').appendChild(b)});
}
function pick(b,x){
  if(locked)return;const fb=$('fb');
  if(x===cur){
    locked=true;b.classList.add('ok');[...$('opts').children].forEach(o=>o.disabled=true);if(!missed){score++;$('sc').textContent=score}
    fb.className='fb good';fb.innerHTML=`${ic('check')} Correct! ${praise[q%4]}`;
    beep([523,659,784]);confetti();$('pbar').style.width=(q/TOTAL*100)+'%';
    $('nx').innerHTML=(q>=TOTAL?'See my result ':'Next ')+ic('arrow');$('nx').hidden=false;$('nx').focus();
  }else{
    missed=true;b.classList.add('no');b.disabled=true;fb.className='fb bad';fb.innerHTML=`${ic('cross')} Not quite. Hint: faces ${cur.f}, corners ${cur.v}`;
    beep([220,180],.18);
  }
}
$('nx').onclick=()=>q>=TOTAL?showResult():ask();

function showResult(){
  const n=score>=9?3:score>=6?2:1;
  $('rScore').textContent=score;
  $('rTitle').textContent=n===3?'Amazing!':n===2?'Great job!':'Good try!';
  $('rMsg').textContent=n===3?'You are a Shape Master!':n===2?'You know your shapes well. Almost perfect!':'Practice a little more and you will be a star!';
  $('stars').innerHTML=[1,2,3].map(i=>`<svg class="ic ${i<=n?'':'off'}" style="animation-delay:${i*.25}s"><use href="#i-star"/></svg>`).join('');
  go('result');beep([523,659,784,1046],.16);if(n>1)confetti();
}
$('again').onclick=()=>{go('quiz');newRound()};
addEventListener('keydown',e=>{
  if($('dlg').open||e.ctrlKey||e.metaKey||e.altKey)return;
  if(!$('quiz').hidden&&/^[1-3]$/.test(e.key)){const o=$('opts').children[e.key-1];o&&!o.disabled&&o.click()}
  if(e.key==='Escape'&&$('home').hidden)go('home');
});

function confetti(){
  if(reduce)return;const cols=['#ff6b5b','#ffc233','#2ec4a6','#4d9bff','#b06bff'];
  for(let i=0;i<40;i++){const d=document.createElement('div');d.className='confetti';
    d.style.left=Math.random()*100+'vw';d.style.background=cols[i%5];
    d.style.animationDuration=(1.6+Math.random()*1.6)+'s';d.style.borderRadius=i%3?'2px':'50%';
    document.body.appendChild(d);setTimeout(()=>d.remove(),3400)}
}