import * as THREE from 'three';
import { MILESTONES } from '../data/milestones.js';

export class AnimalMessengers {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.entries = [];

    MILESTONES.forEach((m) => this._buildMessengerStop(m));
  }

  _buildMessengerStop(m) {
    const xPos = m.side * 9.8;
    const group = new THREE.Group();
    group.position.set(xPos, 0, m.z);
    group.rotation.y = m.side > 0 ? -Math.PI / 2 : Math.PI / 2;

    // Moonlit stone milestone plinth
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.85, 0.55, 8),
      new THREE.MeshStandardMaterial({ color: 0x454036, roughness: 0.84, metalness: 0.08 })
    );
    plinth.position.y = 0.28;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Sculpted Narnia Woodland Animal Messenger
    const animalGroup = this._createAnimalSculpt(m.animal, m.accent);
    animalGroup.position.y = 0.56;
    group.add(animalGroup);

    // Glowing ribbon-tied 3D Parchment Scroll extended toward the chariot on proximity
    const scrollGroup = new THREE.Group();
    scrollGroup.position.set(0, 1.55, 1.05);

    const paper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.95, 10),
      new THREE.MeshStandardMaterial({
        color: 0xf4e4bc,
        emissive: 0xf5c96a,
        emissiveIntensity: 0.18,
        roughness: 0.4
      })
    );
    paper.rotation.z = Math.PI / 2;
    scrollGroup.add(paper);

    const ribbon = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.03, 6, 12),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    ribbon.rotation.y = Math.PI / 2;
    scrollGroup.add(ribbon);
    group.add(scrollGroup);

    // Soft glowing beacon ring on the causeway beside the messenger
    const padRing = new THREE.Mesh(
      new THREE.RingGeometry(1.8, 2.25, 32),
      new THREE.MeshBasicMaterial({ color: m.accent, side: THREE.DoubleSide, transparent: true, opacity: 0.3 })
    );
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.set(0, 0.06, m.z);
    this.scene.add(padRing);

    const glow = new THREE.PointLight(m.accent, 0.65, 14);
    glow.position.set(0, 2.6, 0.6);
    group.add(glow);

    this.scene.add(group);
    this.physics.addStaticCircle(xPos, m.z, 2.0, `messenger-${m.id}`);

    this.entries.push({
      milestone: m,
      group,
      animalGroup,
      scrollGroup,
      padRing,
      baseYaw: group.rotation.y
    });
  }

  _createAnimalSculpt(type, accentHex) {
    const g = new THREE.Group();
    const colorMap = {
      stag: 0xf8fafc,
      owl: 0xe2e8f0,
      fox: 0xea580c,
      guardian: 0xd97706,
      wolf: 0x94a3b8
    };
    const mat = new THREE.MeshStandardMaterial({ color: colorMap[type] || 0xf8fafc, roughness: 0.55, flatShading: true });
    const eyeMat = new THREE.MeshBasicMaterial({ color: accentHex });

    if (type === 'owl') {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 10), mat);
      body.scale.set(0.9, 1.35, 0.85);
      body.position.y = 0.85;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), mat);
      head.position.y = 1.62;
      g.add(head);
      [-0.14, 0.14].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), eyeMat);
        eye.position.set(x, 1.66, 0.3);
        g.add(eye);
      });
      return g;
    }

    // Quadruped woodland messenger (White Stag, Fox, Golden Cub, Silver Wolf)
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 1.35), mat);
    body.position.y = 0.95;
    body.castShadow = true;
    g.add(body);

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), mat);
    head.position.set(0, 1.48, 0.72);
    g.add(head);

    [-0.12, 0.12].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
      eye.position.set(x, 1.54, 0.96);
      g.add(eye);
    });

    if (type === 'stag') {
      const antlerMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.35 });
      [-0.18, 0.18].forEach((ax) => {
        const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.75, 5), antlerMat);
        horn.position.set(ax * 1.4, 1.95, 0.66);
        horn.rotation.z = ax > 0 ? -0.42 : 0.42;
        g.add(horn);
      });
    }

    [[-0.2, 0.45], [0.2, 0.45], [-0.2, -0.45], [0.2, -0.45]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.78, 6), mat);
      leg.position.set(lx, 0.39, lz);
      g.add(leg);
    });

    return g;
  }

  update(chariotState, dt, elapsed) {
    let activeMilestone = null;

    for (const e of this.entries) {
      const dist = Math.hypot(chariotState.x, chariotState.z - e.milestone.z);
      const isNear = dist < 13.5;
      if (isNear) activeMilestone = e.milestone;

      // Turn animal gently toward the rider and extend the glowing scroll
      const targetScrollZ = isNear ? 1.85 : 1.05;
      e.scrollGroup.position.z += (targetScrollZ - e.scrollGroup.position.z) * Math.min(1, dt * 5);
      e.scrollGroup.position.y = 1.58 + Math.sin(elapsed * 3.2) * 0.12;
      e.scrollGroup.rotation.y += dt * (isNear ? 2.4 : 0.8);

      e.padRing.material.opacity = isNear ? 0.52 : 0.24 + Math.sin(elapsed * 2.5) * 0.06;
    }

    return activeMilestone;
  }
}
