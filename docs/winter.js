// All snow is procedural. Positions, surface masks and particles use Blender metres.
const snowfall={value:0},winterGroup=new THREE.Group();
let flakes,printMap,lastPrint,footSide=1;
const snowShader=`
 if(winter>.5){
   vec3 w=atWorld;
   float ax=abs(w.x);
   float up=(normal*mat3(viewMatrix)).z;
   float tone=fract(52.982*fract(dot(floor(w.xy*72.+w.z*31.),vec2(.06711,.005838))));
   vec3 ice=vec3(.60,.675,.79)*(.92+.105*tone);
   #ifdef EVERGREEN
     float snowy=smoothstep(.14,.88,up*.8+.39*tone);
     outgoingLight=mix(outgoingLight*vec3(.44,.54,.68),ice*(.38+.6*snowy),snowy*.95);
   #else
     bool openAir=ax>23.1||w.y<-.15||w.y>44.9||w.z>15.01;
     bool court=ax<12.78&&w.y>7.8&&w.y<35.8;
     bool stair=distance(w.xy,vec2(9.45,19.3))<2.45|| (w.x>9.4&&abs(w.y-19.3)<2.45);
     float level=mod(w.z+.05,3.78);
     if((openAir||(court&&!stair&&(w.z<.26||level>.62)))&&up>.24){
       outgoingLight=mix(outgoingLight,ice*(.62+.34*up),smoothstep(.24,.84,up));
     }else if(w.z>-.05&&w.z<14.98&&!openAir&&(!court||stair||ax>10.7)){
       float lane=min(abs(ax-14.15),min(abs(w.y-6.4),abs(w.y-37.2)));
       float r=mod((ax>12.7?w.y:w.x)+2.1,4.2)-2.1;
       float pool=exp(-.32*r*r-.29*lane*lane);
       float wash=.28+.66*pool+.17*smoothstep(1.1,3.32,level);
       float pale=smoothstep(.22,.68,diffuseColor.g);
       outgoingLight+=diffuseColor.rgb*vec3(.65,.86,1.)*wash*(.11+.84*pale);
     }
   #endif
 }
`;
function snowMaterial(shader,name){
 shader.uniforms.winter=snowfall;
 shader.fragmentShader='uniform float winter;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',snowShader+'\n#include <opaque_fragment>');
}
function makeDrifts(){
 // Continuous cover bridges the lawn, pavers and paths. Leave the colonnade dry.
 const c=document.createElement('canvas');c.width=c.height=1024;
 const g=c.getContext('2d');g.fillStyle='#e0e5e9';g.fillRect(0,0,c.width,c.height);
 g.scale(c.width/25.46,c.height/27.87);g.translate(12.73,35.735);g.scale(1,-1);
 let seed=261;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let i=0;i<2200;i++){
   const x=26*rand()-13,y=8+28*rand(),r=.1+rand()*1.3;
   const fade=g.createRadialGradient(x,y,0,x,y,r);fade.addColorStop(0,i%2?'#fefeff32':'#63738912');fade.addColorStop(1,'#b8cee000');
   g.fillStyle=fade;g.fillRect(x-r,y-r,2*r,2*r);
 }
 for(const b of clusters.filter(b=>!b.desk))for(const item of b.items){
   const {x,y}=item.sphere.center,r=b.name==='黄杨'?1.2:2;
   const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'#344161ce');grad.addColorStop(1,'#7684a300');
   g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);
 }
 function print(x,y,a,alpha){
  g.save();g.translate(x,y);g.rotate(-a);g.globalAlpha=alpha;
  for(const [v,h] of [[.045,.09],[-.087,.047]]){
   g.fillStyle='#fbfdff';g.beginPath();g.ellipse(.014,v-.022,.059,h,0,0,Math.PI*2);g.fill();
   g.fillStyle='#7c90af';g.beginPath();g.ellipse(0,v,.055,h,0,0,Math.PI*2);g.fill();
  }g.restore();
 }
 for(let i=0;i<9;i++)for(let j=0;j<54;j++){
   const y=8+j*.53,x=Math.sin(y*.34+i)*.62+(i-4)*.41+(j%2-.5)*.24;
   print(x,y,(rand()-.5)*.65,.2+rand()*.41);
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 const field=new THREE.Mesh(new THREE.PlaneGeometry(25.46,27.87),new THREE.MeshLambertMaterial({map:t}));
 field.position.set(0,21.8,.014);winterGroup.add(field);
 // Update a small ring of footprints without uploading the entire ground on every step.
 const sole=document.createElement('canvas');sole.width=32;sole.height=64;
 const ctx=sole.getContext('2d');
 for(const [y,h] of [[19,16],[47,10]]){
  ctx.fillStyle='#ffffffcf';ctx.beginPath();ctx.ellipse(18,y+3,12,h,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#7485a5b3';ctx.beginPath();ctx.ellipse(16,y,12,h,0,0,Math.PI*2);ctx.fill();
 }
 const tex=new THREE.CanvasTexture(sole);tex.colorSpace=THREE.SRGBColorSpace;
 const steps=new THREE.InstancedMesh(new THREE.PlaneGeometry(.166,.332),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),160);
 steps.count=0;steps.frustumCulled=false;winterGroup.add(steps);
 let stepIndex=0;
 printMap=(x,y,a)=>{
  const mat=new THREE.Matrix4().makeRotationZ(-a);
  mat.setPosition(x+footSide*.125*Math.cos(a),y-footSide*.125*Math.sin(a),.019);
  steps.setMatrixAt(stepIndex++%160,mat);steps.count=Math.min(160,stepIndex);
  steps.instanceMatrix.needsUpdate=true;footSide*=-1;
 };
 const bush=clusters.find(b=>b.name==='黄杨');
 const cap=new THREE.SphereGeometry(1,20,12),verts=cap.attributes.position;
 for(let i=0;i<verts.count;i++){
  const v=new THREE.Vector3().fromBufferAttribute(verts,i);
  v.multiplyScalar(1+.023*Math.sin(11*v.x)*Math.sin(14*v.y)+.012*Math.cos(19*v.z+11*v.y));
  verts.setXYZ(i,v.x,v.y,v.z);
 }
 cap.computeVertexNormals();
 const caps=new THREE.InstancedMesh(cap,new THREE.MeshPhongMaterial({color:0xe5ecff,shininess:3,specular:0x0e0f1a}),bush.items.length);
 const obj=new THREE.Object3D();
 bush.items.forEach((it,i)=>{
  it.m.decompose(obj.position,obj.quaternion,obj.scale);
  obj.position.z+=.824*obj.scale.z;obj.scale.multiply(new THREE.Vector3(.738,.738,.409));obj.updateMatrix();caps.setMatrixAt(i,obj.matrix);
 });winterGroup.add(caps);
}
function createWinter(){
 makeDrifts();
 const geo=new THREE.BufferGeometry(),count=isHandheld?12200:20800,pts=new Float32Array(count*3);
 for(let i=0;i<pts.length;i++)pts[i]=Math.random();
 geo.setAttribute('position',new THREE.BufferAttribute(pts,3));
 const mat=new THREE.ShaderMaterial({
  uniforms:{time:{value:0},pixelHeight:{value:720}},depthWrite:false,transparent:true,
  vertexShader:`
   uniform float time,pixelHeight;
   varying float fade;
   void main(){
    float seed=position.x*83.+position.y*17.;
    float k=fract(41.8*position.z+seed);
    vec3 flake=position*vec3(40.,40.,24.);
    flake+=vec3(.68*time+.41*sin(seed+time),-.32*time+.27*cos(seed+time*.7),-time*(1.03+1.19*k));
    vec3 w=cameraPosition+mod(flake-cameraPosition+vec3(20.,20.,12.),vec3(40.,40.,24.))-vec3(20.,20.,12.);
    bool court=abs(w.x)<12.56&&w.y>8.02&&w.y<35.55;
    if(w.x>7.01&&abs(w.y-19.3)<2.52)court=false;
    float bay=w.x<0.?min(min(abs(w.y-9.68),abs(w.y-17.55)),min(abs(w.y-26.),abs(w.y-33.53))):min(min(abs(w.y-33.3),abs(w.y-26.23)),abs(w.y-10.2));
    if(length(vec2(12.75-abs(w.x),bay))<1.9)court=false;
    bool outdoor=abs(w.x)>23.3||w.y<-.6||w.y>45.||court||w.z>17.;
    if(!outdoor||w.z<-.5||(w.y<0.&&w.y>-4.8&&abs(w.x)<6.&&w.z<15.)){
      gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;fade=0.;return;
    }
    vec4 mv=viewMatrix*vec4(w,1.);
    float dist=length(mv.xyz);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp((.018+.042*k)*pixelHeight/max(.6,-mv.z),1.8,23.);
    fade=(.57+.41*k)*smoothstep(.26,1.,dist)*(1.-smoothstep(10.,20.,dist));
   }`,
  fragmentShader:`varying float fade;
   void main(){vec2 uv=gl_PointCoord-.5;uv.x=(uv.x-uv.y*.25)*1.47;
    gl_FragColor=vec4(.955,.974,1.,fade*(1.-smoothstep(.08,.5,length(uv))));
   }`
 });
 flakes=new THREE.Points(geo,mat);flakes.frustumCulled=false;flakes.renderOrder=5;
 winterGroup.add(flakes);winterGroup.visible=false;scene.add(winterGroup);
}
function setWinter(on){
 snowfall.value=on?1:0;winterGroup.visible=on;
 sun.color.set(on?0xd8deff:0xffefcf);sun.intensity=on?.52:2.76;
 ambient.color.set(on?0xc5d4fb:0xd7eaff);ambient.groundColor.set(on?0xb6bddf:0xffdfca);
 fill.color.set(on?0xb6c7fa:0xfff7ef);fill.intensity=on?.42:.29;
 scene.fog.color.set(on?0xbdb9ce:0xddefef);scene.fog.density=on?.013:.0067;
 for(const n of Object.keys(surface)){
  const m=surface[n];
  if(/^(oak|wine)\d/.test(n))m.visible=!on;
  if(m.envMap){m.userData.summer??=m.reflectivity;m.reflectivity=on?.045:m.userData.summer}
 }
 for(const key of ['parapet','brick','front'])surface[key].color.set(on?0xd4d2e3:0xffffff);
 surface.light.emissive.set(on?0xe4f6ff:0xfffaeb).multiplyScalar(2.4);
 $('weather').textContent=on?'☀ 晴天':'❄ 下雪';
 document.querySelector('#where span').textContent=on?'雪　❄':'晴　☀';
 lastPrint=null;renderer.shadowMap.needsUpdate=true;
}
function snowTick(dt){
 if(!snowfall.value)return;
 flakes.material.uniforms.time.value+=dt;
 flakes.material.uniforms.pixelHeight.value=canvas.height;
 const {x,y,z,yaw}=player;
 if(!flying&&!airborne&&z<.05&&Math.abs(x)<12.6&&y>8&&y<35.6){
  if(!lastPrint||Math.hypot(x-lastPrint.x,y-lastPrint.y)>.53){
   printMap(x,y,lastPrint?Math.atan2(x-lastPrint.x,y-lastPrint.y):yaw);
   lastPrint={x,y};
  }
 }else lastPrint=null;
}
