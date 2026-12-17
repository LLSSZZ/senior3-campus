// The PLY and this renderer share the same pinhole rays, radial variances and SH0 colours.
// Camera translates in the sensor plane. Axial order therefore does not change after sorting.
let splat=null,preparing=null,returnWalk=false,rearRoom=null;
async function makeSplats(){
 const photo=$('original');photo.src='./classroom.jpg';
 const [,raw]=await Promise.all([photo.decode(),uncompress('depth.bin')]);
 const w=photo.naturalWidth,h=photo.naturalHeight,count=w*h,focal=660;
 const depth=new Uint16Array(raw);
 if(depth.length!==count)throw Error('教室点位数量有误');
 const xyz=new Float32Array(3*count),order=new Uint32Array(count);
 const bins=new Uint32Array(65536);
 for(let i=0;i<count;i++)bins[depth[i]]++;
 for(let i=bins.length-1,off=0;i>=0;i--){let size=bins[i];bins[i]=off;off+=size}
 for(let i=0;i<count;i++){
  let x=i%w,y=(i/w)|0,z=depth[i]/1000;
  xyz[i*3]=(x+.5-w*.5)*z/focal;xyz[i*3+1]=(h*.5-y-.5)*z/focal;xyz[i*3+2]=-z;

  order[bins[depth[i]]++]=i;
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(xyz,3));

 geo.setIndex(new THREE.BufferAttribute(order,1));
 const tex=new THREE.Texture(photo);tex.minFilter=tex.magFilter=THREE.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
 const gl=new THREE.WebGLRenderer({canvas:$('splatCanvas'),alpha:false,antialias:false,preserveDrawingBuffer:true});
 const model=new THREE.Scene(),cam=new THREE.PerspectiveCamera(2*Math.atan(.5*h/focal)*180/Math.PI,w/h,.05,20);
 gl.setClearColor(0x172420);
 const uniforms={img:{value:tex},pixelF:{value:focal},pan:{value:new THREE.Vector2()},viewport:{value:new THREE.Vector2(w,h)}};
 const shader=new THREE.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,depthTest:false,
  vertexShader:`uniform sampler2D img;uniform float pixelF;
  uniform vec2 pan,viewport;
  varying vec3 rgb;varying vec2 conic;varying vec2 centre;
  void main(){
   vec4 q=modelViewMatrix*vec4(position,1.);
   float z=-q.z;
   vec4 p=projectionMatrix*q;
   p.xy+=pan*p.w;
   gl_Position=p;centre=(p.xy/p.w*.5+.5)*viewport;
   rgb=texture2D(img,vec2(.5)+position.xy*660./(-position.z)/vec2(1702.,1276.)).rgb;
   float sigma=.573*(-position.z/660.)*pixelF/z;
   float low=max(sigma,.57);
   conic=vec2(.5/(low*low),low);
   gl_PointSize=ceil(5.6*low);
  }`,
  fragmentShader:`varying vec3 rgb;varying vec2 conic;varying vec2 centre;
  void main(){
   vec2 d=gl_FragCoord.xy-centre;
   float a=.98954*exp(-dot(d,d)*conic.x);
   if(a<.009)discard;
   gl_FragColor=vec4(rgb,a);
  }`
 });
 const cloud=new THREE.Points(geo,shader);cloud.frustumCulled=false;model.add(cloud);
 let x=0,y=0,zoom=1;
 function drawReal(){
  let dw=Math.round(Math.min(w,Math.max(850,$('splatCanvas').clientWidth*devicePixelRatio)));
  let dh=Math.round(dw*h/w);if(el.width!==dw||el.height!==dh)gl.setSize(dw,dh,false);
  cam.position.set(x,y,0);cam.zoom=zoom*(1+.042*Math.max(Math.abs(x)/.052,Math.abs(y)/.033));cam.updateProjectionMatrix();
  uniforms.viewport.value.set(dw,dh);uniforms.pixelF.value=cam.zoom*dw*focal/w;
  uniforms.pan.value.set(2*cam.zoom*focal*x/(w*3.1),2*cam.zoom*focal*y/(h*3.1));gl.render(model,cam);
 }
 function move(dx,dy,dz=0){x=clamp(x+dx,-.052,.052);y=clamp(y+dy,-.033,.033);zoom=clamp(zoom+dz,1,1.68);drawReal()}
 function reset(){x=y=0;zoom=1;drawReal()}

 const el=$('splatCanvas');
 const touches=new Map();
 function span(){const [p,q]=touches.values();return Math.hypot(p.x-q.x,p.y-q.y)}
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY})};
 el.onpointermove=e=>{
  const before=touches.get(e.pointerId);if(!before)return;
  const old=touches.size===2?span():0;
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(old)move(0,0,(span()-old)*.0036);
  else move((before.x-e.clientX)*.00029,(e.clientY-before.y)*.00029);
 };
 el.onlostpointercapture=e=>touches.delete(e.pointerId);
 el.onwheel=e=>{e.preventDefault();move(0,0,-e.deltaY*.0015)};
 window.addEventListener('resize',()=>{if($('real').open)drawReal()});
 return {reset,move,count};
}
$('real').addEventListener('keydown',e=>{
 if(!splat)return;
 const byKey={ArrowLeft:[-.007,0],ArrowRight:[.007,0],ArrowUp:[0,.006],ArrowDown:[0,-.006],Equal:[0,0,.08],Minus:[0,0,-.08]};
 if(e.code in byKey){e.preventDefault();splat.move(...byKey[e.code])}
 if(e.code==='KeyR'&&!e.repeat){e.stopPropagation();$('real').close()}
});
async function openReal(){
 if($('real').open)return;
 rearRoom=active?roomAt(player.x,player.y,player.z):null;
 returnWalk=false;release();playing=false;$('hud').hidden=true;$('real').showModal();
 $('original').hidden=true;$('compare').textContent='对照原片';
 try{
  if(!splat){$('splatState').hidden=false;preparing??=makeSplats();splat=await preparing}
  if(!$('real').open)return;
  splat.reset();$('splatState').hidden=true;
 }catch(err){
  console.error(err);$('original').hidden=false;$('splatState').textContent='此设备无法绘制泼溅，正在显示原片';$('compare').disabled=true;
 }
}
$('real').onclose=()=>{
 if(returnWalk){travel(7,rearRoom);return}
 playing=active&&$('menu').hidden;$('hud').hidden=!playing||quiet;
 if(playing)lock()
};
$('compare').onclick=()=>{
 $('original').hidden=!$('original').hidden;
 $('compare').textContent=$('original').hidden?'对照原片':'返回泼溅';
};
$('recenter').onclick=()=>{if(splat){$('original').hidden=true;$('compare').textContent='对照原片';splat.reset()}};
$('toWalk').onclick=()=>{returnWalk=true;$('real').close()};
$('leaveReal').onclick=()=>$('real').close();
$('lookReal').onclick=$('startReal').onclick=$('menuReal').onclick=openReal;
