import * as THREE from 'three';
import { CENTRAL_PLAZA_Z, EXIT_GATE_Z } from '../data/milestones.js';

export class PortalsAndCauseway {
  constructor(scene, physics, assetLoader) {
    this.scene = scene;
    this.physics = physics;
    this.assetLoader = assetLoader;
    this.torches = [];
    this.portalRings = [];
    this.plazaRing = null;

    this._buildCauseway();
    this._buildCentralPlaza();
    this._buildEntranceGate();
    this._buildNarniaLamppost();
    this._buildExitCitadelGate();
  }

  _buildCauseway() {
    // Procedural medieval cobblestone road texture
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#342f28';
    ctx.fillRect(0, 0, 512, 1024);

    // Cobblestone courses
    for (let row = 0; row < 32; row++) {
      const y = row * 32;
      const offset = (row % 2) * 24;
      for (let col = -1; col < 10; col++) {
        const x = col * 54 + offset;
        const shade = 44 + ((row * 17 + col * 31) % 24);
        ctx.fillStyle = `rgb(${shade + 4}, ${shade + 2}, ${shade - 5})`;
        ctx.fillRect(x + 3, y + 3, 48, 26);
      }
    }
    // Snow-dusted kerb borders
    ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.fillRect(0, 0, 26, 1024);
    ctx.fillRect(486, 0, 26, 1024);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 28);
    tex.anisotropy = 8;

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(13.5, 385),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.1 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.02, -168);
    road.receiveShadow = true;
    this.scene.add(road);

    // Warm medieval torch braziers & guiding glow stones lining the causeway
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.8 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb74d });

    for (let z = 6; z >= -332; z -= 26) {
      if (Math.abs(z - CENTRAL_PLAZA_Z) < 18) continue;
      [-7.8, 7.8].forEach((x) => {
        const post = new THREE.Group();
        post.position.set(x, 0, z);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 3.2, 8), ironMat);
        pole.position.y = 1.6;
        pole.castShadow = true;
        post.add(pole);

        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 0.38, 8), ironMat);
        bowl.position.y = 3.25;
        post.add(bowl);

        const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), flameMat);
        flame.position.y = 3.65;
        post.add(flame);

        const phase = Math.random() * Math.PI * 2;
        let torchLight = null;
        if (Math.round((6 - z) / 26) % 3 === 0) {
          torchLight = new THREE.PointLight(0xffb36b, 0.72, 15, 2);
          torchLight.position.set(0, 3.35, 0);
          post.add(torchLight);
        }

        this.torches.push({ flame, light: torchLight, phase });
        this.scene.add(post);
        this.physics.addStaticCircle(x, z, 0.45, 'torch');
      });
    }
  }

  _buildCentralPlaza() {
    // Grand Central Plaza inlaid with the user's EXACT uploaded emblem (public/textures/emblem.png)
    const plaza = new THREE.Group();
    plaza.position.set(0, 0.04, CENTRAL_PLAZA_Z);

    // Outer carved stone dais
    const stoneBase = new THREE.Mesh(
      new THREE.CylinderGeometry(16.8, 17.5, 0.16, 48),
      new THREE.MeshStandardMaterial({ color: 0x403a31, roughness: 0.82, metalness: 0.14 })
    );
    stoneBase.receiveShadow = true;
    plaza.add(stoneBase);

    // Golden bronze mosaic bezel ring
    const goldRing = new THREE.Mesh(
      new THREE.TorusGeometry(13.8, 0.28, 12, 64),
      new THREE.MeshStandardMaterial({
        color: 0xb38a4c,
        emissive: 0x5c3516,
        emissiveIntensity: 0.22,
        roughness: 0.46,
        metalness: 0.72
      })
    );
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = 0.12;
    plaza.add(goldRing);
    this.plazaRing = goldRing;

    // User's actual trademark emblem texture inlaid in the center
    const emblemMaterial = new THREE.MeshStandardMaterial({
      emissive: new THREE.Color(0xc8ae73),
      emissiveIntensity: 0.2,
      roughness: 0.35,
      metalness: 0.2
    });
    const emblemDisc = new THREE.Mesh(
      new THREE.CircleGeometry(13.4, 64),
      emblemMaterial
    );
    const emblemTex = this.assetLoader.loadTexture(
      `${import.meta.env.BASE_URL}textures/emblem.png`,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
      },
      () => {
        emblemMaterial.map = null;
        emblemMaterial.emissiveMap = null;
        emblemMaterial.needsUpdate = true;
      }
    );
    emblemMaterial.map = emblemTex;
    emblemMaterial.emissiveMap = emblemTex;
    emblemDisc.rotation.x = -Math.PI / 2;
    emblemDisc.position.y = 0.1;
    emblemDisc.receiveShadow = true;
    plaza.add(emblemDisc);

    // Subtle upward moonlight accent over the emblem
    const plazaLight = new THREE.PointLight(0xc8ae73, 1.2, 32);
    plazaLight.position.set(0, 8, 0);
    plaza.add(plazaLight);

    this.scene.add(plaza);
  }

  _buildStoneArchGate(z, accentHex, tagPrefix) {
    const gate = new THREE.Group();
    gate.position.set(0, 0, z);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x49443a, roughness: 0.88, metalness: 0.08 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x987443,
      emissive: 0x432710,
      emissiveIntensity: 0.16,
      metalness: 0.68,
      roughness: 0.48
    });

    // Twin massive stone pillars (collidable so chariot rides cleanly through the center)
    [-8.6, 8.6].forEach((x) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 12.5, 2.8), stoneMat);
      pillar.position.set(x, 6.25, 0);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      gate.add(pillar);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.8, 3.4), trimMat);
      cap.position.set(x, 12.7, 0);
      gate.add(cap);

      this.physics.addStaticCircle(x, z, 1.85, `${tagPrefix}-pillar`);
    });

    // Archway crown
    const arch = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.95, 10, 28, Math.PI), stoneMat);
    arch.position.y = 10.5;
    arch.castShadow = true;
    gate.add(arch);

    // Glowing ethereal portal energy ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(7.2, 0.16, 12, 48),
      new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.22,
        roughness: 0.42,
        metalness: 0.55
      })
    );
    ring.position.y = 7.6;
    gate.add(ring);
    this.portalRings.push(ring);

    const gateLight = new THREE.PointLight(accentHex, 0.72, 26);
    gateLight.position.set(0, 9.5, 0);
    gate.add(gateLight);

    this.scene.add(gate);
  }

  _buildEntranceGate() {
    this._buildStoneArchGate(4, 0xa47c45, 'entrance');
  }

  _buildNarniaLamppost() {
    // Classic wrought-iron glowing Narnia lamppost just past the Entrance Gate
    const lamp = new THREE.Group();
    lamp.position.set(-9.2, 0, -14);

    const ironMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.85 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 6.2, 10), ironMat);
    post.position.y = 3.1;
    post.castShadow = true;
    lamp.add(post);

    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), ironMat);
    cross.position.y = 5.4;
    lamp.add(cross);

    const lanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.22, 0.72, 6),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    lanternGlass.position.y = 6.35;
    lamp.add(lanternGlass);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.45, 6), ironMat);
    cap.position.y = 6.92;
    lamp.add(cap);

    const light = new THREE.PointLight(0xfde047, 2.6, 26);
    light.position.y = 6.35;
    lamp.add(light);

    this.scene.add(lamp);
    this.physics.addStaticCircle(-9.2, -14, 0.6, 'lamppost');
  }

  _buildExitCitadelGate() {
    this._buildStoneArchGate(EXIT_GATE_Z, 0xf5c96a, 'exit');
  }

  update(dt, elapsed) {
    for (const t of this.torches) {
      const s = 0.88 + Math.sin(elapsed * 9 + t.phase) * 0.18;
      t.flame.scale.set(s, s * 1.25, s);
      t.flame.rotation.y += dt * 2.5;
      if (t.light) t.light.intensity = 0.66 + Math.sin(elapsed * 8 + t.phase) * 0.12;
    }
    for (const r of this.portalRings) {
      r.rotation.z += dt * 0.08;
    }
    if (this.plazaRing) {
      this.plazaRing.rotation.z -= dt * 0.035;
    }
  }
}
