const $=id=>document.getElementById(id);
const isHandheld=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1;
const canvas=$('view'),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(65,1,.06,175);
camera.up.set(0,0,1);
const renderer=new THREE.WebGLRenderer({canvas,antialias:!isHandheld,powerPreference:'high-performance',preserveDrawingBuffer:false});
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
const sun=new THREE.DirectionalLight(0xffefcf,2.76);
sun.target.position.set(0,13,0);sun.position.set(25,-16,49);
sun.castShadow=true;
sun.shadow.mapSize.setScalar(isHandheld?2048:4096);
Object.assign(sun.shadow.camera,{near:.5,far:119,left:-40,right:40,top:40,bottom:-40});
sun.shadow.normalBias=.023;sun.shadow.bias=-.00024;
sun.shadow.camera.updateProjectionMatrix();
const ambient=new THREE.HemisphereLight(0xd7eaff,0xffdfca,1.63);
ambient.position.set(0,0,12);
const fill=new THREE.AmbientLight(0xfff7ef,.29);
scene.add(sun,sun.target,ambient,fill);
scene.fog=new THREE.FogExp2(0xddefef,.0067);
const sky=new THREE.Mesh(new THREE.SphereGeometry(146,48,24),new THREE.ShaderMaterial({
 uniforms:{winter:snowfall},side:THREE.BackSide,depthWrite:false,
 vertexShader:`varying vec3 vSky;
 void main(){vSky=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 vSky; uniform float winter;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54);}
 float noise(vec2 p){vec2 v=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(v),hash(v+vec2(1,0)),f.x),mix(hash(v+vec2(0,1)),hash(v+vec2(1,1)),f.x),f.y);}
 void main(){vec3 d=normalize(vSky);
 vec3 c=mix(vec3(.96,1.06,1.13),vec3(.095,.398,.92),pow(clamp(d.z*1.19,0.,1.),.51));
 vec2 p=d.xy/(max(.01,d.z)+.04)*2.76;
 float f=noise(p)*.5+noise(p*2.4)*.24+noise(p*5.6)*.16+noise(p*14.)*.07+noise(p*36.)*.03;
 c=mix(c,vec3(1.13,1.19,1.24),smoothstep(.54,.74,f)*.8*smoothstep(.0,.2,d.z));
 float sun=max(dot(d,normalize(vec3(25,-29,49))),0.);
 gl_FragColor=vec4(c+vec3(1.,.915,.767)*(.5*pow(sun,21.)+6.*pow(sun,650.)+16.*pow(sun,39000.)),1.);
 if(winter>.5){
   vec3 overcast=mix(vec3(.445,.404,.465),vec3(.137,.155,.232),pow(clamp(d.z,0.,1.),.45));
   gl_FragColor.rgb=overcast*(.985+(.32*f-.15)*smoothstep(.01,.24,d.z));
 }
 #include <colorspace_fragment>
 }`
}));
scene.add(sky);
const atlasCache=new Map();
const flagTime={value:0},stillAir=matchMedia('(prefers-reduced-motion: reduce)').matches;
let classFlags=[];
function waveCloth(shader){
 shader.uniforms.flagTime=flagTime;
 shader.vertexShader='uniform float flagTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float fly=position.x>0.?uv.x:1.-uv.x;
    float stream=flagTime*2.13-6.41*fly+.8*uv.y+.69*abs(position.x);
    float ripple=.052*sin(stream)+.014*sin(1.81*stream+2.7*uv.y);
    transformed.y+=ripple*fly;
    transformed.x+=sign(position.x)*.42*ripple*fly;
    transformed.z+=fly*fly*.026*cos(stream+.6);`);
}
function silk(shader){
 waveCloth(shader);
 // Double-sided print with legible lettering on the reverse.
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 faceUV=vec2(gl_FrontFacing?vMapUv.x:1.-vMapUv.x,vMapUv.y);
   vec4 ink=texture2D(map,faceUV);
   diffuseColor*=ink;
 `).replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=ink.rgb;');
}
const surface={}, textures=[],loader=new THREE.TextureLoader();
function setupMaterial(name,m,img){
 const glass=m.opacity<1;
 let mat=new THREE.MeshPhongMaterial({color:'#'+m.color,side:THREE.DoubleSide,flatShading:true,
  specular:new THREE.Color().setScalar(.019+.41*m.m),shininess:Math.max(5,(1-m.r)**3*174),
  emissive:new THREE.Color('#'+m.color).multiplyScalar(m.emit),transparent:glass,opacity:m.opacity,depthWrite:!glass});
 if(img){
  let t;
  if(m.atlas&&atlasCache.has(m.atlas))t=atlasCache.get(m.atlas);
  else textures.push(new Promise((ok,bad)=>{
   const mime=img.startsWith('UklGR')?'image/webp':'image/jpeg';
   t=loader.load('data:'+mime+';base64,'+img,()=>ok(),undefined,()=>bad(Error('贴图加载失败')));
  }));
  if(m.atlas)atlasCache.set(m.atlas,t);
  t.colorSpace=THREE.SRGBColorSpace;
  if(m.uv>0)t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.anisotropy=m.atlas?Math.min(renderer.capabilities.getMaxAnisotropy(),8):3;mat.map=t;if(m.emit>0)mat.emissiveMap=t;
  if(name==='草甸'||name==='卵石骨料'){mat.bumpMap=t;mat.bumpScale=name==='草甸'?.038:.012}
  if(name==='tile'){mat.specular.setScalar(.143);mat.shininess=64;mat.defines={POLISHED_STONE:1}}
  if(['front','brick','parapet','wainscot','tile','stone','pave','road','lawn'].includes(name)){mat.bumpMap=t;mat.bumpScale=name==='lawn'?.036:.006}
 }
 if(name==='镀钛字面'||name==='白瓷字'||name==='金字侧边'){
  mat.specular.setScalar(name==='白瓷字'?.028:.13);
  mat.polygonOffset=true;mat.polygonOffsetFactor=-1;mat.polygonOffsetUnits=-1;
 }
 if(m.atlas==='洗米石'&&name!=='卵石骨料'){mat.bumpMap=mat.map;mat.bumpScale=.005}
 if(glass){mat.forceSinglePass=true;mat.opacity=name==='reflect'?.27:name==='milk'?.71:.182}
 if(!glass&&m.emit<.3){
  mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 atWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvec4 pWorld=vec4(transformed,1.);\n#ifdef USE_INSTANCING\npWorld=instanceMatrix*pWorld;\n#endif\natWorld=(modelMatrix*pWorld).xyz;');
   shader.fragmentShader='varying vec3 atWorld;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
    float layer=mod(atWorld.z+.015,3.78);
    float slab=1.-smoothstep(.0,.63,min(layer,abs(3.49-layer)));
    float wall=1.-smoothstep(0.,.53,abs(abs(atWorld.x)-15.6));
    float ends=1.-smoothstep(0.,.49,min(abs(atWorld.y-7.75),abs(atWorld.y-35.79)));
    float interior=step(-.02,atWorld.z)*step(-.1,atWorld.y)*step(abs(atWorld.x),22.9);
    
    float verticality=1.-abs(dot(normal,mat3(viewMatrix)*vec3(0.,0.,1.)));
    float edge=mix(max(wall,ends),slab,verticality);
    reflectedLight.indirectDiffuse*=1.-interior*(.36*edge+.12*step(2.86,layer));
    #ifdef POLISHED_STONE
      // Reflect the window bays across the floor using a local plane intersection.
      vec3 viewDir=normalize(atWorld-cameraPosition);
      vec3 reflected=reflect(viewDir,vec3(0.,0.,1.));
      float sideSign=sign(atWorld.x);
      float edgeX=abs(atWorld.x);
      if(edgeX>12.69 && edgeX<15.61 && atWorld.y>5. && atWorld.y<38.6 && verticality<.1){
        float rayX=reflected.x*sideSign;
        float hit=((rayX>0.?15.57:12.75)-edgeX)/(abs(rayX)<.001?.001:rayX);
        vec2 bay=vec2(atWorld.y+hit*reflected.y,hit*reflected.z);
        float along=mod(atWorld.x<0.?bay.x-5.:38.6-bay.x,8.4);
        float mask=1.-smoothstep(.81,1.14,abs(abs(along-4.2)-1.1));
        float glazing=smoothstep(.87,1.45,bay.y)*(1.-smoothstep(2.77,3.23,bay.y));
        float column=smoothstep(.13,.44,abs(along-4.1));
        float angle=pow(1.-abs(viewDir.z),3.);
        float reflectAmt=(rayX>0.?mask*.74:column)*glazing*step(0.,hit)*step(5.,bay.x)*step(bay.x,38.6);
        reflectedLight.indirectDiffuse*=.81+.15*smoothstep(0.,.55,min(15.6-edgeX,edgeX-12.75));
        reflectedLight.indirectSpecular+=vec3(1.,.989,.91)*reflectAmt*(.042+.29*angle)*(.5+diffuseColor.r);
      }
    #endif
    float across=abs(atWorld.x)-15.60;
    if(across>=0. && across<=7.18 && atWorld.y>5. && atWorld.y<38.60 && atWorld.z>0. && atWorld.z<14.98) {
     float along=mod(atWorld.x<0.?atWorld.y-5.:38.60-atWorld.y,8.4);
     vec3 surfaceN=normalize(normal*mat3(viewMatrix));
     float facing=sign(atWorld.x)*surfaceN.x;
     float sunlit=.5+.5*facing;
     float windowLight=smoothstep(3.45,7.,across);
     float shade=.72+.29*sunlit+.24*surfaceN.z+.09*windowLight;
     float corner=min(min(across,7.08-across),min(along,8.4-along));
     float ceilingAO=1.-smoothstep(.0,.58,abs(3.457-layer));
     shade*=1.-.32*(1.-smoothstep(.0,.44,corner))*(1.-verticality);
     shade*=1.-.24*ceilingAO*verticality;
     reflectedLight.indirectDiffuse*=vec3(.90,.963,1.05)*shade;
     #ifdef USE_INSTANCING
       // Desk undersides and book compartments receive much less of the window light.
       float recess=smoothstep(.52,.58,layer)*(1.-smoothstep(.71,.76,layer));
       reflectedLight.indirectDiffuse*=1.-.54*recess;
       reflectedLight.indirectDiffuse*=.61+.39*smoothstep(.15,.91,layer);
     #endif
     #ifdef CLASSROOM_FLOOR
       float dx=along-1.64;
       dx-=.917*clamp(floor(dx/.917+.5),0.,5.);
       float dy=abs(across-3.56)-.645;
       dy-=.978*clamp(floor(dy/.978+.5),0.,2.);
       float shadow=exp(-8.3*dx*dx-6.2*dy*dy);
       vec2 foot=abs(vec2(dx,dy))-vec2(.152,.276);
       reflectedLight.indirectDiffuse*=1.-.49*shadow-.22*exp(-138.*dot(foot,foot));
     #endif
    }
   `);
   snowMaterial(shader,name);
  }
 }
 if(/^(leaf|fir)/.test(name))mat.defines={EVERGREEN:1};
 if(name==='terrazzo')mat.defines={CLASSROOM_FLOOR:1};
 if(name.startsWith('班旗印花')){
  mat.onBeforeCompile=silk;mat.flatShading=false;mat.shininess=22;mat.specular.setScalar(.025);
 }
 surface[name]=mat;
}
const clusters=[],frustum=new THREE.Frustum(),proj=new THREE.Matrix4();
function prune(){
 camera.updateMatrixWorld();frustum.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const p=player;
 for(const batch of clusters){
  let n=0;
  for(const obj of batch.items){
   if(!frustum.intersectsSphere(obj.sphere))continue;
   const d=obj.sphere.center.distanceTo(camera.position);
   if(batch.desk&&(d>16||Math.abs(obj.sphere.center.z-p.z)>3.45))continue;
   if(!batch.desk&&p.z<14){
    if(obj.outside&&p.y>4&&p.y<38&&Math.abs(p.x)<15.54&&obj.sphere.center.y>0)continue;
    if(p.y<-3.3&&obj.sphere.center.y>5&&Math.abs(obj.sphere.center.x)>6)continue;
    if(p.y>7.82&&obj.sphere.center.y<0&&Math.abs(p.x)>4.8)continue;
    if(d>45&&batch.name!=='黄杨')continue;
   }
   batch.mesh.setMatrixAt(n++,obj.m);
  }
  batch.mesh.count=n;batch.mesh.instanceMatrix.needsUpdate=true;
 }
}
function allVisible(){
 for(let b of clusters){
  b.mesh.count=b.items.length;b.items.forEach((o,i)=>b.mesh.setMatrixAt(i,o.m));b.mesh.instanceMatrix.needsUpdate=true;
 }
}
const clockMeshes=[];
let days=33;
function applyDays(n){
 if(!Number.isInteger(n)||n<0||n>99)throw Error('请输入 0 至 99 的整数');
 days=n;
 for(const [obj,place,num] of clockMeshes)obj.visible=Math.floor(n/place)%10===num;
 $('dayValue').textContent=String(n).padStart(2,'0')+' 天';
 renderer.shadowMap.needsUpdate=true;
}

function createMesh(coords,uv,groups,kind,info,name,instances){
 let start=0;
 const door=kind==='door',template=kind==='template';
 let pivot=door?new THREE.Group():null;
 if(door){
  pivot.position.fromArray(info);
  const d={data:info,t:Number(info[5]),open:info[5],swing:1,node:pivot};
  pivot.rotation.z=d.t*info[3];doors.push(d);scene.add(pivot);
 }
 // Group per material so the transparent panes sort independently.
 let solid=[],panes=[];
 for(const [mat,count] of groups){(surface[mat].transparent?panes:solid).push([mat,count,start]);start+=count}
 for(const g of [solid,panes]){
  if(g.length===0)continue;
  const geo=new THREE.BufferGeometry(),mats=[];
  let total=g.reduce((s,b)=>s+b[1],0),offset=0;
  let p=new Float32Array(total*3),t=new Float32Array(total*2);
  for(const [n,c,j] of g){
   p.set(coords.subarray(j*3,(j+c)*3),offset*3);t.set(uv.subarray(j*2,(j+c)*2),offset*2);
   geo.addGroup(offset,c,mats.length);mats.push(surface[n]);offset+=c;
  }
  geo.setAttribute('position',new THREE.BufferAttribute(p,3));geo.setAttribute('uv',new THREE.BufferAttribute(t,2));geo.computeVertexNormals();
  const silkPanel=name.startsWith('班旗 · ');
  if(silkPanel){
   // Average normals only at matching cloth vertices, retaining the original UVs and draw groups.
   const sums=new Map(),keys=[],norm=geo.attributes.normal;
   for(let i=0;i<total;i++){
    const key=Math.round(t[2*i]*2048)*4096+Math.round(t[2*i+1]*2048);
    if(!sums.has(key))sums.set(key,new THREE.Vector3());
    const avg=sums.get(key);avg.x+=norm.getX(i);avg.y+=norm.getY(i);avg.z+=norm.getZ(i);keys.push(key);
   }
   for(const v of sums.values())v.normalize();
   keys.forEach((k,i)=>{const n=sums.get(k);norm.setXYZ(i,n.x,n.y,n.z)});
  }
  let mesh;
  if(template){
   let base=instances[name],count=base.length;
   const obj=new THREE.Object3D();
   mesh=new THREE.InstancedMesh(geo,mats,count);
   for(let i=0;i<count;i++){
    let [x,y,z,a,s]=base[i];obj.position.set(x,y,z);obj.rotation.z=a;obj.scale.setScalar(s);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
   }
   mesh.computeBoundingSphere();geo.computeBoundingSphere();
   let items=base.map(([x,y,z],i)=>{
    let m=new THREE.Matrix4();mesh.getMatrixAt(i,m);
    return {m,outside:Math.abs(x)>24||y>46||y< -15,sphere:geo.boundingSphere.clone().applyMatrix4(m)};
   });
   clusters.push({mesh,items,desk:name.startsWith('课桌椅'),name});
  }else mesh=new THREE.Mesh(geo,mats);
  if(kind==='phone'||kind==='receiver')registerStation(mesh,kind,info);
  if(silkPanel){
   mesh.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
   mesh.customDepthMaterial.onBeforeCompile=waveCloth;
  }
  mesh.name=name;mesh.castShadow=g===solid;mesh.receiveShadow=g===solid;
  (door?pivot:scene).add(mesh);
  if(kind==='digit')clockMeshes.push([mesh,...info]);
 }
}
let cubemap,outermap;
function reflections(){
 const get=(x,y,z)=>{
  let target=new THREE.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  let cam=new THREE.CubeCamera(.18,175,target);cam.position.set(x,y,z);
  cam.update(renderer,scene);return target.texture;
 };
 cubemap=get(0,20,6.5);outermap=get(0,-5,6.5);
 for(let [n,k] of Object.entries({steel:.47,gold:.32,glass:.26,reflect:.56,tile:.055,frame:.13,iron:.1,'光铬':.71,'雾银':.29,'镀钛字面':.095,'镀金':.17,'钛黑':.12})){
  let m=surface[n];m.envMap=['reflect','光铬','雾银','镀金','钛黑','镀钛字面'].includes(n)?outermap:cubemap;m.reflectivity=k;m.combine=THREE.MixOperation;m.needsUpdate=true;
 }
}
// Short-radius ambient occlusion from the depth buffer, grain and highlight rolloff.
const target=new THREE.WebGLRenderTarget(1,1,{type:renderer.extensions.has("EXT_color_buffer_float")?THREE.HalfFloatType:THREE.UnsignedByteType,depthTexture:new THREE.DepthTexture(1,1),samples:0});
const screen=new THREE.Scene(),quadCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
const effect=new THREE.ShaderMaterial({uniforms:{map:{value:target.texture},depth:{value:target.depthTexture},res:{value:new THREE.Vector2()},expV:{value:1.03}},
 vertexShader:`varying vec2 f;void main(){f=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 f;
 uniform sampler2D map,depth;uniform vec2 res;uniform float expV;
 float readZ(vec2 uv){return 10.5/(175.-texture2D(depth,uv).x*174.94);}
 float sampleAO(vec2 d,float z){
   float a=z-readZ(f+d),b=z-readZ(f-d);
   return (smoothstep(.008,.19,a)+smoothstep(.008,.19,b))*smoothstep(.012,.24,a+b)*(1.-smoothstep(.28,.96,max(abs(a),abs(b))));
 }
 void main(){
  vec3 c=texture2D(map,f).rgb;
  // Blend along the local edge, limiting the filter to high-contrast pixels.
  vec2 px=1./res;
  vec3 W=texture2D(map,f-vec2(px.x,0.)).rgb,E=texture2D(map,f+vec2(px.x,0.)).rgb;
  vec3 N=texture2D(map,f+vec2(0.,px.y)).rgb,S=texture2D(map,f-vec2(0.,px.y)).rgb;
  vec3 lum=vec3(.299,.587,.114);
  vec2 grad=vec2(dot(N-S,lum),dot(W-E,lum));
  float edge=length(grad);
  if(edge>.072){
   vec2 delta=px*.82*grad/edge;
   vec3 nearby=(texture2D(map,f-delta).rgb+texture2D(map,f+delta).rgb)*.5;
   c=mix(c,nearby,.48*smoothstep(.072,.32,edge));
  }
  float z=readZ(f);float oc=0.;
  if(z<48.){
   for(int i=0;i<6;i++){float a=float(i)*2.39996;vec2 d=vec2(cos(a),sin(a))*res.y*min(.046,.16/max(.6,z))*(float(i)+1.)/6./res;
   oc+=sampleAO(d,z);}
  }
  c*=expV*max(.52,1.-oc*.066);
  c=c*1.025/(.924+.206*c);
  c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.063);
  c*=1.-.233*dot(f-.5,f-.5);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`});
screen.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),effect));
let hq=!isHandheld,rearLens=false;
function resize(){
 const w=innerWidth,h=innerHeight;
 renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt((hq?(isHandheld?1760000:4032000):860000)/(w*h))));
 renderer.setSize(w,h,false);camera.aspect=w/h;
 camera.fov=rearLens?clamp(Math.atan(851/(660*camera.aspect))*360/Math.PI,62,88):65;
 camera.updateProjectionMatrix();
 target.setSize(canvas.width,canvas.height);effect.uniforms.res.value.set(canvas.width,canvas.height);
}
window.addEventListener('resize',resize);
function draw(){
 if(!stillAir)flagTime.value=performance.now()*.001;
 const p=player;
 let entry=p.y<-1.7;let inside=!!roomAt(p.x,p.y,p.z);
 ambient.intensity=snowfall.value?(inside?1.61:1.49):(inside?1.83:1.35);
 effect.uniforms.expV.value+=((inside?1.19:entry?1.00:1.106)-effect.uniforms.expV.value)*.067;
 sky.position.copy(camera.position);
 if(renderer.shadowMap.needsUpdate&&!isHandheld)allVisible();else prune();
 if(hq){
  renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(screen,quadCamera);
 }else renderer.render(scene,camera);
 drawItem();
}
async function uncompress(file){
 const revision=file==='campus.bin'||file==='campus-01.bin'?'notices9':'flags22';
 const response=await fetch('./'+file+'?v='+revision);
 if(!response.ok)throw new Error('下载失败 '+response.status);
 const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
 return new Response(stream).arrayBuffer();
}
function addSummerGrass(xy){
 // The seed positions already exclude the footstones and provincial inlay.
 const count=Math.min(xy.length/2,isHandheld?27000:71000);
 const pos=new Float32Array(9*count),col=new Float32Array(9*count);
 const values=['#61832d','#779637','#9cae52','#516c25','#779f38'].map(c=>new THREE.Color(c));
 let seed=402;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<count;i++){
   const x=xy[2*i]/2000,y=21.8+xy[2*i+1]/2000,z=-.126;
   const a=random()*6.283185,w=.006+.008*random(),h=.022+.053*random(),p=Math.cos(a)*w,q=Math.sin(a)*w;
   pos.set([x-p,y-q,z,x+p,y+q,z,x-2*q+.009,y+2*p,z+h],9*i);
   const c=values[Math.floor(random()*values.length)];
   for(let j=0;j<3;j++){
     const s=j===2?1.31:.62;col.set([c.r*s,c.g*s,c.b*s],9*i+3*j);
   }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 geo.setAttribute('color',new THREE.BufferAttribute(col,3));
 geo.computeVertexNormals();
 const grass=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
 grass.name='中庭 · 夏草';grass.receiveShadow=true;scene.add(grass);
}
async function loadModel(){
 $('status').textContent='正在载入校园…';
 const [mainRaw,atlasRaw,leafRaw,leftRaw,rightRaw]=await Promise.all(['campus.bin','marble.bin','foliage.bin','silk-1.bin','silk-12.bin'].map(uncompress));
 const decoder=new TextDecoder();
 const meta=JSON.parse(decoder.decode(mainRaw)),atlas=JSON.parse(decoder.decode(atlasRaw));
 Object.assign(atlas,JSON.parse(decoder.decode(leftRaw)),JSON.parse(decoder.decode(rightRaw)));
 classFlags=meta.classFlags;
 addSummerGrass(new Int16Array(leafRaw));
 obstacles=meta.blocks;rooms=meta.rooms;gate=meta.gate;
 buildDirectory(meta.floors);
 for(const [n,m] of Object.entries(meta.mats))setupMaterial(n,m,m.atlas?atlas[m.atlas]:meta.images[n]);
 meta.images=null;
 const total=meta.packs.reduce((n,b)=>n+b.size,0);
 let index=0,loaded=0;
 async function loadChunks(){
  while(index<meta.packs.length){
   const chunk=meta.packs[index++];
   const raw=await uncompress(chunk.file);
   let pos=0;
   for(const [name,c,groups,kind,data] of chunk.parts){
    const v=new Float32Array(raw,pos,3*c),uv=new Float32Array(raw,pos+c*12,2*c);
    pos+=20*c;createMesh(v,uv,groups,kind,data,name,meta.instances);
   }
   if(pos!==raw.byteLength)throw Error('模型数据不完整');
   loaded+=chunk.size;
   $('status').textContent='正在载入校园　'+Math.round(15+loaded*80/total)+'%';
   await new Promise(r=>setTimeout(r,0));
  }
 }
 await Promise.all([loadChunks(),loadChunks(),loadChunks(),Promise.all(textures)]);
 let initial=meta.days;
 try{let cached=localStorage.getItem('sy-school-exam-days-v1');if(cached!==null&&/^[0-9]{1,2}$/.test(cached))initial=Number(cached)}catch{}
 applyDays(initial);
 await Promise.all(textures);resize();$('status').textContent='正在计算阳光与玻璃反射…';
 await new Promise(r=>requestAnimationFrame(r));if(!isHandheld)reflections();
}

