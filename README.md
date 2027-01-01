# Mumbai-1
# Mumbai: The Open World (Bandra, playable first build)

Your brief describes a studio-scale game, so this is not GTA V quality. It is a **single-file, playable Bandra prototype** that covers the core loop, with simple procedural art. I haven't been able to run it here, so treat the first launch as its first test and send me any console errors.

## Run it

Save the code as `index.html`, then in the same folder run:

```bash
python -m http.server 8000
```

Open `http://localhost:8000` in Chrome or Edge. It needs internet access to load Three.js.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<title>Mumbai: The Open World</title>
<style>
*{box-sizing:border-box;user-select:none;-webkit-user-select:none}
body{margin:0;overflow:hidden;background:#000;color:#fff;font:14px system-ui;touch-action:none}
canvas{display:block}
.p{position:fixed;background:#000a;border-radius:10px;padding:10px}
#stats{left:10px;top:10px;width:210px}
.bar{height:7px;background:#333;margin:3px 0 7px;border-radius:4px}.bar i{display:block;height:100%;border-radius:4px}
#money{font-size:22px;color:#8f8;font-weight:800}
#mission{right:10px;top:10px;max-width:290px}
#map{position:fixed;left:10px;bottom:10px;width:180px;height:180px;border-radius:50%;border:3px solid #000a}
#speed{right:12px;bottom:12px;font-size:30px;font-weight:800;display:none}
#prompt{left:50%;bottom:90px;transform:translateX(-50%);display:none;white-space:nowrap}
#toast{left:50%;top:18%;transform:translateX(-50%);display:none;text-align:center;font-size:18px}
#menu,#start{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:#000b;z-index:10}
#start{display:flex;background:linear-gradient(#f70a,#315c,#000)}
.card{background:#14161cf5;padding:22px;border-radius:14px;width:min(440px,94vw);max-height:90vh;overflow:auto;text-align:center}
button{background:#fb3;color:#111;border:0;border-radius:7px;padding:9px 14px;margin:4px;font-weight:700;cursor:pointer}
.say{position:fixed;background:#fff;color:#111;border-radius:10px;padding:4px 9px;font-weight:600;transform:translate(-50%,-100%);pointer-events:none;white-space:nowrap}
#touch{display:none}
#joy{position:fixed;left:30px;bottom:30px;width:130px;height:130px;border-radius:50%;background:#fff2;border:2px solid #fff6}
#knob{position:absolute;left:40px;top:40px;width:50px;height:50px;border-radius:50%;background:#fff9}
#btns{position:fixed;right:10px;bottom:70px;width:230px;text-align:right}
#btns button{width:68px;height:52px;opacity:.85}
body.mob #map{top:120px;bottom:auto;width:110px;height:110px}
body.mob #touch{display:block}
</style>
<script type="importmap">{"imports":{"three":"https://unpkg.com/three@0.160.0/build/three.module.js","three/addons/":"https://unpkg.com/three@0.160.0/examples/jsm/"}}</script>
</head>
<body>
<div id="stats" class="p"><div id="money"></div>Health<div class="bar"><i id="hp" style="background:#e44"></i></div>Stamina<div class="bar"><i id="st" style="background:#4ae"></i></div>Hunger (food level)<div class="bar"><i id="hu" style="background:#fa3"></i></div><div id="clock"></div></div>
<div id="mission" class="p"></div>
<canvas id="map" width="360" height="360"></canvas>
<div id="speed" class="p"></div><div id="prompt" class="p"></div><div id="toast" class="p"></div>
<div id="menu"><div class="card" id="card"></div></div>
<div id="start"><div class="card"><h1>MUMBAI<br><small>THE OPEN WORLD</small></h1>
<p>WASD move/drive · Mouse camera · Shift sprint · Space jump/brake · C crouch<br>E interact · F enter/exit vehicle · H horn · Q/R indicators<br>V camera · P photo · Tab map · Esc pause</p>
<button id="go">PLAY</button></div></div>
<div id="touch"><div id="joy"><div id="knob"></div></div><div id="btns">
<button data-k="KeyE">USE</button><button data-k="KeyF">CAR</button><button data-k="Escape">MENU</button>
<button data-k="Tab">MAP</button><button data-k="KeyH">HORN</button><button data-k="Space">JUMP / BRAKE</button>
<button data-k="ShiftLeft">SPRINT</button><button data-k="KeyS">REV</button><button data-k="KeyW">GAS</button></div></div>

<script type="module">
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Sky} from 'three/addons/objects/Sky.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';

const $=id=>document.getElementById(id), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=THREE.MathUtils.clamp, lerp=THREE.MathUtils.lerp;
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const pick=a=>a[Math.random()*a.length|0], spick=a=>a[rnd()*a.length|0];
const mobile=matchMedia('(pointer:coarse)').matches; if(mobile)document.body.classList.add('mob');

/* ---------- renderer ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
document.body.prepend(renderer.domElement);
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.3,1600);
scene.fog=new THREE.FogExp2(0xbbccdd,.004);

/* ---------- procedural textures & PBR materials ---------- */
function canvasTex(size,draw,srgb=true){
  const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;
  if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;
}
function speckle(g,s,n,a){for(let i=0;i<n;i++){const v=rnd()*255|0;g.fillStyle=`rgba(${v},${v},${v},${a})`;const r=1+rnd()*3;g.fillRect(rnd()*s,rnd()*s,r,r)}}
const noiseTex=canvasTex(256,(g,s)=>{g.fillStyle='#888';g.fillRect(0,0,s,s);speckle(g,s,6000,.35)},false);
const matCache={};
function M(color,rough=.8,metal=0,extra={}){
  const key=[color,rough,metal,JSON.stringify(extra)].join();
  return matCache[key]||(matCache[key]=new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,envMapIntensity:.4,...extra}));
}
const paint=c=>new THREE.MeshPhysicalMaterial({color:c,roughness:.35,metalness:.5,clearcoat:1,clearcoatRoughness:.1,envMapIntensity:.6});
const ground=(base,n,rep)=>{const t=canvasTex(256,(g,s)=>{g.fillStyle=base;g.fillRect(0,0,s,s);speckle(g,s,n,.12)});t.repeat.set(rep,rep);return t};
const roadMat=new THREE.MeshStandardMaterial({map:ground('#3b3c3e',5000,1),bumpMap:noiseTex,bumpScale:.6,roughness:.92,envMapIntensity:.4});
const walkMat=M(0xffffff,.9,0,{map:ground('#9a8f85',3000,1),bumpMap:noiseTex});
const litMats=[];
const facades=['#d9b99b','#c9d6c3','#e2c16f','#b9c7d9','#d8a0a0','#e8e0d0','#8fb5b0','#b89a86'].map(col=>{
  const lit=[...Array(16)].map(()=>rnd()<.45);
  const draw=emis=>(g,s)=>{
    g.fillStyle=emis?'#000':col;g.fillRect(0,0,s,s);
    if(!emis){speckle(g,s,2500,.1);for(let i=0;i<14;i++){g.fillStyle='rgba(60,45,30,.12)';g.fillRect(rnd()*s,rnd()*s,3+rnd()*6,30+rnd()*70)}}
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=i*128+28,y=j*128+24;
      g.fillStyle=emis?(lit[j*4+i]?'#ffc978':'#000'):'#27343f';g.fillRect(x,y,72,68);
      g.strokeStyle=emis?'#000':'#ddd';g.lineWidth=3;g.strokeRect(x,y,72,68);
      for(let k=1;k<4;k++){g.beginPath();g.moveTo(x+k*18,y);g.lineTo(x+k*18,y+68);g.stroke()}
      if(!emis){g.fillStyle='#0004';g.fillRect(i*128,j*128+110,128,8);g.fillStyle='#fff5';g.fillRect(i*128,j*128+106,128,4)}}
  };
  const m=new THREE.MeshStandardMaterial({map:canvasTex(512,draw(false)),emissiveMap:canvasTex(512,draw(true)),emissive:0xffffff,emissiveIntensity:0,bumpMap:noiseTex,roughness:.85,envMapIntensity:.4});
  litMats.push(m);return m;
});

/* ---------- static geometry batching (one mesh per material per 100m cell) ---------- */
const batches=new Map(), colliders=new Map();
function addGeo(geo,mat,x,z){const k=mat.uuid+'|'+Math.floor(x/100)+'|'+Math.floor(z/100);if(!batches.has(k))batches.set(k,{mat,list:[]});batches.get(k).list.push(geo)}
function box(w,h,d,mat,x,y,z,ry=0){const g=new THREE.BoxGeometry(w,h,d);g.rotateY(ry);g.translate(x,y,z);addGeo(g,mat,x,z)}
function cyl(r1,r2,h,mat,x,y,z,seg=10){const g=new THREE.CylinderGeometry(r1,r2,h,seg);g.translate(x,y,z);addGeo(g,mat,x,z)}
function solid(x,z,w,d,h){const c={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h};
  for(let i=Math.floor(c.x0/20);i<=Math.floor(c.x1/20);i++)for(let j=Math.floor(c.z0/20);j<=Math.floor(c.z1/20);j++){const k=i+','+j;if(!colliders.has(k))colliders.set(k,[]);colliders.get(k).push(c)}}
const near=(x,z)=>colliders.get(Math.floor(x/20)+','+Math.floor(z/20))||[];
function collide(p,r,y=0){let hit=false;
  for(const c of near(p.x,p.z)){if(y>=c.h-.25)continue;
    const nx=clamp(p.x,c.x0,c.x1),nz=clamp(p.z,c.z0,c.z1),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);
    if(d<r){hit=true;if(d>1e-4){p.x=nx+dx/d*r;p.z=nz+dz/d*r}else{const o=[[p.x-c.x0,'x',c.x0-r],[c.x1-p.x,'x',c.x1+r],[p.z-c.z0,'z',c.z0-r],[c.z1-p.z,'z',c.z1+r]].sort((a,b)=>a[0]-b[0])[0];p[o[1]]=o[2]}}}
  return hit}
function sign(text,w,h,x,y,z,ry=0,bg='#a11'){
  const c=document.createElement('canvas');c.width=512;c.height=Math.max(64,512*h/w|0);const g=c.getContext('2d');
  g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
  const lines=text.split('\n'),lh=c.height/(lines.length+.3);
  lines.forEach((l,i)=>{g.font=`bold ${lh*.75|0}px system-ui`;g.fillText(l,256,lh*(i+.65),490)});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.15}));
  m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);return m;
}

/* ---------- world layout ---------- */
const R=[-120,-40,40,120];
const XN=['Carter Road','Turner Road','S.V. Road','Station Road'], ZN=['Bandstand Road','Hill Road','Linking Road','Kalanagar Road'];
const breakers=[[-80,-40,'x'],[0,40,'x'],[-40,0,'z'],[40,80,'z'],[80,120,'x']];
function groundH(x,z){let h=0;for(const[bx,bz,a]of breakers){const along=a==='x'?x-bx:z-bz,across=a==='x'?z-bz:x-bx;if(Math.abs(along)<.8&&Math.abs(across)<6)h=Math.max(h,.12*Math.cos(along/.8*Math.PI/2))}return h}
function plane(w,d,mat,x,y,z,rep=8){const g=new THREE.PlaneGeometry(w,d);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*w/rep,u.getY(i)*d/rep);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m}
plane(350,400,walkMat,5,-.04,0,3);
for(const r of R){plane(12,340,roadMat,r,0,0);plane(340,12,roadMat,0,.004,r);
  for(let p=-165;p<170;p+=6)if(!R.some(q=>Math.abs(p-q)<9)){box(.15,.01,2.5,M(0xeeeeee,.6),r,.012,p);box(2.5,.01,.15,M(0xeeeeee,.6),p,.016,r)}}
for(const[x,z,a]of breakers)for(let i=-2;i<3;i++){const ax=a==='x';box(ax?1.4:2,.1,ax?2:1.4,M(i%2?0xffcc00:0x222222),x+(ax?0:i*2.3),.03,z+(ax?i*2.3:0))}

function building(x,z,w,d,h,mat){
  const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv;
  for(let i=0;i<24;i++){const f=i/4|0;if(f===2||f===3)u.setXY(i,.01,.01);else u.setXY(i,u.getX(i)*(f<2?d:w)/16,u.getY(i)*h/12.8)}
  g.translate(x,h/2,z);addGeo(g,mat,x,z);solid(x,z,w,d,h);
  box(w+.3,.3,d+.3,M(0x77716a,.95),x,h+.1,z);
  cyl(.8,.8,1.4,M(0x15151a,.5),x+w*.2,h+1,z-d*.2);
  for(let y=3.2;y<h-2;y+=3.2)for(const s of[-1,1]){
    if(rnd()<.5){const bx=x+(rnd()-.5)*(w-3);box(2.4,.15,.9,M(0x8a8078),bx,y,z+s*(d/2+.45));box(2.4,.7,.06,M(0x333333,.5,.7),bx,y+.45,z+s*(d/2+.9));
      if(rnd()<.5)box(.5,.7,.05,M(spick([0xcc3355,0x2266aa,0xeeaa22]),1),bx+.6,y+.65,z+s*(d/2+.95))}
    if(rnd()<.4)box(.5,.5,.8,M(0xcccccc,.4,.3),x+s*(w/2+.25),y+1,z+(rnd()-.5)*(d-2))}
  box(.06,h,.06,M(0x111111),x+w/2+.05,h/2,z+d/2-.5);
}
const SHOPS=['IRANI CAFE','JAI MATA DI STORES','BOMBAY FASHION','SHARMA MEDICAL','KICKS ADDA','STAR MOBILE','NEW LUCKY GARAGE','SEA VIEW SALON','ROYAL TAILORS','CITY OFFICE'];
const xs=[[-165,-128],[-112,-48],[-32,32],[48,112],[128,150]], zs=[[-165,-128],[-112,-48],[-32,32],[48,112],[128,165]];
const pedLoops=[];
xs.forEach(([ax,bx],i)=>zs.forEach(([az,bz],j)=>{
  pedLoops.push([[ax+.2,az+.2],[bx-.2,az+.2],[bx-.2,bz-.2],[ax+.2,bz-.2]]);
  if(i===1&&j===3){ /* Joggers Park */
    plane(60,60,M(0x4a7a35,1,0,{bumpMap:noiseTex}),-80,.01,80,4);sign('JOGGERS PARK',7,1.4,-80,3,48.5,Math.PI,'#163');return}
  const slum=(i===3&&j===4)||(i===4&&j===0), chawl=(i===3&&j===0)||(i===0&&j===4);
  const step=slum?7:16, inset=slum?4:8;
  for(let x=ax+inset;x<=bx-inset+.1;x+=step)for(let z=az+inset;z<=bz-inset+.1;z+=step){
    const edge=x-ax<14||bx-x<14||z-az<14||bz-z<14; if(!edge&&!slum)continue;
    if(i===2&&j===2&&x<-10&&z<-10)continue; /* safe house plot */
    if(i===4&&j===2)continue; /* station plot */
    if(slum){const h=2.6+rnd()*1.5,m=M(spick([0x8a5a44,0x4a7a8a,0x9a8a6a,0x6a4a7a]));box(5.5,h,5.5,m,x,h/2,z);box(6,.12,6,M(spick([0x2266aa,0x777777,0x884422]),.4,.8),x,h+.1,z);box(1,2,.08,M(0x332211),x,1,z+2.8);solid(x,z,5.5,5.5,h);continue}
    const w=10+rnd()*3,d=10+rnd()*3,h=(chawl?9.6:6.4+(rnd()*6|0)*3.2);
    building(x,z,w,d,h,spick(facades));
    if(chawl)for(let y=3.2;y<h;y+=3.2){box(w+2,.15,d+2,M(0x7a6a5a),x,y,z);box(w+2,.08,.08,M(0x224433),x,y+1,z+d/2+1)}
    const front=z-az<14?-1:bz-z<14?1:0;
    if(front&&rnd()<.75){const fz=z+front*(d/2+.06),ry=front>0?0:Math.PI;
      box(w*.75,2.6,.08,M(0x667077,.4,.8),x,1.3,fz);box(w*.85,.12,1.5,M(spick([0xbb2222,0x2255aa,0x227744,0xdd8800])),x,2.9,fz+front*.7);
      sign(spick(SHOPS),w*.75,.9,x,3.55,fz+front*.05,ry,spick(['#a11','#147','#163','#713','#b60']))}
  }
}));
/* station, railway, train */
box(16,7,34,M(0xb56a4a),140,3.5,0);solid(140,0,16,34,7);box(18,.5,36,M(0x883322),140,7.3,0);
sign('BANDRA STATION\nवांद्रे',14,3,131.9,5,0,-Math.PI/2,'#147');
plane(12,400,M(0x5a4a3a,1),166,.01,0,3);
for(let z=-198;z<200;z+=2)box(5,.08,.6,M(0x3a2a1a),166,.06,z);
for(const x of[164.5,167.5])box(.12,.15,400,M(0x999999,.25,1),x,.15,0);
const train=new THREE.Group();scene.add(train);
for(let i=0;i<6;i++){const car=new THREE.Group();car.position.z=i*17;
  const add=(w,h,d,m,y,x=0,z=0)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.castShadow=true;car.add(q)};
  add(3.4,2.8,16,M(0xd8d0c0,.4,.4),2.2);add(3.45,.6,16,M(0x7a1830),1.6);for(let k=-6;k<=6;k+=2.4)add(3.46,.9,1.4,M(0x18222c,.1,.5),2.7,0,k);train.add(car)}
train.position.x=166;
/* flyover (scenic) */
for(let z=-170;z<=170;z+=20){if(R.some(q=>Math.abs(z-q)<8))continue;cyl(.9,1.1,8,M(0x8a8a88),156,4,z);solid(156,z,2,2,8)}
box(9,.8,360,M(0x77777a),156,8.4,0);for(const s of[-4.4,4.4])box(.3,1,360,M(0xcccccc),156+s,9.2,0);
/* sea, beach, promenade */
plane(30,400,M(0xc9ac78,1,0,{bumpMap:noiseTex}),-185,-.05,0,3);
const seaU={t:{value:0}};
const seaMat=new THREE.MeshStandardMaterial({color:0x2d5a68,roughness:.12,metalness:.6});
seaMat.onBeforeCompile=s=>{s.uniforms.t=seaU.t;s.vertexShader='uniform float t;\n'+s.vertexShader
 .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(vec3(-.12*cos(position.x*.3+t)-.08*cos((position.x+position.z)*.9+t*2.),1.,-.12*cos(position.z*.4+t*1.3)));')
 .replace('#include <begin_vertex>','vec3 transformed=position;transformed.y+=.35*sin(position.x*.3+t)+.25*sin(position.z*.4+t*1.3);')};
{const g=new THREE.PlaneGeometry(500,900,120,200);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,seaMat);m.position.set(-450,-.7,0);scene.add(m)}
for(let z=-160;z<170;z+=4){box(.15,1,.15,M(0x222222,.4,.8),-169,.5,z);box(.1,.1,4,M(0x222222,.4,.8),-169,1,z)}
sign('BANDSTAND • BANDRA BEACH',10,1.5,-168.8,3,-100,Math.PI/2,'#146');
for(let z=-150;z<160;z+=18){box(.8,.45,2.4,M(0x8a5a33),-172,.25,z);solid(-172,z,.8,2.4,.45)}
/* trees & palms */
function tree(x,z,palm){const h=palm?6:3;cyl(.15,.25,h,M(0x6a4a30,1),x,h/2,z,6);solid(x,z,.4,.4,h);
  if(palm)for(let a=0;a<6.2;a+=1.05){const g=new THREE.BoxGeometry(.5,.06,3);g.translate(0,0,1.5);g.rotateX(.3);g.rotateY(a);g.translate(x,h,z);addGeo(g,M(0x2f7a35,.9),x,z)}
  else for(let k=0;k<3;k++){const g=new THREE.IcosahedronGeometry(1.4+rnd()*.5,1).toNonIndexed();g.translate(x+rnd()-.5,h+k*.5,z+rnd()-.5);addGeo(g,M(0x356b2c,1,0,{flatShading:true}),x,z)}}
for(let z=-160;z<170;z+=13){tree(-150-rnd()*0-22,z+6,true)}
for(let i=0;i<40;i++)tree(-110+rnd()*60,52+rnd()*56,rnd()<.2);
/* street lamps, signals, wires */
const lamps=[], lampMat=new THREE.MeshStandardMaterial({color:0x222222,emissive:0xffb45a});
for(const r of R)for(let p=-150;p<=150;p+=30){if(R.some(q=>Math.abs(p-q)<10))continue;
  for(const[x,z]of[[r+6.8,p],[p,r-6.8]]){cyl(.08,.12,5.5,M(0x444444,.5,.8),x,2.75,z,6);box(.5,.2,.5,lampMat,x,5.5,z);lamps.push(V(x,5.3,z));solid(x,z,.3,.3,5)}
  box(.03,.03,30,M(0x080808),r+6.8,5,p);}
const sig=[0,1].map(()=>[0xff2211,0xffbb00,0x22ff55].map(c=>new THREE.MeshStandardMaterial({color:0x111111,emissive:c,emissiveIntensity:0})));
for(const x of R)for(const z of R)for(const[dx,dz,axis]of[[7,7,0],[-7,-7,0],[-7,7,1],[7,-7,1]]){
  cyl(.1,.1,3.6,M(0x333333),x+dx,1.8,z+dz,6);for(let k=0;k<3;k++)box(.35,.3,.35,sig[axis][k],x+dx,4.3-k*.34,z+dz)}
R.forEach((x,i)=>R.forEach((z,j)=>sign(XN[i]+'\n'+ZN[j],2.6,1,x+7.3,2.6,z+7.3,Math.PI*1.25,'#164')));
/* safe house (enterable) */
const SAFE={x:-21,z:-21};
{const w=M(0xe6cfa8),f=M(0x8a3b2a,.25);const wall=(x,z,a,b)=>{box(a,3.4,b,w,x,1.7,z);solid(x,z,a,b,3.4)};
 box(12,.06,10,f,-21,.02,-21);wall(-21,-26,12,.3);wall(-27,-21,.3,10);wall(-15,-21,.3,10);wall(-24.8,-16,4.4,.3);wall(-17.2,-16,4.4,.3);
 box(12.4,.25,10.4,M(0x884433),-21,3.5,-21);
 box(3,.5,2,M(0x2255aa),-25,.3,-24);box(.8,.2,1.6,M(0xeeeeee),-26,.65,-24);solid(-25,-24,3,2,.55);
 box(1.6,.8,1,M(0x6a4422),-17.5,.4,-24);solid(-17.5,-24,1.6,1,.8);box(1,.7,.1,M(0x111111,.1,.5,{emissive:0x113355}),-17.5,1.2,-24.2);
 box(1.4,2.2,.7,M(0x553311),-16,1.1,-19);solid(-16,-19,1.4,.7,2.2);
 sign('SAFE HOUSE',3,.6,-21,3,-15.8,0,'#163')}
const indoor=new THREE.PointLight(0xffd9a0,18,14);indoor.position.set(-21,3,-21);scene.add(indoor);
/* climbable crates & market */
for(let i=0;i<14;i++){const x=-30+i*4.3,z=47.6+(i%2);if(i%3===0){box(1.2,1.1,1.2,M(0x9a6a33),x,.55,z);solid(x,z,1.2,1.2,1.1)}}
for(let i=0;i<10;i++){const x=50+i*6,z=-47.6;box(3,1,1.4,M(0x7a5230),x,.5,z);solid(x,z,3,1.4,1);
  box(3.4,.1,2.2,M([0xcc3333,0x3366cc,0xeeaa22][i%3]),x,2.6,z);for(const s of[-1.6,1.6])box(.08,2.6,.08,M(0x333333),x+s,1.3,z);
  for(let k=0;k<12;k++)box(.3,.25,.3,M(spick([0xff6600,0x66aa22,0xcc2222,0xeedd33,0x884499])),x-1.2+(k%6)*.48,1.13,z-.3+(k>5?.5:0))}
sign('BANDRA MARKET',6,1,77,4,-47,0,'#b60');
/* deformable mud patch (park) */
const mudGeo=new THREE.PlaneGeometry(20,20,100,100);mudGeo.rotateX(-Math.PI/2);
const mud=new THREE.Mesh(mudGeo,M(0x5a3e28,.65,0,{bumpMap:noiseTex,bumpScale:2}));mud.position.set(-80,.16,80);mud.receiveShadow=true;scene.add(mud);
let mudDirty=false;
function press(x,z,r,depth){const lx=x+80,lz=z-80;if(Math.abs(lx)>10||Math.abs(lz)>10)return;
  const p=mudGeo.attributes.position,ci=Math.round((lx+10)*5),cj=Math.round((lz+10)*5),n=Math.ceil(r*5);
  for(let j=Math.max(0,cj-n);j<=Math.min(100,cj+n);j++)for(let i=Math.max(0,ci-n);i<=Math.min(100,ci+n);i++){const k=j*101+i;
    if(Math.hypot(p.getX(k)-lx,p.getZ(k)-lz)<=r){p.setY(k,Math.max(-.13,Math.min(p.getY(k),-depth)));mudDirty=true}}}

/* ---------- characters ---------- */
const sph=new THREE.SphereGeometry(1,12,10), cube=new THREE.BoxGeometry(1,1,1);
function part(par,geo,mat,sx,sy,sz,x,y,z){const m=new THREE.Mesh(geo,mat);m.scale.set(sx,sy,sz);m.position.set(x,y,z);m.castShadow=true;par.add(m);return m}
const SKIN=[0xc68a62,
