import * as THREE from 'three';

// SUMI FLIGHT — detailed procedural narrow-body passenger jet.
// Coordinate convention: nose +X, wings +/-Z, Y up.
// Public API intentionally matches the current main.js: { root, fans, gear, cockpit, wings }.

export function createAircraft(scene) {
  const root = new THREE.Group();
  root.name = 'PRO FLIGHT SIMULATOR | Passenger Jet';

  const material = (color, metalness = 0.12, roughness = 0.42, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });


  // Procedural aircraft paint: fine coating grain and restrained maintenance-panel seams.
  function makePaintTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#edf1f2'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    let seed = 918273;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 26000; i++) {
      const v = 205 + Math.floor(rand() * 42);
      ctx.fillStyle = `rgba(${v},${v+2},${v+3},${0.025 + rand()*0.045})`;
      ctx.fillRect(rand()*1024, rand()*512, 1+rand()*2, 1+rand()*2);
    }
    ctx.strokeStyle = 'rgba(83,103,113,.12)';
    ctx.lineWidth = 1;
    for (let y = 46; y < 512; y += 96) {
      ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(1024,y); ctx.stroke();
    }
    for (let x = 80; x < 1024; x += 128) {
      ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,512); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }
  const aircraftPaintMap = makePaintTexture();

  const paint = material(0xf0f3f4, 0.22, 0.3, { map: aircraftPaintMap });
  const paintShade = material(0xcbd4d9, 0.28, 0.38);
  const bellyPaint = material(0x8999a2, 0.35, 0.43);
  const navy = material(0x102f49, 0.32, 0.29);
  const navyLight = material(0x1c526d, 0.35, 0.3);
  const metal = material(0x9ba8ae, 0.82, 0.23);
  const darkMetal = material(0x35434a, 0.72, 0.32);
  const rubber = material(0x111719, 0.02, 0.92);
  const black = material(0x07141b, 0.18, 0.2);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x183d50, metalness: 0.12, roughness: 0.13,
    transparent: true, opacity: 0.62, clearcoat: 1,
    clearcoatRoughness: 0.08, side: THREE.DoubleSide
  });
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x061c25 });
  const screenGlow = new THREE.MeshBasicMaterial({ color: 0x39c7d5 });
  const green = new THREE.MeshBasicMaterial({ color: 0x39dc91 });
  const amber = new THREE.MeshBasicMaterial({ color: 0xffb34e });
  const red = new THREE.MeshBasicMaterial({ color: 0xff3348 });

  function add(parent, geometry, mat, position = [0,0,0], rotation = [0,0,0], scale = [1,1,1]) {
    const object = new THREE.Mesh(geometry, mat);
    object.position.set(...position);
    object.rotation.set(...rotation);
    object.scale.set(...scale);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  const box = (p, size, mat, pos, rot = [0,0,0]) =>
    add(p, new THREE.BoxGeometry(...size), mat, pos, rot);
  const cylinder = (p, radiusTop, radiusBottom, length, mat, pos, rot = [0,0,0], segments = 32) =>
    add(p, new THREE.CylinderGeometry(radiusTop, radiusBottom, length, segments), mat, pos, rot);
  const sphere = (p, radius, mat, pos, scale = [1,1,1]) =>
    add(p, new THREE.SphereGeometry(radius, 20, 14), mat, pos, [0,0,0], scale);

  // Fuselage: a smooth lathed profile gives the nose and tail proper taper.
  const profile = [
    [-9.65,0.035],[-9.48,0.34],[-9.12,0.72],[-8.65,1.05],
    [-8.05,1.29],[-7.25,1.405],[6.95,1.405],[7.65,1.34],
    [8.25,1.17],[8.78,0.88],[9.18,0.48],[9.35,0.035]
  ];
  const fuselageGeometry = new THREE.LatheGeometry(
    profile.map(([x,r]) => new THREE.Vector2(r,x)), 64
  );
  fuselageGeometry.rotateZ(-Math.PI / 2);
  add(root, fuselageGeometry, paint);

  // Lower belly fairing and subtle two-tone lower fuselage.
  const belly = cylinder(root, 1.31, 1.31, 14.7, bellyPaint, [-0.05,-0.22,0], [0,0,Math.PI/2], 64);
  belly.material.side = THREE.DoubleSide;
  const bellyBand = cylinder(root, 1.414, 1.414, 13.9, navy, [-0.12,-0.28,0], [0,0,Math.PI/2], 64);
  bellyBand.material.side = THREE.DoubleSide;

  // Passenger jet wings. Extruded aerofoil planform, tapered tips and control surfaces.
  function makeWing(side) {
    const shape = new THREE.Shape();
    shape.moveTo(-2.25, 0);
    shape.lineTo(2.05, 0);
    shape.lineTo(1.22, 8.65);
    shape.lineTo(0.42, 8.85);
    shape.lineTo(-1.1, 8.25);
    shape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.28, bevelEnabled: true, bevelSegments: 4,
      bevelSize: 0.075, bevelThickness: 0.065, curveSegments: 8
    });
    add(root, wingGeo, paint, [-0.12,-0.16,side*0.08], [side*Math.PI/2,0,0]);

    // Wingtip fence / blended winglet.
    const wingletShape = new THREE.Shape();
    wingletShape.moveTo(-0.62,0); wingletShape.lineTo(0.55,0);
    wingletShape.lineTo(0.42,1.25); wingletShape.lineTo(-0.18,1.48);
    wingletShape.closePath();
    const winglet = new THREE.ExtrudeGeometry(wingletShape, {
      depth: 0.13, bevelEnabled: true, bevelSize: 0.035,
      bevelThickness: 0.035, bevelSegments: 2
    });
    add(root, winglet, navy, [0.15,0.02,side*8.55], [side*Math.PI/2,0,0]);

    // Flap panels and aileron panels are separate pieces for visible panel breaks.
    const flap = box(root,[2.5,0.095,2.55],paintShade,[-0.48,-0.30,side*5.05],[0,0,-side*0.025]);
    const flapLine = box(root,[0.035,0.035,2.5],darkMetal,[0.77,-0.235,side*5.05]);
    const aileron = box(root,[1.62,0.085,1.55],paintShade,[-1.05,-0.27,side*7.12],[0,0,-side*0.035]);
    box(root,[0.055,0.035,6.9],metal,[1.34,-0.06,side*4.2]);
    // Spoiler panels on the upper wing.
    for (let i=0;i<4;i++) {
      box(root,[0.78,0.055,0.62],paintShade,[-0.08+i*0.42,0.035,side*(3.15+i*0.76)],[0,0,-side*0.025]);
    }
    // Static flap-track fairings under the trailing edge.
    for (let i=0;i<3;i++) {
      const fairing = new THREE.Group();
      fairing.position.set(-0.75,-0.36,side*(3.9+i*0.92));
      root.add(fairing);
      const f = cylinder(fairing,0.075,0.12,1.0,bellyPaint,[0,0,0],[Math.PI/2,0,0],16);
      f.rotation.z = -0.08;
    }
    // Wing root fillet.
    box(root,[2.35,0.24,2.0],paint,[-0.05,-0.18,side*1.05],[0,0,-side*0.04]);
    return { flap, aileron, spoilers: [] };
  }
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);

  // Tail assembly with fin, rudder, stabilisers and trim tabs.
  const finShape = new THREE.Shape();
  finShape.moveTo(-1.72,0); finShape.lineTo(1.42,0);
  finShape.lineTo(0.92,4.55); finShape.lineTo(0.25,4.95);
  finShape.lineTo(-0.92,4.15); finShape.closePath();
  add(root,new THREE.ExtrudeGeometry(finShape,{
    depth:0.24,bevelEnabled:true,bevelSize:0.055,bevelThickness:0.045,bevelSegments:3
  }),paint,[-7.62,0.78,-0.12]);
  box(root,[0.16,3.25,0.27],navy,[-7.48,3.0,0.02],[0,0,-0.13]);
  box(root,[4.85,0.2,2.65],paint,[-7.12,0.68,0]);
  box(root,[1.55,0.10,1.08],paintShade,[-7.15,0.56,0]);
  box(root,[4.7,0.11,0.10],navyLight,[-7.08,0.79,0]);

  // Twin high-bypass turbofan engines with intake rings, spinner and fan blades.
  const fans = [];
  function makeEngine(z) {
    const engine = new THREE.Group();
    engine.position.set(1.18,-0.72,z);
    root.add(engine);

    // Nacelle shell and rear exhaust cone.
    const nacelle = cylinder(engine,0.78,0.88,3.85,paint,[0,0,0],[0,0,Math.PI/2],48);
    nacelle.material.side = THREE.DoubleSide;
    cylinder(engine,0.82,0.82,0.16,metal,[1.91,0,0],[0,0,Math.PI/2],48);
    cylinder(engine,0.69,0.69,0.18,darkMetal,[-1.96,0,0],[0,0,Math.PI/2],40);
    cylinder(engine,0.40,0.61,0.58,darkMetal,[-2.28,0,0],[0,0,Math.PI/2],40);

    const intake = new THREE.Group();
    intake.position.set(1.92,0,0);
    intake.rotation.y = Math.PI/2;
    engine.add(intake);
    add(intake,new THREE.TorusGeometry(0.69,0.085,18,56),metal);
    add(intake,new THREE.TorusGeometry(0.57,0.025,10,48),darkMetal);
    const rotor = new THREE.Group();
    rotor.position.z = 0.035;
    intake.add(rotor);
    cylinder(rotor,0.16,0.16,0.15,metal,[0,0,0],[Math.PI/2,0,0],24);
    for(let i=0;i<28;i++) {
      const blade = box(rotor,[0.095,0.52,0.055],darkMetal,[0,0.34,0]);
      blade.rotation.z = i*Math.PI*2/28;
      blade.rotation.x = -0.16;
    }
    fans.push(rotor);

    // Pylon and small nacelle access-panel details.
    box(root,[2.0,0.72,0.34],bellyPaint,[0.12,-0.27,z*0.87],[0,0,-0.055]);
    for(let i=0;i<3;i++) {
      box(engine,[0.018,0.13,0.34],paintShade,[-0.8+i*0.55,0.02,0.89]);
    }
    sphere(engine,0.045,red,[-1.55,-0.25,0.82],[1,1,0.5]);
  }
  makeEngine(-2.82);
  makeEngine(2.82);

  // Cabin windows, cockpit eyebrow windows, doors and emergency exit outlines.
  for(let x=-7.05;x<=6.78;x+=0.55) {
    for(const side of [-1,1]) {
      const window = sphere(root,0.105,black,[x,0.38,side*1.385],[1,1.12,0.22]);
      window.material = black;
      sphere(root,0.068,glass,[x-0.012,0.39,side*1.414],[1,1.12,0.08]);
    }
  }
  function makeDoor(x,side) {
    box(root,[1.08,2.12,0.06],bellyPaint,[x,0.02,side*1.385]);
    box(root,[0.94,1.96,0.035],paint,[x,0.02,side*1.43]);
    box(root,[0.42,0.44,0.04],glass,[x,0.54,side*1.46]);
    box(root,[0.10,0.14,0.045],metal,[x+0.34,-0.08,side*1.47]);
    box(root,[0.20,0.035,0.045],navy,[x,0.91,side*1.47]);
    box(root,[0.045,1.65,0.045],paintShade,[x-0.46,0.02,side*1.47]);
  }
  for(const x of [5.72,-5.82]) for(const side of [-1,1]) makeDoor(x,side);
  for(const x of [-2.65,0.15,3.0]) {
    box(root,[0.48,0.30,0.04],bellyPaint,[x,-0.76,1.30]);
    box(root,[0.26,0.10,0.045],darkMetal,[x,-0.76,1.33]);
  }

  // Flight deck interior: floor, side consoles, glare shield and instrument panels.
  const cockpit = new THREE.Group();
  cockpit.name = 'Detailed flight deck';
  root.add(cockpit);
  box(cockpit,[4.35,0.17,3.12],darkMetal,[6.10,-0.58,0]);
  for(const side of [-1,1]) {
    box(cockpit,[3.25,0.22,0.17],navy,[6.55,-0.28,side*1.30]);
    box(cockpit,[0.20,1.04,0.18],darkMetal,[4.92,-0.02,side*1.30]);
    box(cockpit,[2.65,0.16,0.30],navyLight,[6.35,-0.12,side*1.10]);
  }
  // Main glare shield and sloped instrument panel.
  box(cockpit,[0.42,0.24,3.0],darkMetal,[8.08,0.42,0]);
  box(cockpit,[0.22,1.05,2.85],navy,[7.88,-0.08,0],[0,0,-0.09]);
  box(cockpit,[1.85,0.82,0.94],darkMetal,[6.65,-0.59,0]);
  box(cockpit,[1.24,0.11,0.78],navy,[6.65,-0.14,0]);

  function instrumentScreen(x,y,z,w,h,accent=screenGlow) {
    box(cockpit,[0.13,h+0.14,w+0.14],darkMetal,[x,y,z]);
    box(cockpit,[0.035,h,w],screenMat,[x+0.075,y,z]);
    box(cockpit,[0.018,0.022,w*0.72],accent,[x+0.099,y+h*0.27,z]);
    box(cockpit,[0.018,0.018,w*0.46],amber,[x+0.099,y-h*0.18,z-w*0.12]);
    box(cockpit,[0.018,0.018,w*0.28],green,[x+0.099,y-h*0.32,z+w*0.15]);
  }
  for(const side of [-1,1]) {
    instrumentScreen(8.02,0.01,side*0.78,0.62,0.76);
    instrumentScreen(8.02,0.01,side*0.08,0.62,0.76,green);
    for(let i=0;i<5;i++) {
      cylinder(cockpit,0.052,0.052,0.07,metal,[7.98,0.58,side*(0.28+i*0.18)],[0,0,Math.PI/2],12);
    }
  }
  instrumentScreen(8.0,-0.79,0,0.70,0.40,amber);
  for(let i=0;i<4;i++) {
    cylinder(cockpit,0.105,0.105,0.075,metal,[7.96,-0.74,-0.9+i*0.28],[0,0,Math.PI/2],20);
  }
  // Dual control columns and yokes.
  for(const z of [-0.78,0.78]) {
    cylinder(cockpit,0.065,0.085,0.72,metal,[7.05,-0.36,z]);
    box(cockpit,[0.14,0.13,0.82],darkMetal,[7.07,0.03,z]);
    box(cockpit,[0.18,0.18,0.16],navyLight,[7.07,0.04,z-0.36]);
    box(cockpit,[0.18,0.18,0.16],navyLight,[7.07,0.04,z+0.36]);
  }
  // Pedestal, throttle levers, flap and speed-brake controls.
  box(cockpit,[1.45,0.20,0.92],darkMetal,[6.15,-0.02,0]);
  for(const z of [-0.25,0,0.25]) {
    box(cockpit,[0.12,0.60,0.075],metal,[6.10,0.30,z],[0,0,-0.18]);
    box(cockpit,[0.22,0.16,0.14],navyLight,[6.04,0.58,z],[0,0,-0.18]);
  }
  box(cockpit,[0.10,0.44,0.08],amber,[6.62,0.18,0.34],[0,0,-0.25]);
  box(cockpit,[0.10,0.44,0.08],green,[6.62,0.18,-0.34],[0,0,-0.25]);
  // Pilot seats, armrests and headrests.
  for(const z of [-0.78,0.78]) {
    box(cockpit,[0.98,0.18,0.92],navy,[5.18,-0.08,z]);
    box(cockpit,[0.23,1.34,0.91],navy,[4.78,0.55,z],[0,0,-0.10]);
    box(cockpit,[0.20,0.34,0.64],darkMetal,[4.68,1.23,z]);
    box(cockpit,[0.55,0.10,0.16],darkMetal,[5.15,0.18,z-0.49]);
    box(cockpit,[0.55,0.10,0.16],darkMetal,[5.15,0.18,z+0.49]);
    cylinder(cockpit,0.07,0.07,0.75,metal,[5.20,-0.58,z]);
  }
  // Overhead panel with grouped switches and rotary controls.
  box(cockpit,[2.08,0.18,2.58],darkMetal,[5.75,1.62,0],[0,0,0.10]);
  for(let row=0;row<3;row++) for(let col=0;col<8;col++) {
    const z=-1.0+col*0.285, x=5.05+row*0.55;
    box(cockpit,[0.18,0.045,0.13],(row+col)%5===0?amber:navyLight,[x,1.50,z]);
    cylinder(cockpit,0.024,0.024,0.09,metal,[x,1.42,z],[Math.PI/2,0,0],8);
  }

  // Windshield panes, framing, side glass and wiper arms.
  box(root,[0.10,1.02,1.16],glass,[8.65,0.82,-0.64],[0,0,-0.08]);
  box(root,[0.10,1.02,1.16],glass,[8.65,0.82,0.64],[0,0,-0.08]);
  box(root,[0.12,1.20,0.12],paintShade,[8.68,0.85,0]);
  box(root,[0.12,0.12,2.50],paintShade,[8.65,1.38,0]);
  for(const side of [-1,1]) {
    box(root,[1.02,0.72,0.07],glass,[7.35,0.86,side*1.38],[0,0,-0.10]);
    box(root,[0.90,0.035,0.035],darkMetal,[8.35,0.28,side*0.72],[0,0,-0.10]);
  }

  // Landing gear: twin nose wheels, main bogies, struts, torque links and doors.
  const gear = new THREE.Group();
  gear.name = 'Landing gear assembly';
  root.add(gear);
  function wheel(x,y,z,r=0.34,width=0.20) {
    cylinder(gear,r,r,width,rubber,[x,y,z],[Math.PI/2,0,0],28);
    cylinder(gear,r*0.58,r*0.58,width+0.025,metal,[x,y,z],[Math.PI/2,0,0],24);
    cylinder(gear,r*0.24,r*0.24,width+0.04,darkMetal,[x,y,z],[Math.PI/2,0,0],20);
    cylinder(gear,r*0.10,r*0.10,width+0.05,metal,[x,y,z],[Math.PI/2,0,0],16);
  }
  function strut(x,y,z,len,r=0.075) {
    cylinder(gear,r,r*1.2,len,metal,[x,y,z]);
  }
  strut(7.03,-1.88,0,1.18,0.085);
  cylinder(gear,0.10,0.10,0.72,metal,[7.03,-2.17,0],[Math.PI/2,0,0],16);
  wheel(7.03,-2.57,-0.22,0.28,0.18);
  wheel(7.03,-2.57,0.22,0.28,0.18);
  box(gear,[1.05,0.08,0.78],paint,[7.03,-1.75,0]);
  for(const side of [-1,1]) {
    const z=side*2.38;
    strut(-1.55,-1.88,z,1.34,0.095);
    cylinder(gear,0.10,0.10,1.10,metal,[-1.55,-2.28,z],[0,0,Math.PI/2],16);
    box(gear,[0.25,0.42,0.18],darkMetal,[-1.55,-2.08,z]);
    for(const x of [-1.94,-1.16]) {
      wheel(x,-2.60,z-0.22,0.38,0.18);
      wheel(x,-2.60,z+0.22,0.38,0.18);
    }
    box(gear,[1.32,0.09,1.18],paint,[-1.55,-1.76,z]);
    // Bogie torque link and hydraulic detail.
    cylinder(gear,0.035,0.035,0.60,metal,[-1.55,-2.05,z],[0,0,Math.PI/2],12);
  }

  // Antennas, static ports, service markings and navigation lighting.
  box(root,[0.55,0.07,0.34],paintShade,[1.2,1.43,0]);
  box(root,[0.30,0.08,0.20],paintShade,[-5.9,1.43,0]);
  sphere(root,0.10,red,[-0.55,1.48,0]);
  sphere(root,0.10,red,[-7.55,4.72,0]);
  sphere(root,0.11,red,[9.05,0.05,0]);
  sphere(root,0.12,red,[0.9,0.02,-8.48]);
  sphere(root,0.12,green,[0.9,0.02,8.48]);
  for(const side of [-1,1]) {
    for(let i=0;i<4;i++) {
      sphere(root,0.028,metal,[-3.2+i*0.16,-0.12,side*1.39],[1,1,0.35]);
    }
    box(root,[4.8,0.16,0.025],navyLight,[-0.1,0.86,side*1.415]);
  }
  // Small belly fairings and drain masts.
  for(const x of [-4.6,-2.0,2.8,5.4]) {
    box(root,[0.28,0.08,0.18],bellyPaint,[x,-1.36,0]);
  }
  cylinder(root,0.025,0.012,0.32,darkMetal,[-6.2,-1.30,0]);

  root.position.set(-260,3.43,-30);
  scene.add(root);
  return { root, fans, gear, cockpit, wings: { left: leftWing, right: rightWing } };
}
