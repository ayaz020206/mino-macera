/* ---- game2.js: ikinci bölüm (game.js ile birlikte çalışır) ---- */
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
  renderer.render(scene,camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

const sb=document.getElementById('startBtn');
sb.disabled=false; sb.textContent='BAŞLA';
setStatus('Hazır!');

/* ---- game2.js sonu ---- */
