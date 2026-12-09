import * as THREE from 'three';
import {createAircraft} from './aircraft.js';
import {buildWorld} from './world.js';
import {FlightModel} from './flight.js';
const $=id=>document.getElementById(id),mount=$('sim');
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;mount.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8fb8ca);scene.fog=new THREE.FogExp2(0x9bbbc9,.00029);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,9000);
scene.add(new THREE.HemisphereLight(0xccecff,0x52604e,1.9));
const sun=new THREE.DirectionalLight(0xffe8c9,3.0);sun.position.set(-550,900,400);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
buildWorld(scene);const aircraft=createAircraft(scene),flight=new FlightModel(aircraft);
let active=false,paused=false,cameraMode=0,last=performance.now();
function start(){active=true;paused=false;$('welcome').classList.add('gone');$('pausePanel').classList.add('hidden');$('hud').classList.remove('hidden');}
function pause(){if(!active)return;paused=!paused;$('pausePanel').classList.toggle('hidden',!paused);}
$('startBtn').onclick=start;$('pauseBtn').onclick=pause;$('resumeBtn').onclick=pause;
$('resetBtn').onclick=()=>{flight.reset();paused=false;$('pausePanel').classList.add('hidden');};
$('controlsBtn').onclick=()=>$('controlsPanel').classList.remove('hidden');$('closeControls').onclick=()=>$('controlsPanel').classList.add('hidden');
function handleKey(e,down){if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();flight.keys[e.code]=down;if(!down)return;
 if(e.code==='KeyP'||e.code==='Escape')pause();if(e.code==='KeyC')cameraMode=(cameraMode+1)%4;if(e.code==='KeyG')flight.gear=!flight.gear;
 if(e.code==='KeyF')flight.flaps=flight.flaps===0?10:flight.flaps===10?25:0;if(e.code==='KeyB')flight.brake=!flight.brake;if(e.code==='KeyR')$('resetBtn').click();}
addEventListener('keydown',e=>handleKey(e,true));addEventListener('keyup',e=>handleKey(e,false));
document.querySelectorAll('[data-key]').forEach(btn=>{const code=btn.dataset.key;const down=e=>{e.preventDefault();flight.keys[code]=true;};const up=e=>{e.preventDefault();flight.keys[code]=false;};btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointerleave',up);btn.addEventListener('pointercancel',up);});
$('mobileGear').onclick=()=>flight.gear=!flight.gear;$('mobileCam').onclick=()=>cameraMode=(cameraMode+1)%4;
function updateHud(){const f=flight;$('speed').textContent=String(Math.round(f.speed*1.94384)).padStart(3,'0');$('altitude').textContent=String(Math.round(f.altitude*3.28084)).padStart(4,'0');$('vspeed').textContent=(f.verticalSpeed>=0?'+':'')+String(Math.round(f.verticalSpeed*196.85)).padStart(3,'0');$('heading').textContent=String(Math.round(f.heading)).padStart(3,'0')+'°';$('throttle').textContent=Math.round(f.throttle*100)+'%';$('flaps').textContent=f.flaps+'°';$('gear').textContent=f.gear?'DOWN':'UP';$('flightState').textContent=f.altitude>8?'AIRBORNE':'GROUND';}
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;if(active&&!paused)flight.update(dt);
 const p=aircraft.root.position,radians=flight.heading*Math.PI/180;
 if(cameraMode===0){const off=new THREE.Vector3(-27,10,0).applyAxisAngle(new THREE.Vector3(0,1,0),-radians);camera.position.lerp(new THREE.Vector3(p.x+off.x,p.y+off.y,p.z+off.z),1-Math.pow(.001,dt));camera.lookAt(p.x,p.y+1,p.z);}
 else if(cameraMode===1){camera.position.lerp(new THREE.Vector3(p.x+8.6,p.y+1.15,p.z),.12);camera.lookAt(p.x+90*Math.cos(radians),p.y+1,p.z-90*Math.sin(radians));}
 else if(cameraMode===2){camera.position.lerp(new THREE.Vector3(p.x+1,p.y+2,p.z+9),.12);camera.lookAt(p);}
 else{camera.position.lerp(new THREE.Vector3(p.x+34,p.y+23,p.z+34),.08);camera.lookAt(p);}
 if(active)updateHud();renderer.render(scene,camera);}
requestAnimationFrame(animate);addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
$('loading').classList.add('done');setTimeout(()=>$('loading').remove(),700);
