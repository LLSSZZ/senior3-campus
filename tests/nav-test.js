gate=meta.gate;rooms=meta.rooms;obstacles=meta.blocks; doors=meta.parts.filter(p=>p[3]==='door').map(p=>({data:p[4],t:+!!p[4][5]}));
console.log(doors.length,obstacles.length)
function test(x,y,z){
 let h=allowed(x,y,z);
 if(h===null) throw Error('Blocked',x,y,z,'height',floorZone(x,y,z),obstacles.filter(b=>x>b[0]-rad&&x<b[1]+rad&&y>b[2]-rad&&y<b[3]+rad&&z+.24<b[5]&&z+1.78>b[4]));
}
for(let s of spots)test(...s)
function check(x,y,z){stepBy(x-player.x,y-player.y); if(Math.hypot(x-player.x,y-player.y,z-player.z)>.125){console.log('missed',[x,y,z],player);throw Error('miss')}}
go(0);check(0,4,0);check(0,22,0);check(0,37,0);check(14,37,0);check(14,18.12,0)
for(let f=0;f<4;f++){
 const h=f*H;
 if(f){check(14,18.12,h-H);check(8.35,18.12,h-H/2);check(8.35,20.42,h-H/2);check(14,20.42,h)}
 for(let [x,y] of [[14,6.3],[-14,6.3],[-14,37],[14,37],[14,18.12]])check(x,y,h)
 console.log(f,'loop OK')
}
for(let f=3;f>0;f--){
 check(14,20.42,f*H);check(8.35,20.42,(f-.5)*H);check(8.35,18.12,(f-.5)*H);check(14,18.12,(f-1)*H)
}
console.log('descent OK')
const expected=[[1,7,'政治','历史'],[8,14,'数学','物理'],[15,21,'语文','化学'],[22,29,'英语','生物']];
const assert=require('node:assert/strict');
assert.equal(rooms.length,38);assert.equal(doors.length,73);
assert.deepEqual(expected,meta.floors);
for(const [i,[first,last,...subjects]] of expected.entries()){
 const rs=rooms.filter(r=>r.floor===i+1);
 assert.deepEqual(rs.filter(r=>r.number).map(r=>r.number).sort((a,b)=>a-b),Array.from({length:last-first+1},(_,j)=>first+j));
 assert.deepEqual(rs.filter(r=>r.subject).map(r=>r.subject).sort(),subjects.sort());
 for(const r of rs)test(...r.spot)
}
let visits=0;
for(const d of doors){
 if(d.data[4].includes('正门'))continue;
 const [a,b,z,angle,name]=d.data,seg=segmentDoor(d,0);
 const x=(a+seg[2])/2,y=(b+seg[3])/2,dx=-Math.sin(d.data[8]),dy=Math.cos(d.data[8]);
 const start=[x-1.35*dx,y-1.35*dy,z];
 test(...start);
 Object.assign(player,{x:start[0],y:start[1],z});d.t=0;
 stepBy(2.32*dx,2.32*dy);assert.ok((player.x-x)*dx+(player.y-y)*dy<0,'closed '+name);
 d.t=1;check(x+dx*.91,y+dy*.91,z);
 assert.equal(placeName(),name.split(' · ')[0]);
 check(...start);visits++;
}
assert.equal(visits,67);
console.log('all room labels and destinations, 58 classroom doors and 8 office doors and 1 hall door OK');
for(let n=0;n<100;n++){
 let visible=meta.parts.filter(p=>p[3]==='digit'&&Math.floor(n/p[4][0])%10===p[4][1]);
 assert.equal(visible.length,2);assert.equal(visible.reduce((a,p)=>a+p[4][0]*p[4][1],0),n)
}
console.log('00 to 99 OK')
// Walk each classroom's central aisle both directions, from the rear camera to the lectern.
for(const r of rooms.filter(r=>r.number)){
 const [x0,y0,x1,y1]=r.rect,west=r.wing==='西廊';
 const x=(x0+x1)/2,gap=r.number===1?.35:.806,by=west?y0+gap:y1-gap,fy=west?y1-1.59:y0+1.59,h=(r.floor-1)*H;
 go(7,r);test(player.x,player.y,player.z);assert.equal(placeName(),r.name);
 assert.ok(Math.abs(player.y-by)<.001&&(west?1:-1)*Math.cos(player.yaw)>.99);
 check(x,fy,h);check(x,by,h);assert.equal(placeName(),r.name);
}
console.log('29 central aisles OK');

// Test all four complete routes, both directions, with their original classrooms.
const twentyFive=rooms.find(r=>r.number===25);
assert.equal(twentyFive.wing,'西廊');assert.equal(twentyFive.floor,4);
assert.ok(Math.hypot(twentyFive.spot[0]+14.25,twentyFive.spot[1]-37.58)<.01);
for(const north of [false,true])for(const side of [-1,1]){
 const label=north?(side===1?'东侧内梯':'西侧内梯'):(side===1?'正门右梯':'正门左梯');
 const at=(x,y,z)=>check(x*side,y,z);
 const a=north?gate.north-1.42:1.42,b=north?gate.north-3.58:3.58;
 go(0);check(0,1.42,0);
 if(north){check(0,37,0);at(14.1,37,0)}
 at(14.1,a,0);
 assert.equal(allowed(side*gate.start,b,0),null);
 assert.equal(allowed(side*gate.start,a,3*H),null);
 for(let f=0;f<3;f++){
  const z=f*H;
  at(14.1,a,z);at(18.15,a,z+H*.25);assert.equal(placeName(),label);
  stepBy(0,b-a);
  assert.ok(north?player.y>gate.north-gate.mid+.24:player.y<gate.mid-.24);
  at(18.15,a,z+H*.25);
  at(21.07,a,z+H*.5);at(21.07,b,z+H*.5);at(18.15,b,z+H*.75);at(14.1,b,z+H);
  at(14.1,north?37:6.3,z+H);at(14.1,b,z+H);
 }
 const room=north?(side<0?25:26):(side<0?22:29);
 const doorName='高三（'+room+'）班';
 const d=doors.find(t=>t.data[4]===doorName+' · '+(north===(side<0)?'前门':'后门'));
 d.t=1;
 const center=segmentDoor(d,0),y=(center[1]+center[3])/2;
 at(14.1,y,3*H);at(16.44,y,3*H);assert.equal(placeName(),doorName);
 at(14.1,y,3*H);at(14.1,b,3*H);
 for(let f=3;f>0;f--){
  const z=f*H;
  at(14.1,b,z);at(18.15,b,z-H*.25);at(21.07,b,z-H*.5);at(21.07,a,z-H*.5);
  at(18.15,a,z-H*.75);at(14.1,a,z-H);
 }
 if(north){at(14.1,37,0);at(0,37,0)}
 at(0,1.42,0);check(0,-10,-.7);console.log(label,'1F-4F-1F, landings, guards and room',room,'OK');
}
