import * as THREE from 'three';

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.currentPos = new THREE.Vector3(0, 9.5, 32);
    this.currentLook = new THREE.Vector3(0, 2, 0);
    this.shakeIntensity = 0;
    this.finaleActive = false;
  }

  triggerShake(amount = 0.85) {
    this.shakeIntensity = Math.max(this.shakeIntensity, amount);
  }

  setFinale(active) {
    this.finaleActive = active;
  }

  update(chariotState, dt) {
    const speed = Math.hypot(chariotState.vx, chariotState.vz);

    if (this.finaleActive) {
      // Smoothly sweep skyward to frame the full moon, comet & Sagittarius constellation
      const targetPos = new THREE.Vector3(chariotState.x, 4.5, chariotState.z + 11);
      const targetLook = new THREE.Vector3(chariotState.x - 4, 38, chariotState.z - 120);

      this.currentPos.lerp(targetPos, Math.min(1, dt * 1.8));
      this.currentLook.lerp(targetLook, Math.min(1, dt * 1.6));
      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.currentLook);

      this.camera.fov += (54 - this.camera.fov) * Math.min(1, dt * 2.5);
      this.camera.updateProjectionMatrix();
      return;
    }

    // Heading-locked trailing camera (always stays behind the charioteer even in Free Roam)
    const forwardX = -Math.sin(chariotState.heading);
    const forwardZ = -Math.cos(chariotState.heading);

    const followDist = 15.2 + (speed / 30) * 2.6;
    const followHeight = 7.2 + (speed / 30) * 1.2 + chariotState.y * 0.45;

    const desiredPos = new THREE.Vector3(
      chariotState.x - forwardX * followDist,
      followHeight,
      chariotState.z - forwardZ * followDist
    );

    const desiredLook = new THREE.Vector3(
      chariotState.x + forwardX * 9.5,
      2.1 + chariotState.y * 0.35,
      chariotState.z + forwardZ * 9.5
    );

    const smoothPos = Math.min(1, dt * 5.8);
    const smoothLook = Math.min(1, dt * 7.5);
    this.currentPos.lerp(desiredPos, smoothPos);
    this.currentLook.lerp(desiredLook, smoothLook);

    this.camera.position.copy(this.currentPos);

    // Apply roar / bump camera shake
    if (this.shakeIntensity > 0.01) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 0.7;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.35);
    }

    this.camera.lookAt(this.currentLook);

    // Subtle dynamic FOV boost when galloping
    const targetFov = 46 + (speed / 30) * 8;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 4.5);
    this.camera.updateProjectionMatrix();
  }
}
