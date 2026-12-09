import * as THREE from 'three';

// PRO FLIGHT SIMULATOR flight model. World scale is intentionally compact for browser performance.
// Speed is stored in m/s; the aircraft's world travel is scaled for the current environment.
export class FlightModel {
  constructor(aircraft) {
    this.aircraft = aircraft;
    this.keys = {};
    this.reset();
  }

  reset() {
    this.speed = 0;
    this.throttle = 0.42;
    this.pitch = 0;
    this.roll = 0;
    this.yaw = 0;
    this.pitchAngle = 0;
    this.altitude = 3.43;
    this.verticalSpeed = 0;
    this.heading = 0;
    this.flaps = 0;
    this.gear = true;
    this.gearDeploy = 1;
    this.brake = true;
    this.fuel = 100;
    this.engineRpm = 650;
    this.engineTemp = 24;
    this.distance = 0;
    this.stallWarning = false;
    this.onGround = true;
    this.keys = {};
    this.aircraft.root.position.set(-260, 3.43, -30);
    this.aircraft.root.rotation.set(0, 0, 0);
    this.aircraft.root.visible = true;
    if (this.aircraft.gear) { this.aircraft.gear.visible = true; this.aircraft.gear.scale.set(1, 1, 1); }
    this.gearDeploy = 1;
  }

  setFlaps(value) {
    const stops = [0, 10, 20, 30];
    this.flaps = stops.includes(value) ? value : 0;
  }

  update(dt) {
    const k = this.keys;
    const step = Math.min(dt, 0.04);

    // Throttle levers / keyboard inputs.
    if (k.ShiftLeft || k.ShiftRight) this.throttle += step * 0.22;
    if (k.ControlLeft || k.ControlRight) this.throttle -= step * 0.22;
    this.throttle = THREE.MathUtils.clamp(this.throttle, 0, 1);

    const pitchInput = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0);
    const rollInput = (k.KeyA ? 1 : 0) - (k.KeyD ? 1 : 0);
    const rudderInput = (k.KeyQ ? 1 : 0) - (k.KeyE ? 1 : 0);
    this.pitch = THREE.MathUtils.damp(this.pitch, pitchInput, 1.8, step);
    this.roll = THREE.MathUtils.damp(this.roll, rollInput, 2.2, step);
    this.yaw = THREE.MathUtils.damp(this.yaw, rudderInput, 2.0, step);
    this.pitchAngle = THREE.MathUtils.damp(this.pitchAngle, this.pitch * 0.17, 1.8, step);

    // Turbofan spool and a simple thrust/drag model.
    const targetRpm = 650 + this.throttle * 1850;
    this.engineRpm = THREE.MathUtils.damp(this.engineRpm, targetRpm, 0.8, step);
    this.engineTemp = THREE.MathUtils.damp(
      this.engineTemp, 24 + this.throttle * 390, 0.22, step
    );
    const thrust = this.throttle * 8.2;
    const drag = 0.018 * this.speed + 0.0008 * this.speed * this.speed;
    const braking = this.brake && this.onGround ? 13 : 0;
    this.speed = Math.max(0, this.speed + (thrust - drag - braking) * step);
    this.speed = Math.min(this.speed, 155);

    // Approximate lift curve. Flaps add lift at low speed but also add drag.
    const flapLift = 1 + this.flaps * 0.006;
    const flapDrag = this.flaps * 0.012;
    if (this.speed > 0) this.speed = Math.max(0, this.speed - flapDrag * this.speed * step);
    const liftRatio = Math.pow(this.speed / 76, 2) *
      (0.72 + Math.max(0, this.pitchAngle) * 2.1) * flapLift;
    this.stallWarning = !this.onGround && this.speed < 54;

    if (this.onGround) {
      if (liftRatio > 1.02 && this.pitchAngle > 0.045 && this.speed > 58) {
        this.onGround = false;
        this.verticalSpeed = 1.8;
      } else {
        this.verticalSpeed = 0;
        this.altitude = 3.43;
      }
    } else {
      const stallPenalty = this.stallWarning ? 1.25 : 0;
      const liftAcceleration = (liftRatio - 1) * 9.81 - stallPenalty;
      this.verticalSpeed += liftAcceleration * step;
      this.verticalSpeed = THREE.MathUtils.clamp(this.verticalSpeed, -28, 24);
      this.altitude += this.verticalSpeed * step;
      if (this.altitude <= 3.43) {
        this.altitude = 3.43;
        this.verticalSpeed = 0;
        this.onGround = true;
      }
    }

    // Coordinated banked turns; heading 000 points down the runway (+X).
    const bank = this.roll * 0.62;
    if (this.onGround && this.speed < 28) this.heading = (this.heading + this.yaw * step * 8 + 360) % 360;
    const turnRate = this.speed > 12
      ? (9.81 * Math.tan(bank) / Math.max(this.speed, 18)) * (180 / Math.PI)
      : this.yaw * 18;
    if (!this.onGround) this.heading = (this.heading + (turnRate + this.yaw * 5) * step + 360) % 360;

    const radians = this.heading * Math.PI / 180;
    const travel = this.speed * step * 0.19;
    this.distance += travel;
    const root = this.aircraft.root;
    root.position.x += Math.cos(radians) * travel;
    root.position.z -= Math.sin(radians) * travel;
    root.position.y = this.altitude;
    root.rotation.order = 'YXZ';
    root.rotation.y = -radians;
    root.rotation.x = -this.roll * 0.42;
    root.rotation.z = this.pitchAngle;

    // Engine fan animation and landing gear visibility.
    if (this.aircraft.fans) {
      this.aircraft.fans.forEach((fan, index) => {
        fan.rotation.z += step * (5 + this.throttle * 80) * (index ? -1 : 1);
      });
    }
    if (this.aircraft.gear) {
      this.gearDeploy = THREE.MathUtils.damp(this.gearDeploy, this.gear ? 1 : 0.015, 2.4, step);
      this.aircraft.gear.visible = true;
      this.aircraft.gear.scale.setScalar(this.gearDeploy);
    }

    // Fuel consumption is slow enough for a normal browser flight session.
    if (this.throttle > 0.05 && this.speed > 1) {
      this.fuel = Math.max(0, this.fuel - step * (0.0015 + this.throttle * 0.003));
    }
  }
}
