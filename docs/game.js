const keys=new Set(),mini=$('radar').getContext('2d'),axis={x:0,y:0};
let active=false,playing=false,quiet=false,look=null,pad=null,step=0,last=0,near=null,notice,ground=0,heading='',energy=0;
const coarse=isHandheld;
$('quality').textContent='画质 · '+(hq?'精细':'流畅');
function hint(str,duration=4000){clearTimeout(notice);$('note').textContent=str;$('note').hidden=false;notice=setTimeout(()=>$('note').hidden=true,duration)}
function flash(){let v=$('veil');v.style.transition='none';v.style.opacity='.57';requestAnimationFrame(()=>requestAnimationFrame(()=>{v.style.transition='';v.style.opacity=0}))}
function release(){resetJump();lift.clear();if(document.pointerLockElement)document.exitPointerLock();look=null;keys.clear();pad=null;axis.x=axis.y=0;$('knob').style.transform='none'}
function lock(){if(!coarse&&innerWidth>740&&canvas.requestPointerLock&&!document.pointerLockElement){try{canvas.requestPointerLock()?.catch(()=>{})}catch{}}}
function travel(n,rearRoom){
 resetFlight();go(n,rearRoom);rearLens=n===7;resize();playing=active=true;quiet=false;keys.clear();ground=player.z;last=performance.now();$('home').hidden=$('menu').hidden=true;$('hud').hidden=false;
 flash();if(!coarse)lock();
 if(n===16||n===17)return;
 hint(n>=8&&n<=15?'向前走到半层平台，绕过扶手转身，继续'+(n%4<2?'下楼':'上楼'):coarse?'左侧摇杆移动 · 拖动画面环视 · 点跳跃起跳':n===7?'沿中间过道走向讲台　·　按 R 回看后排实景':n===0?'WASD 行走 · 空格跳跃 · E 开门 · M 选地点':'正门两侧、北廊两端和东廊中段均有楼梯　·　按 M 选择地点',4900);
}
function showMenu(on){
 if(on){
  $('stairFloor').value=active?clamp(Math.round(player.z/H)+1,1,4):4;
  labelStairs();
 }
 $('menu').hidden=!on;playing=!on&&active;
 if(on){release();$('hud').hidden=true}else{$('hud').hidden=!active||quiet;if(active)lock()}
}
$('enter').onclick=()=>{setWinter(false);travel(0)};
$('snowStart').onclick=()=>{setWinter(true);travel(3);player.pitch=-.24};
$('guide').onclick=$('choose').onclick=()=>showMenu(true);
$('close').onclick=()=>showMenu(false);
$('menu').onclick=e=>{if(e.target===$('menu'))showMenu(false)};
$('back').onclick=()=>{active=playing=false;showMenu(false);$('home').hidden=false;release()};
$('quality').onclick=()=>{hq=!hq;resize();$('quality').textContent='画质 · '+(hq?'精细':'流畅')};
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
spots.push([-12.56,26.12,3*H,2.077,-.186,'四楼栏边'],[14.37,17.03,H,-1.187,.016,'楼梯平台']);
function goStair(i,floor){
 const index=8+(i>=2?4:0)+(floor===4?0:2)+i%2;
 travel(index);player.z=ground=(floor-1)*H;
}
function labelStairs(){
 const fourth=$('stairFloor').value==='4';
 const names=['正门左梯','正门右梯',fourth?'25 班前内梯':'西侧内梯',fourth?'对面内梯':'东侧内梯'];
 Array.from($('gateLinks').children).forEach((b,i)=>b.textContent=names[i]);
}
for(let i=0;i<4;i++){
 const b=document.createElement('button');
 b.onclick=()=>goStair(i,Number($('stairFloor').value));
 $('gateLinks').appendChild(b);
}
$('stairFloor').onchange=labelStairs;
labelStairs();
spots.forEach((s,i)=>{
 if(i>=8&&i<=15)return;
 const b=document.createElement('button'),box=$('dest');
 b.textContent=s[5];
 b.onclick=()=>travel(i);box.appendChild(b);
});
function buildDirectory(floors){
 const wrap=$('directory');
 floors.forEach(([low,high,...subjects],i)=>{
  let row=document.createElement('div');row.className='floorRow';
  const t=document.createElement('strong');t.textContent=(i+1)+'F';row.appendChild(t);
  const objects=rooms.filter(r=>r.floor===i+1);
  const controls=document.createElement('section');
  for(let key of subjects.concat(Array.from({length:high-low+1},(_,k)=>low+k))){
   const r=objects.find(o=>o.number===key||o.subject===key), index=spots.push([...r.spot,r.name])-1;
   const b=document.createElement('button');b.className=r.subject?'office':'classroom';
   b.textContent=r.subject?r.name:r.number+' 班';
   b.title=r.wing+' · '+r.name+'门口';b.onclick=()=>travel(index);controls.appendChild(b);
  }
  row.appendChild(controls);wrap.appendChild(row);
 });
}
function editDays(){
 playing=false;release();$('hud').hidden=true;
 $('daysDialog').showModal();$('daysInput').value=days;$('range').value=days;
 $('daysInput').setCustomValidity('');$('daysInput').focus();$('daysInput').select()
}
$('daysDialog').onclose=()=>{
 playing=active&&$('menu').hidden;
 $('hud').hidden=!playing||quiet;
 if(playing)lock();
};
$('dayEdit').onclick=editDays;
$('cancelDays').onclick=()=>$('daysDialog').close();
$('daysInput').oninput=e=>{
 let v=e.target.value,ok=/^[0-9]{1,2}$/.test(v);
 e.target.setCustomValidity(ok?'':'请填写 0 至 99 的整数');if(ok)$('range').value=v;
};
$('range').oninput=e=>{$('daysInput').value=e.target.value;$('daysInput').setCustomValidity('')};
$('dayForm').onsubmit=e=>{
 e.preventDefault();
 const n=$('daysInput').value;if(!/^[0-9]{1,2}$/.test(n))return;
 applyDays(Number(n));let saved=false;
 try{localStorage.setItem('sy-school-exam-days-v1',String(days));saved=true}catch{}
 $('daysDialog').close();hint('已同步中庭和 29 间教室 · '+days+' 天'+(saved?'':'（仅本次有效）'),2600)
};
function photo(){
 if(!playing)return;
 const hi=hq&&!isHandheld;
 try{
  if(hi){
   // Preserve the current view, supersampling up to a 3840 px long edge.
   const scale=3840/Math.max(innerWidth,innerHeight);
   renderer.setPixelRatio(scale);renderer.setSize(innerWidth,innerHeight,false);
   target.setSize(canvas.width,canvas.height);effect.uniforms.res.value.set(canvas.width,canvas.height);
  }
  draw();
  const a=document.createElement('a');a.href=canvas.toDataURL('image/png');
  a.download='高三级部 · '+placeName()+' '+Date.now()+'.png';a.click();
  hint('已拍摄当前视角',1600);
 }finally{if(hi)resize()}
}
$('photo').onclick=photo;
function moveView(x,y){player.yaw+=x*.00272;player.pitch=clamp(player.pitch-y*.00272,-1.44,1.40)}
let previousX=0,previousY=0;
canvas.onpointerdown=e=>{
 if(!playing)return;
 look=e.pointerId;previousX=e.clientX;previousY=e.clientY;
 canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
 if(!playing||document.pointerLockElement||look!==e.pointerId)return;
 const m=coarse?1.84:1;
 moveView((e.clientX-previousX)*m,(e.clientY-previousY)*m);
 previousX=e.clientX;previousY=e.clientY;
};
canvas.onlostpointercapture=e=>{if(e.pointerId===look)look=null};
document.addEventListener('mousemove',e=>{if(playing&&document.pointerLockElement===canvas)moveView(e.movementX,e.movementY)});
canvas.addEventListener('mousedown',e=>{if(e.button===0&&document.pointerLockElement===canvas&&near)interact()});
canvas.ondblclick=()=>{if(playing)lock()};
let stick=$('joystick');
stick.onpointerdown=e=>{pad=e.pointerId;stick.setPointerCapture(pad);stick.onpointermove(e)};
stick.onpointermove=e=>{
 if(pad!==e.pointerId)return;
 let r=stick.getBoundingClientRect(),x=(e.clientX-r.x)/r.width*2-1,y=(e.clientY-r.y)/r.height*2-1,k=Math.max(1,Math.hypot(x,y));
 axis.x=x/k;axis.y=-y/k;$('knob').style.transform='translate('+axis.x*36+'px,'+(-axis.y*36)+'px)';
};
stick.onlostpointercapture=()=>{axis.x=axis.y=0;pad=null;$('knob').style.transform='none'};
let flagAt=0;
function flagInSight(x,y,z,yaw){
 if(z>0||y> -2.25||y< -8.7||Math.abs(x)<10.4)return null;
 let best=Infinity,flag=null;
 for(const [num,word,img,px,py] of classFlags){
  const dx=px+.31*Math.sign(px)-x,dy=py-.27-y,dist=Math.hypot(dx,dy);
  const along=dx*Math.sin(yaw)+dy*Math.cos(yaw);
  if(dist>5.96||along<.625*dist)continue;
  const delta=Math.abs(dx*Math.cos(yaw)-dy*Math.sin(yaw));
  const score=delta+.018*dist;
  if(score<best){best=score;flag={flag:num}}
 }
 return flag;
}
function showFlag(i){
 flagAt=(i+classFlags.length)%classFlags.length;
 const [num,word,texture]=classFlags[flagAt];
 const title='高三（'+num+'）班';
 $('unfurled').alt=title+'　'+word;
 $('unfurled').src=surface[texture].map.image.src;
 $('flagTitle').textContent=title+'　'+word;
 $('flagOrder').textContent=num+' / '+classFlags.length;
 if(!$('flagView').open){playing=false;release();$('hud').hidden=true;$('flagView').showModal()}
}
$('flagClose').onclick=()=>$('flagView').close();
$('flagPrevious').onclick=()=>showFlag(flagAt-1);
$('flagNext').onclick=()=>showFlag(flagAt+1);
$('flagView').onclose=()=>{playing=active&&$('menu').hidden;$('hud').hidden=!playing||quiet;if(playing)lock()};
$('flagView').onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();showFlag(flagAt+(e.key==='ArrowRight'?1:-1))}
};
function prompt(){
 if(flying){$('doorActions').hidden=true;if(held==='card')$('action').textContent='找电话';near=null;$('interact').hidden=true;return}
 const {x,y,z,yaw}=player;
 let best=2.21;near=null;
 for(const d of doors){
  if(Math.abs(d.data[2]-z)>.63)continue;
  const [a,b,c,e]=segmentDoor(d,0),dx=(a+c)*.5-x,dy=(b+e)*.5-y,dist=Math.hypot(dx,dy),look=(dx*Math.sin(yaw)+dy*Math.cos(yaw))/Math.max(.01,dist);
  if(look<.16&&dist>.55)continue;
  let score=dist+.93*(1-look);
  if(score<best){best=score;near=d}
 }
 if(z<.22&&Math.hypot(x-1.57,y-8.26)<3.50)near='clock';
 if(!near)near=flagInSight(x,y,z,yaw);
 const phone=facingPhone();
 if(phone)near=phone;
 const btn=$('interact');
 btn.classList.toggle('clock-edit',near==='clock'||!!near?.flag);
 $('doorActions').hidden=!(near?.data&&!near.open);
 if(held==='card'){
  const cmd=phone?'刷卡打电话':'找电话';
  if($('action').textContent!==cmd)$('action').textContent=cmd;
  if(phone){btn.hidden=true;return}
 }

 if(near?.data&&!near.open){
  btn.hidden=true;
  if($('doorTitle').textContent!==near.data[4])$('doorTitle').textContent=near.data[4];
  return;
 }
 btn.hidden=!near;
 if(near){
  let label=near.flag?'查看 '+near.flag+' 班班旗':near.phone?'取出校园电话卡':near==='clock'?'倒计时 '+days+' 天　修改':near.data[4]+'　'+(near.open?'关门':'开门');
  if(btn.dataset.name!==label){btn.innerHTML=(coarse?'':'<kbd>E</kbd>　')+label;btn.dataset.name=label}
 }
}
function interact(direction=1){
 if(!near)return;
 if(near.flag){showFlag(near.flag-1);return}
 if(near.phone){useCard();return}
 if(near==='clock'){editDays();return}
 const d=near;
 if(!d.open)d.swing=direction===-1?-1:1;
 const target=d.open?0:d.swing;
 // Sweep the full arc so the panel never passes through the player.
 for(let i=1;i<=24;i++){
  const t=d.t+(target-d.t)*i/24;
  if(doorDistance(player.x,player.y,d,t)<rad+.023){
   hint('退后一步，给门留出空间',1800);return;
  }
 }
 d.open=!d.open;prompt();
}
$('interact').onclick=()=>interact();
 $('openIn').onclick=()=>{if(near?.data&&!near.open)interact(1)};
 $('openOut').onclick=()=>{if(near?.data&&!near.open)interact(-1)};
window.addEventListener('keydown',e=>{
 if($('flagView').open||$('stills').open||e.metaKey||e.ctrlKey||e.altKey||call||$('pack').open||$('daysDialog').open||$('real').open)return;
 if(e.code==='KeyT'&&!e.repeat&&!$('enter').disabled){editDays();return}
 if(e.code==='KeyR'&&!e.repeat&&!$('enter').disabled){openReal();return}
 if(e.code==='KeyM'&&!e.repeat&&!$('enter').disabled){showMenu($('menu').hidden);return}
 if(e.code==='Escape'&&!$('menu').hidden){showMenu(false);return}
 if(!playing)return;
 if(e.code==='Space'){
  e.preventDefault();
  if(!e.repeat){
   if(flying)keys.add('Space');
   else startJump();
  }
  return;
 }
 keys.add(e.code);if(e.repeat)return;
 if(e.code==='KeyV')toggleFlight();
 if(e.code==='KeyB')openPack();
 if(e.code==='KeyN')$('weather').click();
 if(e.code==='KeyX')useItem();
 if(e.code==='KeyE')interact();
 if(e.code==='KeyO'&&near?.data)interact(-1);
 if(e.code==='KeyP')photo();
 if(e.code==='KeyH'){$('hud').hidden=quiet=!quiet}
 if(/^Digit[0-4]$/.test(e.code))travel(Number(e.code.slice(-1)));
 if(e.code==='KeyG')travel(6);
 if(/^Digit[5-8]$/.test(e.code))goStair(Number(e.code.slice(-1))-5,clamp(1+Math.round(player.z/H),1,4));
 if(e.code==='KeyF')$('full').click();
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',release);
function update(dt){
 let p=player,has=k=>Number(keys.has(k));
 p.yaw+=(has('ArrowRight')-has('ArrowLeft'))*dt*1.71;
 p.pitch=clamp(p.pitch+(has('ArrowUp')-has('ArrowDown'))*dt*1.27,-1.44,1.4);
 let x=has('KeyD')-has('KeyA')+axis.x,y=has('KeyW')-has('KeyS')+axis.y;
 let k=(running||has('ShiftLeft')||has('ShiftRight')?6.15:2.94)*(flying?1.78:1)*dt/Math.max(1,Math.hypot(x,y));
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
 let a=p.x,b=p.y;if(flying)flyBy((c*x+s*y)*k,(c*y-s*x)*k,dt);else stepBy((c*x+s*y)*k,(c*y-s*x)*k);
 let delta=Math.hypot(p.x-a,p.y-b);
 if(!flying&&delta>0&&p.y<-.5&&p.y>-15&&p.pitch>.07&&Math.cos(p.yaw)>.92&&Math.abs(p.x)<4.3)p.pitch=Math.max(.07,p.pitch-delta*.024);
 if(flying||airborne)delta=0;
 step+=delta*4.21;
 energy+=(Math.min(1,delta*39)-energy)*Math.min(1,dt*12);
 ground+=(p.z-ground)*(1-Math.exp(-dt*22));
 for(const d of doors){
  const goal=d.open?d.swing:0,dir=goal-d.t;
  if(Math.abs(dir)<.001)continue;
  let next=Math.abs(dir)<=dt*2.46?goal:d.t+Math.sign(dir)*dt*2.46;
  if(!flying&&Math.abs(d.data[2]-p.z)<1.65&&doorDistance(p.x,p.y,d,next)<rad+.023){d.open=!d.open;if(d.open)d.swing=Math.sign(d.t)||1;continue}
  d.t=next;d.node.rotation.z=d.data[3]*next;
  if(d.t===goal)renderer.shadowMap.needsUpdate=true;
 }
 const elevation=jumpHeight(dt);
 camera.position.set(p.x,p.y,ground+p.eye+elevation+.022*Math.sin(step)*energy);
 camera.lookAt(p.x+s*Math.cos(p.pitch),p.y+c*Math.cos(p.pitch),camera.position.z+Math.sin(p.pitch));
 $('lookReal').hidden=flying||!roomAt(p.x,p.y,p.z)?.number;
 if(rearLens&&$('lookReal').hidden){rearLens=false;resize()}
 snowTick(dt);itemTick(dt);
 let name=flying?'自由飞行':placeName(),floor=flying?Math.round(ground+p.eye)+' m':Math.max(1,Math.round(p.z/H)+1)+'F';
 if(heading!==floor+name){$('place').textContent=name;$('floor').textContent=floor;heading=floor+name}
 prompt();if(!quiet&&!coarse)map();
}
function map(){
 let g=mini,p=player;
 g.clearRect(0,0,320,320);g.save();g.translate(160,160);g.scale(6.5,-6.5);g.translate(-p.x,-p.y);
 g.strokeStyle='#eaf1df66';g.lineWidth=.13;
 for(let i=-9;i<10;i++)g.strokeRect(i*2.72,-17.26,2.72,5.92);
 for(let i=-8;i<9;i++){g.fillStyle='#eee8';g.fillRect(i*5.28,-8.37,2,.13)}
 g.fillStyle='#e4cfaa99';g.fillRect(-4.8,-4.26,9.6,4.32);
 g.fillStyle='#eff2e1bd';g.fillRect(-22.8,0,45.6,44.7);
 g.fillStyle='#5f844d';g.fillRect(-12.75,7.85,25.5,27.9);
 g.fillStyle='#829b63';g.fillRect(-.66,7.85,1.32,27.9);
 g.fillStyle='#dbc9aa';g.beginPath();g.arc(0,21.8,3.08,0,6.29);g.fill();
 g.fillStyle='#425553';
 for(let x of [-22.7,15.6])for(let i=0;i<4;i++)g.fillRect(x,5.22+i*8.4,7.12,7.98);
 g.fillStyle='#297b72';
 for(const r of rooms)if(r.subject&&r.floor===1+Math.round(p.z/H)){
  let [x,y,a,b]=r.rect;g.fillRect(x,y,a-x,b-y)
 }
 g.fillStyle='#b67741';g.fillRect(4.85,38.92,8.4,5.72);
 if(p.z>6){g.fillStyle='#a0e983';for(const s of stations)if(Math.abs(s.z-p.z-1.415)<.4)g.fillRect(s.x-.24,s.y-.24,.48,.48)}
 g.fillStyle='#e4af65';g.fillRect(8,17,4.84,4.6);
 g.fillStyle='#584728';for(let i=0;i<5;i++)g.fillRect(8.73+.8*i,17.62,.24,3.44);
 for(const s of [-1,1])for(const north of [false,true]){
  g.save();if(north)g.translate(0,gate.north);g.scale(s,north?-1:1);g.fillStyle='#e4af65';g.fillRect(gate.start,.35,gate.outer-gate.start,4.3);
  g.fillStyle='#5e411e';g.fillRect(gate.start,gate.mid-.065,gate.end-gate.start,.13);
  for(let i=0;i<6;i++)g.fillRect(gate.start+.25+i*.53,.56,.169,3.88);
  g.restore();
 }
 g.fillRect(-3.55,-1.24,7.1,1.4);g.restore();
 g.save();g.translate(160,160);g.rotate(p.yaw);g.fillStyle='#f8d69855';g.beginPath();g.moveTo(0,0);g.arc(0,0,87,-2.17,-.97);g.fill();
 g.beginPath();g.moveTo(0,-22);g.lineTo(-14,14);g.lineTo(0,9);g.lineTo(14,14);g.closePath();g.strokeStyle='#17352c';g.lineWidth=5;g.stroke();g.fillStyle='#ffdf94';g.fill();g.restore();
}
function loop(now){
 let dt=clamp((now-last)/1000,0,.07);last=now;
 if(call&&!document.hidden)phoneFrame(now);
 else if(playing&&!document.hidden){update(dt);draw()}
 requestAnimationFrame(loop);
}
async function main(){
 try{
  $('startReal').disabled=false;await loadModel();initPlay();setupCalls();go(0);ground=player.z;update(0);draw();
  $('status').textContent='';$('walkStill').disabled=$('snowStart').disabled=$('enter').disabled=$('choose').disabled=$('toWalk').disabled=false;
  requestAnimationFrame(loop);
 }catch(e){console.error(e);failure('校园加载失败，请检查网络或用新版 Safari、Chrome 打开。')}
}
main();
