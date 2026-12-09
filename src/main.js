import './style.css';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {gsap} from 'gsap';
import {wave} from './math.js';
const $=id=>document.getElementById(id);
const stage=$('stage'), controls=$('controls');
let cleanup=()=>{}, paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
$('motion').textContent=paused?'Resume motion':'Pause motion';
$('motion').onclick=()=>{paused=!paused;$('motion').textContent=paused?'Resume motion':'Pause motion'};
function slider(label,min,max,value,step,change){const l=document.createElement('label'),i=document.createElement('input');i.type='range';Object.assign(i,{min,max,value,step});const o=document.createElement('output');o.textContent=value;l.append(label,i,o);i.oninput=()=>{o.textContent=i.value;change(+i.value)};controls.append(l)}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;controls.append(b);return b}
function world(build){let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true})}catch{ $('status').textContent='WebGL unavailable. Try a hardware-accelerated browser.';return ()=>{}}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));stage.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x080f20);
const camera=new THREE.PerspectiveCamera(48,1,.1,200);camera.position.set(13,10,17);
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.25;
const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.65,.55,1.05);
composer.addPass(bloom);composer.addPass(new OutputPass());
slider('Bloom',0,1.8,.65,.05,v=>bloom.strength=v);
const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;
const pmrem=new THREE.PMREMGenerator(renderer), room=new RoomEnvironment(), env=pmrem.fromScene(room);scene.environment=env.texture;room.dispose();pmrem.dispose();
scene.add(new THREE.HemisphereLight(0xbdeaff,0x223344,2));const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(5,10,5);scene.add(light);
const resize=()=>{renderer.setSize(stage.clientWidth,stage.clientHeight,false);composer.setSize(stage.clientWidth,stage.clientHeight);camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix()};const ro=new ResizeObserver(resize);ro.observe(stage);resize();
let active=true,t=0,last=performance.now(),frames=0,mark=last;const tick=build({scene,camera,orbit,renderer,isActive:()=>active})||(()=>{});
renderer.setAnimationLoop(now=>{const dt=Math.min((now-last)/1000,.05);last=now;if(!paused){t+=dt;tick(t,dt)}orbit.update();composer.render();frames++;if(now-mark>1000){$('fps').textContent=Math.round(frames*1000/(now-mark))+' FPS';frames=0;mark=now}});
return ()=>{active=false;tick.dispose?.();composer.passes.forEach(p=>p.dispose?.());composer.dispose();renderer.setAnimationLoop(null);ro.disconnect();orbit.dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of [].concat(o.material))m.dispose()}});env.dispose();renderer.dispose();renderer.domElement.remove()}}
function mesh(g,c,metal=.2){return new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,metalness:metal,roughness:.24}))}
function particles(){return world(({scene,camera,orbit})=>{
camera.position.set(12,8,16);orbit.target.set(0,0,0);
let a=1.7,f=.65,mode='Wave',speed=1,phase=0;
slider('Amplitude',0,3,a,.1,v=>a=v);slider('Frequency',.1,2,f,.05,v=>f=v);slider('Speed',0,3,1,.1,v=>speed=v);
for(const name of ['Wave','Vortex','Globe','Galaxy'])button(name,()=>mode=name);
const count=1600,n=40;
const mat=new THREE.MeshStandardMaterial({color:0xffffff,metalness:.85,roughness:.16,emissive:0x124066,emissiveIntensity:.25});
const m=new THREE.InstancedMesh(new THREE.SphereGeometry(.17,20,14),mat,count);m.frustumCulled=false;scene.add(m);
const dummy=new THREE.Object3D(), positions=Array.from({length:count},()=>new THREE.Vector3());
const color=new THREE.Color();
const stars=new Float32Array(2400*3);for(let i=0;i<stars.length;i++)stars[i]=(Math.random()-.5)*100;
const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(stars,3));scene.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0x8bb9ff,size:.065,transparent:true,opacity:.65})));
const floor=new THREE.GridHelper(40,40,0x244c80,0x14243c);floor.position.y=-3.8;scene.add(floor);
for(const [c,x,z] of [[0x00cfff,7,4],[0xb44aff,-7,-4]]){const l=new THREE.PointLight(c,100,30);l.position.set(x,5,z);scene.add(l)}
for(const [name,c] of [['Chrome',0xffffff],['Ocean',0x46caff],['Gold',0xffb64a],['Amethyst',0xc57aff]])button(name,()=>mat.color.setHex(c));
function tick(t,dt){phase+=dt*speed;for(let i=0;i<count;i++){let x=(i%n-19.5)*.38,z=(Math.floor(i/n)-19.5)*.38,y=wave(x,z,phase,a,f);const u=i/count,theta=i*2.399963;
if(mode==='Globe'){const h=1-2*u,r=Math.sqrt(1-h*h)*5;x=r*Math.cos(theta+phase*.2);z=r*Math.sin(theta+phase*.2);y=h*5}
if(mode==='Vortex'){const r=1+u*6;x=r*Math.cos(theta+phase+u*5);z=r*Math.sin(theta+phase+u*5);y=(u-.5)*8}
if(mode==='Galaxy'){const r=Math.sqrt(u)*8,ang=theta+ r*.6+phase*.25;x=r*Math.cos(ang);z=r*Math.sin(ang);y=Math.sin(theta)*.45}
positions[i].lerp(new THREE.Vector3(x,y,z),dt===0?1:Math.min(1,dt*5));dummy.position.copy(positions[i]);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);color.setHSL(.53+.13*Math.sin(i*.017+phase*.3),.65,.55+.15*Math.sin(y));m.setColorAt(i,color)}
m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
tick(0,0);return tick})}
function solar(){return world(({scene})=>{let speed=1;slider('Orbit speed',0,3,1,.1,v=>speed=v);const sun=mesh(new THREE.SphereGeometry(1.5,48,32),0xffbb55);sun.material.emissive.setHex(0xff7711);scene.add(sun);const planets=Array.from({length:6},(_,i)=>{const p=mesh(new THREE.SphereGeometry(.25+i*.09,32,24),[0x9ca9ba,0xf0a760,0x32aaff,0xe35e44,0xc9a67b,0x8fe6de][i]);scene.add(p);return p});let phase=0;return(t,dt)=>{phase+=dt*speed;planets.forEach((p,i)=>{const r=2.5+i*1.25;p.position.set(Math.cos(phase/(i+1))*r,0,Math.sin(phase/(i+1))*r);p.rotation.y+=dt})}})}
function product(){return world(({scene})=>{const body=mesh(new THREE.BoxGeometry(5,1,2.4),0x00bcd4,.8);body.position.y=.8;scene.add(body);const cabin=mesh(new THREE.BoxGeometry(2.4,.8,1.9),0x263e59,.5);cabin.position.set(-.3,1.6,0);scene.add(cabin);for(const x of [-1.6,1.6])for(const z of [-1.2,1.2]){const w=mesh(new THREE.CylinderGeometry(.65,.65,.45,32),0x151515);w.rotation.x=Math.PI/2;w.position.set(x,.5,z);scene.add(w)}for(const [n,c] of [['Cyan',0x00bcd4],['Crimson',0xdd3355],['Gold',0xe7b45c]])button(n,()=>body.material.color.setHex(c));slider('Roughness',0,1,.24,.01,v=>body.material.roughness=v);scene.add(new THREE.GridHelper(20,20));})}
function shader(){return world(({scene})=>{const uniforms={time:{value:0},strength:{value:.2}};const m=new THREE.Mesh(new THREE.SphereGeometry(3,96,64),new THREE.ShaderMaterial({uniforms,vertexShader:'uniform float time; uniform float strength; varying vec3 v; void main(){v=position; vec3 p=position+normal*sin(position.y*5.0+time)*strength; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',fragmentShader:'varying vec3 v; uniform float time; void main(){gl_FragColor=vec4(0.5+0.5*cos(v.xyx*2.0+time+vec3(0.,2.,4.)),1.0);}' }));scene.add(m);slider('Distortion',0,.8,.2,.01,v=>uniforms.strength.value=v);return t=>uniforms.time.value=t})}
function network(){return world(({scene})=>{const nodes=[];for(let i=0;i<12;i++){const n=mesh(new THREE.BoxGeometry(.8,1.2,.8),0x44ddee);n.position.set(Math.cos(i*Math.PI/6)*5,0,Math.sin(i*Math.PI/6)*5);scene.add(n);nodes.push(n)}const hub=mesh(new THREE.SphereGeometry(1,32,24),0x77ffaa);scene.add(hub);for(const n of nodes){scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([hub.position,n.position]),new THREE.LineBasicMaterial({color:0x557799})))}button('Simulate incident',()=>{nodes[3].material.color.setHex(0xff3344);$('status').textContent='Simulated incident: node 4 flagged'});button('Resolve',()=>{nodes[3].material.color.setHex(0x44ddee);$('status').textContent='Simulation resolved'});return t=>hub.rotation.y=t})}
function physics(){return world(({scene,isActive})=>{let step=()=>{},dispose=()=>{};import('@dimforge/rapier3d-compat').then(async({default:R})=>{await R.init();if(!isActive())return;const w=new R.World({x:0,y:-9.81,z:0});const floor=mesh(new THREE.BoxGeometry(16,.4,16),0x223344);floor.position.y=-.2;scene.add(floor);w.createCollider(R.ColliderDesc.cuboid(8,.2,8).setTranslation(0,-.2,0));const items=[];const spawn=()=>{if(items.length>=60)return;const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation((Math.random()-.5)*4,5+Math.random()*3,(Math.random()-.5)*4));w.createCollider(R.ColliderDesc.cuboid(.45,.45,.45).setRestitution(.5),b);const m=mesh(new THREE.BoxGeometry(.9,.9,.9),Math.random()*0xffffff);scene.add(m);items.push([b,m])};button('Drop cube',spawn);for(let i=0;i<12;i++)spawn();step=()=>{w.step();for(const [b,m] of items){m.position.copy(b.translation());m.quaternion.copy(b.rotation())}};dispose=()=>w.free()}).catch(e=>{if(isActive())$('status').textContent=e.message});const timer=()=>step();timer.dispose=()=>dispose();return timer})}
function animation(){const card=document.createElement('div');card.className='demo-card';card.textContent='WELCOME TO THE ARCADE';stage.append(card);let tween;button('Play entrance',()=>{tween?.kill();if(paused){gsap.set(card,{x:0,opacity:1,scale:1});return}tween=gsap.fromTo(card,{x:-100,opacity:0,scale:.7},{x:0,opacity:1,scale:1,duration:1.2,ease:'power3.out'})});return ()=>tween?.kill()}
const labs=[
['Particle waves','Intermediate','Instanced meshes and trigonometric wave functions.','Change the wave formula to create a radial ripple.',particles],
['Solar system','Intermediate','Procedural spheres orbit using sine and cosine. Distances are illustrative.','Add a moon with its own orbit.',solar],
['Product configurator','Advanced','A procedural concept car uses editable material properties.','Replace the block model with a licensed glTF asset.',product],
['Physics playground','Advanced','Rapier rigid bodies and colliders drive Three.js meshes.','Add a restitution control and compare bounce heights.',physics],
['Shader laboratory','Advanced','GLSL vertex displacement and fragment colour calculations run on the GPU.','Change the frequency and colour formula.',shader],
['Cyber command centre','Advanced','A simulated network graph displays incident state. No real scanning occurs.','Add a second incident and a status legend.',network],
['GSAP entrance','Foundation','GSAP interpolates CSS transforms and opacity.','Add a second card and stagger the entrances.',animation]];
function select(i){cleanup();stage.replaceChildren();controls.replaceChildren();$('fps').textContent='';$('status').textContent='';const [name,level,explain,challenge,run]=labs[i];$('name').textContent=name;$('level').textContent=level;$('explain').textContent=explain;$('challenge').textContent=challenge;$('source').textContent=run.toString();document.querySelectorAll('#labs button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));cleanup=run()||(()=>{})}
labs.forEach(([name],i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>select(i);$('labs').append(b)});select(0);
