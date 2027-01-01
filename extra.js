export default function(G){
const {T,S,man,auto,box,sign,person,sun}=G;
auto.position.x=4.8;
let d={};try{d=JSON.parse(localStorage.mumbai||'{}')}catch(e){}
if(d.money!==undefined)G.money=d.money;
let mi=d.mi||0,hunger=d.hunger??60,night=false,rain=false,wait=0;

const stalls=[['CUTTING CHAI',-8,12,12,10],['PAV BHAJI',8,36,80,45],['FRANKIE',-8,-48,60,30],['PANI PURI',8,-60,30,15]];
stalls.forEach(([name,x,z],i)=>{const s=Math.sign(x);
 box(1.2,1,2.8,[0x2266aa,0xaa4422,0x228844,0x884499][i],x,.6,z);
 box(1.8,.15,3.4,0xffaa00,x,2.9,z);
 for(const a of[-1.5,1.5])box(.1,2.8,.1,0x222222,x+s*.5,1.5,z+a);
 sign(name,'#147',s*7.1,3.4,z,-s*Math.PI/2);
 for(let n=0;n<5;n++)box(.25,.25,.25,0xdd8822,x,1.2,z-1+n*.45);
 person(0xffffff,s*9.1,z).rotation.y=-s*Math.PI/2});

const cars=[];
[0xcc2222,0x222222,0x2255cc,0xeeeeee,0xbb1111,0xf5bd00].forEach((c,i)=>{
 const g=new T.Group(),bus=i==4,len=bus?7:3.6,dir=i%2?-1:1;S.add(g);
 box(1.8,bus?2.2:.7,len,c,0,bus?1.6:.8,0,g);
 box(1.82,.6,len*(bus?.85:.5),0x223344,0,bus?2:1.4,0,g);
 for(const x of[-.85,.85])for(const z of[-len/3,len/3])box(.25,.6,.6,0x080808,x,.3,z,g);
 g.position.set(dir*2,0,-90+i*33);g.rotation.y=dir>0?0:Math.PI;
 cars.push({g,dir,len})});

const ui=document.createElement('div');
ui.style.cssText='position:fixed;top:70px;left:8px;right:8px;color:#fff;background:#000a;padding:8px;border-radius:8px';
const row=document.createElement('div');
row.style.cssText='position:fixed;bottom:76px;width:100%;display:flex;justify-content:center;gap:6px';
document.body.append(ui,row);
const road=S.children.find(m=>m.geometry?.parameters?.width===12);
const hemi=S.children.find(o=>o.isHemisphereLight);
function sky(){const c=night?0x0b1230:rain?0x77808a:0xf2b885;
 S.background.set(c);S.fog.color.set(c);
 sun.intensity=night?.4:rain?1:3;hemi.intensity=night?.5:1.4;
 road.material.roughness=rain?.15:.8;road.material.metalness=rain?.6:0}
let ac;
function beep(f){ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain();
 o.type='square';o.frequency.value=f;g.gain.value=.08;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.3)}
function button(t,f){const b=document.createElement('button');b.textContent=t;b.onclick=f;row.append(b)}
button('TIME',()=>{night=!night;sky()});
button('RAIN',()=>{rain=!rain;sky()});
button('HORN',()=>beep(420));
button('NEW',()=>{if(confirm('Start again?')){localStorage.removeItem('mumbai');location.reload()}});

const drops=[];
for(let i=0;i<300;i++){const m=new T.Mesh(new T.BoxGeometry(.02,.5,.02),new T.MeshBasicMaterial({color:0xaaccee}));
 m.position.set(Math.random()*30-15,Math.random()*15,Math.random()*30-15);S.add(m);drops.push(m)}

const near=(x,z,r=4)=>Math.hypot(man.position.x-x,man.position.z-z)<r;
let chai=false,vada=false;
document.getElementById('E').addEventListener('pointerdown',()=>{
 if(G.drive)return;
 if(G.msg.startsWith('Garam')){vada=true;hunger=Math.min(100,hunger+25);beep(700)}
 stalls.forEach(([name,x,z,price,food])=>{if(!near(x,z))return;
  if(G.money<price){G.msg='No money';return}
  G.money-=price;hunger=Math.min(100,hunger+food);G.msg=name+' Rs'+price+' - mast!';beep(700);
  if(name=='CUTTING CHAI')chai=true})});

const missions=[
 ['Eat a Vada Pav (right side)',()=>vada,100],
 ['Drink Cutting Chai (left side)',()=>chai,100],
 ['Get in the auto (CAR)',()=>G.drive,100],
 ['Drive to the far end ahead of the start',()=>G.drive&&Math.abs(man.position.z-80)<8,200],
 ['Deliver food to Pani Puri stall by auto',()=>G.drive&&near(5,-60,6),300],
 ['Night ride: press TIME, drive to the other end',()=>G.drive&&night&&man.position.z<-95,500]];

let last=performance.now(),saveT=0;
function loop(now){requestAnimationFrame(loop);
 const dt=Math.min((now-last)/1000,.05);last=now;
 const things=[man,auto,...cars.map(c=>c.g)];
 for(const c of cars){const p=c.g.position;
  const blocked=things.some(o=>{if(o===c.g)return false;const a=(o.position.z-p.z)*c.dir;
   return a>0&&a<c.len/2+4.5&&Math.abs(o.position.x-p.x)<1.8});
  if(!blocked)p.z+=c.dir*7*dt;
  if(Math.abs(p.z)>112)p.z=-c.dir*112}
 drops.forEach(m=>{m.visible=rain;if(!rain)return;m.position.y-=18*dt;
  if(m.position.y<0){m.position.y=15;m.position.x=man.position.x+Math.random()*30-15;m.position.z=man.position.z+Math.random()*30-15}});
 hunger=Math.max(0,hunger-dt*.3);
 const m=missions[mi];
 if(m&&m[1]()){G.money+=m[2];G.msg='Mission done! +Rs'+m[2];mi++;beep(900)}
 if(!m){wait-=dt;if(G.drive&&near(5,36,6)&&wait<0){G.money+=100;wait=30;G.msg='Delivery +Rs100'}}
 ui.textContent=(missions[mi]?'Mission '+(mi+1)+'/6: '+missions[mi][0]:'All done! Earn: drive to Pav Bhaji')+' | Food '+Math.round(hunger)+'%';
 saveT+=dt;if(saveT>3){saveT=0;localStorage.mumbai=JSON.stringify({money:G.money,mi,hunger})}}
requestAnimationFrame(loop);
}
// END
