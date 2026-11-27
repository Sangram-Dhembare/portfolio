import * as THREE from 'three';
import { terrainHeightAt } from '../data/terrain.js';

function createPointGlowMaterial(sizeScale = 680) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      varying vec3 vColor;
      varying float vAlpha;
      uniform float uTime;

      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = aSize * (${sizeScale.toFixed(1)} / max(1.0, -viewPosition.z));
        vColor = color;
        vAlpha = 0.68 + 0.32 * sin(uTime * 1.4 + aPhase);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float radius = length(gl_PointCoord - vec2(0.5));
        float core = 1.0 - smoothstep(0.08, 0.24, radius);
        float halo = exp(-radius * 10.0) * 0.28;
        float alpha = (core + halo) * vAlpha;
        if (alpha < 0.015) discard;
        gl_FragColor = vec4(vColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
}

export class Environment {
  constructor(scene) {
    this.scene = scene;
    this.snowSystem = null;
    this.fireflies = null;
    this.skyGroup = null;
    this.skyMaterial = null;
    this.starMaterial = null;
    this.snowMaterial = null;
    this.fireflyMaterial = null;
    this.cometGroup = null;
    this.cometProgress = 0;
    this.constellationGroup = null;
    this.mistGroup = null;
    this.mistMaterial = null;

    this._setupSkyAndLights();
    this._setupMoonAndStars();
    this._setupSagittariusConstellation();
    this._setupComet();
    this._setupSnowAndFireflies();
    this._setupGroundMist();
  }

  _setupSkyAndLights() {
    this.scene.background = new THREE.Color(0x050816);
    this.scene.fog = new THREE.FogExp2(0x111823, 0.0046);

    const hemi = new THREE.HemisphereLight(0x9aa9c3, 0x211e1a, 0.92);
    this.scene.add(hemi);

    // Cool silver-blue moonlight directional shadow caster
    this.moonLight = new THREE.DirectionalLight(0xe4e9f2, 1.5);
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
    const rim = new THREE.DirectionalLight(0xd49a4e, 0.32);
    rim.position.set(-25, 18, 25);
    this.scene.add(rim);

    // Large snowy midnight ground plane
    const groundGeo = new THREE.PlaneGeometry(340, 520, 136, 208);
    groundGeo.rotateX(-Math.PI / 2);
    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, terrainHeightAt(x, z - 170));
    }
    groundGeo.computeVertexNormals();

    const colors = new Float32Array(pos.count * 3);
    const lowland = new THREE.Color(0x121a29);
    const moonlitSnow = new THREE.Color(0x3d485c);
    const color = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i) - 170;
      const height = terrainHeightAt(x, z);
      const patch = 0.5 + 0.25 * Math.sin(x * 0.055 + z * 0.037) + 0.25 * Math.cos(z * 0.043 - x * 0.031);
      const elevation = Math.max(0, Math.min(1, (height + 0.02) / 3.2));
      color.copy(lowland).lerp(moonlitSnow, Math.max(0, Math.min(0.55, patch * 0.18 + elevation * 0.25)));
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    groundGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.04
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.set(0, 0, -170);
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  _setupMoonAndStars() {
    // Luminous Full Moon positioned beyond the Exit Citadel Gate for the finale
    const moonGroup = new THREE.Group();
    moonGroup.position.set(-26, 58, -330);

    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(10, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0xeaf0ff, fog: false })
    );
    moonGroup.add(moonMesh);

    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xe5cf9f,
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide,
      fog: false
    });
    const moonHalo = new THREE.Mesh(new THREE.SphereGeometry(16, 24, 24), haloMat);
    moonGroup.add(moonHalo);
    this.scene.add(moonGroup);

    this.skyGroup = new THREE.Group();
    this.skyMaterial = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        varying vec3 vDirection;
        void main() {
          vDirection = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDirection;
        uniform float uTime;

        void main() {
          vec3 direction = normalize(vDirection);
          float elevation = asin(clamp(direction.y, -1.0, 1.0));
          float azimuth = atan(direction.z, direction.x);
          float horizon = smoothstep(-0.16, 0.72, elevation);
          vec3 night = mix(vec3(0.018, 0.028, 0.058), vec3(0.004, 0.007, 0.022), horizon);

          float clouds = 0.5
            + 0.22 * sin(azimuth * 2.0 + sin(elevation * 6.0 + uTime * 0.012))
            + 0.17 * sin(azimuth * 4.0 - elevation * 3.0)
            + 0.11 * cos(azimuth * 8.0 + elevation * 5.0);
          float lane = 0.19 + 0.10 * sin(azimuth);
          float milkyWay = smoothstep(0.30, 0.72, clouds)
            * exp(-pow((elevation - lane) * 3.2, 2.0))
            * (1.0 - smoothstep(0.70, 1.15, elevation));
          float aurora = exp(-pow((elevation - 0.30 - 0.08 * sin(azimuth * 2.0 + uTime * 0.025)) * 8.0, 2.0));

          vec3 color = night;
          color += milkyWay * vec3(0.1, 0.075, 0.16);
          color += aurora * vec3(0.008, 0.025, 0.03);
          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 24), this.skyMaterial);
    this.skyGroup.add(skyDome);

    // Fine, softly glowing stars distributed across the moving sky dome.
    const starCount = 5200;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const phases = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.92 + 0.08);
      const r = 350 + Math.random() * 140;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = new THREE.Color().setHSL(0.08 + Math.random() * 0.1, 0.22 + Math.random() * 0.24, 0.76 + Math.random() * 0.2);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      sizes[i] = 0.8 + Math.random() * 2.2;
      phases[i] = Math.random() * Math.PI * 2;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    this.starMaterial = createPointGlowMaterial(850);
    this.skyGroup.add(new THREE.Points(starGeo, this.starMaterial));
    this.scene.add(this.skyGroup);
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

    const starMat = new THREE.MeshBasicMaterial({     color: 0xe6ca8f, fog: false });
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
      color: 0xc9ad70,
      transparent: true,
      opacity: 0.7,
      fog: false
    });
    group.add(new THREE.LineSegments(lineGeo, lineMat));

    this.constellationGroup = group;
    this.scene.add(group);
  }

  _setupComet() {
    const comet = new THREE.Group();
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xf5dfb0, fog: false })
    );
    comet.add(head);

    const tailGeo = new THREE.ConeGeometry(1.15, 24, 12, 1, true);
    tailGeo.rotateZ(Math.PI / 2);
    tailGeo.translate(-12, 0, 0);
    const tailMat = new THREE.MeshBasicMaterial({
      color: 0xb69b69,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      fog: false
    });
    comet.add(new THREE.Mesh(tailGeo, tailMat));

    comet.position.set(-140, 82, -445);
    comet.rotation.z = -0.18;
    this.cometGroup = comet;
    this.scene.add(comet);
  }

  _setupSnowAndFireflies() {
    // Gently falling Narnia winter snow
    const snowCount = 1000;
    const snowPos = new Float32Array(snowCount * 3);
    const snowColors = new Float32Array(snowCount * 3);
    const snowSizes = new Float32Array(snowCount);
    const snowPhases = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 140;
      snowPos[i * 3 + 1] = Math.random() * 44;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 160;
      const tint = 0.82 + Math.random() * 0.18;
      snowColors[i * 3] = tint;
      snowColors[i * 3 + 1] = tint * 0.98;
      snowColors[i * 3 + 2] = tint;
      snowSizes[i] = 0.3 + Math.random() * 0.5;
      snowPhases[i] = Math.random() * Math.PI * 2;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    snowGeo.setAttribute('color', new THREE.BufferAttribute(snowColors, 3));
    snowGeo.setAttribute('aSize', new THREE.BufferAttribute(snowSizes, 1));
    snowGeo.setAttribute('aPhase', new THREE.BufferAttribute(snowPhases, 1));
    this.snowMaterial = createPointGlowMaterial(110);
    this.snowSystem = new THREE.Points(snowGeo, this.snowMaterial);
    this.scene.add(this.snowSystem);

    // Warm golden woodland fireflies
    const flyCount = 280;
    const flyPos = new Float32Array(flyCount * 3);
    const flyColors = new Float32Array(flyCount * 3);
    const flySizes = new Float32Array(flyCount);
    const flyPhases = new Float32Array(flyCount);
    for (let i = 0; i < flyCount; i++) {
      flyPos[i * 3] = (Math.random() - 0.5) * 140;
      flyPos[i * 3 + 1] = 0.8 + Math.random() * 5.5;
      flyPos[i * 3 + 2] = -Math.random() * 380 + 25;
      const color = new THREE.Color().setHSL(0.11 + Math.random() * 0.1, 0.9, 0.62);
      flyColors[i * 3] = color.r;
      flyColors[i * 3 + 1] = color.g;
      flyColors[i * 3 + 2] = color.b;
      flySizes[i] = 1.3 + Math.random() * 1.5;
      flyPhases[i] = Math.random() * Math.PI * 2;
    }
    const flyGeo = new THREE.BufferGeometry();
    flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
    flyGeo.setAttribute('color', new THREE.BufferAttribute(flyColors, 3));
    flyGeo.setAttribute('aSize', new THREE.BufferAttribute(flySizes, 1));
    flyGeo.setAttribute('aPhase', new THREE.BufferAttribute(flyPhases, 1));
    this.fireflyMaterial = createPointGlowMaterial(240);
    this.fireflies = new THREE.Points(flyGeo, this.fireflyMaterial);
    this.scene.add(this.fireflies);
  }

  _setupGroundMist() {
    const size = 64;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x + 0.5) / size * 2 - 1;
        const dy = (y + 0.5) / size * 2 - 1;
        const radius = Math.sqrt(dx * dx + dy * dy * 0.72);
        const alpha = Math.pow(Math.max(0, 1 - radius), 2.2) * 112;
        const offset = (y * size + x) * 4;
        data[offset] = 255;
        data[offset + 1] = 255;
        data[offset + 2] = 255;
        data[offset + 3] = Math.round(alpha);
      }
    }

    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.needsUpdate = true;
    this.mistMaterial = new THREE.SpriteMaterial({
      map: texture,
      color: 0xb4a887,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      fog: false
    });
    this.mistGroup = new THREE.Group();

    for (let i = 0; i < 28; i++) {
      const wisp = new THREE.Sprite(this.mistMaterial);
      wisp.position.set((Math.random() - 0.5) * 112, 0.55 + Math.random() * 1.65, (Math.random() - 0.5) * 116);
      wisp.scale.set(18 + Math.random() * 30, 3.5 + Math.random() * 5, 1);
      wisp.userData = {
        driftX: 0.06 + Math.random() * 0.16,
        driftZ: (Math.random() - 0.5) * 0.1,
        phase: Math.random() * Math.PI * 2,
        baseY: wisp.position.y
      };
      this.mistGroup.add(wisp);
    }

    this.scene.add(this.mistGroup);
  }

  update(chariotState, dt, elapsed) {
    this.skyGroup.position.set(chariotState.x, chariotState.y, chariotState.z);
    this.skyMaterial.uniforms.uTime.value = elapsed;
    this.starMaterial.uniforms.uTime.value = elapsed;
    this.snowMaterial.uniforms.uTime.value = elapsed;
    this.fireflyMaterial.uniforms.uTime.value = elapsed;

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

    // Slowly drifting, weather-modulated mist stays close to the rider.
    const mistZ = chariotState.z - 18;
    this.mistGroup.position.set(chariotState.x, terrainHeightAt(chariotState.x, mistZ), mistZ);
    const weatherPulse = Math.sin(elapsed * 0.055) * Math.sin(elapsed * 0.092) * Math.sin(elapsed * 0.133);
    this.mistMaterial.opacity = 0.18 + (weatherPulse + 1) * 0.035;
    for (const wisp of this.mistGroup.children) {
      const { driftX, driftZ, phase, baseY } = wisp.userData;
      wisp.position.x += driftX * dt;
      wisp.position.z += driftZ * dt;
      if (wisp.position.x > 62) wisp.position.x = -62;
      if (wisp.position.x < -62) wisp.position.x = 62;
      if (wisp.position.z > 64) wisp.position.z = -64;
      if (wisp.position.z < -64) wisp.position.z = 64;
      const worldX = chariotState.x + wisp.position.x;
      const worldZ = mistZ + wisp.position.z;
      wisp.position.y = terrainHeightAt(worldX, worldZ) - this.mistGroup.position.y
        + baseY + Math.sin(elapsed * 0.22 + phase) * 0.12;
    }

    // Periodic streaking comet across the northern sky
    this.cometProgress = (this.cometProgress + dt * 0.035) % 1;
    const cx = -165 + this.cometProgress * 340;
    const cy = 96 - this.cometProgress * 28;
    this.cometGroup.position.set(cx, cy, -445);

    // Gentle twinkle on Sagittarius constellation
    if (this.constellationGroup) {
      this.constellationGroup.rotation.z = Math.sin(elapsed * 0.25) * 0.015;
    }
  }
}
