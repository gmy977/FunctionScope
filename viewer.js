import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createIcons,Layers,Map as MapIcon,RotateCcw,Camera,Download,Play,Pause,Pin} from 'lucide';
const icons=()=>createIcons({icons:{Layers,Map:MapIcon,RotateCcw,Camera,Download,Play,Pause,Pin}});
icons();
const $=id=>document.getElementById(id), text=(id,v)=>$(id).textContent=v;
const d=JSON.parse($('grid').textContent), {xs,ys,z}=d,n=xs.length,m=n-1;
const finite=z.filter(Number.isFinite),lo=Math.min(...finite),hi=Math.max(...finite);
const fmt=v=>Number.isFinite(v)?String(+v.toPrecision(5)):'n/a';
const idx=(i,j)=>j*n+i, coord=i=>8*i/m-4;
const norm=v=>hi===lo?.5:(v-lo)/(hi-lo);
const point=(i,j)=>new T.Vector3(coord(i),norm(z[idx(i,j)]??lo)*3.7-1.4,-coord(j));
const X=$('x'),Y=$('y'); X.max=Y.max=m;X.value=Math.round(.68*m);Y.value=Math.round(.58*m);
let a=Math.round(.26*m),b=Math.round(.36*m),timer,paint=()=>{};
document.querySelector('h1').textContent=`${d.name}(${d.x}, ${d.y})`;
document.querySelector('[for=x]').textContent=d.x;
document.querySelector('[for=y]').textContent=d.y;
text('meta',`${n} × ${n} grid   ·   ${Object.keys(d.fixed).length?'Fixed: '+JSON.stringify(d.fixed):'Scalar field'}`);
text('min',fmt(lo));text('max',fmt(hi));
text('extent',`${d.x}  [${fmt(xs[0])}, ${fmt(xs[m])}]      /      ${d.y}  [${fmt(ys[0])}, ${fmt(ys[m])}]`);
text('valid',`${finite.length.toLocaleString()} valid   ·   ${z.length-finite.length} undefined`);
function save(name,url){const link=document.createElement('a');link.download=name;link.href=url;link.click()}
$('csv').onclick=()=>{
 const lines=z.map((v,k)=>[xs[k%n],ys[Math.floor(k/n)],v].join(','));
 const url=URL.createObjectURL(new Blob([[d.x,d.y,'output'].join(',')+'\n'+lines.join('\n')],{type:'text/csv'}));
 save('grid.csv',url);setTimeout(()=>URL.revokeObjectURL(url),1000);
};
function update(){
 const i=+X.value,j=+Y.value,k=idx(i,j),v=z[k],ref=z[idx(a,b)];
 text('vx',fmt(xs[i]));text('vy',fmt(ys[j]));text('read',fmt(v));
 text('ref',`(${fmt(xs[a])}, ${fmt(ys[b])}) = ${fmt(ref)}`);
 text('delta',v==null||ref==null?'n/a':fmt(v-ref));
 for(const [axis,h,arr,stride] of [['x',i,xs,1],['y',j,ys,n]]){
  const l=h?1:0,r=h<m?1:0,L=z[k-l*stride],R=z[k+r*stride];
  text('d'+axis,`${d[axis]}: `+(v==null||L==null||R==null?'n/a':fmt((R-L)/(arr[h+r]-arr[h-l]))));
 }
 const ctx=$('plot').getContext('2d');ctx.clearRect(0,0,600,240);
 ctx.fillStyle='#39454b';for(let y=20;y<=220;y+=50)ctx.fillRect(0,y,600,2);
 ctx.fillStyle='#ffd677';ctx.fillRect(6+i/m*588,0,2,240);
 ctx.beginPath();let connected=false;
 for(let h=0;h<n;h++){
  const value=z[idx(h,j)];if(value==null){connected=false;continue}
  ctx[connected?'lineTo':'moveTo'](6+588*h/m,220-200*norm(value));connected=true;
 }
 ctx.strokeStyle='#76e9d0';ctx.lineWidth=4;ctx.stroke();
 if(v!=null){ctx.beginPath();ctx.arc(6+i/m*588,220-200*norm(v),8,0,2*Math.PI);ctx.fill()}
 paint(i,j);
}
X.oninput=Y.oninput=update;
$('pin').onclick=()=>{a=+X.value;b=+Y.value;update()};
$('play').onclick=()=>{
 if(timer){clearInterval(timer);timer=null}else timer=setInterval(()=>{Y.value=(+Y.value+1)%n;update()},Math.max(38,5000/n));
 $('play').innerHTML=`<i data-lucide="${timer?'pause':'play'}"></i>`;icons();
};
function scene3D(){
 const wrap=$('view'),scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,6,-6,.1,100);
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.setClearColor(0x101619);renderer.setPixelRatio(Math.min(devicePixelRatio,2));wrap.append(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);
 controls.enablePan=false;controls.maxPolarAngle=Math.PI*.49;controls.minZoom=.5;controls.maxZoom=4;
 const render=()=>renderer.render(scene,camera);
 controls.addEventListener('change',render);
 const palette=['#3446ab','#108fab','#47d9b1','#f9d965','#ff7658'].map(s=>new T.Color(s));
 const positions=[],colors=[],triangles=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=idx(i,j),u=norm(z[k]??lo)*4,f=Math.min(3,Math.floor(u));
  positions.push(...point(i,j).toArray());colors.push(...palette[f].clone().lerp(palette[f+1],u-f).toArray());
  if(i<m&&j<m)for(const tri of [[k,k+1,k+n],[k+1,k+n+1,k+n]])if(tri.every(t=>z[t]!=null))triangles.push(...tri);
 }
 const geometry=new T.BufferGeometry();geometry.setIndex(triangles);
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78}));scene.add(mesh);
 const key=new T.DirectionalLight(0xfffaf0,2.25);key.position.set(-3,8,4);scene.add(key,new T.HemisphereLight(0xe5ffff,0x61649d,1.75));
 const base=new T.GridHelper(9,18,0x64777e,0x35434c);base.position.y=-1.55;scene.add(base);
 const plane=new T.Mesh(new T.PlaneGeometry(8.3,4.15),new T.MeshBasicMaterial({color:0xc4f5ff,transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide}));scene.add(plane);
 const line=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffffff,depthTest:false,transparent:true}));line.renderOrder=3;scene.add(line);
 function marker(color){const obj=new T.Mesh(new T.SphereGeometry(.105,24,16),new T.MeshBasicMaterial({color,depthTest:false,transparent:true}));obj.renderOrder=4;scene.add(obj);return obj}
 const A=marker(0xffffff),B=marker(0xffc23d);
 paint=(i,j)=>{
  for(const [obj,x,y] of [[A,a,b],[B,i,j]]){obj.position.copy(point(x,y));obj.visible=z[idx(x,y)]!=null}
  plane.position.set(0,.4,-coord(j));const pts=[];
  for(let x=1;x<n;x++)if(z[idx(x,j)]!=null&&z[idx(x-1,j)]!=null)pts.push(point(x-1,j),point(x,j));
  line.geometry.dispose();line.geometry=new T.BufferGeometry().setFromPoints(pts);render();
 };
 let flat=false;
 function home(top){flat=top;$('flat').setAttribute('aria-pressed',String(top));controls.enableRotate=!top;
  camera.position.set(...(top?[0,15,.001]:[7,8,12]));camera.zoom=1;controls.update();resize()}
 function resize(){const w=wrap.clientWidth,h=wrap.clientHeight,ratio=w/h,half=Math.max(flat?5.5:5.3,(flat?4.7:5.9)/ratio);
  Object.assign(camera,{left:-half*ratio,right:half*ratio,top:half,bottom:-half});camera.updateProjectionMatrix();renderer.setSize(w,h);render()}
 new ResizeObserver(resize).observe(wrap);home(false);
 $('home').onclick=()=>home(false);$('flat').onclick=()=>home(!flat);
 $('png').onclick=()=>{render();save('surface.png',renderer.domElement.toDataURL())};
 const ray=new T.Raycaster();let start;
 renderer.domElement.addEventListener('pointerdown',e=>start=[e.clientX,e.clientY]);
 renderer.domElement.addEventListener('click',e=>{
  if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>4)return;
  const r=wrap.getBoundingClientRect();ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
  const hit=ray.intersectObject(mesh)[0];if(!hit)return;
  X.value=Math.round((hit.point.x+4)*m/8);Y.value=Math.round((4-hit.point.z)*m/8);update();
 });
}
if(document.createElement('canvas').getContext('webgl2'))scene3D();
else {text('error','3D requires WebGL 2. Cross section and CSV available.');for(const id of ['flat','home','png'])$(id).disabled=true}
update();
