'use strict';
const T=THREE,$=s=>document.querySelector(s),PI=Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
let seed=20261214;const rand=(a=0,b=1)=>{seed=(1664525*seed+1013904223)>>>0;return a+(b-a)*seed/4294967296};
const mobile=matchMedia('(pointer:coarse)').matches;
const renderer=new T.WebGLRenderer({canvas:$('#view'),antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.8:2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.outputColorSpace=T.SRGBColorSpace;
const scene=new T.Scene();scene.fog=new T.Fog(0xcfe8ee,90,420);
const cam=new T.PerspectiveCamera(62,1,.1,900);
const sunDir=new T.Vector3(-.62,.52,-.45).normalize();
const sun=new T.DirectionalLight(0xfff2dc,3.1);
sun.position.copy(sunDir).multiplyScalar(140);sun.castShadow=true;
sun.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);
Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:20,far:320});
sun.shadow.bias=-0.0004;scene.add(sun,sun.target);
scene.add(new T.HemisphereLight(0xbfe3f2,0xe8d9b8,1.05));
scene.add(new T.AmbientLight(0xffffff,.18));
const sky=new T.Mesh(new T.SphereGeometry(760,32,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
 uniforms:{sunDir:{value:sunDir}},
 vertexShader:'varying vec3 vW;void main(){vW=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 vW;uniform vec3 sunDir;
 void main(){float h=clamp(vW.y,-.08,1.);
  vec3 col=mix(vec3(.93,.97,.96),vec3(.36,.68,.88),pow(max(h,0.),.55));
  col=mix(col,vec3(.16,.42,.72),pow(max(h,0.),2.2)*.75);
  float s=max(dot(vW,sunDir),0.);
  col+=vec3(1.,.86,.62)*pow(s,220.)*2.4+vec3(1.,.8,.55)*pow(s,10.)*.28;
  col=mix(vec3(.88,.93,.92),col,smoothstep(-.06,.05,vW.y));
  gl_FragColor=vec4(col,1.);}`}));
scene.add(sky);
function puffTex(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
 for(let i=0;i<26;i++){const x=24+rand(80),y=44+rand(40),r=12+rand(24);
  const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,128,128);}return new T.CanvasTexture(c);}
const cloudTex=puffTex(),clouds=new T.Group();
for(let i=0;i<22;i++){const m=new T.SpriteMaterial({map:cloudTex,transparent:true,opacity:.5+rand(.4),depthWrite:false,fog:false});
 const s=new T.Sprite(m),a=rand(PI*2),r=rand(240,520);
 s.position.set(Math.cos(a)*r,rand(70,150),Math.sin(a)*r);s.scale.set(rand(90,200),rand(22,44),1);clouds.add(s);}
scene.add(clouds);
const shoreX=z=>-6+Math.sin(z*.045)*3.2+Math.sin(z*.013)*2;
function groundH(x,z){const d=x-shoreX(z);
 let h=d<0?d*.16:Math.min(2.6,d*.14)+Math.max(0,d-26)*.05;
 h+=Math.sin(x*.35+z*.2)*.05+Math.cos(z*.5)*.04;
 if(x>30)h=lerp(h,4.2,clamp((x-30)/14,0,1));return h;}
function noiseTex(base,speck,n=9000){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
 g.fillStyle=base;g.fillRect(0,0,256,256);
 for(let i=0;i<n;i++){g.fillStyle=speck[Math.floor(rand(speck.length))];g.globalAlpha=rand(.12,.5);
  g.fillRect(rand(256),rand(256),rand(1,2.4),rand(1,2.4));}
 g.globalAlpha=1;const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;return t;}
const sandTex=noiseTex('#f2e4c4',['#fff6dd','#e2cda0','#d9bd8a','#ffffff']);sandTex.repeat.set(60,60);
{const geo=new T.PlaneGeometry(340,340,150,150);geo.rotateX(-PI/2);
 const pos=geo.attributes.position,cols=[];
 const cSand=new T.Color(0xf6ead0),cWet=new T.Color(0xdcc39c),cSea=new T.Color(0x9fc9b8),cGrass=new T.Color(0x7fae62),c=new T.Color();
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),h=groundH(x,z);pos.setY(i,h);
  const d=x-shoreX(z);
  if(h<-.4)c.copy(cSea);else if(d<2.2)c.copy(cWet).lerp(cSand,clamp((d+1)/3.2,0,1));else c.copy(cSand);
  if(x>24&&h>2.4)c.lerp(cGrass,clamp((x-24)/16,0,1)*.85);
  const v=.96+rand(.07);cols.push(c.r*v,c.g*v,c.b*v);}
 geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
 const ground=new T.Mesh(geo,new T.MeshStandardMaterial({map:sandTex,vertexColors:true,roughness:.94}));
 ground.receiveShadow=true;scene.add(ground);}
const oceanUniforms={uTime:{value:0},uSun:{value:sunDir}};
const ocean=new T.Mesh(new T.PlaneGeometry(560,560,120,60),new T.ShaderMaterial({transparent:true,fog:false,
 uniforms:oceanUniforms,
 vertexShader:`uniform float uTime;varying vec3 vW;
 void main(){vec4 wp=modelMatrix*vec4(position,1.);
  wp.y+=sin(wp.x*.32+uTime*1.15)*.09+sin(wp.z*.23-uTime*.8)*.07+sin((wp.x+wp.z)*.11+uTime*.5)*.12;
  vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
 fragmentShader:`uniform float uTime;uniform vec3 uSun;varying vec3 vW;
 float shore(float z){return -6.+sin(z*.045)*3.2+sin(z*.013)*2.;}
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){float d=shore(vW.z)-vW.x;
  vec3 col=mix(vec3(.45,.86,.82),vec3(.10,.58,.68),smoothstep(0.,14.,d));
  col=mix(col,vec3(.03,.32,.55),smoothstep(14.,70.,d));
  float n=noise(vW.xz*.55+vec2(uTime*.35,uTime*.22))*noise(vW.xz*1.7-vec2(uTime*.5,0.));
  col+=n*.16;
  vec3 V=normalize(cameraPosition-vW);
  vec3 N=normalize(vec3(noise(vW.xz*2.2+uTime*.6)-.5,2.6,noise(vW.xz*2.2-uTime*.5)-.5));
  vec3 H=normalize(V+uSun);
  col+=vec3(1.,.9,.7)*pow(max(dot(N,H),0.),180.)*1.6;
  col+=vec3(.75,.9,.95)*pow(1.-max(V.y,0.),2.)*.35;
  float band=sin(d*1.5-uTime*1.6+noise(vW.xz*.8)*2.4);
  float foam=smoothstep(.55,.95,band)*smoothstep(7.,.4,d)*.85;
  foam+=smoothstep(1.1,.05,d)*(.55+.35*sin(uTime*1.3+vW.z*.4));
  foam+=smoothstep(.75,.95,noise(vW.xz*3.4+uTime*.4))*smoothstep(3.5,.3,d)*.5;
  col=mix(col,vec3(.99),clamp(foam,0.,1.));
  gl_FragColor=vec4(col,mix(.55,.96,smoothstep(-.5,9.,d)));}`}));
ocean.rotation.x=-PI/2;ocean.position.set(-120,.02,0);scene.add(ocean);
const M={white:new T.MeshStandardMaterial({color:0xf7f3ea,roughness:.55}),
 stone:new T.MeshStandardMaterial({color:0xe6dcc8,roughness:.85}),
 wood:new T.MeshStandardMaterial({color:0x9a6b45,roughness:.8}),
 darkWood:new T.MeshStandardMaterial({color:0x6e4a2f,roughness:.85}),
 glass:new T.MeshStandardMaterial({color:0x9fd4e2,roughness:.08,metalness:.55,transparent:true,opacity:.82}),
 gold:new T.MeshStandardMaterial({color:0xc9a45c,roughness:.35,metalness:.8}),
 fabric:new T.MeshStandardMaterial({color:0xf3ead8,roughness:.95,side:T.DoubleSide}),
 teal:new T.MeshStandardMaterial({color:0x2e8b8b,roughness:.9,side:T.DoubleSide}),
 leaf:new T.MeshStandardMaterial({color:0x4a8f42,roughness:.9,side:T.DoubleSide}),
 trunk:new T.MeshStandardMaterial({color:0x8a6a4a,roughness:.95}),
 rock:new T.MeshStandardMaterial({color:0x9a958c,roughness:1,flatShading:true})};
const colliders=[];
function box(w,h,d,mat,x,y,z,ry=0,parent=scene){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
 m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function cyl(rt,rb,h,mat,x,y,z,seg=18,parent=scene){const m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg),mat);
 m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
const hotel=new T.Group();scene.add(hotel);
for(let floor=0;floor<5;floor++){const y=4.2+floor*3.1,w=54-floor*3.4;
 box(13,3,w,M.white,44,y+1.5,0,0,hotel);
 box(.35,1.15,w-2,M.glass,37.2,y+1.15,0,0,hotel);
 box(1.6,.22,w-1,M.stone,37.6,y+.55,0,0,hotel);
 const win=box(.15,1.7,w-3,new T.MeshStandardMaterial({color:0x2c4a55,roughness:.15,metalness:.4,emissive:0xffca7a,emissiveIntensity:.14}),37.42,y+1.75,0,0,hotel);
 win.castShadow=false;}
box(15,.7,42,M.stone,44,20.1,0,0,hotel);
cyl(6.5,6.5,1.1,M.white,44,20.9,0,28,hotel);
cyl(6.7,6.7,.25,M.gold,44,21.55,0,28,hotel);
for(const s of[-1,1]){box(11,9,20,M.white,46,8.7,s*36,s*.5,hotel);
 box(.3,7.5,17,M.glass,41.2,8.4,s*34.2,s*.5,hotel);}
box(9,.35,26,M.white,33,8.6,0,0,hotel);
for(let i=-2;i<=2;i++)cyl(.32,.38,4.4,M.stone,29.5,6.4,i*5.6,12,hotel);
colliders.push({x:44,z:0,r:15},{x:46,z:36,r:11},{x:46,z:-36,r:11});
const deckY=3.1;
box(16,.5,40,M.wood,24,deckY-.25,0);
box(12,.35,31,M.stone,24,deckY-.12,0);
const pool=new T.Mesh(new T.PlaneGeometry(11,30),new T.ShaderMaterial({transparent:true,
 uniforms:{uTime:oceanUniforms.uTime},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float uTime;varying vec2 vUv;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 p=vUv*vec2(14.,38.);
  float n=noise(p+uTime*.5)*noise(p*2.3-uTime*.4);
  vec3 col=mix(vec3(.16,.66,.72),vec3(.55,.92,.9),n)+pow(n,3.)*.7;
  gl_FragColor=vec4(col,.92);}`}));
pool.rotation.x=-PI/2;pool.position.set(24,deckY+.06,0);scene.add(pool);
colliders.push({x:24,z:0,r:8.5});
for(let i=0;i<14;i++){const x=15-i*1.15;box(1.05,.16,2.4,M.wood,x,groundH(x,0)+.32,0);}
function cabana(x,z,ry){const g=new T.Group();g.position.set(x,groundH(x,z),z);g.rotation.y=ry;scene.add(g);
 box(3.6,.18,3.6,M.wood,0,.1,0,0,g);
 for(const[px,pz]of[[-1.6,-1.6],[1.6,-1.6],[-1.6,1.6],[1.6,1.6]])cyl(.07,.07,2.5,M.darkWood,px,1.35,pz,8,g);
 const roof=new T.Mesh(new T.ConeGeometry(3.1,1.15,4),M.fabric);roof.position.y=3.15;roof.rotation.y=PI/4;roof.castShadow=true;g.add(roof);
 box(2.6,.42,1.5,M.fabric,0,.42,0,0,g);box(2.6,.16,1.5,M.teal,0,.68,0,0,g);
 colliders.push({x,z,r:2.2});}
function umbrella(x,z){const y=groundH(x,z);cyl(.045,.045,2.6,M.darkWood,x,y+1.3,z,8);
 const top=new T.Mesh(new T.ConeGeometry(1.9,.55,10),rand()<.5?M.fabric:M.teal);
 top.position.set(x,y+2.75,z);top.castShadow=true;scene.add(top);
 for(const s of[-1,1]){box(.62,.14,1.8,M.white,x+.4,y+.32,z+s*1.05,.15*s);
  const back=box(.62,.12,.8,M.teal,x+1.05,y+.62,z+s*1.05,.15*s);back.rotation.z=-.7;}
 colliders.push({x,z,r:.7});}
cabana(8,-17,.5);cabana(9,15,-.4);cabana(12,-30,.3);cabana(12,29,-.3);
for(let i=0;i<9;i++){const z=-34+i*8.5+rand(-1.5,1.5);if(Math.abs(z)<4)continue;umbrella(2.5+rand(2.5),z);}
{const x=16,z=-24,g=new T.Group();g.position.set(x,groundH(x,z),z);g.rotation.y=.35;scene.add(g);
 box(6,.2,5,M.wood,0,.1,0,0,g);
 for(const[px,pz]of[[-2.7,-2.2],[2.7,-2.2],[-2.7,2.2],[2.7,2.2]])cyl(.09,.09,3,M.darkWood,px,1.6,pz,8,g);
 const roof=new T.Mesh(new T.ConeGeometry(4.6,1.5,4),new T.MeshStandardMaterial({color:0xc8a878,roughness:1}));
 roof.position.y=3.85;roof.rotation.y=PI/4;roof.castShadow=true;g.add(roof);
 box(4.4,1.1,.8,M.darkWood,0,.75,1.2,0,g);box(4.6,.12,1,M.stone,0,1.36,1.2,0,g);
 for(let i=-1;i<=1;i++)cyl(.3,.3,.75,M.wood,i*1.5,.55,2.2,10,g);
 colliders.push({x,z,r:3.4});}
const frondGeo=(()=>{const g=new T.PlaneGeometry(.34,3.9,1,6),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const y=p.getY(i),t=(y+1.8)/3.6;p.setZ(i,-t*t*1.5);p.setX(i,p.getX(i)*(1-t*.75));}
 g.translate(0,1.8,0);g.computeVertexNormals();return g;})();
function palm(x,z,s=1){const lean=rand(-.14,.14),g=new T.Group();
 g.position.set(x,groundH(x,z),z);g.rotation.z=lean;g.scale.setScalar(s);scene.add(g);
 const trunk=cyl(.13,.22,5.6,M.trunk,0,2.8,0,8,g);trunk.rotation.z=lean*1.6;
 const top=new T.Group();top.position.set(-Math.sin(lean*1.6)*5.4,5.6,0);g.add(top);
 for(let i=0;i<13;i++){const f=new T.Mesh(frondGeo,M.leaf);f.rotation.y=i/13*PI*2+rand(.3);
  f.rotation.x=rand(.95,1.35);f.castShadow=true;top.add(f);}
 for(let i=0;i<4;i++){const nut=new T.Mesh(new T.SphereGeometry(.17,8,6),M.trunk);
  nut.position.set(rand(-.3,.3),-.25,rand(-.3,.3));top.add(nut);}
 colliders.push({x,z,r:.55});}
for(let i=0;i<26;i++){const z=rand(-52,52),x=rand(6,30);
 if(Math.abs(z)<5&&x<18)continue;if(x>16&&x<33&&Math.abs(z)<21)continue;palm(x,z,rand(.8,1.35));}
palm(4,-9,1.15);palm(5,10,1.05);palm(14,6,1.2);palm(15,-7,1.1);
{const inst=new T.InstancedMesh(new T.ConeGeometry(.32,.7,5),new T.MeshStandardMaterial({color:0x6da355,roughness:1}),260);
 const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();
 for(let i=0;i<260;i++){const x=rand(14,40),z=rand(-48,48);
  e.set(rand(-.2,.2),rand(PI),rand(-.2,.2));q.setFromEuler(e);
  m4.compose(new T.Vector3(x,groundH(x,z)+.3,z),q,new T.Vector3(1,rand(.7,1.6),1));inst.setMatrixAt(i,m4);}
 inst.castShadow=true;scene.add(inst);}
for(const s of[-1,1])for(let i=0;i<9;i++){const x=rand(-14,2),z=s*rand(46,66);
 const r=new T.Mesh(new T.DodecahedronGeometry(rand(1,3.4),0),M.rock);
 r.position.set(x,groundH(x,z)+rand(.2,.9),z);r.rotation.set(rand(3),rand(3),rand(3));
 r.castShadow=r.receiveShadow=true;scene.add(r);}
{const isl=new T.Mesh(new T.ConeGeometry(46,13,24),new T.MeshStandardMaterial({color:0x6f9a7d,roughness:1}));
 isl.position.set(-230,1,-150);scene.add(isl);
 const isl2=isl.clone();isl2.scale.set(.7,.55,.7);isl2.position.set(-270,0,120);scene.add(isl2);}
const boat=new T.Group();
{box(4.6,.8,1.3,M.white,0,.4,0,0,boat);cyl(.05,.05,5.4,M.darkWood,0,3,0,6,boat);
 const sail=new T.Mesh(new T.ShapeGeometry(new T.Shape([new T.Vector2(0,0),new T.Vector2(0,4.6),new T.Vector2(2.6,.4)])),M.fabric);
 sail.position.set(.1,.9,0);boat.add(sail);boat.position.set(-72,0,-38);boat.rotation.y=.7;scene.add(boat);}
const birds=new T.Group();
for(let i=0;i<7;i++){const b=new T.Group();
 for(const s of[-1,1]){const w=box(1.1,.04,.28,M.white,s*.55,0,0,0,b);w.rotation.z=s*.35;}
 b.position.set(rand(-90,-30),rand(24,40),rand(-60,60));birds.add(b);}
scene.add(birds);
const player={x:12.5,z:0,yaw:PI/2,pitch:-.02};
if(new URLSearchParams(location.search).get('view')==='hotel'){player.x=-2;player.yaw=-PI/2;player.pitch=.06;}
const keys={};let joy={x:0,y:0};
addEventListener('keydown',e=>keys[e.code]=true);
addEventListener('keyup',e=>keys[e.code]=false);
let drag=null;const cvs=renderer.domElement;
cvs.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};cvs.setPointerCapture(e.pointerId);});
cvs.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;
 player.yaw-=(e.clientX-drag.x)*.0042;player.pitch=clamp(player.pitch-(e.clientY-drag.y)*.0035,-1.1,1.1);
 drag.x=e.clientX;drag.y=e.clientY;});
cvs.addEventListener('pointerup',()=>drag=null);
const pad=$('#pad'),stick=$('#stick');let padId=null;
pad.addEventListener('pointerdown',e=>{padId=e.pointerId;pad.setPointerCapture(e.pointerId);e.stopPropagation();});
pad.addEventListener('pointermove',e=>{if(e.pointerId!==padId)return;const r=pad.getBoundingClientRect();
 let dx=(e.clientX-r.left-r.width/2)/(r.width/2),dy=(e.clientY-r.top-r.height/2)/(r.height/2);
 const len=Math.hypot(dx,dy);if(len>1){dx/=len;dy/=len;}
 joy={x:dx,y:dy};stick.style.transform=`translate(${dx*30}px,${dy*30}px)`;});
const padEnd=()=>{padId=null;joy={x:0,y:0};stick.style.transform='';};
pad.addEventListener('pointerup',padEnd);pad.addEventListener('pointercancel',padEnd);
let audio=null;
$('#sound').addEventListener('click',e=>{const btn=e.currentTarget;
 if(!audio){const ctx=new (window.AudioContext||window.webkitAudioContext)();
  const len=ctx.sampleRate*3,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
  let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3.2;}
  const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;
  const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=520;
  const g=ctx.createGain();g.gain.value=.16;
  const lfo=ctx.createOscillator();lfo.frequency.value=.09;
  const lg=ctx.createGain();lg.gain.value=.09;lfo.connect(lg);lg.connect(g.gain);
  src.connect(f);f.connect(g);g.connect(ctx.destination);src.start();lfo.start();audio={ctx,g};}
 const on=btn.getAttribute('aria-pressed')!=='true';
 btn.setAttribute('aria-pressed',on);audio.g.gain.value=on?.16:0;if(on)audio.ctx.resume();});
$('#full').addEventListener('click',()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();});
function resize(){renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
const clock=new T.Clock();let frames=0,fpsT=0;window.__fps=0;
function tick(){requestAnimationFrame(tick);
 const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
 oceanUniforms.uTime.value=t;clouds.position.x=Math.sin(t*.008)*6;
 boat.position.y=Math.sin(t*.7)*.22;boat.rotation.z=Math.sin(t*.55)*.045;
 boat.position.z=-38+Math.sin(t*.03)*7;
 birds.children.forEach((b,i)=>{b.position.x+=dt*2.2;b.position.y+=Math.sin(t*2+i)*dt*.6;
  if(b.position.x>40)b.position.x=-110;});
 const fwd=new T.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw));
 const right=new T.Vector3(-fwd.z,0,fwd.x),mv=new T.Vector3();
 if(keys.KeyW||keys.ArrowUp)mv.add(fwd);if(keys.KeyS||keys.ArrowDown)mv.sub(fwd);
 if(keys.KeyD||keys.ArrowRight)mv.add(right);if(keys.KeyA||keys.ArrowLeft)mv.sub(right);
 mv.addScaledVector(fwd,-joy.y);mv.addScaledVector(right,joy.x);
 if(mv.lengthSq()>0){mv.normalize().multiplyScalar((keys.ShiftLeft?11:5.2)*dt);
  let nx=clamp(player.x+mv.x,shoreX(player.z)-7,40),nz=clamp(player.z+mv.z,-58,58);
  for(const c of colliders){const dx=nx-c.x,dz=nz-c.z,d2=dx*dx+dz*dz;
   if(d2<c.r*c.r&&d2>1e-6){const d=Math.sqrt(d2);nx=c.x+dx/d*c.r;nz=c.z+dz/d*c.r;}}
  player.x=nx;player.z=nz;}
 const gy=Math.max(groundH(player.x,player.z),-.55);
 const bob=mv.lengthSq()>0?Math.sin(t*7)*.045:0;
 cam.position.set(player.x,gy+1.68+bob,player.z);
 cam.lookAt(player.x+fwd.x*Math.cos(player.pitch),cam.position.y+Math.sin(player.pitch),player.z+fwd.z*Math.cos(player.pitch));
 sky.position.copy(cam.position);renderer.render(scene,cam);
 frames++;fpsT+=dt;if(fpsT>=1){window.__fps=Math.round(frames/fpsT);frames=0;fpsT=0;}}
tick();
requestAnimationFrame(()=>{const l=$('#loading');if(l){l.style.opacity=0;setTimeout(()=>l.remove(),700);}});
window.__ready=true;
