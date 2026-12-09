import * as THREE from 'three';
export class FlightModel{
 constructor(aircraft){this.aircraft=aircraft;this.speed=0;this.throttle=.42;this.pitch=0;this.roll=0;this.yaw=0;this.altitude=7;this.verticalSpeed=0;this.heading=0;this.flaps=0;this.gear=true;this.brake=false;this.keys={};this.distance=0;}
 reset(){this.speed=0;this.throttle=.42;this.pitch=0;this.roll=0;this.yaw=0;this.altitude=7;this.verticalSpeed=0;this.heading=0;this.flaps=0;this.gear=true;this.brake=false;this.distance=0;this.aircraft.root.position.set(0,7,0);this.aircraft.root.rotation.set(0,0,0);}
 update(dt){
  const k=this.keys;if(k.ShiftLeft||k.ShiftRight)this.throttle=Math.min(1,this.throttle+dt*.2);if(k.ControlLeft||k.ControlRight)this.throttle=Math.max(0,this.throttle-dt*.2);
  const p=(k.KeyW?1:0)-(k.KeyS?1:0),r=(k.KeyA?1:0)-(k.KeyD?1:0),y=(k.KeyQ?1:0)-(k.KeyE?1:0);
  this.pitch=THREE.MathUtils.damp(this.pitch,p*.38,1.55,dt);this.roll=THREE.MathUtils.damp(this.roll,r*.68,2.0,dt);this.yaw=THREE.MathUtils.damp(this.yaw,y*.32-this.roll*.18,1.4,dt);
  const target=this.throttle*150;const acceleration=(target-this.speed)*(this.speed<target?.32:.13);this.speed=Math.max(0,this.speed+acceleration*dt-(this.brake&&this.altitude<=7?16*dt:0));
  // Simplified lift/weight model; intentionally labelled as an approximation.
  const airspeed=Math.max(0,this.speed),liftCoeff=Math.max(0,(airspeed-35)/105),flapLift=this.flaps?1.13:1;
  const lift=liftCoeff*9.81*flapLift*Math.max(.25,Math.cos(this.roll));
  const pitchInput=this.pitch*5.8;this.verticalSpeed+=(lift-9.81+pitchInput)*dt;this.verticalSpeed*=Math.pow(.986,dt*60);
  if(this.altitude<=7&&this.verticalSpeed<0){this.verticalSpeed=0;this.altitude=7;}
  this.altitude=THREE.MathUtils.clamp(this.altitude+this.verticalSpeed*dt,7,4200);
  this.heading=(this.heading+this.yaw*dt*24+360)%360;
  const radians=this.heading*Math.PI/180;const distance=this.speed*dt*.19;this.distance+=distance;
  const root=this.aircraft.root;root.position.x+=Math.sin(radians)*distance;root.position.z-=Math.cos(radians)*distance;root.position.y=this.altitude;
  root.rotation.order='YXZ';root.rotation.y=-radians;root.rotation.x=this.pitch*.3;root.rotation.z=-this.roll;
  this.aircraft.fans.forEach(f=>f.rotation.z+=dt*(8+this.throttle*72));this.aircraft.gear.visible=this.gear;
 }
}
