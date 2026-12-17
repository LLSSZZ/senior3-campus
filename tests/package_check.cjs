const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),z=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dist=path.join(root,'docs');
const read=n=>fs.readFileSync(path.join(dist,n));
const html=fs.readFileSync(path.join(root,'build','index.html'),'utf8');
const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/gi),m=>m[1]);
assert.ok(scripts.length>=9);
for (const src of scripts)new vm.Script(src);
for(const n of fs.readdirSync(dist)){
 const data=read(n);
 assert(data.length<2e6,n);
 if(n.endsWith('.js'))new vm.Script(data.toString());
 if(/\.(bin|webp)$/.test(n))assert(html.includes(data.toString('base64')),n);
}
const meta=JSON.parse(z.gunzipSync(read('campus.bin')));
function galleryTest(js,offline){
 const dom={};
 function element(){return {children:[],setAttribute(){},addEventListener(){},close(){},showModal(){},appendChild(el){this.children.push(el)}}}
 const document={createElement:element,getElementById(id){return dom[id]??=element()}};
 const ctx={document,meta,atob,URL,Blob,assert,setWinter(){},console};
 vm.createContext(ctx);
 const code=read('walk.js').toString()+'\n'+`
 gate=meta.gate;rooms=meta.rooms;obstacles=meta.blocks;
 doors=meta.packs.flatMap(p=>p.parts).filter(a=>a[3]==='door').map(a=>({data:a[4],t:+!!a[4][5]}));
 let ground=0;
 function travel(i){go(i)}
 `+js+'\n'+`
 function arrived(){assert(allowed(player.x,player.y,player.z)!==null)}
 `;
 vm.runInContext(code,ctx);
 assert.equal(dom.stillTabs.children.length,13);
 dom.showStills.onclick();
 for(const btn of dom.stillTabs.children){
   btn.onclick();assert(dom.still.alt);
   if(offline)assert(dom.still.src.startsWith('blob:'));
   else assert(fs.existsSync(path.join(dist,dom.still.src.split('?')[0])));
   dom.walkStill.onclick();ctx.arrived();
 }
}
galleryTest(read('gallery.js').toString(),false);
galleryTest(scripts.find(s=>s.includes('const stillFiles=')),true);
console.log('Static and offline syntax, all embedded assets, 13 gallery views and walk-in positions OK');
