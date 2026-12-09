import * as THREE from 'three';

function seededRandom(seed = 123456) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeGroundTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(451);
  ctx.fillStyle = '#647b4d';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 36000; i++) {
    const g = 72 + Math.floor(rand() * 65);
    ctx.fillStyle = `rgba(${35 + Math.floor(rand()*28)},${g},${30 + Math.floor(rand()*25)},${0.12 + rand()*0.22})`;
    ctx.fillRect(rand()*512, rand()*512, 1 + rand()*3, 1 + rand()*3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(8088);
  ctx.fillStyle = '#343a3d';
  ctx.fillRect(0, 0, 1024, 512);
  // Fine aggregate, patching, tyre scuffs and subtle weathering.
  for (let i = 0; i < 98000; i++) {
    const n = 75 + Math.floor(rand() * 95);
    const alpha = 0.035 + rand() * 0.16;
    ctx.fillStyle = `rgba(${n},${n+2},${n+3},${alpha})`;
    ctx.fillRect(rand()*1024, rand()*512, 1 + rand()*2.2, 1 + rand()*2.2);
  }
  for (let i = 0; i < 70; i++) {
    ctx.strokeStyle = `rgba(18,22,24,${0.025 + rand()*0.06})`;
    ctx.lineWidth = 1 + rand()*3;
    const x = rand()*1024, y = rand()*512;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x + 15 + rand()*110, y + (rand()-.5)*8); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function buildWorld(scene) {
  const rand = seededRandom(991);
  const grassTexture = makeGroundTexture();
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(5000, 5000),
    new THREE.MeshStandardMaterial({ map: grassTexture, roughness: 1 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.38;
  scene.add(grass);

  // Distant low ridges establish a horizon without pretending the full airport exists yet.
  const ridgeMaterials = [0x53685a, 0x687c67, 0x7c896e].map(
    color => new THREE.MeshStandardMaterial({ color, roughness: 1 })
  );
  for (let i = 0; i < 34; i++) {
    const h = 65 + rand() * 180;
    const r = 70 + rand() * 150;
    const mountain = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), ridgeMaterials[i % 3]);
    mountain.position.set(-1050 + rand()*2100, h*0.43 - 0.4, -900 + rand()*1800);
    mountain.scale.z = 0.72 + rand()*0.5;
    scene.add(mountain);
  }

  // Runway 09/27: long asphalt surface, shoulder strips and a clear centreline.
  const asphaltMap = makeAsphaltTexture();
  const asphalt = new THREE.MeshStandardMaterial({
    map: asphaltMap, color: 0xb8bec0, roughness: 0.94, metalness: 0.02
  });
  const shoulderMat = new THREE.MeshStandardMaterial({ color: 0x555b5d, roughness: 1 });
  const runway = new THREE.Mesh(new THREE.BoxGeometry(720, 0.8, 72), asphalt);
  runway.position.set(0, 0.05, -30);
  runway.receiveShadow = true;
  scene.add(runway);

  const shoulder = new THREE.Mesh(new THREE.BoxGeometry(744, 0.34, 84), shoulderMat);
  shoulder.position.set(0, -0.13, -30);
  shoulder.receiveShadow = true;
  scene.add(shoulder);

  const markingMat = new THREE.MeshStandardMaterial({ color: 0xf4f1e5, roughness: 0.82 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf2c84b, roughness: 0.85 });
  const darkRubber = new THREE.MeshBasicMaterial({ color: 0x202629, transparent: true, opacity: 0.24 });
  const line = (x, z, length, width, mat = markingMat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(length, 0.025, width), mat);
    m.position.set(x, 0.466, z);
    scene.add(m);
    return m;
  };

  // Runway edge lines and centreline dashes.
  line(0, -64.2, 720, 0.8);
  line(0, 4.2, 720, 0.8);
  for (let x = -300; x <= 300; x += 30) line(x, -30, 15, 0.72);

  // Threshold piano keys at both ends, plus aiming point blocks.
  for (const end of [-1, 1]) {
    const thresholdX = end * 337;
    for (let i = 0; i < 12; i++) {
      const z = -60 + i * 5.45;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.026, 3.2), markingMat);
      bar.position.set(thresholdX, 0.468, z);
      scene.add(bar);
    }
    for (const xOffset of [end * 62, end * 78]) {
      line(end * 0 + xOffset, -45, 22, 3.0);
      line(xOffset, -15, 22, 3.0);
    }
    // Runway designation stencils, oriented to be legible from the approach direction.
    const numberCanvas = document.createElement('canvas');
    numberCanvas.width = 256; numberCanvas.height = 128;
    const nctx = numberCanvas.getContext('2d');
    nctx.clearRect(0, 0, 256, 128);
    nctx.fillStyle = '#f4f1e5';
    nctx.font = 'bold 92px Arial';
    nctx.textAlign = 'center'; nctx.textBaseline = 'middle';
    nctx.fillText(end < 0 ? '09' : '27', 128, 64);
    const numberTexture = new THREE.CanvasTexture(numberCanvas);
    numberTexture.colorSpace = THREE.SRGBColorSpace;
    const number = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 9),
      new THREE.MeshBasicMaterial({ map: numberTexture, transparent: true, side: THREE.DoubleSide })
    );
    number.rotation.x = -Math.PI / 2;
    number.position.set(end * 306, 0.472, -30);
    if (end > 0) number.rotation.z = Math.PI;
    scene.add(number);
  }

  // Touchdown-zone rubber traces: restrained dark streaks in the touchdown area.
  for (let i = 0; i < 30; i++) {
    const x = -250 + rand() * 150;
    const z = -37 + rand() * 14;
    const mark = new THREE.Mesh(new THREE.BoxGeometry(3 + rand()*8, 0.008, 0.12 + rand()*0.22), darkRubber);
    mark.position.set(x, 0.467, z);
    mark.rotation.y = (rand() - 0.5) * 0.12;
    scene.add(mark);
  }

  // Parallel taxiway and a simple connector. Full terminal/apron is deliberately phase two.
  const taxiMat = new THREE.MeshStandardMaterial({ color: 0x444b4d, roughness: 0.97 });
  const taxi = new THREE.Mesh(new THREE.BoxGeometry(500, 0.42, 18), taxiMat);
  taxi.position.set(-45, -0.12, 82);
  scene.add(taxi);
  const taxiCentre = new THREE.Mesh(new THREE.BoxGeometry(500, 0.024, 0.34), yellowMat);
  taxiCentre.position.set(-45, 0.102, 82);
  scene.add(taxiCentre);
  const connector = new THREE.Mesh(new THREE.BoxGeometry(18, 0.42, 108), taxiMat);
  connector.position.set(-265, -0.12, 28);
  scene.add(connector);
  const connectorLine = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.024, 108), yellowMat);
  connectorLine.position.set(-265, 0.102, 28);
  scene.add(connectorLine);

  // Simple airfield perimeter lights and runway edge lights.
  const edgeLightMat = new THREE.MeshBasicMaterial({ color: 0xe9f6ff });
  const blueLightMat = new THREE.MeshBasicMaterial({ color: 0x3b9cff });
  for (let x = -350; x <= 350; x += 18) {
    for (const z of [-67.5, 7.5]) {
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), edgeLightMat);
      light.position.set(x, 0.65, z);
      scene.add(light);
    }
  }
  for (let x = -275; x <= 180; x += 22) {
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), blueLightMat);
    light.position.set(x, 0.35, 91);
    scene.add(light);
  }

  // Windsock gives a scale cue; static until the wind system is added.
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 9, 8), shoulderMat);
  pole.position.set(245, 4.1, 145);
  scene.add(pole);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.65, 5.2, 8, 1, true), new THREE.MeshStandardMaterial({
    color: 0xf0f0e6, roughness: 0.9, side: THREE.DoubleSide
  }));
  sock.rotation.z = -Math.PI / 2;
  sock.position.set(247.3, 8.2, 145);
  scene.add(sock);
}
