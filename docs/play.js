let flying=false,running=false,departure=null;
const lift=new Set();
// Apply gravity above the current walking surface. Navigation and door
// collisions keep using the floor height even on a flight of stairs.
const jumpSpeed=3.12,gravity=9.81,jumpDuration=2*jumpSpeed/gravity;
let airborne=false,jumpTime=0,landingTime=0;
function startJump(){
 if(!playing||flying||airborne)return;
 airborne=true;jumpTime=landingTime=0;
 $('jump').classList.add('airborne');
}
function resetJump(){
 airborne=false;jumpTime=landingTime=0;
 $('jump').classList.remove('airborne');
}
function jumpHeight(dt){
 if(airborne){
  jumpTime+=dt;
  if(jumpTime<jumpDuration)return jumpTime*(jumpSpeed-.5*gravity*jumpTime);
  const remaining=jumpTime-jumpDuration;
  resetJump();
  landingTime=.16-remaining;
 }else if(landingTime>0)landingTime-=dt;
 // Brief knee flexion on landing, with a level horizon.
 return landingTime>0?-.035*Math.sin(Math.PI*landingTime/.16)**2:0;
}
function initPlay(){
 createWinter();
 $('weather').onclick=()=>{setWinter(!snowfall.value);flash()};
 $('run').onclick=()=>{
  running=!running;$('run').setAttribute('aria-pressed',running);
  $('run').textContent=running?'慢走':'奔跑';
 };
 $('jump').onclick=startJump;
 $('fly').onclick=toggleFlight;
 for(const id of ['rise','sink']){
  const b=$(id);
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);lift.add(id)};
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>lift.delete(id);
 }
 initPack();
}
function resetFlight(){
 resetJump();$('jump').hidden=false;
 flying=false;lift.clear();$('altitude').hidden=true;
 $('fly').textContent='飞行';$('fly').setAttribute('aria-pressed','false');
}
function landingAt(x,y,z){
 // Only choose accessible storeys. The apron in front lies below 1F.
 if(y<-.05)return allowed(x,y,floorZone(x,y,0)??0);
 const h=floorZone(x,y,z);
 if(h!==null&&h<=z+.36&&allowed(x,y,h)!==null)return h;
 for(let f=clamp(Math.floor((z+.36)/H),0,3);f>=0;f--){
  let h=allowed(x,y,f*H);
  if(h!==null)return h;
 }
 return null;
}
function toggleFlight(){
 const p=player;
 if(!flying){
  resetJump();$('jump').hidden=true;
  departure={x:p.x,y:p.y,z:p.z};flying=true;
  p.z+=.73;$('altitude').hidden=false;$('fly').textContent='降落';$('fly').setAttribute('aria-pressed','true');
  hint(coarse?'按住升降按钮调节高度':'空格上升 · Q 下降 · V 降落',2000);
 }else{
  let point;
  for(let r=0;r<=8&&!point;r+=.22)for(let j=0;j<Math.max(1,r*24);j++){
    const angle=j*2*Math.PI/Math.ceil(r*24||1),x=p.x+r*Math.cos(angle),y=p.y+r*Math.sin(angle),z=landingAt(x,y,p.z);
    if(z!==null){point={x,y,z};break}
  }
  Object.assign(p,point||departure);ground=p.z;resetFlight();flash();
  hint(point?'已降落 · '+placeName():'附近没有落脚点，已返回起飞处',1800);
 }
}
function flyBy(dx,dy,dt){
 let up=Number(lift.has('rise')||keys.has('Space'))-Number(lift.has('sink')||keys.has('KeyQ'));
 player.x=clamp(player.x+dx,-30,30);player.y=clamp(player.y+dy,-27,51);
 player.z=clamp(player.z+dt*up*(running?8.6:5),player.y<0?-.72:-.32,42);
}
// A separate close-focus camera keeps handheld equipment clear of nearby walls.
const hand=new THREE.Scene(),lens=new THREE.PerspectiveCamera(45,1,.01,10);
hand.add(new THREE.HemisphereLight(0xfffcf1,0x9fb7d2,1.77));
const keyLight=new THREE.DirectionalLight(0xfff6df,2.04);keyLight.position.set(-2,5,3);hand.add(keyLight);
const equipment={},lifted=new THREE.Group();
hand.add(lifted);
let held='',activeModel,actionAge=10,page=0,ballTime=0,rally=0,shuttle;
const labels={book:['语文课本','翻页'],racket:['羽毛球拍','颠球'],ball:['篮球','运球'],card:['校园电话卡','刷卡']};
function initPack(){
 for(const [id,[name,action]] of Object.entries(labels)){
  const b=document.createElement('button');b.id='get-'+id;
  b.innerHTML='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+({
   card:'<g transform="rotate(-12 32 32)"><rect x="5" y="14" width="54" height="36" rx="5" fill="#367769"/><path d="M6 42h52m-47-7h12v-8H11zM43 22q6 5 0 10m5-14q9 9 0 18" stroke="#ffd694"/></g>',
   book:'<g transform="rotate(-12 32 32)"><rect x="14" y="8" width="37" height="48" rx="3" fill="#427f80"/><path d="M20 8v42m31 0H17q-6 3 0 6h34M26 21h18m-18 6h9"/></g>',
   racket:'<g transform="rotate(36 32 32)"><ellipse cx="32" cy="21" rx="13" ry="17" fill="#91b6bc33"/><path d="M32 38v23m-6-53v26m6-30v34m6-30v26M20 14h24m-25 7h26m-25 7h24" stroke-width="1.3"/><path d="M32 49v12" stroke-width="5"/></g>',
   ball:'<g transform="rotate(30 32 32)"><circle cx="32" cy="32" r="23" fill="#db783f"/><path d="M9 32h46M32 9v46M16 16q19 16 0 32m32-32q-19 16 0 32" stroke="#673422"/></g>'
  })[id]+'</svg><strong>'+name+'</strong><small>'+action+'</small>';
  b.onclick=()=>{equip(id);$('pack').close()};$('gear').appendChild(b);
 }
 $('bag').onclick=openPack;$('packClose').onclick=()=>$('pack').close();
 $('emptyHand').onclick=()=>{equip('');$('pack').close()};
 $('action').onclick=useItem;
 $('pack').onclose=()=>{playing=active&&$('menu').hidden;$('hud').hidden=!playing||quiet;if(playing)lock()};
}
function openPack(){
 release();playing=false;$('hud').hidden=true;
 for(let id in labels)$('get-'+id).setAttribute('aria-pressed',id===held);
 $('pack').showModal();
}
function equip(id){
 clearTimeout(notice);$('note').hidden=true;
 lifted.clear();held=id;actionAge=10;rally=ballTime=0;page=0;
 if(shuttle)shuttle.visible=false;
 $('action').hidden=!id;
 if(!id)return;
 activeModel=equipment[id]??=({book:makeBook,racket:makeRacket,ball:makeBall,card:makePhoneCard})[id]();
 lifted.add(activeModel);$('action').textContent=labels[id][1];
 if(id==='book')bookCover(0);
 if(id==='card')hint(facingPhone()?'对准绿色话机，点「刷卡打电话」':'点「找电话」选择三楼或四楼北廊',2600);
 if(id==='racket')hint('连续点颠球，在球落下时接住它',2600);
}
function part(parent,geo,material,x=0,y=0,z=0){
 let obj=new THREE.Mesh(geo,material.isMaterial?material:new THREE.MeshStandardMaterial({color:material}));
 obj.position.set(x,y,z);parent.add(obj);return obj;
}
function coverMap(){
 const c=document.createElement('canvas');c.width=512;c.height=720;
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
let front,turn;
function makeBook(){
 const g=new THREE.Group();
 part(g,new THREE.BoxGeometry(.354,.499,.032),0xefe8cd);
 part(g,new THREE.BoxGeometry(.36,.505,.005),0x21544f,0,0,-.018);
 part(g,new THREE.BoxGeometry(.011,.506,.043),0x265956,-.177);
 front=coverMap();turn=new THREE.Group();g.add(turn);turn.position.set(-.18,0,.019);
 part(turn,new THREE.PlaneGeometry(.36,.505),new THREE.MeshBasicMaterial({map:front,side:THREE.DoubleSide}),.18);
 return g;
}
function bookCover(n){
 const c=front.image,g=c.getContext('2d');
 g.fillStyle='#fff5dc';g.fillRect(0,0,512,720);
 if(!n){
  g.fillStyle='#1e5254';g.fillRect(0,0,28,720);
  g.fillStyle='#bd5542';g.beginPath();g.arc(387,382,53,0,Math.PI*2);g.fill();
  for(let j=0;j<5;j++){
   g.fillStyle=['#d1decd','#96b6ac','#5f9390','#396569','#184348'][j];g.beginPath();g.moveTo(27,720);
   for(let x=27;x<520;x+=3)g.lineTo(x,429+j*48+58*Math.sin(.011*x+j)+8*Math.sin(.06*x+2*j));
   g.lineTo(520,720);g.fill();
  }
 }
 const txt=(str,x,y,size,color='#183f42')=>{g.fillStyle=color;g.font='600 '+size+'px "Songti SC",serif';g.fillText(str,x,y)};
 txt(n?'古诗词选读':'普通高中教科书',58,79,26);
 if(!n){txt('语 文',54,223,108);txt('选择性必修　下册',62,298,31,'#a44432')}
 else{
  const [name,author,...lines]=n===1?['登高','杜甫','风急天高猿啸哀','渚清沙白鸟飞回','无边落木萧萧下','不尽长江滚滚来']:['山居秋暝','王维','空山新雨后','天气晚来秋','明月松间照','清泉石上流'];
  txt(name,55,192,58);txt(author,60,263,32,'#a44432');lines.forEach((l,i)=>txt(l,60,363+69*i,46));txt('0'+n,406,681,24);
 }
 front.needsUpdate=true;
}
function makeRacket(){
 const g=new THREE.Group();
 part(g,new THREE.CylinderGeometry(.024,.029,.22,16),0x25464f,0,-.26);
 for(let i=0;i<10;i++)part(g,new THREE.TorusGeometry(.026,.002,5,18),0x658991,0,-.35+i*.021).rotation.x=1.51;
 part(g,new THREE.CylinderGeometry(.008,.012,.32,12),0x143446);
 part(g,new THREE.CylinderGeometry(.014,.025,.046,12),0xed7744,0,-.145);
 const rim=part(g,new THREE.TorusGeometry(.175,.009,10,56),0x1c727c,0,.375);
 rim.scale.y=1.27;
 const inner=part(g,new THREE.TorusGeometry(.169,.0027,6,56),0xf6ae49,0,.375,.006);inner.scale.y=1.27;
 let strands=[];
 for(let i=-9;i<=9;i++){
  const t=i/10,a=Math.sqrt(1-t*t);
  strands.push(.174*t,.375-.22*a,0,.174*t,.375+.22*a,0,-.174*a,.375+.22*t,0,.174*a,.375+.22*t,0);
 }
 const net=new THREE.BufferGeometry();net.setAttribute('position',new THREE.Float32BufferAttribute(strands,3));
 g.add(new THREE.LineSegments(net,new THREE.LineBasicMaterial({color:0xfff8df,transparent:true,opacity:.84})));
 shuttle=new THREE.Group();hand.add(shuttle);shuttle.visible=false;
 part(shuttle,new THREE.SphereGeometry(.026,16,12),0xeee5c8);
 part(shuttle,new THREE.CylinderGeometry(.027,.027,.012,16),0x355476,0,.012);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,f=part(shuttle,new THREE.SphereGeometry(1,8,6),0xfffdfa,.039*Math.sin(a),.065,.039*Math.cos(a));
  f.rotation.order='YXZ';f.rotation.set(.34,a,0);f.scale.set(.014,.058,.003);
 }
 return g;
}
function makeBall(){
 const g=new THREE.Group();
 part(g,new THREE.SphereGeometry(.192,48,32),0xcf5a27);
 for(const a of [0,Math.PI/2]){
  part(g,new THREE.TorusGeometry(.192,.0034,6,56),0x302422).rotation.y=a;
  part(g,new THREE.TorusGeometry(.158,.0032,6,56),0x302422,0,(a?1:-1)*.109).rotation.x=Math.PI/2;
 }
 part(g,new THREE.TorusGeometry(.192,.003,6,56),0x302422).rotation.x=Math.PI/2;
 return g;
}
function useItem(){
 if(!held||!playing)return;
 if(held==='card'){useCard();return}
 clearTimeout(notice);$('note').hidden=true;
 if(held==='book'){
  if(actionAge<.45)return;
  page=(page+1)%3;bookCover(page);$('action').textContent=page===2?'合上':'翻页';
 }
 if(held==='racket'){
  if(ballTime>0&&ballTime<.61)return;
  rally=ballTime>0?rally+1:1;ballTime=.001;$('action').textContent='颠球 · '+rally;
 }
 actionAge=0;
}
function itemTick(dt){
 if(!held)return;
 actionAge+=dt;
 const aspect=camera.aspect,portrait=aspect<1,book=held==='book',racket=held==='racket';
 const size=Math.min(1,aspect*1.23),swing=Math.sin(Math.min(1,actionAge/.42)*Math.PI);
 lifted.scale.setScalar(size);
 let offset=portrait?.01:Math.max(0,.414*aspect-.52);
 lifted.position.set(offset*(book?.84:1)+.014*energy*Math.sin(step*.5),-.246+.012*energy*Math.cos(step),-1.26);
 if(held==='card'){
  lifted.position.set(portrait?-.023:Math.max(.02,aspect*.27-.341),portrait?-.117:-.24+.008*energy*Math.cos(step),-1.26);
  lifted.rotation.set(-.13,-.17,-.12);
 }else if(book){
  lifted.position.y=portrait?-.145:-.176;lifted.rotation.set(-.27,-.18,-.145);
  turn.rotation.y=-swing*1.33;
 }else if(racket){
  lifted.rotation.set(-.44-.68*swing,-.28,.32+.53*swing);
  if(ballTime>0){
   ballTime+=dt;
   if(ballTime>1){ballTime=0;$('action').textContent='颠球';hint('连续颠球 '+rally+' 次',1150)}
  }
  shuttle.visible=ballTime>0;
  const t=ballTime/.86;
  shuttle.position.set(offset-size*(.165+.036*Math.sin(t*6.28)),-.246+size*(.264+1.01*t*(1-t)),-1.16);
  shuttle.rotation.z=.32*Math.sin(t*6.28);shuttle.scale.setScalar(size);
 }else{
  lifted.rotation.set(0,Math.min(1.8,actionAge)*3,.35);
  const t=Math.min(3,actionAge/.6)%1;
  lifted.position.y-=1.22*t*(1-t)*size;
 }
}
function drawItem(){
 if(!held||call)return;
 lens.aspect=camera.aspect;lens.updateProjectionMatrix();
 renderer.autoClear=false;renderer.clearDepth();renderer.render(hand,lens);renderer.autoClear=true;
}
