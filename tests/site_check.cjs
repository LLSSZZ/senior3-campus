const fs=require('fs'),path=require('path'),z=require('zlib'),assert0=require('node:assert/strict');
const dist=path.join(__dirname,'../docs');
const read=name=>fs.readFileSync(path.join(dist,name));
const unpack=name=>z.gunzipSync(read(name));
const meta=JSON.parse(unpack('campus.bin')),atlas=Object.assign({},...['marble.bin','silk-1.bin','silk-12.bin'].map(k=>JSON.parse(unpack(k))));
const materials=new Set();
let n=0;
for(const pack of meta.packs){
 let buf=unpack(pack.file), offset=0;
 assert0.equal(read(pack.file).length,pack.size)
 for(const [name,count,groups] of pack.parts){
  assert0.ok(!name.includes('石径与拼花'));
  assert0.equal(groups.reduce((a,b)=>a+b[1],0),count);
  for(const [m,c] of groups){
   assert0.ok(meta.mats[m],m);
   if(meta.mats[m].atlas)assert0.ok(atlas[meta.mats[m].atlas]);
   else if(meta.mats[m].uv)assert0.ok(meta.images[m]);
   if(name.includes('中国地图'))materials.add(m)
   assert0.equal(c%3,0)
  }
  const vals=new Float32Array(buf.buffer,buf.byteOffset+offset,count*5);
  for(let a=0;a<vals.length;a++)assert0.ok(Number.isFinite(vals[a]));
  offset+=count*20;n+=count/3;
 }
 assert0.equal(buf.length,offset);
}
assert0.ok(materials.size>=13);
const entries=meta.packs.flatMap(p=>p.parts);
const fronts=entries.filter(a=>a[0].startsWith('门扇 · 正门 '));
assert0.equal(fronts.length,6);
assert0.ok(fronts.every(a=>a[3]==='door' && a[2].some(([m,n])=>m==='光铬'&&n>1000)));
assert0.equal(entries.filter(a=>a[3]==='digit'&&a[2].some(([m,n])=>m==='白瓷字'&&n>0)).length,20);
assert0.ok(entries.some(a=>a[2].some(([m])=>m==='镀钛字面')));
assert0.ok(!entries.some(a=>a[2].some(([m])=>m==='ledText')));
console.log('Door pivots, raised lettering and movable numbers OK');
const grass=unpack('foliage.bin');
assert0.ok(grass.length>60000*4);
for(let i=0;i<grass.length;i+=4)assert0.ok(Math.hypot(grass.readInt16LE(i),grass.readInt16LE(i+2))>6179);
console.log('Streaming geometry, map and textures OK',n,'triangles',grass.length/4,'blades');
meta.parts=meta.packs.flatMap(p=>p.parts);
eval(read('walk.js').toString()+'\n'+fs.readFileSync(path.join(__dirname,'nav-test.js'),'utf8')+
'\nfor(const p of [[-13.51,28.94,11.34],[0,20.27,-.052],[5.44,15.2,-.123],[3.97,-8.09,-.70],[.397,4.041,0],[0,-16.15,-.70],[-.839,-11.296,-.70]])test(...p);');
