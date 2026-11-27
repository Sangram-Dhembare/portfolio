import * as THREE from 'three';
import { CENTRAL_PLAZA_Z } from '../data/milestones.js';
import { terrainHeightAt, WATER_BODY } from '../data/terrain.js';
import { WaterSurface } from './WaterSurface.js';

export class EnchantedForest {
  constructor(scene, physics, assetLoader, onOrbCollect, onPropHit, onRuneActivate) {
    this.scene = scene;
    this.physics = physics;
    this.assetLoader = assetLoader;
    this.onOrbCollect = onOrbCollect;
    this.onPropHit = onPropHit;
    this.onRuneActivate = onRuneActivate;

    this.deerHerd = [];
    this.starlightOrbs = [];
    this.runeStones = [];
    this.folioLanternMaterials = [];
    this.collectedOrbs = 0;

    this._buildSnowyForest();
    this._buildFrozenPond();
    this._buildRoamingDeerHerd();
    this._buildFreeRoamPlayground();
    void this._loadFolioReferenceAssets().catch((error) => {
      console.error('Unable to add the folio woodland assets; procedural scenery remains active.', error);
    });
  }

  _isClearArea(x, z) {
    // Keep causeway, Central Plaza, Lion Crag, and frozen pond clear of trees
    if (Math.abs(x) < 12.5) return false;
    if (Math.hypot(x, z - CENTRAL_PLAZA_Z) < 23) return false;
    if (Math.hypot(x - 24, z + 194) < 12) return false;
    if (Math.hypot(x - WATER_BODY.x, z - WATER_BODY.z) < WATER_BODY.radius + 6) return false;
    return true;
  }

  _buildSnowyForest() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.92 });
    const canopyMats = [0x273b2c, 0x344332, 0x293d3b, 0x414333].map(
      (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, flatShading: true })
    );
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x3a3935, roughness: 0.92, flatShading: true });
    const shroomMat = new THREE.MeshBasicMaterial({ color: 0xb8894d });
    const trunkGeometry = new THREE.CylinderGeometry(0.24, 0.4, 2.2, 7);
    const canopyGeometry = new THREE.DodecahedronGeometry(1.25, 1);
    const trunkMatrices = [];
    const canopyMatrices = canopyMats.map(() => []);
    const treeRoot = new THREE.Object3D();
    const treePart = new THREE.Object3D();

    const makePartMatrix = (x, y, z, sx, sy, sz, scale) => {
      treePart.position.set(x * scale, y * scale, z * scale);
      treePart.scale.set(sx * scale, sy * scale, sz * scale);
      treePart.updateMatrix();
      return treeRoot.matrix.clone().multiply(treePart.matrix);
    };

    // Broad, irregular crowns give the woodland an old-world forest silhouette.
    let placed = 0;
    let attempts = 0;
    while (placed < 190 && attempts < 700) {
      attempts++;
      const x = (Math.random() - 0.5) * 175;
      const z = -Math.random() * 380 + 28;
      if (!this._isClearArea(x, z)) continue;

      const scale = 0.85 + Math.random() * 0.95;
      const colorIndex = Math.floor(Math.random() * canopyMats.length);
      treeRoot.position.set(x, terrainHeightAt(x, z), z);
      treeRoot.rotation.set(0, Math.random() * Math.PI * 2, 0);
      treeRoot.updateMatrix();
      trunkMatrices.push(makePartMatrix(0, 1.1, 0, 1, 1, 1, scale));
      canopyMatrices[colorIndex].push(
        makePartMatrix(0, 5.3, 0, 1.5, 1.35, 1.45, scale),
        makePartMatrix(-1.0, 5.0, 0.15, 0.9, 0.95, 0.9, scale),
        makePartMatrix(1.0, 5.1, -0.15, 0.92, 0.95, 0.92, scale),
        makePartMatrix(0.05, 6.35, 0.78, 0.92, 0.9, 0.92, scale),
        makePartMatrix(-0.15, 6.45, -0.72, 0.88, 0.9, 0.9, scale)
      );

      this.physics.addStaticCircle(x, z, 0.85 * scale, 'tree');
      placed++;
    }

    const addInstances = (geometry, material, matrices, castShadow = true) => {
      if (!matrices.length) return;
      const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = castShadow;
      mesh.computeBoundingSphere();
      this.scene.add(mesh);
    };

    addInstances(trunkGeometry, trunkMat, trunkMatrices);
    canopyMatrices.forEach((matrices, colorIndex) => {
      addInstances(canopyGeometry, canopyMats[colorIndex], matrices);
    });

    // Mossy boulders & glowing bioluminescent woodland mushrooms
    for (let i = 0; i < 36; i++) {
      const x = (Math.random() > 0.5 ? 1 : -1) * (14 + Math.random() * 64);
      const z = -Math.random() * 350 + 10;
      if (!this._isClearArea(x, z)) continue;

      const r = 1.0 + Math.random() * 1.4;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
      rock.position.set(x, terrainHeightAt(x, z) + r * 0.45, z);
      rock.scale.set(1.2, 0.75, 1.0);
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.scene.add(rock);
      this.physics.addStaticCircle(x, z, r * 1.05, 'boulder');

      // Bioluminescent mushroom cluster beside select boulders
      if (i % 2 === 0) {
        for (let m = 0; m < 3; m++) {
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 6), shroomMat);
          const capX = x + r + m * 0.32;
          const capZ = z + (m - 1) * 0.28;
          cap.position.set(capX, terrainHeightAt(capX, capZ) + 0.35, capZ);
          this.scene.add(cap);
        }
      }
    }
  }

  async _loadFolioReferenceAssets() {
    const [oakTrees, birchTrees, lanterns] = await Promise.all([
      this.assetLoader.loadOptionalGLB('/models/folio-oak-tree.glb'),
      this.assetLoader.loadOptionalGLB('/models/folio-birch-tree.glb'),
      this.assetLoader.loadOptionalGLB('/models/folio-lanterns.glb')
    ]);

    const treePlacements = [
      [-46, -54], [46, -82], [-58, -115], [55, -139],
      [-44, -165], [49, -205], [-61, -235], [61, -273],
      [-45, -312], [50, -350]
    ];
    [oakTrees, birchTrees].forEach((gltf, modelIndex) => {
      if (!gltf) return;
      const placements = treePlacements.filter((_, index) => index % 2 === modelIndex);
      this._addInstancedFolioTrees(gltf, placements);
    });

    if (lanterns) this._addFolioLanterns(lanterns);
  }

  _addInstancedFolioTrees(gltf, placements) {
    const eligible = placements.filter(([x, z]) => this._isClearArea(x, z));
    if (!eligible.length) return;

    gltf.scene.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(gltf.scene);
    const size = bounds.getSize(new THREE.Vector3());
    if (size.y <= 0.001) throw new Error('A folio tree model has no measurable height.');

    const targetHeight = 8.5;
    const normalizationScale = targetHeight / size.y;
    const center = bounds.getCenter(new THREE.Vector3());
    const normalization = new THREE.Matrix4()
      .makeTranslation(-center.x * normalizationScale, -bounds.min.y * normalizationScale, -center.z * normalizationScale)
      .multiply(new THREE.Matrix4().makeScale(normalizationScale, normalizationScale, normalizationScale));
    const parts = [];

    gltf.scene.traverse((node) => {
      if (!node.isMesh) return;
      const material = node.material.clone();
      const tint = node.name.startsWith('treeLeaves') ? 0x8498a8 : 0x8b7562;
      material.color.multiply(new THREE.Color(tint));
      parts.push({
        geometry: node.geometry,
        material,
        matrix: normalization.clone().multiply(node.matrixWorld)
      });
    });
    if (!parts.length) throw new Error('A folio tree model contains no mesh geometry.');

    const placementsWithTransforms = eligible.map(([x, z]) => {
      this.physics.addStaticCircle(x, z, 1.15, 'tree');
      const transform = new THREE.Object3D();
      transform.position.set(x, terrainHeightAt(x, z), z);
      transform.rotation.y = Math.random() * Math.PI * 2;
      transform.updateMatrix();
      return transform.matrix;
    });

    for (const part of parts) {
      const mesh = new THREE.InstancedMesh(part.geometry, part.material, placementsWithTransforms.length);
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      placementsWithTransforms.forEach((transform, index) => {
        mesh.setMatrixAt(index, transform.clone().multiply(part.matrix));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      this.scene.add(mesh);
    }
  }

  _addFolioLanterns(gltf) {
    gltf.scene.updateMatrixWorld(true);
    const sourceLanterns = [];
    gltf.scene.traverse((node) => {
      if (/^lantern(?:\.|$)/.test(node.name)) sourceLanterns.push(node);
    });
    if (!sourceLanterns.length) throw new Error('The folio lantern model contains no lantern nodes.');

    const sourceRoot = sourceLanterns[0];
    const sourceRootInverse = sourceRoot.matrixWorld.clone().invert();
    const parts = [];
    sourceRoot.traverse((node) => {
      if (!node.isMesh) return;
      parts.push({
        geometry: node.geometry,
        material: node.material,
        matrix: sourceRootInverse.clone().multiply(node.matrixWorld)
      });
    });
    if (!parts.length) throw new Error('The folio lantern model contains no mesh geometry.');
    const recordedMaterials = new Set();
    for (const part of parts) {
      const materials = Array.isArray(part.material) ? part.material : [part.material];
      for (const material of materials) {
        if (!material.emissiveMap || recordedMaterials.has(material)) continue;
        recordedMaterials.add(material);
        this.folioLanternMaterials.push({
          material,
          baseIntensity: material.emissiveIntensity,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    const scale = 2.3;
    const instanceMatrices = parts.map(() => []);
    for (const depthOffset of [-50, -190, -330]) {
      for (const source of sourceLanterns) {
        const x = source.position.x;
        const z = source.position.z + depthOffset;
        if (!this._isClearArea(x, z)) continue;

        const sourceBounds = new THREE.Box3().setFromObject(source);
        const localGroundOffset = sourceBounds.min.y - source.position.y;
        const transform = new THREE.Object3D();
        transform.position.set(x, terrainHeightAt(x, z) - localGroundOffset * scale, z);
        transform.scale.setScalar(scale);
        transform.rotation.y = Math.random() * Math.PI * 2;
        transform.updateMatrix();
        parts.forEach((part, index) => {
          instanceMatrices[index].push(transform.matrix.clone().multiply(part.matrix));
        });
        this.physics.addStaticCircle(x, z, 1.1, 'lantern');
      }
    }

    const instanceCount = instanceMatrices[0].length;
    if (!instanceCount) return;
    parts.forEach((part, partIndex) => {
      const mesh = new THREE.InstancedMesh(part.geometry, part.material, instanceCount);
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      instanceMatrices[partIndex].forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      this.scene.add(mesh);
    });
  }

  _buildFrozenPond() {
    this.water = new WaterSurface(this.scene, this.physics);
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
      group.position.set(homeX, terrainHeightAt(homeX, homeZ), homeZ);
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
        phase: Math.random() * Math.PI * 2,
        fearTimer: 0,
        fearX: 0,
        fearZ: 0
      });
    }
  }

  startleWildlife(sourceX, sourceZ, radius = 115) {
    for (const deer of this.deerHerd) {
      if (Math.hypot(deer.x - sourceX, deer.z - sourceZ) > radius) continue;
      deer.fearX = sourceX;
      deer.fearZ = sourceZ;
      deer.fearTimer = 4.5;
    }
  }

  _buildFreeRoamPlayground() {
    // 1. Repeating Starlight Orbs scattered off-road for Free Roam fun
    const orbGeo = new THREE.OctahedronGeometry(0.72, 0);
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.24,
      metalness: 0.12
    });
    const orbPositions = [
      [-26, -34], [26, -52], [-34, -88], [32, -110],
      [-24, -145], [38, -152], [-42, -198], [40, -225],
      [-28, -255], [34, -278], [-38, -305], [26, -322],
      [-50, -46], [54, -82], [-62, -118], [62, -136],
      [-50, -174], [54, -188], [-63, -224], [60, -244],
      [-52, -276], [61, -302], [-64, -332], [52, -352]
    ];
    orbPositions.forEach(([ox, oz], idx) => {
      const mesh = new THREE.Mesh(orbGeo, orbMat);
      const baseY = terrainHeightAt(ox, oz);
      mesh.position.set(ox, baseY + 1.85, oz);
      this.scene.add(mesh);
      this.starlightOrbs.push({
        mesh,
        baseY,
        collected: false,
        discovered: false,
        respawnAt: 0,
        waitingForExit: false,
        phase: idx * 0.7
      });
    });

    // 2. 3 Wooden Jump Ramps in the forest glades
    const rampMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const rampCoords = [[-22, -74], [24, -138], [-25, -242]];
    rampCoords.forEach(([rx, rz]) => {
      const rampGeo = new THREE.BoxGeometry(5.6, 0.35, 9.5);
      const ramp = new THREE.Mesh(rampGeo, rampMat);
      ramp.position.set(rx, terrainHeightAt(rx, rz) + 0.85, rz);
      ramp.rotation.x = 0.22;
      ramp.castShadow = true;
      ramp.receiveShadow = true;
      this.scene.add(ramp);
      this.physics.addJumpRamp(rx, rz, 2.8, 4.75, 1.85);
    });

    // 3. 24 knockable barrels and crates, reset after settling for repeat play.
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
    const ironBandMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.4 });
    const propClusters = [
      [-15, -30], [15, -66], [-16, -104], [17, -158],
      [-17, -206], [16, -254], [-16, -312], [17, -350]
    ];
    propClusters.forEach(([cx, cz]) => {
      for (let j = 0; j < 3; j++) {
        const isBarrel = j % 2 === 0;
        const propX = cx + (j - 1) * 1.4;
        const propZ = cz + (j % 2) * 1.2;
        const mesh = isBarrel
          ? new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.15, 10), woodMat)
          : new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 1.05), woodMat);
        mesh.position.set(propX, terrainHeightAt(propX, propZ) + 0.58, propZ);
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

    // 4. Rune stones flare each time the rider returns to their circle.
    const runeCoords = [
      [-20, -44], [20, -98], [-46, -154], [46, -180],
      [-22, -232], [24, -270], [-55, -320], [56, -344]
    ];
    runeCoords.forEach(([rx, rz]) => {
      const stone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.75, 3.2, 6),
        new THREE.MeshStandardMaterial({
          color: 0x334155,
          emissive: 0x9a6c38,
          emissiveIntensity: 0.2,
          roughness: 0.7,
          flatShading: true
        })
      );
      stone.position.set(rx, terrainHeightAt(rx, rz) + 1.6, rz);
      stone.castShadow = true;
      this.scene.add(stone);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.9, 1.24, 36),
        new THREE.MeshBasicMaterial({
          color: 0xd0a75c,
          transparent: true,
          opacity: 0.12,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(rx, terrainHeightAt(rx, rz) + 0.035, rz);
      this.scene.add(ring);
      this.physics.addStaticCircle(rx, rz, 0.85, 'rune-stone');
      this.runeStones.push({
        mesh: stone,
        ring,
        x: rx,
        z: rz,
        active: false,
        pulse: 0,
        cooldownUntil: 0
      });
    });
  }

  update(chariotState, dt, elapsed) {
    for (const lamp of this.folioLanternMaterials) {
      const flicker = 0.94 + (Math.sin(elapsed * 2.4 + lamp.phase) + 1) * 0.03;
      lamp.material.emissiveIntensity = lamp.baseIntensity * flicker;
    }

    // Roaming woodland deer herd (playfully scatter if the chariot rides near)
    for (const d of this.deerHerd) {
      const dx = d.x - chariotState.x;
      const dz = d.z - chariotState.z;
      const dist = Math.hypot(dx, dz);

      if (d.fearTimer > 0) {
        d.fearTimer = Math.max(0, d.fearTimer - dt);
        d.angle = Math.atan2(d.x - d.fearX, d.z - d.fearZ);
        const fleeSpeed = d.speed * 3.2;
        d.x += Math.sin(d.angle) * fleeSpeed * dt;
        d.z += Math.cos(d.angle) * fleeSpeed * dt;
      } else if (dist < 14) {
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

      const pondDx = d.x - WATER_BODY.x;
      const pondDz = d.z - WATER_BODY.z;
      const pondDistance = Math.hypot(pondDx, pondDz);
      if (pondDistance < WATER_BODY.radius + 3) {
        const safeDistance = WATER_BODY.radius + 3;
        const directionX = pondDistance > 0.001 ? pondDx / pondDistance : 1;
        const directionZ = pondDistance > 0.001 ? pondDz / pondDistance : 0;
        d.x = WATER_BODY.x + directionX * safeDistance;
        d.z = WATER_BODY.z + directionZ * safeDistance;
        d.angle = Math.atan2(directionX, directionZ);
      }

      d.group.position.set(
        d.x,
        terrainHeightAt(d.x, d.z) + Math.abs(Math.sin(elapsed * 5 + d.phase)) * 0.25,
        d.z
      );
      d.group.rotation.y = d.angle;
      d.legs.forEach((leg, idx) => {
        leg.rotation.x = Math.sin(elapsed * 7 + d.phase + idx * 1.5) * 0.5;
      });
    }

    // Starlight Orb collection
    for (const orb of this.starlightOrbs) {
      if (orb.collected) {
        if (elapsed < orb.respawnAt) continue;
        orb.collected = false;
        orb.mesh.visible = true;
        orb.waitingForExit = true;
      }
      orb.mesh.rotation.y += dt * 1.8;
      orb.mesh.position.y = orb.baseY + 1.85 + Math.sin(elapsed * 2.8 + orb.phase) * 0.35;

      const dx = orb.mesh.position.x - chariotState.x;
      const dz = orb.mesh.position.z - chariotState.z;
      const distanceSquared = dx * dx + dz * dz;
      if (orb.waitingForExit) {
        if (distanceSquared < 16) continue;
        orb.waitingForExit = false;
      }

      if (distanceSquared < 9.0) {
        orb.collected = true;
        orb.respawnAt = elapsed + 8;
        orb.waitingForExit = true;
        orb.mesh.visible = false;
        if (!orb.discovered) {
          orb.discovered = true;
          this.collectedOrbs++;
        }
        if (this.onOrbCollect) this.onOrbCollect(this.collectedOrbs, this.starlightOrbs.length);
      }
    }

    // Rune stones trigger on entry and can be activated again after leaving.
    for (const r of this.runeStones) {
      const dist = Math.hypot(r.x - chariotState.x, r.z - chariotState.z);
      const inRange = dist < 10;
      if (inRange && !r.active && elapsed >= r.cooldownUntil) {
        r.active = true;
        r.pulse = 1;
        r.cooldownUntil = elapsed + 0.8;
        if (this.onRuneActivate) this.onRuneActivate();
      } else if (dist > 14) {
        r.active = false;
      }

      const targetIntensity = inRange ? 2.4 : 0.22;
      r.mesh.material.emissiveIntensity += (targetIntensity - r.mesh.material.emissiveIntensity) * Math.min(1, dt * 4);
      r.pulse = Math.max(0, r.pulse - dt * 0.72);
      r.ring.material.opacity = 0.12 + r.pulse * 0.5;
      r.ring.scale.setScalar(1 + r.pulse * 0.32);
    }

    // Update knockable barrels & crates
    this.physics.updateKnockables(chariotState, dt, this.onPropHit, elapsed);
    this.water.update(chariotState, dt, elapsed);
  }
}
