const assert=require('node:assert/strict'),z=require('node:zlib'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dist=path.join(__dirname,'../docs');
const read=n=>fs.readFileSync(path.join(dist,n));
const unpack=n=>JSON.parse(z.gunzipSync(read(n)));
const meta=unpack('campus.bin'),labels=meta.classFlags,images={...unpack('silk-1.bin'),...unpack('silk-12.bin')};
const batch=meta.packs.flatMap(p=>p.parts),unique=new Set(),surface={},items={};
assert.equal(labels.length,22);assert.equal(Object.keys(images).length,22);
assert.equal(batch.filter(a=>a[0].startsWith('班旗 · ')).length,22);
assert(!batch.find(a=>a[0]==='正门 · 花岗岩台阶')[2].some(m=>m[0]==='red'));
for(const [i,word,img,x,y] of labels){
 assert.equal(word.length,4);unique.add(word);
 assert(meta.mats[img].atlas===img);
 assert.equal(Buffer.from(images[img],'base64').toString('ascii',8,12),'WEBP');
 const item=batch.filter(a=>a[2].some(m=>m[0]===img));
 assert.equal(item.length,1);assert(item[0][0].includes(word));
 if(i<12){assert.equal(x,-labels[i+10][3]);assert.equal(y,labels[i+10][4])}
 assert(meta.blocks.some(a=>x>=a[0]&&x<=a[1]&&y>=a[2]&&y<=a[3]));
 surface[img]={map:{image:{src:images[img]}}};
}
assert.equal(unique.size,22);assert(!meta.instances['桧柏'].some(([x,y])=>y<0&&Math.abs(x)<22.6));
const $=k=>items[k]??=( {hidden:true,open:false,showModal(){this.open=true},close(){this.open=false;this.onclose()}} );
const ctx={$,surface,classFlags:labels,playing:true,active:true,quiet:false,release(){},lock(){}};
const game=read('game.js').toString();
vm.runInNewContext(game.slice(game.indexOf('let flagAt='),game.indexOf('function prompt()')),ctx);
for(const [i,word,img,x,y] of labels){
  assert.equal(ctx.flagInSight(x+Math.sign(x)*.31,y-3.8,-.70,0).flag,i);
  ctx.showFlag(i-1);assert.equal($('unfurled').src,images[img]);
  assert.equal($('unfurled').alt,'高三（'+i+'）班　'+word);assert.equal($('flagView').open,true);
}
$('flagNext').onclick();assert.equal($('flagOrder').textContent,'1 / 22');
$('flagPrevious').onclick();assert.equal($('flagOrder').textContent,'22 / 22');
$('flagClose').onclick();assert(ctx.playing&&!$('flagView').open);
console.log('22 individual prints, symmetric mounting, pole collision, near views and class switch OK');
const THREE=require(path.join(dist,'three.min.js'));
const scene=read('scene.js').toString();
const wind={matchMedia:()=>({matches:false})};
vm.runInNewContext(scene.slice(scene.indexOf('const flagTime='),scene.indexOf('const surface=')),wind);
const shader={uniforms:{},vertexShader:THREE.ShaderLib.phong.vertexShader,fragmentShader:THREE.ShaderLib.phong.fragmentShader};
wind.silk(shader);assert(shader.fragmentShader.includes('vec4 ink=')&&shader.fragmentShader.includes('Radiance*=ink.rgb')&&shader.vertexShader.includes('ripple*fly'));assert(shader.uniforms.flagTime);
console.log('Shader inserts for two-sided lettering and wind OK');

const walk=read('walk.js').toString();
vm.runInNewContext(walk+`
for(const [n,side] of [[16,'左侧班旗'],[17,'右侧班旗']]){
 go(n);assert.equal(placeName(),side);assert(flagInSight(player.x,player.y,player.z,player.yaw));
}`,{assert,flagInSight:ctx.flagInSight});
console.log('Left and right destinations available');
