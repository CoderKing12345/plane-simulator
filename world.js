import * as THREE from 'three';
export function buildWorld(scene){
 const ocean=new THREE.Mesh(new THREE.PlaneGeometry(7000,7000),new THREE.MeshStandardMaterial({color:0x17465d,metalness:.42,roughness:.3}));ocean.rotation.x=-Math.PI/2;ocean.position.y=-4;scene.add(ocean);
 // Broad landmass with layered low-poly mountain ridges for a distant horizon.
 const landMat=new THREE.MeshStandardMaterial({color:0x637d68,roughness:1});
 const land=new THREE.Mesh(new THREE.CircleGeometry(1450,128),landMat);land.rotation.x=-Math.PI/2;land.position.set(-380,-2.5,-350);land.scale.set(1.1,.75,1);scene.add(land);
 const mountainMats=[0x455d55,0x536c5b,0x71816b].map(color=>new THREE.MeshStandardMaterial({color,roughness:1}));
 for(let i=0;i<36;i++){const h=120+Math.random()*300,r=100+Math.random()*190;const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,8),mountainMats[i%3]);m.position.set(-1200+Math.random()*1650,h*.42,-1050+Math.random()*1400);m.scale.z=.75+Math.random()*.6;scene.add(m);}
 // Runway, taxiway, apron, markings.
 const asphalt=new THREE.MeshStandardMaterial({color:0x303a40,roughness:.95}),paint=new THREE.MeshBasicMaterial({color:0xf0eee4});
 const runway=new THREE.Mesh(new THREE.BoxGeometry(1150,.8,64),asphalt);runway.position.set(0,.05,-30);scene.add(runway);
 const taxi=new THREE.Mesh(new THREE.BoxGeometry(650,.45,19),asphalt);taxi.position.set(-30,-.05,73);scene.add(taxi);
 for(const z of [-60,0]){const edge=new THREE.Mesh(new THREE.BoxGeometry(1125,.04,.7),paint);edge.position.set(0,.48,z);scene.add(edge);}
 for(let x=-520;x<520;x+=46){const d=new THREE.Mesh(new THREE.BoxGeometry(24,.04,.65),paint);d.position.set(x,.48,-30);scene.add(d);}
 for(let i=0;i<10;i++){const bar=new THREE.Mesh(new THREE.BoxGeometry(3,.05,16),paint);bar.position.set(-520+i*8,.5,-30);scene.add(bar);}
 // Terminal with glass curtain wall and tower.
 const concrete=new THREE.MeshStandardMaterial({color:0xb5c2c5,roughness:.72}),glass=new THREE.MeshPhysicalMaterial({color:0x1d4658,metalness:.48,roughness:.14,transparent:true,opacity:.9});
 const term=new THREE.Mesh(new THREE.BoxGeometry(190,18,42),concrete);term.position.set(-125,9,132);scene.add(term);
 const glazing=new THREE.Mesh(new THREE.BoxGeometry(188,11,.8),glass);glazing.position.set(-125,9,110.7);scene.add(glazing);
 const roof=new THREE.Mesh(new THREE.BoxGeometry(200,2.5,50),new THREE.MeshStandardMaterial({color:0x253744,metalness:.35,roughness:.42}));roof.position.set(-125,19,132);scene.add(roof);
 const tower=new THREE.Group(),shaft=new THREE.Mesh(new THREE.BoxGeometry(9,56,9),concrete),cab=new THREE.Mesh(new THREE.BoxGeometry(19,8,19),glass),cap=new THREE.Mesh(new THREE.BoxGeometry(22,2,22),roof.material);shaft.position.y=28;cab.position.y=58;cap.position.y=63;tower.add(shaft,cab,cap);tower.position.set(28,0,158);scene.add(tower);
 // Distant city as instanced blocks to keep draw calls low.
 const geo=new THREE.BoxGeometry(1,1,1),mat=new THREE.MeshStandardMaterial({color:0x7c8b8c,roughness:.9}),city=new THREE.InstancedMesh(geo,mat,900),dummy=new THREE.Object3D();
 for(let i=0;i<900;i++){const x=-850+Math.random()*1600,z=270+Math.random()*1150,w=9+Math.random()*30,h=8+Math.random()*70,d=10+Math.random()*28;dummy.position.set(x,h/2,z);dummy.scale.set(w,h,d);dummy.updateMatrix();city.setMatrixAt(i,dummy.matrix);}scene.add(city);
 // Clouds are layered clusters, kept lightweight.
 const cloudMat=new THREE.MeshStandardMaterial({color:0xe7f0f3,roughness:1,transparent:true,opacity:.76});
 for(let i=0;i<40;i++){const group=new THREE.Group();for(let j=0;j<6;j++){const puff=new THREE.Mesh(new THREE.SphereGeometry(20+Math.random()*22,12,8),cloudMat);puff.position.set((Math.random()-.5)*85,(Math.random()-.5)*18,(Math.random()-.5)*45);puff.scale.y=.5;group.add(puff);}group.position.set(-1400+Math.random()*2800,180+Math.random()*190,-1400+Math.random()*2800);scene.add(group);}
}
