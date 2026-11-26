import * as THREE from 'three';

export class Environment {
  constructor(scene) {
    this.scene = scene;
    this.snowSystem = null;
    this.fireflies = null;
    this.cometGroup = null;
    this.cometProgress = 0;
    this.constellationGroup = null;

    this._setupSkyAndLights();
    this._setupMoonAndStars();
    this._setupSagittariusConstellation();
    this._setupComet();
    this._setupSnowAndFireflies();
  }

  _setupSkyAndLights() {
    this.scene.background = new THREE.Color(0x050816);
    this.scene.fog = new THREE.FogExp2(0x070c1e, 0.0072);

    // Twilight hemisphere illumination
    const hemi = new THREE.HemisphereLight(0x7aa2f7, 0x161b33, 0.9);
    this.scene.add(hemi);

    // Cool silver-blue moonlight directional shadow caster
    this.moonLight = new THREE.DirectionalLight(0xdbeafe, 1.45);
    this.moonLight.position.set(28, 52, -40);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.set(2048, 2048);
    this.moonLight.shadow.camera.near = 5;
    this.moonLight.shadow.camera.far = 160;
    const d = 34;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.moonLight.shadow.bias = -0.0005;
    this.scene.add(this.moonLight);
    this.scene.add(this.moonLight.target);

    // Subtle warm golden rim light for medieval torch ambiance
    const rim = new THREE.DirectionalLight(0xf59e0b, 0.42);
    rim.position.set(-25, 18, 25);
    this.scene.add(rim);

    // Large snowy midnight ground plane
    const groundGeo = new THREE.PlaneGeometry(340, 520, 48, 64);
    groundGeo.rotateX(-Math.PI / 2);
    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      // Keep the central royal causeway and central plaza flat
      const distFromRoad = Math.abs(x);
      const distFromPlaza = Math.hypot(x, z + 170);
      if (distFromRoad > 13 && distFromPlaza > 22) {
        const hill =
          Math.sin(x * 0.045) * Math.cos(z * 0.04) * 2.1 +
          Math.sin(x * 0.11 + z * 0.08) * 0.65;
        const blend = Math.min(1, (Math.min(distFromRoad - 13, distFromPlaza - 22)) / 12);
        pos.setY(i, hill * Math.max(0, blend));
      }
    }
    groundGeo.computeVertexNormals();

    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1a2639,
      roughness: 0.92,
      metalness: 0.04
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.set(0, -0.02, -170);
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  _setupMoonAndStars() {
    // Luminous Full Moon positioned beyond the Exit Citadel Gate for the finale
    const moonGroup = new THREE.Group();
    moonGroup.position.set(-26, 68, -460);

    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(14, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0xfefce8 })
    );
    moonGroup.add(moonMesh);

    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.16,
      side: THREE.BackSide
    });
    const moonHalo = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 24), haloMat);
    moonGroup.add(moonHalo);
    this.scene.add(moonGroup);

    // Rich starfield dome
    const starCount = 2600;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.85 + 0.15);
      const r = 240 + Math.random() * 240;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 16;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 180;

      const c = new THREE.Color().setHSL(0.56 + Math.random() * 0.14, 0.55, 0.78 + Math.random() * 0.2);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ size: 1.05, vertexColors: true, transparent: true, opacity: 0.9 })
    );
    this.scene.add(stars);
  }

  _setupSagittariusConstellation() {
    // Sparkling Sagittarius (Teapot & Archer's Arrow) in the finale northern sky
    const group = new THREE.Group();
    group.position.set(16, 62, -455);

    const pts = [
      new THREE.Vector3(-18, -6, 0),  // 0: Teapot base left
      new THREE.Vector3(-6, -10, 0),  // 1: Teapot base right
      new THREE.Vector3(6, -3, 0),    // 2: Handle lower
      new THREE.Vector3(10, 8, 0),    // 3: Handle upper
      new THREE.Vector3(-2, 11, 0),   // 4: Lid peak
      new THREE.Vector3(-12, 5, 0),   // 5: Spout upper
      new THREE.Vector3(-24, 1, 0),   // 6: Spout tip
      new THREE.Vector3(18, 18, 0),   // 7: Archer's arrow tip
      new THREE.Vector3(12, 19, 0),   // 8: Arrowhead barb L
      new THREE.Vector3(18, 12, 0)    // 9: Arrowhead barb R
    ];

    const starMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    const starGeo = new THREE.SphereGeometry(0.65, 10, 10);
    pts.forEach((p) => {
      const s = new THREE.Mesh(starGeo, starMat);
      s.position.copy(p);
      group.add(s);
    });

    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0],
      [5, 6], [6, 0], [1, 4], [0, 7], [7, 8], [7, 9]
    ];
    const lineVerts = [];
    edges.forEach(([a, b]) => {
      lineVerts.push(pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z);
    });
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.7
    });
    group.add(new THREE.LineSegments(lineGeo, lineMat));

    this.constellationGroup = group;
    this.scene.add(group);
  }

  _setupComet() {
    const comet = new THREE.Group();
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    comet.add(head);

    const tailGeo = new THREE.ConeGeometry(1.15, 24, 12, 1, true);
    tailGeo.rotateZ(Math.PI / 2);
    tailGeo.translate(-12, 0, 0);
    const tailMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide
    });
    comet.add(new THREE.Mesh(tailGeo, tailMat));

    comet.position.set(-140, 82, -445);
    comet.rotation.z = -0.18;
    this.cometGroup = comet;
    this.scene.add(comet);
  }

  _setupSnowAndFireflies() {
    // Gently falling Narnia winter snow
    const snowCount = 1400;
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 140;
      snowPos[i * 3 + 1] = Math.random() * 44;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 160;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    this.snowSystem = new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.24, transparent: true, opacity: 0.72 })
    );
    this.scene.add(this.snowSystem);

    // Warm golden woodland fireflies
    const flyCount = 240;
    const flyPos = new Float32Array(flyCount * 3);
    for (let i = 0; i < flyCount; i++) {
      flyPos[i * 3] = (Math.random() - 0.5) * 140;
      flyPos[i * 3 + 1] = 0.8 + Math.random() * 5.5;
      flyPos[i * 3 + 2] = -Math.random() * 380 + 25;
    }
    const flyGeo = new THREE.BufferGeometry();
    flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
    this.fireflies = new THREE.Points(
      flyGeo,
      new THREE.PointsMaterial({ color: 0xfde047, size: 0.36, transparent: true, opacity: 0.85 })
    );
    this.scene.add(this.fireflies);
  }

  update(chariotState, dt, elapsed) {
    // Keep moonlight shadow frustum centered around the chariot
    this.moonLight.position.set(chariotState.x + 26, 50, chariotState.z + 18);
    this.moonLight.target.position.set(chariotState.x, 0, chariotState.z - 8);
    this.moonLight.target.updateMatrixWorld();

    // Update falling snow around the chariot
    const sPos = this.snowSystem.geometry.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      let y = sPos.getY(i) - dt * 2.6;
      let x = sPos.getX(i) + Math.sin(elapsed + i * 0.1) * dt * 0.55;
      if (y < 0) y = 42;
      sPos.setXY(i, x, y);
    }
    sPos.needsUpdate = true;
    this.snowSystem.position.set(chariotState.x, 0, chariotState.z - 15);

    // Subtle firefly bobbing
    this.fireflies.position.y = Math.sin(elapsed * 1.4) * 0.35;

    // Periodic streaking comet across the northern sky
    this.cometProgress = (this.cometProgress + dt * 0.085) % 1;
    const cx = -165 + this.cometProgress * 340;
    const cy = 96 - this.cometProgress * 28;
    this.cometGroup.position.set(cx, cy, -445);

    // Gentle twinkle on Sagittarius constellation
    if (this.constellationGroup) {
      this.constellationGroup.rotation.z = Math.sin(elapsed * 0.25) * 0.015;
    }
  }
}
