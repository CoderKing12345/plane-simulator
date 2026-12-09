import * as THREE from 'three';
export function createAircraft(scene){
 const root=new THREE.Group();
 const paint=new THREE.MeshStandardMaterial({color:0xe7edf0,metalness:.38,roughness:.31});
 const navy=new THREE.MeshStandardMaterial({color:0x16364a,metalness:.55,roughness:.25});
 const glass=new THREE.MeshPhysicalMaterial({color:0x163b50,metalness:.55,roughness:.12,clearcoat:1});
 const alloy=new THREE.MeshStandardMaterial({color:0x8b989d,metalness:.85,roughness:.23});
 const rubber=new THREE.MeshStandardMaterial({color:0x11191d,roughness:.9});
 // Fuselage axis is longitudinal X; tapered nose/tail sections improve silhouette.
 const body=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.15,19,40,1,true),paint);body.rotation.z=Math.PI/2;root.add(body);
 const nose=new THREE.Mesh(new THREE.SphereGeometry(1.14,32,24),paint);nose.scale.set(1.8,.92,.92);nose.position.x=9.35;root.add(nose);
 const tail=new THREE.Mesh(new THREE.SphereGeometry(1.12,28,20),paint);tail.scale.set(1.15,.95,.95);tail.position.x=-9.1;root.add(tail);
 // Swept wing surfaces as extruded planforms.
 function makeWing(sign,span,chord){const s=new THREE.Shape();s.moveTo(-chord*.48,0);s.lineTo(chord*.52,0);s.lineTo(chord*.18,span);s.lineTo(-chord*.42,span*.96);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.18,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.06,bevelThickness:.05});const m=new THREE.Mesh(g,paint);m.rotation.x=sign*Math.PI/2;m.position.set(0,-.05,sign*.05);root.add(m);}
 makeWing(1,8.1,5.1);makeWing(-1,8.1,5.1);
 const fin=new THREE.Mesh(new THREE.BoxGeometry(3.7,3.6,.24),paint);fin.position.set(-7.2,1.75,0);fin.rotation.z=-.18;root.add(fin);
 const stab=new THREE.Mesh(new THREE.BoxGeometry(4.9,.18,2.0),paint);stab.position.set(-7.2,.55,0);root.add(stab);
 const fans=[];
 for(const z of [-2.55,2.55]){
  const pod=new THREE.Mesh(new THREE.CylinderGeometry(.77,.7,3.7,36),paint);pod.rotation.z=Math.PI/2;pod.position.set(1.7,-.48,z);root.add(pod);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(.69,.09,12,32),alloy);lip.position.set(3.55,-.48,z);lip.rotation.y=Math.PI/2;root.add(lip);
  const fan=new THREE.Group();fan.position.set(3.56,-.48,z);fan.rotation.y=Math.PI/2;
  const hub=new THREE.Mesh(new THREE.SphereGeometry(.17,16,12),alloy);fan.add(hub);
  for(let i=0;i<14;i++){const blade=new THREE.Mesh(new THREE.BoxGeometry(.08,.58,.13),navy);blade.position.y=.29;blade.rotation.x=i*Math.PI/7;fan.add(blade);}
  root.add(fan);fans.push(fan);
 }
 // Cockpit windshield and passenger windows.
 const wind=new THREE.Mesh(new THREE.BoxGeometry(.8,.5,1.75),glass);wind.position.set(9.2,.48,0);root.add(wind);
 for(let x=-7.5;x<7.9;x+=.58)for(const z of [-1.145,1.145]){const w=new THREE.Mesh(new THREE.SphereGeometry(.078,10,8),navy);w.scale.set(1,.72,.15);w.position.set(x,.34,z);root.add(w);}
 // Main and nose landing gear, with paired wheels.
 const gear=new THREE.Group();
 function wheelAssembly(x,y,z){const strut=new THREE.Mesh(new THREE.CylinderGeometry(.065,.09,1.0,10),alloy);strut.position.set(x,y+.42,z);gear.add(strut);for(const dz of [-.18,.18]){const wh=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.16,20),rubber);wh.rotation.x=Math.PI/2;wh.position.set(x,y,z+dz);gear.add(wh);}}
 wheelAssembly(-1.4,-1.55,-.65);wheelAssembly(-1.4,-1.55,.65);wheelAssembly(7.0,-1.35,0);root.add(gear);
 // Red/green wingtip navigation lights.
 for(const [z,c] of [[-8.05,0xff3434],[8.05,0x42ffad]]){const l=new THREE.Mesh(new THREE.SphereGeometry(.12,12,8),new THREE.MeshBasicMaterial({color:c}));l.position.set(1.0,.02,z);root.add(l);}
 root.position.set(0,7,0);scene.add(root);return{root,fans,gear};
}
