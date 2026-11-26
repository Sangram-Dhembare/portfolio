import * as THREE from 'three';
import { CENTRAL_PLAZA_Z } from '../data/milestones.js';

export class EnchantedForest {
  constructor(scene, physics, assetLoader, onOrbCollect, onPropHit) {
    this.scene = scene;
    this.physics = physics;
    this.assetLoader = assetLoader;
    this.onOrbCollect = onOrbCollect;
    this.onPropHit = onPropHit;

    this.deerHerd = [];
    this.starlightOrbs = [];
    this.runeStones = [];
    this.collectedOrbs = 0;

    this._buildSnowyForest();
    this._buildFrozenPond();
    this._buildRoamingDeerHerd();
    this._buildFreeRoamPlayground();
  }

  _isClearArea(x, z) {
    // Keep causeway, Central Plaza, Lion Crag, and frozen pond clear of trees
    if (Math.abs(x) < 12.5) return false;
    if (Math.hypot(x, z - CENTRAL_PLAZA_Z) < 23) return false;
    if (Math.hypot(x - 24, z + 194) < 12) return false;
    if (Math.hypot(x + 32, z + 122) < 14) return false;
    return true;
  }

  _buildSnowyForest() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.92 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x0f2d27, roughness: 0.85, flatShading: true });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.82, flatShading: true });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9, flatShading: true });
    const shroomMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    // 190 snow-dusted pines & ancient woodland trees with solid trunk colliders
    let placed = 0;
    let attempts = 0;
    while (placed < 190 && attempts < 700) {
      attempts++;
      const x = (Math.random() - 0.5) * 175;
      const z = -Math.random() * 380 + 28;
      if (!this._isClearArea(x, z)) continue;

      const scale = 0.85 + Math.random() * 0.95;
      const tree = new THREE.Group();
      tree.position.set(x, 0, z);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.4 * scale, 2.2 * scale, 7), trunkMat);
      trunk.position.y = 1.1 * scale;
      trunk.castShadow = true;
      tree.add(trunk);

      for (let tier = 0; tier < 3; tier++) {
        const r = (2.1 - tier * 0.48) * scale;
        const h = (2.7 - tier * 0.25) * scale;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), pineMat);
        cone.position.y = (2.5 + tier * 1.55) * scale;
        cone.castShadow = true;
        tree.add(cone);

        const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, h * 0.42, 7), snowMat);
        cap.position.y = (3.15 + tier * 1.55) * scale;
        tree.add(cap);
      }

      this.scene.add(tree);
      this.physics.addStaticCircle(x, z, 0.85 * scale, 'tree');
      placed++;
    }

    // Mossy boulders & glowing bioluminescent woodland mushrooms
    for (let i = 0; i < 36; i++) {
      const x = (Math.random() > 0.5 ? 1 : -1) * (14 + Math.random() * 64);
      const z = -Math.random() * 350 + 10;
      if (!this._isClearArea(x, z)) continue;

      const r = 1.0 + Math.random() * 1.4;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
      rock.position.set(x, r * 0.45, z);
      rock.scale.set(1.2, 0.75, 1.0);
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.scene.add(rock);
      this.physics.addStaticCircle(x, z, r * 1.05, 'boulder');

      // Bioluminescent mushroom cluster beside select boulders
      if (i % 2 === 0) {
        for (let m = 0; m < 3; m++) {
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 6), shroomMat);
          cap.position.set(x + r + m * 0.32, 0.35, z + (m - 1) * 0.28);
          this.scene.add(cap);
        }
      }
    }
  }

  _buildFrozenPond() {
    const pond = new THREE.Mesh(
      new THREE.CircleGeometry(10.5, 32),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.38,
        roughness: 0.12,
        metalness: 0.75
      })
    );
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(-32, 0.05, -122);
    this.scene.add(pond);
  }

  _createDeerMesh(isStag) {
    const group = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: isStag ? 0xa16207 : 0xb45309, roughness: 0.72, flatShading: true });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.58, 1.25), furMat);
    body.position.y = 1.05;
    body.castShadow = true;
    group.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.65, 6), furMat);
    neck.position.set(0, 1.48, 0.55);
    neck.rotation.x = 0.38;
    group.add(neck);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.42), furMat);
    head.position.set(0, 1.78, 0.76);
    group.add(head);

    if (isStag) {
      [-0.12, 0.12].forEach((ax) => {
        const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.55, 5), antlerMat);
        antler.position.set(ax * 1.4, 2.08, 0.68);
        antler.rotation.z = ax > 0 ? -0.45 : 0.45;
        group.add(antler);
      });
    }

    const legs = [];
    [[-0.18, 0.42], [0.18, 0.42], [-0.18, -0.42], [0.18, -0.42]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.9, 6), furMat);
      leg.position.set(lx, 0.45, lz);
      group.add(leg);
      legs.push(leg);
    });

    return { group, legs };
  }

  _buildRoamingDeerHerd() {
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const homeX = side * (22 + Math.random() * 44);
      const homeZ = -25 - Math.random() * 310;
      const { group, legs } = this._createDeerMesh(i % 3 === 0);
      group.position.set(homeX, 0, homeZ);
      this.scene.add(group);

      this.deerHerd.push({
        group,
        legs,
        x: homeX,
        z: homeZ,
        homeX,
        homeZ,
        angle: Math.random() * Math.PI * 2,
        speed: 2.2 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  _buildFreeRoamPlayground() {
    // 1. 12 Collectible Glowing Starlight Orbs scattered off-road for Free Roam fun
    const orbGeo = new THREE.OctahedronGeometry(0.72, 0);
    const orbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const orbPositions = [
      [-26, -34], [26, -52], [-34, -88], [32, -110],
      [-24, -145], [38, -152], [-42, -198], [40, -225],
      [-28, -255], [34, -278], [-38, -305], [26, -322]
    ];
    orbPositions.forEach(([ox, oz], idx) => {
      const mesh = new THREE.Mesh(orbGeo, orbMat);
      mesh.position.set(ox, 1.8, oz);
      this.scene.add(mesh);
      this.starlightOrbs.push({ mesh, collected: false, phase: idx * 0.7 });
    });

    // 2. 3 Wooden Jump Ramps in the forest glades
    const rampMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const rampCoords = [[-22, -74], [24, -138], [-25, -242]];
    rampCoords.forEach(([rx, rz]) => {
      const rampGeo = new THREE.BoxGeometry(5.6, 0.35, 9.5);
      const ramp = new THREE.Mesh(rampGeo, rampMat);
      ramp.position.set(rx, 0.85, rz);
      ramp.rotation.x = 0.22;
      ramp.castShadow = true;
      ramp.receiveShadow = true;
      this.scene.add(ramp);
      this.physics.addJumpRamp(rx, rz, 2.8, 4.75, 1.85);
    });

    // 3. 18 Knockable Medieval Wooden Barrels & Crates
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
    const ironBandMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.4 });
    const propClusters = [
      [-15, -30], [15, -66], [-16, -104], [17, -158], [-17, -206], [16, -254]
    ];
    propClusters.forEach(([cx, cz]) => {
      for (let j = 0; j < 3; j++) {
        const isBarrel = j % 2 === 0;
        const mesh = isBarrel
          ? new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.15, 10), woodMat)
          : new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 1.05), woodMat);
        mesh.position.set(cx + (j - 1) * 1.4, 0.58, cz + (j % 2) * 1.2);
        mesh.castShadow = true;
        if (isBarrel) {
          const band = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 6, 16), ironBandMat);
          band.rotation.x = Math.PI / 2;
          mesh.add(band);
        }
        this.scene.add(mesh);
        this.physics.addKnockable(mesh, 0.65);
      }
    });

    // 4. Interactive Glowing Rune Stones (ignite brightly when you ride close!)
    const runeCoords = [[-20, -162], [20, -162], [-22, -290], [22, -290]];
    runeCoords.forEach(([rx, rz]) => {
      const stone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.75, 3.2, 6),
        new THREE.MeshStandardMaterial({
          color: 0x334155,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.2,
          roughness: 0.7,
          flatShading: true
        })
      );
      stone.position.set(rx, 1.6, rz);
      stone.castShadow = true;
      this.scene.add(stone);
      this.physics.addStaticCircle(rx, rz, 0.85, 'rune-stone');
      this.runeStones.push({ mesh: stone, x: rx, z: rz, lit: false });
    });
  }

  update(chariotState, dt, elapsed) {
    // Roaming woodland deer herd (playfully scatter if the chariot rides near)
    for (const d of this.deerHerd) {
      const dx = d.x - chariotState.x;
      const dz = d.z - chariotState.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 14) {
        // Bound away playfully
        d.angle = Math.atan2(dx, dz);
        d.x += Math.sin(d.angle) * d.speed * 2.4 * dt;
        d.z += Math.cos(d.angle) * d.speed * 2.4 * dt;
      } else {
        d.angle += Math.sin(elapsed * 0.6 + d.phase) * dt * 0.45;
        d.x += Math.sin(d.angle) * d.speed * dt;
        d.z += Math.cos(d.angle) * d.speed * dt;
        // Keep deer off the central causeway
        if (Math.abs(d.x) < 13.5) d.angle = d.x < 0 ? -Math.PI / 2 : Math.PI / 2;
        if (Math.hypot(d.x - d.homeX, d.z - d.homeZ) > 26) {
          d.angle = Math.atan2(d.homeX - d.x, d.homeZ - d.z);
        }
      }

      d.group.position.set(d.x, Math.abs(Math.sin(elapsed * 5 + d.phase)) * 0.25, d.z);
      d.group.rotation.y = d.angle;
      d.legs.forEach((leg, idx) => {
        leg.rotation.x = Math.sin(elapsed * 7 + d.phase + idx * 1.5) * 0.5;
      });
    }

    // Starlight Orb collection
    for (const orb of this.starlightOrbs) {
      if (orb.collected) continue;
      orb.mesh.rotation.y += dt * 1.8;
      orb.mesh.position.y = 1.85 + Math.sin(elapsed * 2.8 + orb.phase) * 0.35;

      const dx = orb.mesh.position.x - chariotState.x;
      const dz = orb.mesh.position.z - chariotState.z;
      if (dx * dx + dz * dz < 9.0) {
        orb.collected = true;
        orb.mesh.visible = false;
        this.collectedOrbs++;
        if (this.onOrbCollect) this.onOrbCollect(this.collectedOrbs, this.starlightOrbs.length);
      }
    }

    // Ignite ancient Rune Stones on approach
    for (const r of this.runeStones) {
      const dist = Math.hypot(r.x - chariotState.x, r.z - chariotState.z);
      const targetIntensity = dist < 12 ? 1.8 : 0.22;
      r.mesh.material.emissiveIntensity += (targetIntensity - r.mesh.material.emissiveIntensity) * Math.min(1, dt * 4);
    }

    // Update knockable barrels & crates
    this.physics.updateKnockables(chariotState, dt, this.onPropHit);
  }
}
