function startGame(THREE){

/* ---------- Temel kurulum ---------- */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fd3ff);
scene.fog = new THREE.Fog(0x8fd3ff, 40, 130);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
function resize(){ const w=window.innerWidth, h=window.innerHeight; renderer.setSize(w,h); camera.aspect=w/h; camera.updateProjectionMatrix(); }
window.addEventListener('resize', resize); resize();
window.addEventListener('contextmenu', e=>e.preventDefault());

scene.add(new THREE.HemisphereLight(0xffffff, 0x66aa66, 1.05));
const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(30,50,20); scene.add(sun);

/* ---------- Ses ---------- */
let AC = null;
function beep(f1,f2,dur,type,vol){
  type=type||'sine'; vol=vol||0.12;
  if(!AC) return;
  const t=AC.currentTime, o=AC.createOscillator(), g=AC.createGain();
  o.type=type; o.frequency.setValueAtTime(f1,t); o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+dur);
}
const sfx = {
  jump:()=>beep(300,640,.15,'square',.07),
  jump2:()=>beep(460,980,.18,'square',.07),
  land:()=>beep(140,60,.09,'sine',.12),
  attack:()=>beep(520,200,.22,'sawtooth',.05),
  star:()=>{beep(800,1200,.1,'triangle',.14); setTimeout(()=>beep(1200,1700,.16,'triangle',.14),90);},
  win:()=>{[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,f*1.01,.25,'triangle',.16),i*140));}
};

/* ---------- Dünya ---------- */
const solids = [];
function addSolid(minX,maxX,minY,maxY,minZ,maxZ,ledge){ solids.push({minX,maxX,minY,maxY,minZ,maxZ,ledge:!!ledge}); }

const ground = new THREE.Mesh(new THREE.PlaneGeometry(240,240), new THREE.MeshLambertMaterial({color:0x5fcf6a}));
ground.rotation.x = -Math.PI/2; scene.add(ground);
const patchMat = new THREE.MeshLambertMaterial({color:0x78dc7e});
for(let i=0;i<14;i++){
  const p = new THREE.Mesh(new THREE.CircleGeometry(4+i%4*2,24), patchMat);
  p.rotation.x=-Math.PI/2; p.position.set(Math.sin(i*2.3)*60, 0.02, Math.cos(i*1.7)*60); scene.add(p);
}

const topMat = new THREE.MeshLambertMaterial({color:0x7be07b});
function platform(x,z,w,d,top,color){
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,top,d), new THREE.MeshLambertMaterial({color:color}));
  m.position.set(x,top/2,z); scene.add(m);
  const t = new THREE.Mesh(new THREE.BoxGeometry(w+0.1,0.18,d+0.1), topMat);
  t.position.set(x,top-0.09,z); scene.add(t);
  addSolid(x-w/2,x+w/2,0,top,z-d/2,z+d/2,true);
}
platform(6,-4,4,4,1.0,0xe8a25c);
platform(11,-4,4,4,2.0,0xe08a4a);
platform(16,-4,4,4,3.0,0xd9733d);
platform(21,-4,4,4,4.5,0xc95f35);
platform(30,-4,5,5,4.5,0xf2c14e);
platform(10,5,2.5,2.5,1.2,0x9b8cff);
platform(14.5,5,2.5,2.5,1.2,0x8a7aff);
platform(19,5,2.5,2.5,2.2,0x7a69f5);
platform(23.5,5,2.5,2.5,3.2,0x6a58e6);
platform(28,5,3,3,4.2,0x5a48d6);
/* Aşama 2: tırmanma kuleleri */
platform(-14,-6,5,5,3.5,0x4fc3f7);
platform(-14,-13,5,5,6.5,0xff7eb6);
platform(-22,-13,4,4,9.0,0xb388ff);

let seed = 12345; const rnd = ()=> (seed = (seed*16807) % 2147483647) / 2147483647;
const trunkGeo = new THREE.CylinderGeometry(0.3,0.38,2,8), trunkMat = new THREE.MeshLambertMaterial({color:0x8a5a33});
const coneGeo = new THREE.ConeGeometry(1.5,2.4,8);
const leafMats = [0x2e9e4f,0x37b559,0x4cc76a].map(c=>new THREE.MeshLambertMaterial({color:c}));
let placed=0, guard=0;
while(placed<60 && guard++<2000){
  const x=(rnd()-.5)*180, z=(rnd()-.5)*180;
  if(Math.hypot(x,z)<14) continue;
  if(x>1 && x<48 && Math.abs(z)<14) continue;
  const s=0.9+rnd()*0.7, lm=leafMats[Math.floor(rnd()*3)];
  const tr=new THREE.Mesh(trunkGeo,trunkMat); tr.scale.setScalar(s); tr.position.set(x,s,z); scene.add(tr);
  const c1=new THREE.Mesh(coneGeo,lm); c1.scale.setScalar(s); c1.position.set(x,2*s+0.9*s,z); scene.add(c1);
  const c2=new THREE.Mesh(coneGeo,lm); c2.scale.setScalar(s*0.75); c2.position.set(x,2*s+2.0*s,z); scene.add(c2);
  addSolid(x-0.4*s,x+0.4*s,0,2*s,z-0.4*s,z+0.4*s);
  placed++;
}

const clouds=[]; const cloudMat=new THREE.MeshBasicMaterial({color:0xffffff});
for(let i=0;i<14;i++){
  const g=new THREE.Group();
  for(let k=0;k<4;k++){ const sp=new THREE.Mesh(new THREE.SphereGeometry(2+Math.random()*2,10,8),cloudMat); sp.position.set(k*2.6-4,Math.random(),Math.random()*2); sp.scale.y=.6; g.add(sp); }
  g.position.set((Math.random()-.5)*200,28+Math.random()*14,(Math.random()-.5)*200);
  scene.add(g); clouds.push(g);
}

/* ---------- Yıldızlar ---------- */
function makeStarGeo(){
  const sh=new THREE.Shape(), n=5, R=.5, r=.22;
  for(let i=0;i<n*2;i++){
    const a=Math.PI/2+i*Math.PI/n, rad=(i%2===0)?R:r, x=Math.cos(a)*rad, y=Math.sin(a)*rad;
    if(i===0) sh.moveTo(x,y); else sh.lineTo(x,y);
  }
  sh.closePath();
  const g=new THREE.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:1});
  g.translate(0,0,-.08); return g;
}
const starGeo = makeStarGeo();
const starMat = new THREE.MeshPhongMaterial({color:0xffd23f, emissive:0x8a5a00, shininess:80});
const starPos = [
  [6,2.0,-4],[11,3.0,-4],[16,4.0,-4],[21,5.5,-4],[30,5.5,-4],
  [10,2.1,5],[14.5,2.1,5],[19,3.1,5],[23.5,4.1,5],[28,5.1,5],
  [-6,1,-6],[0,1,10],[-10,1,4],
  [-14,4.5,-6],[-14,7.5,-13],[-22,10,-13]
];
const stars = starPos.map(p=>{ const m=new THREE.Mesh(starGeo,starMat); m.position.set(p[0],p[1],p[2]); m.userData.base=p[1]; scene.add(m); return m; });
let collected = 0;
const hud = document.getElementById('hud');
function updateHud(){ hud.textContent = '⭐ ' + collected + ' / ' + stars.length; }
updateHud();

/* ---------- MİNO modeli ---------- */
function createMino(){
  const g = new THREE.Group();
  const white = new THREE.MeshPhongMaterial({color:0xf4fbff, shininess:60});
  const teal  = new THREE.MeshPhongMaterial({color:0x2ad4d0, shininess:60});
  const blue  = new THREE.MeshPhongMaterial({color:0x1e6fff, shininess:100});
  const navy  = new THREE.MeshPhongMaterial({color:0x10304a, shininess:80});
  const glow  = new THREE.MeshBasicMaterial({color:0x6fffe9});
  const hi    = new THREE.MeshBasicMaterial({color:0xffffff});
  const add=(geo,mat,x,y,z,parent)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); (parent||g).add(m); return m; };

  add(new THREE.CapsuleGeometry(0.42,0.3,6,16), white, 0,0.95,0);
  const belly = add(new THREE.SphereGeometry(0.22,16,12), teal, 0,0.95,0.38); belly.scale.set(1,1,0.3);
  const head = add(new THREE.SphereGeometry(0.55,24,18), white, 0,1.72,0); head.scale.set(1,0.9,0.95);
  const face = add(new THREE.SphereGeometry(0.42,20,16), navy, 0,1.72,0.36); face.scale.set(1.05,0.8,0.5);
  [-1,1].forEach(sd=>{
    const eye = add(new THREE.SphereGeometry(0.15,16,12), blue, sd*0.19,1.76,0.54); eye.scale.set(1,1.15,0.5);
    add(new THREE.SphereGeometry(0.045,8,8), hi, sd*0.19+0.04,1.82,0.62);
    const ear = add(new THREE.CylinderGeometry(0.14,0.14,0.14,16), teal, sd*0.56,1.72,0); ear.rotation.z=Math.PI/2;
  });
  const smile = add(new THREE.TorusGeometry(0.09,0.018,8,16,Math.PI), glow, 0,1.6,0.58); smile.rotation.z=Math.PI;
  add(new THREE.CylinderGeometry(0.03,0.03,0.3,8), white, 0,2.3,0);
  add(new THREE.SphereGeometry(0.09,12,10), glow, 0,2.48,0);

  const mkArm=(sd)=>{ const p=new THREE.Group(); p.position.set(sd*0.52,1.3,0); g.add(p);
    add(new THREE.CapsuleGeometry(0.11,0.28,4,10), white, 0,-0.25,0,p);
    add(new THREE.SphereGeometry(0.14,12,10), teal, 0,-0.52,0,p); return p; };
  const mkLeg=(sd)=>{ const p=new THREE.Group(); p.position.set(sd*0.18,0.45,0); g.add(p);
    add(new THREE.CapsuleGeometry(0.13,0.08,4,10), white, 0,-0.13,0,p);
    const f=add(new THREE.SphereGeometry(0.17,12,10), teal, 0,-0.35,0.06,p); f.scale.set(1,0.6,1.3); return p; };
  return { group:g, armL:mkArm(-1), armR:mkArm(1), legL:mkLeg(-1), legR:mkLeg(1) };
}
const mino = createMino();
mino.group.scale.setScalar(0.8);
mino.group.position.y = -0.9;
const pivot = new THREE.Group(); pivot.position.y = 0.9; pivot.add(mino.group);
const root = new THREE.Group(); root.add(pivot); scene.add(root);

const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.5,20), new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.3,depthWrite:false}));
shadow.rotation.x=-Math.PI/2; scene.add(shadow);

/* ---------- Oyuncu ve fizik ---------- */
const GRAV=26, JUMP1=9.5, JUMP2=8.5, SPEED=7;
const P = { pos:new THREE.Vector3(0,0,0), vel:new THREE.Vector3(), yaw:Math.PI/2, grounded:true, jumps:0, coyote:0, r:0.4, h:1.8, hang:null, hangT:0, climb:null, grabCD:0 };
let grabHintShown=false;
let jumpBuf=0, flipT=0, attackT=0, squash=0, walkPh=0, clock=0, started=false;

function resolveHoriz(){
  const r=P.r;
  for(const b of solids){
    if(P.pos.y+0.05 < b.maxY && P.pos.y+P.h > b.minY &&
       P.pos.x > b.minX-r && P.pos.x < b.maxX+r && P.pos.z > b.minZ-r && P.pos.z < b.maxZ+r){
      const a1=P.pos.x-(b.minX-r), a2=(b.maxX+r)-P.pos.x, a3=P.pos.z-(b.minZ-r), a4=(b.maxZ+r)-P.pos.z;
      const m=Math.min(a1,a2,a3,a4);
      if(m===a1) P.pos.x-=a1; else if(m===a2) P.pos.x+=a2; else if(m===a3) P.pos.z-=a3; else P.pos.z+=a4;
    }
  }
}
function groundHeightAt(x,z,y){
  let gh=0;
  for(const b of solids){
    if(x>b.minX && x<b.maxX && z>b.minZ && z<b.maxZ && b.maxY<=y+0.3) gh=Math.max(gh,b.maxY);
  }
  return gh;
}
function tryJump(){
  if(P.grounded || P.coyote>0){ P.vel.y=JUMP1; P.jumps=1; P.coyote=0; P.grounded=false; sfx.jump(); return true; }
  if(P.jumps<2){ P.vel.y=JUMP2; P.jumps=2; flipT=1; sfx.jump2(); return true; }
  return false;
}

/* ---------- Kenara tutunma ve tırmanma ---------- */
function tryGrab(wx,wz,mag){
  if(P.grounded || P.grabCD>0 || P.vel.y>1.5) return;
  const hy=P.pos.y+1.6;
  for(const b of solids){
    if(!b.ledge) continue;
    const top=b.maxY;
    if(hy<top-0.55 || hy>top+0.12) continue;
    const cx=Math.max(b.minX,Math.min(P.pos.x,b.maxX)), cz=Math.max(b.minZ,Math.min(P.pos.z,b.maxZ));
    const dx=P.pos.x-cx, dz=P.pos.z-cz, d=Math.hypot(dx,dz);
    if(d<0.0001 || d>P.r+0.35) continue;
    let nx=0, nz=0;
    if(Math.abs(dx)>Math.abs(dz)) nx=Math.sign(dx); else nz=Math.sign(dz);
    const toward=-(wx*nx+wz*nz)*mag;
    if(toward<-0.2) continue;
    const h={ n:{x:nx,z:nz}, top:top };
    if(nx!==0){ h.wall = nx>0 ? b.maxX : b.minX; h.lo=b.minZ+0.35; h.hi=b.maxZ-0.35; h.s=Math.max(h.lo,Math.min(P.pos.z,h.hi)); }
    else      { h.wall = nz>0 ? b.maxZ : b.minZ; h.lo=b.minX+0.35; h.hi=b.maxX-0.35; h.s=Math.max(h.lo,Math.min(P.pos.x,h.hi)); }
    P.hang=h; P.hangT=0; P.vel.set(0,0,0); P.grounded=false; P.jumps=0; jumpBuf=0;
    P.yaw=Math.atan2(-nx,-nz);
    placeHang();
    sfx.land();
    if(!grabHintShown){ grabHintShown=true; toast("Tutundun! ZIPLA: yukarı çık • Joystick'i geri çek: bırak",4000); }
    return;
  }
}
function placeHang(){
  const h=P.hang, off=P.r+0.12;
  if(h.n.x!==0){ P.pos.x=h.wall+h.n.x*off; P.pos.z=h.s; }
  else          { P.pos.z=h.wall+h.n.z*off; P.pos.x=h.s; }
  P.pos.y=h.top-1.6;
}
function doHang(dt,wx,wz,mag){
  const h=P.hang;
  P.hangT+=dt; P.vel.set(0,0,0);
  const toward=-(wx*h.n.x+wz*h.n.z)*mag;
  const along=((h.n.x!==0)?wz:wx)*mag;
  if(jumpBuf>0 || (toward>0.7 && P.hangT>0.3)){
    jumpBuf=0;
    const off=P.r+0.12+0.55;
    P.climb={ t:0, dur:0.55, sx:P.pos.x, sy:P.pos.y, sz:P.pos.z, ty:h.top, ex:P.pos.x-h.n.x*off, ez:P.pos.z-h.n.z*off };
    P.hang=null; sfx.jump();
    return;
  }
  if(toward<-0.7 && P.hangT>0.25){
    P.vel.x=h.n.x*2.5; P.vel.z=h.n.z*2.5; P.vel.y=0;
    P.hang=null; P.grabCD=0.5;
    return;
  }
  h.s=Math.max(h.lo,Math.min(h.hi,h.s+along*2.6*dt));
  placeHang();
}
function doClimb(dt){
  const c=P.climb; c.t+=dt/c.dur;
  const u=Math.min(1,c.t);
  if(u<0.6){ const k=u/0.6; P.pos.set(c.sx, c.sy+(c.ty-c.sy)*k, c.sz); }
  else { const k=(u-0.6)/0.4; P.pos.set(c.sx+(c.ex-c.sx)*k, c.ty, c.sz+(c.ez-c.sz)*k); }
  P.vel.set(0,0,0); jumpBuf=0;
  if(u>=1){ P.climb=null; P.grounded=true; P.jumps=0; P.coyote=0.12; P.grabCD=0.3; sfx.land(); }
}

/* ---------- Kontroller ---------- */
const stick=document.getElementById('stick'), knob=document.getElementById('knob');
let stickId=null, jx=0, jy=0;
function moveStick(e){
  const r=stick.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2, max=r.width/2;
  let dx=e.clientX-cx, dy=e.clientY-cy; const len=Math.hypot(dx,dy);
  if(len>max){ dx*=max/len; dy*=max/len; }
  knob.style.transform='translate(calc(-50% + '+dx+'px), calc(-50% + '+dy+'px))';
  jx=dx/max; jy=dy/max; if(Math.hypot(jx,jy)<0.12){ jx=0; jy=0; }
}
stick.addEventListener('pointerdown',e=>{ stickId=e.pointerId; stick.setPointerCapture(e.pointerId); moveStick(e); });
stick.addEventListener('pointermove',e=>{ if(e.pointerId===stickId) moveStick(e); });
const endStick=e=>{ if(e.pointerId===stickId){ stickId=null; jx=0; jy=0; knob.style.transform='translate(-50%,-50%)'; } };
stick.addEventListener('pointerup',endStick); stick.addEventListener('pointercancel',endStick);

document.getElementById('btnJump').addEventListener('pointerdown',e=>{ e.preventDefault(); jumpBuf=0.12; });
document.getElementById('btnJump').addEventListener('pointerup',()=>{ if(P.vel.y>4) P.vel.y*=0.6; });
document.getElementById('btnAtk').addEventListener('pointerdown',e=>{ e.preventDefault(); if(attackT<=0){ attackT=1; sfx.attack(); } });

const cam={yaw:-Math.PI/2, pitch:0.45, dist:7.5, target:new THREE.Vector3()};
let camId=null, lx=0, ly=0;
canvas.addEventListener('pointerdown',e=>{ if(camId===null){ camId=e.pointerId; canvas.setPointerCapture(e.pointerId); lx=e.clientX; ly=e.clientY; } });
canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==camId) return;
  cam.yaw -= (e.clientX-lx)*0.006;
  cam.pitch = Math.max(0.1, Math.min(1.25, cam.pitch + (e.clientY-ly)*0.005));
  lx=e.clientX; ly=e.clientY;
});
const endCam=e=>{ if(e.pointerId===camId) camId=null; };
canvas.addEventListener('pointerup',endCam); canvas.addEventListener('pointercancel',endCam);

const keys={};
window.addEventListener('keydown',e=>{ keys[e.code]=true; if(e.code==='Space'){ jumpBuf=0.12; e.preventDefault(); } if(e.code==='KeyF'&&attackT<=0){ attackT=1; sfx.attack(); } });
window.addEventListener('keyup',e=>{ keys[e.code]=false; });

/* ---------- Mesaj ---------- */
const msg=document.getElementById('msg'); let msgTimer=null;
function toast(t,ms){ ms=ms||2500; msg.textContent=t; msg.style.opacity=1; clearTimeout(msgTimer); msgTimer=setTimeout(()=>{ msg.style.opacity=0; },ms); }

/* ---------- Başlat düğmesi ---------- */
document.getElementById('startBtn').addEventListener('click',async()=>{
  try{ AC=new (window.AudioContext||window.webkitAudioContext)(); AC.resume(); }catch(e){}
  document.getElementById('start').style.display='none';
  started=true;
  toast("Joystick ile yürü. ZIPLA: zıpla (iki kez = çift zıpla). Yüksek kulelere zıplayıp kenara tutun! ⭐",5500);
  try{ await document.documentElement.requestFullscreen(); }catch(e){}
  try{ await screen.orientation.lock('landscape'); }catch(e){}
});

/* ---------- Güncelleme ---------- */
function update(dt){
  clock+=dt;
  let ix=jx, iy=jy;
  if(started && stickId===null){
    const kx=((keys.KeyD||keys.ArrowRight)?1:0)-((keys.KeyA||keys.ArrowLeft)?1:0);
    const ky=((keys.KeyS||keys.ArrowDown)?1:0)-((keys.KeyW||keys.ArrowUp)?1:0);
    if(kx||ky){ const l=Math.hypot(kx,ky); ix=kx/l; iy=ky/l; }
  }
  if(!started){ ix=0; iy=0; cam.yaw+=dt*0.25; }
  const mag=Math.min(1,Math.hypot(ix,iy));
  const sn=Math.sin(cam.yaw), cs=Math.cos(cam.yaw);
  const fwd=-iy;
  let wx=cs*ix + (-sn)*fwd, wz=(-sn)*ix + (-cs)*fwd;
  const wl=Math.hypot(wx,wz)||1; wx/=wl; wz/=wl;
  let special=false;
  if(P.climb){ special=true; doClimb(dt); }
  else if(P.hang){ special=true; doHang(dt,wx,wz,mag); }
  if(!special){
  if(P.grabCD>0) P.grabCD-=dt;
  const tx=wx*SPEED*mag, tz=wz*SPEED*mag;
  const kk=1-Math.exp(-(P.grounded?14:7)*dt);
  P.vel.x+=(tx-P.vel.x)*kk; P.vel.z+=(tz-P.vel.z)*kk;
  if(mag>0.1){
    const target=Math.atan2(wx,wz); let d=target-P.yaw;
    while(d>Math.PI) d-=Math.PI*2;
    while(d<-Math.PI) d+=Math.PI*2;
    P.yaw+=d*Math.min(1,dt*14);
  }

  if(P.coyote>0) P.coyote-=dt;
  if(!P.grounded && P.coyote<=0 && P.jumps===0) P.jumps=1;
  if(jumpBuf>0){ jumpBuf-=dt; if(tryJump()) jumpBuf=0; }

  P.vel.y=Math.max(-30,P.vel.y-GRAV*dt);

  P.pos.x+=P.vel.x*dt; resolveHoriz();
  P.pos.z+=P.vel.z*dt; resolveHoriz();
  P.pos.x=Math.max(-100,Math.min(100,P.pos.x)); P.pos.z=Math.max(-100,Math.min(100,P.pos.z));
  const prevY=P.pos.y, impact=P.vel.y, wasGrounded=P.grounded;
  P.pos.y+=P.vel.y*dt; P.grounded=false;
  let landY=-Infinity;
  if(P.pos.y<=0) landY=0;
  for(const b of solids){
    if(P.pos.x>b.minX-P.r*0.85 && P.pos.x<b.maxX+P.r*0.85 && P.pos.z>b.minZ-P.r*0.85 && P.pos.z<b.maxZ+P.r*0.85){
      if(P.vel.y<=0 && prevY>=b.maxY-0.08 && P.pos.y<=b.maxY) landY=Math.max(landY,b.maxY);
      else if(P.vel.y>0 && prevY+P.h<=b.minY+0.08 && P.pos.y+P.h>=b.minY){ P.pos.y=b.minY-P.h; P.vel.y=0; }
    }
  }
  if(landY>-Infinity && P.vel.y<=0){
    P.pos.y=landY; P.vel.y=0; P.grounded=true; P.jumps=0; P.coyote=0.12;
    if(!wasGrounded && impact<-7){ squash=0.5; sfx.land(); }
  }
  tryGrab(wx,wz,mag);
  }
  if(P.pos.y<-15){ P.pos.set(0,0,0); P.vel.set(0,0,0); toast('Hop! Yeniden başladın.'); }

  for(const st of stars){
    if(!st.visible) continue;
    st.rotation.y+=dt*2.5; st.position.y=st.userData.base+Math.sin(clock*3+st.position.x)*0.12;
    const dx=st.position.x-P.pos.x, dy=st.position.y-(P.pos.y+0.9), dz=st.position.z-P.pos.z;
    if(dx*dx+dy*dy+dz*dz<1.1){
      st.visible=false; collected++; updateHud();
      if(collected===stars.length){ sfx.win(); toast('Tebrikler Mino! Bütün yıldızları topladın! 🎉',5000); } else sfx.star();
    }
  }

  root.position.copy(P.pos); root.rotation.y=P.yaw;
  const spd=Math.hypot(P.vel.x,P.vel.z), amp=Math.min(1,spd/4);
  if(P.grounded && !P.climb) walkPh+=dt*(spd*1.9+2);
  const sw=Math.sin(walkPh)*amp*0.95;
  if(P.hang||P.climb){
    const sw2=P.climb?Math.sin(clock*16)*0.6:Math.sin(clock*2.2)*0.12;
    mino.armL.rotation.x=3.4; mino.armR.rotation.x=3.4;
    mino.legL.rotation.x=sw2; mino.legR.rotation.x=-sw2;
  }
  else if(P.grounded){ mino.legL.rotation.x=sw; mino.legR.rotation.x=-sw; mino.armL.rotation.x=-sw*0.8; mino.armR.rotation.x=sw*0.8; }
  else { mino.legL.rotation.x=0.45; mino.legR.rotation.x=-0.2; mino.armL.rotation.x=0; mino.armR.rotation.x=0; }
  const armZ=(P.hang||P.climb||P.grounded)?0.12:2.3, ak=Math.min(1,dt*14);
  mino.armL.rotation.z+=(-armZ-mino.armL.rotation.z)*ak;
  mino.armR.rotation.z+=(armZ-mino.armR.rotation.z)*ak;
  squash=Math.max(0,squash-dt*3);
  pivot.scale.set(1+squash*0.15,1-squash*0.3,1+squash*0.15);
  pivot.position.y=0.9+(P.grounded?Math.abs(Math.sin(walkPh))*0.05*amp+Math.sin(clock*2)*0.01:0)-squash*0.15;
  if(flipT>0){ flipT-=dt/0.45; pivot.rotation.x=flipT>0?-(1-flipT)*Math.PI*2:0; } else pivot.rotation.x=0;
  if(attackT>0){ attackT-=dt/0.45; pivot.rotation.y=attackT>0?(1-attackT)*Math.PI*2:0; } else pivot.rotation.y=0;

  const gh=groundHeightAt(P.pos.x,P.pos.z,P.pos.y);
  shadow.position.set(P.pos.x,gh+0.03,P.pos.z);
  shadow.scale.setScalar(Math.max(0.4,1-Math.min(0.6,(P.pos.y-gh)*0.12)));

  for(const cl of clouds){ cl.position.x+=dt*0.6; if(cl.position.x>110) cl.position.x=-110; }

  const tgt=new THREE.Vector3(P.pos.x,P.pos.y+1.3,P.pos.z);
  cam.target.lerp(tgt,1-Math.exp(-12*dt));
  const cp=Math.cos(cam.pitch);
  camera.position.set(cam.target.x+Math.sin(cam.yaw)*cp*cam.dist, Math.max(0.4,cam.target.y+Math.sin(cam.pitch)*cam.dist), cam.target.z+Math.cos(cam.yaw)*cp*cam.dist);
  camera.lookAt(cam.target);
}

window.__mino={P:P,solids:solids,jump:function(){jumpBuf=0.12;},input:function(x,y){jx=x;jy=y;}};
cam.target.set(0,1.3,0);
let last=performance.now();
function loop(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now;
  update(dt);
  renderer.render
