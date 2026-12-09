import * as THREE from 'three';
import { createAircraft } from './aircraft.js';
import { buildWorld } from './world.js';
import { FlightModel } from './flight.js';

const $ = id => document.getElementById(id);
const mount = $('sim');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
mount.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bbdcc);
scene.fog = new THREE.FogExp2(0x9bbdcc, 0.00024);
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 9000);
scene.add(new THREE.HemisphereLight(0xd9f0ff, 0x4b554b, 1.65));
const sun = new THREE.DirectionalLight(0xffedcf, 3.1);
sun.position.set(-550, 900, 400);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.camera.left = -180;
sun.shadow.camera.right = 180;
sun.shadow.camera.top = 180;
sun.shadow.camera.bottom = -180;
scene.add(sun);

buildWorld(scene);
const aircraft = createAircraft(scene);
const flight = new FlightModel(aircraft);

let active = false;
let paused = false;
let cameraMode = 0;
let last = performance.now();
let lastHud = 0;

function installFlightDeckUI() {
  const panel = document.createElement('section');
  panel.id = 'deckPanel';
  panel.className = 'deck-panel hidden';
  panel.innerHTML = `
    <div class="deck-head"><div><small>PRO FLIGHT SYSTEMS</small><b>FLIGHT DECK</b></div><span id="systemStatus">SYSTEMS NORMAL</span></div>
    <div class="deck-grid">
      <div class="deck-metric"><small>ENGINE N1</small><b id="engineN1">42%</b><i><span id="engineBar"></span></i></div>
      <div class="deck-metric"><small>FUEL</small><b id="fuelValue">100%</b><i><span id="fuelBar"></span></i></div>
      <div class="deck-metric"><small>OIL / EGT</small><b id="engineTemp">24°C</b></div>
    </div>
    <label class="throttle-control"><span>THROTTLE</span><input id="throttleSlider" type="range" min="0" max="100" value="42"><b id="throttleValue">42%</b></label>
    <div class="deck-buttons">
      <button data-action="flaps">FLAPS <b id="deckFlaps">0°</b></button>
      <button data-action="gear">GEAR <b id="deckGear">DOWN</b></button>
      <button data-action="brake">PARK BRAKE <b id="deckBrake">ON</b></button>
      <button data-action="camera">CAMERA <b>CHANGE</b></button>
    </div>
    <div class="deck-foot"><span id="stallState">STALL: CLEAR</span><span id="groundState">GROUND</span></div>`;
  document.body.appendChild(panel);

  const systems = document.createElement('div');
  systems.id = 'systemsStrip';
  systems.className = 'systems-strip hidden';
  systems.innerHTML = `<span>ENG <b id="hudRpm">0650</b></span><span>FUEL <b id="hudFuel">100%</b></span><span>FLAPS <b id="hudFlaps">0°</b></span><span>GEAR <b id="hudGear">DOWN</b></span>`;
  document.body.appendChild(systems);

  $('throttleSlider').addEventListener('input', e => {
    flight.throttle = Number(e.target.value) / 100;
  });
  panel.querySelectorAll('[data-action]').forEach(button => {
    button.addEventListener('click', () => {
      const action = button.dataset.action;
      if (action === 'flaps') {
        const stops = [0, 10, 20, 30];
        flight.setFlaps(stops[(stops.indexOf(flight.flaps) + 1) % stops.length]);
      } else if (action === 'gear') flight.gear = !flight.gear;
      else if (action === 'brake') flight.brake = !flight.brake;
      else if (action === 'camera') cameraMode = (cameraMode + 1) % 4;
    });
  });
}
installFlightDeckUI();

function start() {
  active = true;
  paused = false;
  $('welcome').classList.add('gone');
  $('pausePanel').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('deckPanel').classList.remove('hidden');
  $('systemsStrip').classList.remove('hidden');
}
function pause() {
  if (!active) return;
  paused = !paused;
  $('pausePanel').classList.toggle('hidden', !paused);
}
$('startBtn').onclick = start;
$('pauseBtn').onclick = pause;
$('resumeBtn').onclick = pause;
$('resetBtn').onclick = () => {
  flight.reset();
  paused = false;
  $('pausePanel').classList.add('hidden');
};
$('controlsBtn').onclick = () => $('controlsPanel').classList.remove('hidden');
$('closeControls').onclick = () => $('controlsPanel').classList.add('hidden');

function handleKey(event, down) {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  if (event.repeat && down) return;
  flight.keys[event.code] = down;
  if (!down) return;
  if (event.code === 'KeyP' || event.code === 'Escape') pause();
  if (event.code === 'KeyC') cameraMode = (cameraMode + 1) % 4;
  if (event.code === 'KeyG') flight.gear = !flight.gear;
  if (event.code === 'KeyF') {
    const stops = [0, 10, 20, 30];
    flight.setFlaps(stops[(stops.indexOf(flight.flaps) + 1) % stops.length]);
  }
  if (event.code === 'KeyB') flight.brake = !flight.brake;
  if (event.code === 'KeyR') $('resetBtn').click();
}
addEventListener('keydown', event => handleKey(event, true));
addEventListener('keyup', event => handleKey(event, false));
addEventListener('blur', () => { flight.keys = {}; });

document.querySelectorAll('[data-key]').forEach(button => {
  const code = button.dataset.key;
  const down = event => { event.preventDefault(); flight.keys[code] = true; };
  const up = event => { event.preventDefault(); flight.keys[code] = false; };
  button.addEventListener('pointerdown', down);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(name => button.addEventListener(name, up));
});
$('mobileGear').onclick = () => flight.gear = !flight.gear;
$('mobileCam').onclick = () => cameraMode = (cameraMode + 1) % 4;

function updateHud() {
  const f = flight;
  $('speed').textContent = String(Math.round(f.speed * 1.94384)).padStart(3, '0');
  $('altitude').textContent = String(Math.round(f.altitude * 3.28084)).padStart(4, '0');
  $('vspeed').textContent = (f.verticalSpeed >= 0 ? '+' : '') + String(Math.round(f.verticalSpeed * 196.85)).padStart(3, '0');
  $('heading').textContent = String(Math.round(f.heading)).padStart(3, '0') + '°';
  $('throttle').textContent = Math.round(f.throttle * 100) + '%';
  $('flaps').textContent = f.flaps + '°';
  $('gear').textContent = f.gear ? 'DOWN' : 'UP';
  $('flightState').textContent = f.onGround ? 'GROUND' : 'AIRBORNE';

  $('engineN1').textContent = Math.round(f.throttle * 100) + '%';
  $('engineBar').style.width = (f.throttle * 100) + '%';
  $('fuelValue').textContent = Math.round(f.fuel) + '%';
  $('fuelBar').style.width = f.fuel + '%';
  $('engineTemp').textContent = Math.round(f.engineTemp) + '°C';
  $('throttleValue').textContent = Math.round(f.throttle * 100) + '%';
  $('throttleSlider').value = Math.round(f.throttle * 100);
  $('deckFlaps').textContent = f.flaps + '°';
  $('deckGear').textContent = f.gear ? 'DOWN' : 'UP';
  $('deckBrake').textContent = f.brake ? 'ON' : 'OFF';
  $('stallState').textContent = f.stallWarning ? 'STALL: WARNING' : 'STALL: CLEAR';
  $('groundState').textContent = f.onGround ? 'GROUND' : 'AIRBORNE';
  $('systemStatus').textContent = f.fuel < 15 ? 'LOW FUEL' : f.stallWarning ? 'STALL WARNING' : 'SYSTEMS NORMAL';
  $('hudRpm').textContent = String(Math.round(f.engineRpm)).padStart(4, '0');
  $('hudFuel').textContent = Math.round(f.fuel) + '%';
  $('hudFlaps').textContent = f.flaps + '°';
  $('hudGear').textContent = f.gear ? 'DOWN' : 'UP';
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - last) / 1000, 0.04);
  last = now;
  if (active && !paused) flight.update(dt);

  const p = aircraft.root.position;
  const radians = flight.heading * Math.PI / 180;
  if (cameraMode === 0) {
    const offset = new THREE.Vector3(-27, 10, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), -radians);
    camera.position.lerp(new THREE.Vector3(p.x + offset.x, p.y + offset.y, p.z + offset.z), 1 - Math.pow(0.001, dt));
    camera.lookAt(p.x, p.y + 1, p.z);
  } else if (cameraMode === 1) {
    // Cockpit camera sits behind the windshield and looks forward along the fuselage.
    camera.position.lerp(new THREE.Vector3(p.x + 7.55, p.y + 1.12, p.z), 1 - Math.pow(0.001, dt));
    camera.lookAt(p.x + 100 * Math.cos(radians), p.y + 1.1, p.z - 100 * Math.sin(radians));
  } else if (cameraMode === 2) {
    camera.position.lerp(new THREE.Vector3(p.x + 1, p.y + 2, p.z + 9), 1 - Math.pow(0.001, dt));
    camera.lookAt(p);
  } else {
    camera.position.lerp(new THREE.Vector3(p.x + 34, p.y + 23, p.z + 34), 1 - Math.pow(0.001, dt));
    camera.lookAt(p);
  }
  if (active && now - lastHud > 100) {
    updateHud();
    lastHud = now;
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

$('loading').classList.add('done');
setTimeout(() => $('loading').remove(), 700);
