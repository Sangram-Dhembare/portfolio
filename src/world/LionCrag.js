import * as THREE from 'three';
import { terrainHeightAt } from '../data/terrain.js';

export class GreatGoldenLion {
  constructor(scene, physics, assetLoader, onRoar) {
    this.scene = scene;
    this.physics = physics;
    this.assetLoader = assetLoader;
    this.onRoar = onRoar;

    this.x = 24;
    this.z = -194;
    this.roarTimer = 0;

    this.root = new THREE.Group();
    this.root.position.set(this.x, terrainHeightAt(this.x, this.z), this.z);
    this.root.rotation.y = -0.85; // Regal gaze toward the royal causeway

    this.lionGroup = new THREE.Group();
    this.headGroup = null;
    this.jawMesh = null;
    this.maneGroup = null;
    this.shockwaveRing = null;
    this.glbMixer = null;

    this._buildCrag();
    this._buildSculptedLion();
    this._buildShockwave();
    this.scene.add(this.root);

    // Solid crag collider with bump-to-roar callback!
    this.physics.addStaticCircle(this.x, this.z, 5.2, 'lion-crag', () => this.triggerRoar());

    // Optional drop-in GLB upgrade (public/models/lion.glb)
    this._tryUpgradeGLB();
  }

  _buildCrag() {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9, flatShading: true });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85, flatShading: true });

    const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.8, 1), rockMat);
    baseRock.scale.set(1.15, 0.72, 1.05);
    baseRock.position.y = 1.65;
    baseRock.castShadow = true;
    baseRock.receiveShadow = true;
    this.root.add(baseRock);

    const upperLedge = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 3.6, 1.2, 9), rockMat);
    upperLedge.position.y = 3.2;
    upperLedge.receiveShadow = true;
    this.root.add(upperLedge);

    const snowCap = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.7, 0.16, 9), snowMat);
    snowCap.position.y = 3.82;
    this.root.add(snowCap);

    // Warm golden backlight illuminating Aslan-inspired lion silhouette
    const haloLight = new THREE.PointLight(0xf59e0b, 3.2, 28);
    haloLight.position.set(0, 6.4, 1.2);
    this.root.add(haloLight);
  }

  _buildSculptedLion() {
    this.lionGroup.position.set(0, 3.9, 0);
    this.root.add(this.lionGroup);

    const furMat = new THREE.MeshStandardMaterial({
      color: 0xd99b38,
      emissive: 0x78350f,
      emissiveIntensity: 0.16,
      roughness: 0.55,
      flatShading: true
    });
    const maneMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      emissive: 0xb45309,
      emissiveIntensity: 0.24,
      roughness: 0.65,
      flatShading: true
    });
    const goldAccentMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.3,
      roughness: 0.5,
      flatShading: true
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const noseMat = new THREE.MeshStandardMaterial({ color: 0x29150b, roughness: 0.4 });

    // Regal seated sphinx-like muscular feline body
    const chest = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), furMat);
    chest.scale.set(0.95, 1.05, 1.15);
    chest.position.set(0, 1.25, 0.55);
    chest.castShadow = true;
    this.lionGroup.add(chest);

    const haunches = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 1), furMat);
    haunches.scale.set(0.95, 0.82, 1.15);
    haunches.position.set(0, 0.78, -0.72);
    haunches.castShadow = true;
    this.lionGroup.add(haunches);

    // Strong seated front forelegs & paws
    [-0.48, 0.48].forEach((x) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 1.35, 8), furMat);
      leg.position.set(x, 0.68, 1.05);
      leg.rotation.x = -0.12;
      leg.castShadow = true;
      this.lionGroup.add(leg);

      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), furMat);
      paw.scale.set(1.0, 0.55, 1.4);
      paw.position.set(x, 0.14, 1.28);
      this.lionGroup.add(paw);
    });

    // Curled tufted feline tail
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.08, 6, 14, Math.PI * 1.1), furMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(0.65, 0.35, -1.1);
    this.lionGroup.add(tail);

    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 7), maneMat);
    tuft.position.set(1.28, 0.35, -0.88);
    tuft.rotation.z = -Math.PI / 2;
    this.lionGroup.add(tuft);

    // Sculpted Head & 3-Layer Radial Golden Mane
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 2.08, 1.18);
    this.lionGroup.add(this.headGroup);

    this.maneGroup = new THREE.Group();
    this.headGroup.add(this.maneGroup);

    // 3 concentric rings of overlapping sculpted mane locks
    const layers = [
      { count: 14, r: 0.72, z: -0.18, scale: 1.05, mat: maneMat },
      { count: 12, r: 0.62, z: 0.04, scale: 0.88, mat: goldAccentMat },
      { count: 10, r: 0.5,  z: 0.22, scale: 0.7,  mat: maneMat }
    ];
    layers.forEach((layer) => {
      for (let i = 0; i < layer.count; i++) {
        const a = (i / layer.count) * Math.PI * 2;
        const lock = new THREE.Mesh(new THREE.ConeGeometry(0.26 * layer.scale, 0.68 * layer.scale, 5), layer.mat);
        lock.position.set(Math.cos(a) * layer.r, Math.sin(a) * layer.r, layer.z);
        lock.rotation.z = a - Math.PI / 2;
        lock.rotation.x = -0.22;
        this.maneGroup.add(lock);
      }
    });

    // Broad feline cranium, brow ridge, muzzle & articulated jaw
    const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 1), furMat);
    skull.position.set(0, 0.05, 0.28);
    this.headGroup.add(skull);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.48), furMat);
    snout.position.set(0, -0.06, 0.68);
    this.headGroup.add(snout);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.16, 3), noseMat);
    nose.rotation.x = Math.PI / 2;
    nose.rotation.z = Math.PI;
    nose.position.set(0, 0.02, 0.94);
    this.headGroup.add(nose);

    this.jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.42), furMat);
    this.jawMesh.position.set(0, -0.25, 0.62);
    this.headGroup.add(this.jawMesh);

    // Rounded lion ears & glowing amber eyes
    [-0.36, 0.36].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), furMat);
      ear.scale.set(1, 0.85, 0.55);
      ear.position.set(x, 0.46, 0.25);
      this.headGroup.add(ear);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), eyeMat);
      eye.position.set(x * 0.58, 0.14, 0.68);
      this.headGroup.add(eye);
    });
  }

  _buildShockwave() {
    this.shockwaveRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.14, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0 })
    );
    this.shockwaveRing.rotation.x = Math.PI / 2;
    this.shockwaveRing.position.y = 4.6;
    this.root.add(this.shockwaveRing);
  }

  async _tryUpgradeGLB() {
    const gltf = await this.assetLoader.loadOptionalGLB(`${import.meta.env.BASE_URL}models/lion.glb`);
    if (gltf) {
      this.root.remove(this.lionGroup);
      const { group, animations } = this.assetLoader.cloneNormalized(gltf, 3.2, null);
      group.position.set(0, 3.85, 0);
      this.root.add(group);
      this.lionGroup = group;

      if (animations.length > 0) {
        this.glbMixer = new THREE.AnimationMixer(group);
        this.glbMixer.clipAction(animations[0]).play();
      }
    }
  }

  triggerRoar() {
    this.roarTimer = 1.8;
    if (this.onRoar) this.onRoar();
  }

  update(dt, elapsed) {
    if (this.glbMixer) this.glbMixer.update(dt);

    if (this.roarTimer > 0) {
      this.roarTimer = Math.max(0, this.roarTimer - dt);
      const p = 1 - this.roarTimer / 1.8;

      if (this.headGroup && this.jawMesh && this.maneGroup) {
        this.headGroup.rotation.x = -0.35 * Math.sin(p * Math.PI);
        this.jawMesh.rotation.x = 0.55 * Math.sin(p * Math.PI);
        this.maneGroup.rotation.z = Math.sin(elapsed * 28) * 0.12;
      }

      this.shockwaveRing.scale.setScalar(1 + p * 4.5);
      this.shockwaveRing.material.opacity = Math.max(0, (1 - p) * 0.9);
    } else {
      if (this.headGroup && this.jawMesh && this.maneGroup) {
        this.headGroup.rotation.x = Math.sin(elapsed * 1.1) * 0.04;
        this.jawMesh.rotation.x *= 0.85;
        this.maneGroup.rotation.z *= 0.85;
      }
      this.shockwaveRing.material.opacity = 0;
    }
  }
}
