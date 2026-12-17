// Run the viewer's real input handlers and camera loop without drawing WebGL.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(path.join(__dirname,'../docs'));
const read=n=>fs.readFileSync(path.join(dist,n));
const meta=JSON.parse(require('node:zlib').gunzipSync(read('campus.bin')));
const THREE=require(path.join(dist,'three.min.js'));
const controls={},listeners={},noop=()=>{};
function element(){
 const flags=new Set();
 return {classList:{add:s=>flags.add(s),remove:s=>flags.delete(s),toggle:noop,contains:s=>flags.has(s)},
         addEventListener:noop,style:{},children:[],dataset:{},getContext:noop,appendChild(e){this.children.push(e)},setAttribute:noop};
}
const $=id=>controls[id]??=element();
const ctx=vm.createContext({assert,console,meta,THREE,$,listeners,canvas:element(),innerWidth:390,
 window:{addEventListener(k,f){listeners[k]=f}},document:{createElement:element,addEventListener:noop},
 isHandheld:true,hq:true,performance,requestAnimationFrame:noop,clearTimeout:noop,setTimeout:noop,
 resize:noop,facingPhone:noop,call:null,renderer:{shadowMap:{}},camera:new THREE.PerspectiveCamera(),
 classFlags:meta.classFlags,printCount:0});
for(const file of ['walk.js','winter.js','play.js','game.js']){
 const src=read(file).toString().replace(/\nmain\(\);\s*$/,'');
 vm.runInContext(src,ctx,{filename:file});
}
vm.runInContext(`
createWinter=()=>{flakes={material:{uniforms:{time:{value:0},pixelHeight:{value:0}}}};printMap=()=>printCount++};
initPlay();
rooms=meta.rooms;obstacles=meta.blocks;gate=meta.gate;
doors=meta.packs.flatMap(p=>p.parts).filter(a=>a[3]==='door').map(a=>({data:a[4],t:+!!a[4][5],open:a[4][5],swing:1}));
const down=(code='Space',repeat=false)=>{
 let prevented=false;listeners.keydown({code,repeat,preventDefault(){prevented=true}});return prevented;
};
const up=(code='Space')=>listeners.keyup({code});
const ticks=(n,dt=1/60)=>{for(let i=0;i<n;i++)update(dt)};
const height=()=>camera.position.z-ground-player.eye;
const nearZero=v=>assert.ok(Math.abs(v)<.00001,String(v));
assert(!down()&&!airborne);
for(const fps of [20,30,60,120]){
 travel(0);update(0);assert(down());assert(airborne);
 let max=0;
 for(let i=1;i<=fps;i++){
  update(1/fps);max=Math.max(max,height());
  if(i===Math.round(fps/4)){const start=jumpTime;down();$('jump').onclick();assert.equal(jumpTime,start)}
  assert(down('Space',true));
 }
 assert(max>.49&&max<.50);assert(!airborne);nearZero(height());up();
}
console.log('Space, 20–120 FPS, single jump per press, peak and landing OK');
travel(0);$('run').onclick();down('KeyW');$('jump').onclick();ticks(19);
assert(height()>.48);assert(player.y>-15.3);assert.equal(player.z,-.7);up('KeyW');ticks(65);
assert(!airborne);nearZero(height());$('run').onclick();
down();ticks(6);down('KeyV');assert(flying&&!airborne&&$('jump').hidden);up();
let z=player.z;down();ticks(12);assert(player.z>z+.95&&!airborne);up();ticks(2);z=player.z;ticks(8);assert.equal(z,player.z);
$('fly').onclick();assert(!flying&&!$('jump').hidden);assert.equal(player.z,-.7);
down();ticks(5);travel(4);update(0);assert(!airborne);assert.equal(player.z,3*H);nearZero(height());
down();ticks(9);showMenu(true);assert(!airborne&&!down());$('back').onclick();assert(!playing&&!airborne);
travel(0);$('pack').open=true;assert(!down()&&!airborne);$('pack').open=false;
console.log('Touch, running, flying, landing, travel and menu reset OK');
travel(6);snowfall.value=1;update(0);const prints=printCount;
down('KeyW');down();ticks(32);assert(printCount===prints);ticks(10);assert(printCount>prints);up('KeyW');up();
snowfall.value=0;
travel(0);player.y=-4.56;down('KeyW');down();ticks(60);up('KeyW');up();
assert(Math.abs(player.z)<.01&&!airborne);assert(player.y>-2);
travel(0);player.x=5.72;player.y=6.3;player.z=ground=0;down('KeyW');down();ticks(60);
assert(player.y>7.4&&player.y<7.5&&!airborne);assert.equal(player.z,0);
console.log('Airborne snow, stairs and wall collisions OK');
`,ctx);
