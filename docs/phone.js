// Simulated campus call. Sound and the conversation stay entirely on-device.
const stations=[];
let call=null,phoneAudio,cardFace;
function registerStation(mesh,kind,data){
 if(kind==='phone'){
  const [x,y,z,k]=data;
  stations.push({x,y,z,k,phone:true,body:mesh});
 }else if(kind==='receiver'){
  const unit=stations.find(s=>s.x===data[0]&&s.y===data[1]&&s.z===data[2]);
  if(unit)unit.receiver=mesh;
  else mesh.userData.receiverAt=data;
 }
}
function setupCalls(){
 // Packs can finish out of order.
 scene.traverse(m=>{
  const p=m.userData.receiverAt;
  if(p)stations.find(s=>s.x===p[0]&&s.y===p[1]&&s.z===p[2]).receiver=m;
 });
 for(const u of stations){
  const c=document.createElement('canvas');c.width=256;c.height=144;
  u.display=new THREE.CanvasTexture(c);u.display.colorSpace=THREE.SRGBColorSpace;
  const panel=part(scene,new THREE.PlaneGeometry(.104,.058),new THREE.MeshBasicMaterial({map:u.display}),u.x-u.k*.014,u.y,u.z+.098);
  panel.rotation.set(Math.PI/2,0,-u.k*Math.PI/2,'ZXY');
  writeLCD(u,'校园电话','请刷卡');
 }
 for(const [f,k] of [[3,-1],[4,-1],[4,1]]){
  const b=document.createElement('button');
  b.textContent=f+'F · '+(k<0?'西侧':'东侧');b.id='tel'+f+(k<0?'W':'E');
  const slot=spots.push([k*2.16,40.51,(f-1)*H,k*Math.PI/2,-.112,'北侧连廊 · 校园电话'])-1;
  b.onclick=()=>{travel(slot);hint(held==='card'?'朝向电话，点「刷卡打电话」':'在背包里取出校园电话卡',2700)};
  $('phones').appendChild(b);
 }
 const hall=spots.push([12.14,37.44,0,0,-.018,'阶梯教室 · 门口'])-1;
 const rear=spots.push([5.66,41.78,.84,Math.PI/2,-.114,'阶梯教室 · 后排'])-1;
 $('hallDoor').onclick=()=>{travel(hall);hint('点开门，沿两侧或中间过道走上台阶',2700)};
 $('hallRear').onclick=()=>travel(rear);
 $('endCall').onclick=hangUp;
 $('callDialog').oncancel=e=>{e.preventDefault();hangUp()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&call)hangUp()});
}
function writeLCD(u,a,b){
 const c=u.display.image,g=c.getContext('2d');
 g.fillStyle='#a5bb83';g.fillRect(0,0,256,144);
 g.fillStyle='#203926';g.textAlign='center';g.font='bold 41px sans-serif';g.fillText(a,128,58);
 g.font='32px monospace';g.fillText(b,128,114);
 u.display.needsUpdate=true;
}
function makePhoneCard(){
 if(cardFace)return cardFace.clone();
 const c=document.createElement('canvas');c.width=860;c.height=542;
 const g=c.getContext('2d');
 const grad=g.createLinearGradient(0,0,860,542);grad.addColorStop(0,'#143b3b');grad.addColorStop(1,'#397a68');
 g.fillStyle=grad;g.fillRect(0,0,860,542);
 g.strokeStyle='#b6d7c9';g.lineWidth=2;
 for(let i=0;i<21;i++){
  g.beginPath();g.moveTo(-10,356+7*i);g.bezierCurveTo(320,512+9*i,444,165+i*10,880,284+i*8);g.globalAlpha=.24;g.stroke();
 }
 g.globalAlpha=1;g.textAlign='left';g.fillStyle='#ffebbd';g.font='bold 40px serif';g.fillText('山西现代双语学校',54,81);
 g.fillStyle='#fff7df';g.font='bold 78px serif';g.fillText('校园电话卡',53,198);
 g.fillStyle='#f2d396';g.beginPath();g.roundRect(61,260,132,99,16);g.fill();g.lineWidth=4;g.strokeStyle='#a0803d';
 g.strokeRect(102,282,48,54);
 for(let y of [284,310,334]){g.beginPath();g.moveTo(62,y);g.lineTo(102,y);g.moveTo(150,y);g.lineTo(192,y);g.stroke()}
 g.lineWidth=8;g.strokeStyle='#efda9c';g.lineCap='round';
 for(let r of [22,44,66]){g.beginPath();g.arc(713,92,r,-.78,.78);g.stroke()}
 g.fillStyle='#f5e6c5';g.fillRect(0,439,860,103);g.fillStyle='#234846';
 g.font='bold 36px sans-serif';g.fillText('高三级部   /   亲情通话',54,501);
 g.font='32px monospace';g.fillText('NO.  03  0025',552,502);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 const s=new THREE.Shape(),w=.20,h=.126,r=.016;
 s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);
 const geo=new THREE.ShapeGeometry(s),uv=geo.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/.4,.5+uv.getY(i)/.252);
 const group=new THREE.Group();
 part(group,new THREE.ExtrudeGeometry(s,{depth:.005,bevelEnabled:false}),0xf3dab5,0,0,-.005);
 part(group,geo,new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}),0,0,.001);
 cardFace=group;return group;
}
function facingPhone(){
 if(flying||player.y<39.2||player.y>41.89)return null;
 let nearest=null,best=2.48;
 for(const u of stations){
  const dx=u.x-player.x,dy=u.y-player.y,d=Math.hypot(dx,dy);
  if(dx*u.k<0||Math.abs(player.z+1.415-u.z)>.28||d>2.27)continue;
  const dot=(dx*Math.sin(player.yaw)+dy*Math.cos(player.yaw))/Math.max(.005,d);
  if(dot<.53&&d>.46)continue;
  const cost=d+.8*(1-dot);
  if(cost<best){best=cost;nearest=u}
 }
 return nearest;
}
function useCard(){
 const u=facingPhone();
 if(!u){showMenu(true);$('menu').querySelector('aside').scrollTop=0;$('phones').classList.add('findPhone');setTimeout(()=>$('phones').classList.remove('findPhone'),2000);return}
 if(held!=='card'){openPack();return}
 if(!playing||call)return;
 try{
  phoneAudio??=new (window.AudioContext||window.webkitAudioContext)();
  phoneAudio.resume().catch(()=>{});
 }catch{}
 const card=makePhoneCard();
 // Short flexible lead from the handset into the suspended cord.
 const lead=new THREE.InstancedMesh(new THREE.CylinderGeometry(.0056,.0056,1,6),new THREE.MeshPhongMaterial({color:0x212324}),18);
 lead.frustumCulled=false;scene.add(lead);
 card.visible=false;scene.add(card);
 call={u,card,lead,start:performance.now(),from:camera.position.clone(),fromQ:camera.quaternion.clone(),phase:-1,seconds:-1};
 playing=false;release();$('hud').hidden=true;$('callDialog').showModal();
 $('conversation').hidden=true;$('callTime').textContent='';$('callStatus').textContent='正在刷卡';
 $('callDialog').classList.remove('connected');
 $('callWhere').textContent=(Math.round(player.z/H)+1)+'F  ·  北侧连廊';
}
function chirp(freq,delay,duration,level=.038){
 if(!phoneAudio||phoneAudio.state==='closed')return;
 const c=phoneAudio,o=c.createOscillator(),v=c.createGain(),t=c.currentTime+delay;
 o.frequency.value=freq;o.connect(v);v.connect(c.destination);
 v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(level,t+.015);v.gain.linearRampToValueAtTime(0,t+duration);
 o.start(t);o.stop(t+duration+.01);call.sounds??=[];call.sounds.push(o);
}
const fadeCall=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function phoneFrame(now){
 const {u,card,from,fromQ}=call,{x,y,z,k}=u;
 const t=Math.max(0,(now-call.start)*.001),portrait=camera.aspect<1;
 const zShift=portrait?.015:.016;
 const dest=new THREE.Vector3(x-k*Math.max(.55,.392/camera.aspect),y+.026*k,z+zShift);
 camera.position.copy(dest);camera.lookAt(x,y+.038*k,z-(portrait?.026:.055));
 const intro=fadeCall(t/.61);camera.position.lerp(from,1-intro);camera.quaternion.slerp(fromQ,1-intro);
 const swipe=fadeCall((t-.53)/.76),away=fadeCall((t-1.44)/.59);
 card.visible=t>.46&&t<2.04;
 card.scale.setScalar(.281+.17*(1-swipe+away));
 card.rotation.set(Math.PI/2+.21*(1-swipe),0,-k*Math.PI/2,'ZXY');card.rotateZ(.13+.1*(1-swipe));
 card.position.set(x-k*(.034+.204*(1-swipe+away)),y-k*(.195*(1-swipe)-.026*swipe+.15*away),z-.143-.235*(1-swipe)-away*.38);
 const pick=fadeCall((t-1.58)/.56);
 u.receiver.position.set(-k*.064*pick,.055*k*pick,.055*pick);
 if(t<2.7||!call.leadDone){
  const begin=new THREE.Vector3(x+.017*k,y+.158*k,z-.146);
  const end=new THREE.Vector3(x+.023*k,y+.158*k,z-.14).add(u.receiver.position);
  const curve=new THREE.QuadraticBezierCurve3(begin,begin.clone().lerp(end,.6).add(new THREE.Vector3(0,0,-.125*pick)),end);
  let last=begin;
  const segment=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
  for(let j=1;j<=18;j++){
   const pt=curve.getPoint(j/18),delta=pt.clone().sub(last);
   segment.position.copy(last).lerp(pt,.5);segment.scale.y=delta.length()+.002;
   segment.quaternion.setFromUnitVectors(up,delta.normalize());
   segment.updateMatrix();call.lead.setMatrixAt(j-1,segment.matrix);last=pt;
  }
  call.lead.instanceMatrix.needsUpdate=true;call.leadDone=true;
 }
 let phase=t<1.28?0:t<2?1:t<4.05?2:3;
 if(call.phase!==phase){
  call.phase=phase;
  if(phase===1){writeLCD(u,'读卡成功','亲情号码');$('callStatus').textContent='刷卡成功';chirp(1180,0,.145)}
  if(phase===2){writeLCD(u,'正在呼叫','爸妈');$('callStatus').textContent='正在呼叫爸妈…';chirp(440,0,.87);chirp(480,0,.87);chirp(440,1.41,.55);chirp(480,1.41,.55)}
  if(phase===3){$('callStatus').textContent='爸妈';$('conversation').hidden=false;$('callDialog').classList.add('connected')}
 }
 if(phase===3){
  const n=Math.floor(t-4.05);
  if(n!==call.seconds){
   call.seconds=n;const time=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
   $('callTime').textContent=time;writeLCD(u,'通话中',time);
  }
 }
 draw();
}
function hangUp(){
 if(!call)return;
 const {u,card,from,fromQ,sounds}=call;
 for(const o of sounds||[])try{o.stop()}catch{}
 u.receiver.position.set(0,0,0);scene.remove(card,call.lead);call.lead.geometry.dispose();call.lead.material.dispose();call.lead.dispose();writeLCD(u,'校园电话','请刷卡');
 camera.position.copy(from);camera.quaternion.copy(fromQ);call=null;
 $('callDialog').close();playing=true;$('hud').hidden=quiet;last=performance.now();
 hint('已挂断',1300);lock();
}
