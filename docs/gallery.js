(() => {
 const byId=id=>document.getElementById(id);
 const dialog=byId('stills'), picture=byId('still'), links=byId('stillTabs');
 const scenes=[
  ['校前广场','plaza','教学楼两侧各十一面红色班旗和常绿树木'],
  ['左侧班旗','west','高三一班至十一班的红底金字班旗'],
  ['右侧班旗','east','高三十二班至二十二班的红底金字班旗'],
  ['旗面近景','wave','十二班的乘风破浪与十三班的心向山海'],
  ['风中金字','breeze','一班的敢为人先与二班的向阳而生'],
  ['正门全景','entrance','高三级部弧形楼面与雨棚金字'],
  ['玻璃门廊','portal','立体金字下的玻璃门、灯笼与花岗岩台阶'],
  ['门前路灯','lamp','双杆悬挑路灯与黑黄路沿'],
  ['倒计时','days','中庭前的拼字雕塑与高考倒计时'],
  ['云石中庭','court','中庭草坪上的大理石中国地图和彩嵌石径'],
  ['地图俯瞰','map','洗米石圆盘中的分省云石拼片'],
  ['西廊日光','hall','四楼教室前的拼接石板与窗影'],
  ['庭前远望','garden','从桧柏与弧形回廊之间望向北廊']
 ];
 let current=0;
 function select(i){
  current=(i+scenes.length)%scenes.length;
  const [,file,desc]=scenes[current];
  picture.alt=desc;
  byId('fullStill').href=picture.src='./'+file+'-4k.webp?v=flags22';
  links.children[current].scrollIntoView?.({block:'nearest',inline:'nearest'});
  [...links.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(k===current)));
 }
 scenes.forEach(([label],i)=>{
  const button=document.createElement('button');
  button.textContent=label;button.onclick=()=>select(i);links.appendChild(button);
 });
 byId('showStills').onclick=()=>{select(current);dialog.showModal()};
 byId('closeStills').onclick=()=>dialog.close();
 dialog.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(current+(e.key==='ArrowRight'?1:-1))}
 });
 byId('walkStill').onclick=()=>{
  dialog.close();setWinter(false);
  const shots=[
   [0,0,-21.81,0,.192],
   [16,-18.59,-10.24,0,.104],
   [17,18.59,-10.24,0,.104],
   [17,14.667,-6.514,.36,.389],
   [16,-14.802,-6.91,-.324,.355],
   [0,0,-16.15,0,.178],
   [0,-.839,-11.296,.103,.088],
   [0,3.97,-8.09,.27,.022],
   [5,.397,4.041,.173,-.12],
   [6,2.9,13.98,-.36,-.18],
   [6,0,20.27,0,-.85],
   [4,-13.51,28.94,-2.83,-.214],
   [6,5.44,15.2,-.65,-.1]
  ];
  const [spot,x,y,yaw,pitch]=shots[current];
  travel(spot);
  Object.assign(player,{x,y,yaw,pitch});
  ground=player.z=floorZone(x,y,player.z)??player.z;
 };
})();
