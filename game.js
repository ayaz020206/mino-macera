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
const GRAV=26, JUMP1=12.5, JUMP2=11, SPEED=7;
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

/* ---- game.js sonu ---- */
