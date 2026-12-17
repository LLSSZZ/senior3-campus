// World axes are Blender's X, Y and Z. Lengths in metres.
const H=3.78, rad=.202, clamp=(a,b,c)=>Math.max(b,Math.min(a,c));
const player={x:0,y:-12,z:-.7,yaw:0,pitch:.28,eye:1.61};
let obstacles=[],doors=[],rooms=[],gate;
function roomAt(x,y,z){return rooms.find(r=>{const [a,b,c,d]=r.rect;return r.floor===1+Math.round(z/H)&&x>a&&x<c&&y>b&&y<d})}
function segmentDoor(d,t){
 const [x,y,z,angle,name,opened,w,sign,axis]=d.data, a=axis+angle*t;
 return [x,y,x+sign*w*Math.cos(a),y+sign*w*Math.sin(a),z];
}
function doorDistance(x,y,d,t){
 const [a,b,c,e]=segmentDoor(d,t),dx=c-a,dy=e-b,f=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0,1);
 return Math.hypot(x-(a+dx*f),y-(b+dy*f));
}
// Mirrored dogleg stairs at both ends of the entrance hall and north corridor.
// Keep the two flights separate until the player clears the end of the centre rail.
function gateHeight(ax,y,z,f){
 const {start,end,mid,outer}=gate,inner=mid-y,upper=inner<0;
 if(y<.63||y>4.37||ax>outer-.275)return null;
 if(ax<end+rad+.09&&Math.abs(inner)<rad+.109)return null;
 if(ax<start){
  if((f===0&&upper)||(f===3&&!upper))return null;
  return f*H;
 }
 const t=clamp((ax-start)/(end-start),0,1);
 const phase=upper?1-.5*t:.5*t;
 const base=Math.round(z/H-phase);
 if(base<0||base>2)return null;
 return H*(base+phase);
}
function floorZone(x,y,z){
 let f=clamp(Math.round(z/H),0,3),h=f*H,abs=Math.abs(x);
 if(abs>22.5||y>44.34||y< -22.5)return null;
 if(y<-.05&&z<.4){
  if(y> -1.72&&abs<3.48)return 0;
  if(abs>5.69||y< -4.36+.013*x*x)return -.7;
  let step=clamp(Math.floor((y+4.348-.014*x*x)/.321),0,4);
  if(abs>5.63-step*.127)return -.7;
  return -.56+step*.14;
 }
 if(y<-.01&&abs>6.7)return null;
 // Six risers beside both seating banks meet the south doorway at grade.
 if(f===0&&x>4.85&&x<13.25&&y>38.92&&y<44.68){
  if(x>11.08)return .012;
  return Math.min(6,1+Math.floor((11.08-x)/.97))*.14;
 }
 if(abs>gate.start-rad-.084){
  if(y>=-.01&&y<5)return gateHeight(abs,y,z,f);
  if(y>38.6)return gateHeight(abs,gate.north-y,z,f);
 }
 // The centre handrail splits the two flights. Select by height on the nearest storey.
 if(x<12.75&&x>6.85&&y>16.87&&y<21.73){
  if(x<9.45 && Math.hypot(x-9.45,y-19.3)>2.02)return null;
  if(y<17.285||y>21.315||(x>9.13&&Math.abs(y-19.3)<.254))return null;
  let u=clamp((12.75-x)/3.30,0,1),q=(y<19.30?u:2-u)*.5;
  let base=Math.round(z/H-q);
  if(base<0||base>2)return null;
  return (base+q)*H;
 }
 if(f>0&&abs<12.75&&y>7.85&&y<35.75){
  const bays=x<0?[9.68,17.55,26,33.53]:[33.30,26.23,10.20];
  if(!bays.some(c=>Math.hypot(12.75-abs,c-y)<1.63))return null;
 }
 if(f===0&&abs<12.5&&y>8.1&&y<35.51){
  if(Math.hypot(x,y-21.8)<3.09)return -.052;
  return Math.abs(x)<.41?-.08:-.123;
 }
 return h;
}
function allowed(x,y,z){
 let h=floorZone(x,y,z);
 if(h===null||Math.abs(h-z)>.258)return null;
 for(const b of obstacles){
  if(h+.24>=b[5]||h+1.78<=b[4]||x<b[0]-rad||x>b[1]+rad||y<b[2]-rad||y>b[3]+rad)continue;
  if((x-clamp(x,b[0],b[1]))**2+(y-clamp(y,b[2],b[3]))**2<rad*rad)return null;
 }
 for(const d of doors)if(Math.abs(h-d.data[2])<1.72&&doorDistance(x,y,d,d.t)<rad+.037)return null;
 return h;
}
function stepBy(dx,dy){
 let p=player,n=Math.ceil(Math.hypot(dx,dy)/.063);
 for(let i=0;i<n;i++){
  let h=allowed(p.x+dx/n,p.y,p.z);
  if(h!==null){p.x+=dx/n;p.z=h}
  h=allowed(p.x,p.y+dy/n,p.z);
  if(h!==null){p.y+=dy/n;p.z=h}
 }
}
function placeName(){
 const {x,y,z}=player,abs=Math.abs(x),f=clamp(Math.round(z/H),0,3);
 if(z<0&&y<-.1&&y> -9&&abs>14.3)return x<0?'左侧班旗':'右侧班旗';
 if(z<0&&y<-.1)return '校前广场';
 if(abs>gate.start-.27&&y>38.6)return x<0?'西侧内梯':'东侧内梯';
 if(abs>13.33&&y>38.92)return x<0?(f===3?'25 班前内梯':'西侧内梯入口'):'东侧内梯入口';
 if(abs>gate.start-.27&&y>0&&y<5)return x>0?'正门右梯':'正门左梯';
 if(abs>12.74&&y>.01&&y<5)return x>0?'右梯入口':'左梯入口';
 if(x>=6.85&&x<=12.75&&y>16.87&&y<21.73)return '半圆楼梯';
 if(y<7.82&&abs<12.76)return y<4.92?'弧形门厅':'南侧连廊';
 const room=roomAt(x,y,z);if(room)return room.name;
 if(y>35.77&&abs<15.6||y>38.6)return '北侧连廊';
 if(f===0&&abs<12.73&&y>7.82&&y<35.77)return '中庭花园';
 return x<0?'西侧走廊':'东侧走廊';
}
const spots=[
 [0,-17.15,-.70,0,.315,'校前广场'],
 [14.14,14.46,0,-.33,.025,'一层 · 楼梯口'],
 [-13.94,22.69,H,-2.972,-.15,'二层 · 西廊'],
 [7.56,36.18,2*H,-2.864,-.13,'三层 · 观景廊'],
 [14.04,24.74,3*H,-1.996,-.245,'四层 · 东廊'],
 [.48,5.11,0,.321,-.14,'倒计时'],
 [.03,16.65,-.08,0,-.304,'中庭 · 中国地图'],
 [-19.16,5.35,.016,-.0038,-.145,'教室后排'],
 [-14.1,3.58,3*H,-Math.PI/2,-.39,'四楼左梯'],
 [14.1,3.58,3*H,Math.PI/2,-.39,'四楼右梯'],
 [-14.1,1.42,0,-Math.PI/2,.168,'一楼左梯'],
 [14.1,1.42,0,Math.PI/2,.168,'一楼右梯'],
 [-14.47,40.02,3*H,-Math.PI/2,-.39,'25 班前内梯'],
 [14.47,40.02,3*H,Math.PI/2,-.39,'对面内梯'],
 [-14.47,42.18,0,-Math.PI/2,.168,'一楼西侧内梯'],
 [14.47,42.18,0,Math.PI/2,.168,'一楼东侧内梯'],
 [-16.47,-7.46,-.70,-.218,.321,'左侧班旗'],
 [16.47,-7.46,-.70,.218,.321,'右侧班旗']
];
function go(n,rearRoom){
 let [x,y,z,yaw,pitch]=spots[n];
 if(n===7&&rearRoom?.number){
  const [a,b,c,d]=rearRoom.rect,west=rearRoom.wing==='西廊';
  const gap=rearRoom.number===1?.35:.806;
  x=(a+c)/2;y=west?b+gap:d-gap;z=(rearRoom.floor-1)*H+.016;
  if(!west)yaw+=Math.PI;
 }
 Object.assign(player,{x,y,z,yaw,pitch});
}

