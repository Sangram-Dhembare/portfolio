import * as THREE from 'three';
import { terrainHeightAt, WATER_BODY, waterWaveHeightAt } from '../data/terrain.js';

function createWaterGeometry(body, radialSegments = 64, rings = 22) {
  const positions = [0, body.level, 0];
  const indices = [];

  for (let ring = 1; ring <= rings; ring++) {
    const radius = (body.radius * ring) / rings;
    for (let segment = 0; segment < radialSegments; segment++) {
      const angle = (segment / radialSegments) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const wave = waterWaveHeightAt(body.x + x, body.z + z, 0, body);
      positions.push(x, body.level + wave, z);
    }
  }

  const firstRing = 1;
  for (let segment = 0; segment < radialSegments; segment++) {
    const next = (segment + 1) % radialSegments;
    indices.push(0, firstRing + next, firstRing + segment);
  }

  for (let ring = 1; ring < rings; ring++) {
    const innerRing = 1 + (ring - 1) * radialSegments;
    const outerRing = 1 + ring * radialSegments;
    for (let segment = 0; segment < radialSegments; segment++) {
      const next = (segment + 1) % radialSegments;
      const inner = innerRing + segment;
      const innerNext = innerRing + next;
      const outer = outerRing + segment;
      const outerNext = outerRing + next;
      indices.push(inner, innerNext, outerNext, inner, outerNext, outer);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.boundingSphere = new THREE.Sphere(
    new THREE.Vector3(0, body.level, 0),
    Math.hypot(body.radius, body.level + 0.2)
  );
  return geometry;
}

export class WaterSurface {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.body = WATER_BODY;
    this.geometry = createWaterGeometry(this.body);
    this.mesh = new THREE.Mesh(
      this.geometry,
      new THREE.MeshPhysicalMaterial({
        color: 0x213a42,
        emissive: 0x080f12,
        emissiveIntensity: 0.18,
        roughness: 0.18,
        metalness: 0.18,
        clearcoat: 0.86,
        clearcoatRoughness: 0.12,
        transparent: true,
        opacity: 0.46,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.mesh.position.set(this.body.x, 0, this.body.z);
    this.mesh.renderOrder = 1;
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);

    this._buildMoonReflection();
    this._buildSunkenSword();

    this.foam = new THREE.Mesh(
      new THREE.RingGeometry(this.body.radius - 0.48, this.body.radius + 0.18, 128),
      new THREE.MeshBasicMaterial({
        color: 0xb9a77f,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.foam.rotation.x = -Math.PI / 2;
    this.foam.position.set(this.body.x, this.body.level + 0.012, this.body.z);
    this.scene.add(this.foam);

    this.ripples = Array.from({ length: 3 }, () => {
      const material = new THREE.MeshBasicMaterial({
        color: 0xe7d6a8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const ripple = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.04, 48), material);
      ripple.rotation.x = -Math.PI / 2;
      ripple.visible = false;
      this.scene.add(ripple);
      return ripple;
    });

    this.rippleAges = this.ripples.map(() => -1);
    this.lastWetCoverage = 0;
    this.physics.addWaterBody(this.body);
  }

  _buildMoonReflection() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const context = canvas.getContext('2d');
    const sheen = context.createLinearGradient(0, 0, canvas.width, 0);
    sheen.addColorStop(0, 'rgba(255, 239, 195, 0)');
    sheen.addColorStop(0.32, 'rgba(255, 239, 195, 0.08)');
    sheen.addColorStop(0.5, 'rgba(255, 247, 220, 0.45)');
    sheen.addColorStop(0.68, 'rgba(255, 239, 195, 0.08)');
    sheen.addColorStop(1, 'rgba(255, 239, 195, 0)');
    context.fillStyle = sheen;
    context.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < 96; i++) {
      const width = 8 + Math.random() * 96;
      context.fillStyle = `rgba(255, 238, 191, ${0.025 + Math.random() * 0.12})`;
      context.fillRect(Math.random() * (canvas.width - width), Math.random() * canvas.height, width, 1 + Math.random() * 2);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.reflection = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 18),
      new THREE.MeshBasicMaterial({
        map: texture,
        color: 0xffedc4,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false
      })
    );
    this.reflection.rotation.x = -Math.PI / 2;
    this.reflection.rotation.y = Math.atan2(this.body.x + 26, this.body.z + 330);
    this.reflection.position.set(this.body.x, this.body.level + 0.035, this.body.z - 3);
    this.reflection.renderOrder = 2;
    this.scene.add(this.reflection);
  }

  _buildSunkenSword() {
    const swordX = this.body.x + 5;
    const swordZ = this.body.z - 4.5;
    const sword = new THREE.Group();
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.12, 0);
    bladeShape.lineTo(-0.1, 1.02);
    bladeShape.lineTo(0, 1.42);
    bladeShape.lineTo(0.1, 1.02);
    bladeShape.lineTo(0.12, 0);
    bladeShape.closePath();

    const bladeMaterial = new THREE.MeshStandardMaterial({
      color: 0xd7dfe1,
      emissive: 0x9caab2,
      emissiveIntensity: 0.82,
      metalness: 0.24,
      roughness: 0.32,
      side: THREE.DoubleSide
    });
    const blade = new THREE.Mesh(
      new THREE.ExtrudeGeometry(bladeShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 }),
      bladeMaterial
    );
    sword.add(blade);

    const brass = new THREE.MeshStandardMaterial({ color: 0x9f753c, metalness: 0.66, roughness: 0.4 });
    const leather = new THREE.MeshStandardMaterial({ color: 0x3e291d, roughness: 0.86 });
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.12), brass);
    guard.position.y = -0.02;
    sword.add(guard);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.44, 8), leather);
    grip.position.y = -0.26;
    sword.add(grip);
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), brass);
    pommel.position.y = -0.51;
    sword.add(pommel);

    this.swordGlint = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.96, 0.008),
      new THREE.MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: 0.84, depthWrite: false })
    );
    this.swordGlint.position.set(-0.025, 0.68, 0.052);
    sword.add(this.swordGlint);
    const swordLight = new THREE.PointLight(0xffdf9a, 0.72, 4.5, 2);
    swordLight.position.set(0, 0, 0.3);
    sword.add(swordLight);

    sword.rotation.x = -Math.PI / 2;
    sword.rotation.z = -0.22;
    sword.scale.setScalar(1.25);
    sword.position.set(swordX, terrainHeightAt(swordX, swordZ) + 0.06, swordZ);
    this.scene.add(sword);
  }

  _startRipples(x, z, surfaceY) {
    this.ripples.forEach((ripple, index) => {
      ripple.position.set(x, surfaceY + 0.025 + index * 0.002, z);
      ripple.scale.setScalar(1);
      ripple.material.opacity = 0.48;
      ripple.visible = true;
      this.rippleAges[index] = -index * 0.16;
    });
  }

  update(chariotState, dt, elapsed) {
    const positions = this.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = this.body.x + positions.getX(i);
      const z = this.body.z + positions.getZ(i);
      positions.setY(i, this.body.level + waterWaveHeightAt(x, z, elapsed, this.body));
    }
    positions.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.foam.material.opacity = 0.1 + Math.sin(elapsed * 1.15) * 0.025;
    this.reflection.position.y = this.body.level + waterWaveHeightAt(this.body.x, this.body.z, elapsed, this.body) + 0.035;
    this.reflection.position.x = this.body.x + Math.sin(elapsed * 0.31) * 0.14;
    this.reflection.position.z = this.body.z - 3 + Math.sin(elapsed * 0.27) * 0.18;
    this.reflection.material.opacity = 0.55 + (Math.sin(elapsed * 0.8) + 1) * 0.08;
    this.swordGlint.material.opacity = 0.34 + (Math.sin(elapsed * 1.7) + 1) * 0.25;

    const water = this.physics.sampleWaterSurface(chariotState.x, chariotState.z, elapsed);
    const wetCoverage = water && water.depth > 0.08 ? water.coverage : 0;
    if (wetCoverage > 0.3 && this.lastWetCoverage <= 0.3) {
      this._startRipples(chariotState.x, chariotState.z, water.surfaceY);
    }
    this.lastWetCoverage = wetCoverage;

    this.ripples.forEach((ripple, index) => {
      if (!ripple.visible) return;
      let age = this.rippleAges[index] + dt;
      if (age < 0) {
        this.rippleAges[index] = age;
        return;
      }
      if (age >= 1.15) {
        ripple.visible = false;
        this.rippleAges[index] = -1;
        return;
      }

      this.rippleAges[index] = age;
      const progress = age / 1.15;
      ripple.scale.setScalar(1 + progress * 3.8);
      ripple.material.opacity = (1 - progress) * 0.48;
    });
  }
}
