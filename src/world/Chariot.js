import * as THREE from 'three';

export class RoyalChariot {
  constructor(scene, assetLoader) {
    this.scene = scene;
    this.assetLoader = assetLoader;

    this.root = new THREE.Group();
    this.horsesPivot = new THREE.Group();
    this.carriageGroup = new THREE.Group();
    this.root.add(this.horsesPivot);
    this.root.add(this.carriageGroup);

    this.proceduralHorses = [];
    this.glbMixers = [];
    this.wheels = [];
    this.pennant = null;
    this.horseStartleTimer = 0;

    this.state = {
      x: 0,
      y: 0,
      z: 16,
      vx: 0,
      vy: 0,
      vz: 0,
      heading: 0, // 0 faces down -Z
      speed: 0,
      gaitPhase: 0,
      steerVisual: 0,
      driftAmount: 0
    };

    this._buildContactShadow();
    this._buildCarriage();
    this._buildFiveHorsesProcedural();
    this._buildHeadlamps();
    this.scene.add(this.root);

    // Seamlessly upgrade horses / carriage if user drops horse.glb or chariot.glb in public/models/
    this._tryUpgradeGLB();
  }

  _buildContactShadow() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.78)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 10.5),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.04, -1.2);
    this.root.add(shadow);
  }

  _buildHeadlamps() {
    const iron = new THREE.MeshStandardMaterial({ color: 0x29251f, roughness: 0.62, metalness: 0.72 });
    const glass = new THREE.MeshStandardMaterial({
      color: 0xf0b95b,
      emissive: 0xc47624,
      emissiveIntensity: 0.8,
      roughness: 0.45
    });

    [-1, 1].forEach((side) => {
      const lantern = new THREE.Group();
      lantern.position.set(side * 0.96, 1.78, 0.82);

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.38, 6), glass);
      lantern.add(body);
      [-0.22, 0.22].forEach((y) => {
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.045, 6), iron);
        rim.position.y = y;
        lantern.add(rim);
      });
      const hanger = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 12), iron);
      hanger.position.y = 0.28;
      lantern.add(hanger);
      const light = new THREE.PointLight(0xffbd68, 0.75, 12, 2);
      light.position.y = -0.05;
      lantern.add(light);
      this.carriageGroup.add(lantern);
    });
  }

  _buildCarriage() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x563a25, roughness: 0.78, metalness: 0.05 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xa77b3f,
      emissive: 0x3e2410,
      emissiveIntensity: 0.08,
      roughness: 0.58,
      metalness: 0.62
    });
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x512322, roughness: 0.82 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x292a28, roughness: 0.68, metalness: 0.74 });

    // Sculpted curved chariot cabin deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 2.6), woodMat);
    deck.position.set(0, 0.95, 2.0);
    deck.castShadow = true;
    this.carriageGroup.add(deck);

    // Crimson velvet floor carpet
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 2.2), crimsonMat);
    carpet.position.set(0, 1.08, 2.0);
    this.carriageGroup.add(carpet);

    // Ornate curved front shield wall
    const shieldWall = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 1.15, 1.35, 16, 1, true, Math.PI * 0.55, Math.PI * 0.9),
      woodMat
    );
    shieldWall.position.set(0, 1.65, 1.85);
    shieldWall.castShadow = true;
    this.carriageGroup.add(shieldWall);

    // Golden upper rail & front crest
    const topRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.08, 8, 24, Math.PI * 0.9),
      goldMat
    );
    topRim.rotation.x = Math.PI / 2;
    topRim.rotation.z = -Math.PI * 0.95;
    topRim.position.set(0, 2.32, 1.85);
    this.carriageGroup.add(topRim);

    // Side balustrades
    [-1.12, 1.12].forEach((x) => {
      const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 2.0), woodMat);
      sidePanel.position.set(x, 1.48, 2.25);
      sidePanel.castShadow = true;
      this.carriageGroup.add(sidePanel);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 2.1), goldMat);
      trim.position.set(x, 1.98, 2.25);
      this.carriageGroup.add(trim);
    });

    // Twin 12-spoked medieval wheels with iron tires & golden hubs
    [-1.38, 1.38].forEach((x) => {
      const wheel = new THREE.Group();
      wheel.position.set(x, 0.95, 2.05);

      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.085, 10, 28), ironMat);
      tire.rotation.y = Math.PI / 2;
      tire.castShadow = true;
      wheel.add(tire);

      const bronzeRim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.045, 8, 24), goldMat);
      bronzeRim.rotation.y = Math.PI / 2;
      wheel.add(bronzeRim);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 12), goldMat);
      hub.rotation.z = Math.PI / 2;
      wheel.add(hub);

      for (let s = 0; s < 6; s++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.72, 6), woodMat);
        spoke.rotation.x = (s * Math.PI) / 6;
        wheel.add(spoke);
      }

      this.wheels.push(wheel);
      this.carriageGroup.add(wheel);
    });

    // Sculpted chess knight rider, turned toward the Sagittarius constellation.
    const rider = new THREE.Group();
    rider.position.set(0, 1.08, 2.05);

    const knightIvory = new THREE.MeshStandardMaterial({ color: 0xfff4d5, roughness: 0.24, metalness: 0.24 });
    const knightShadow = new THREE.MeshStandardMaterial({ color: 0x754515, roughness: 0.42, metalness: 0.62 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.35 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.16, 24), knightShadow);
    base.position.y = 0.08;
    base.castShadow = true;
    rider.add(base);

    const baseTrim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 8, 24), goldMat);
    baseTrim.rotation.x = Math.PI / 2;
    baseTrim.position.y = 0.16;
    rider.add(baseTrim);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.2, 18), knightIvory);
    plinth.position.y = 0.25;
    plinth.castShadow = true;
    rider.add(plinth);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 0.42, 16), knightIvory);
    stem.position.y = 0.55;
    stem.castShadow = true;
    rider.add(stem);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.035, 8, 20), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.75;
    rider.add(collar);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.27, 0.66, 12), knightIvory);
    neck.position.set(0, 0.92, -0.02);
    neck.rotation.x = -0.38;
    neck.castShadow = true;
    rider.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), knightIvory);
    head.scale.set(0.82, 1, 1.18);
    head.position.set(0, 1.2, -0.27);
    head.castShadow = true;
    rider.add(head);

    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 0.38, 10), knightIvory);
    muzzle.rotation.x = -Math.PI / 2;
    muzzle.position.set(0, 1.1, -0.52);
    muzzle.castShadow = true;
    rider.add(muzzle);

    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), darkMat);
    nostril.position.set(0, 1.13, -0.71);
    rider.add(nostril);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 6), knightIvory);
      ear.position.set(side * 0.15, 1.43, -0.2);
      ear.rotation.z = side * -0.2;
      ear.castShadow = true;
      rider.add(ear);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), darkMat);
      eye.position.set(side * 0.19, 1.23, -0.4);
      rider.add(eye);

      const maneLock = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.25, 6), knightShadow);
      maneLock.position.set(side * 0.11, 1.24, 0.03);
      maneLock.rotation.z = side * 0.45;
      rider.add(maneLock);
    });

    const sagittarianStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), goldMat);
    sagittarianStar.position.set(0, 0.57, -0.19);
    rider.add(sagittarianStar);

    this.carriageGroup.add(rider);

    // Tall rear royal standard pole with waving crimson pennant
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.1, 8), goldMat);
    pole.position.set(0.95, 2.45, 3.05);
    this.carriageGroup.add(pole);

    const pennantGeo = new THREE.PlaneGeometry(0.95, 0.42, 6, 1);
    pennantGeo.translate(0.48, 0, 0);
    this.pennant = new THREE.Mesh(
      pennantGeo,
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, side: THREE.DoubleSide, roughness: 0.5 })
    );
    this.pennant.position.set(0.95, 3.72, 3.05);
    this.pennant.rotation.y = Math.PI / 2;
    this.carriageGroup.add(this.pennant);

    // Yoke shaft connecting carriage to the 5-horse team
    const yokeBar = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.1, 0.14), woodMat);
    yokeBar.position.set(0, 1.25, -1.6);
    this.horsesPivot.add(yokeBar);

    const mainPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), woodMat);
    mainPole.rotation.x = Math.PI / 2;
    mainPole.position.set(0, 1.2, 0.0);
    this.horsesPivot.add(mainPole);
  }

  _createSculptedWhiteHorse(coatColor, maneColor) {
    const horse = new THREE.Group();

    const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.78, metalness: 0.02 });
    const maneMat = new THREE.MeshStandardMaterial({ color: maneColor, roughness: 0.82 });
    const harnessMat = new THREE.MeshStandardMaterial({ color: 0x8c6338, roughness: 0.72, metalness: 0.32 });
    const hoofMat = new THREE.MeshStandardMaterial({ color: 0x292621, roughness: 0.62, metalness: 0.18 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b1715, roughness: 0.48 });

    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 1.38;
    horse.add(bodyPivot);

    // Sculpted anatomical barrel torso
    const torsoPts = [
      new THREE.Vector2(0.01, -1.18),
      new THREE.Vector2(0.32, -1.04),
      new THREE.Vector2(0.46, -0.68),
      new THREE.Vector2(0.40, -0.10),
      new THREE.Vector2(0.50,  0.52),
      new THREE.Vector2(0.40,  0.96),
      new THREE.Vector2(0.01,  1.12)
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 14);
    torsoGeo.rotateX(Math.PI / 2);
    torsoGeo.scale(0.8, 1.0, 1.0);
    const torso = new THREE.Mesh(torsoGeo, coatMat);
    torso.castShadow = true;
    bodyPivot.add(torso);

    // Golden royal breastplate harness
    const harness = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 18), harnessMat);
    harness.position.set(0, 0.04, 0.62);
    bodyPivot.add(harness);

    // Arched neck + flowing silver mane + chiseled head
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 0.28, 0.78);
    bodyPivot.add(neckPivot);

    const neckGeo = new THREE.CylinderGeometry(0.16, 0.31, 1.05, 12);
    const neck = new THREE.Mesh(neckGeo, coatMat);
    neck.position.set(0, 0.44, 0.24);
    neck.rotation.x = 0.5;
    neck.castShadow = true;
    neckPivot.add(neck);

    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.98, 0.22), maneMat);
    mane.position.set(0, 0.48, 0.05);
    mane.rotation.x = 0.5;
    neckPivot.add(mane);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.94, 0.52);
    headGroup.rotation.x = 0.42;
    neckPivot.add(headGroup);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), coatMat);
    cranium.scale.set(0.84, 0.92, 1.12);
    headGroup.add(cranium);

    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.18, 0.5, 10), coatMat);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, -0.04, 0.3);
    headGroup.add(muzzle);

    const bridle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 8, 16), harnessMat);
    bridle.position.set(0, -0.04, 0.36);
    headGroup.add(bridle);

    [-0.09, 0.09].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 6), coatMat);
      ear.position.set(ex, 0.22, -0.05);
      headGroup.add(ear);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), darkMat);
      eye.position.set(ex * 1.6, 0.04, 0.11);
      headGroup.add(eye);
    });

    // Articulated legs (upper -> lower -> golden hoof)
    const buildLeg = (isFront, sideX) => {
      const hip = new THREE.Group();
      hip.position.set(sideX * 0.24, -0.16, isFront ? 0.68 : -0.72);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.58, 8), coatMat);
      upper.position.y = -0.29;
      upper.castShadow = true;
      hip.add(upper);

      const knee = new THREE.Group();
      knee.position.y = -0.58;
      hip.add(knee);

      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.055, 0.54, 8), coatMat);
      lower.position.y = -0.27;
      knee.add(lower);

      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.11, 8), hoofMat);
      hoof.position.y = -0.56;
      knee.add(hoof);

      bodyPivot.add(hip);
      return { hip, knee };
    };

    const legs = {
      fl: buildLeg(true, -1),
      fr: buildLeg(true, 1),
      bl: buildLeg(false, -1),
      br: buildLeg(false, 1)
    };

    // Flowing tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.16, -1.06);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.92, 8), maneMat);
    tailMesh.rotation.x = Math.PI + 0.35;
    tailMesh.position.set(0, -0.36, -0.16);
    tailPivot.add(tailMesh);
    bodyPivot.add(tailPivot);

    // Face forward (-Z)
    horse.rotation.y = Math.PI;
    return { root: horse, bodyPivot, neckPivot, legs, tailPivot };
  }

  _buildFiveHorsesProcedural() {
    // Five dark-bay and chestnut horses in a royal medieval team.
    this.horseOffsets = [
      { x: -2.4, z: -2.8, phase: 0.0 },
      { x: -1.2, z: -3.2, phase: 0.8 },
      { x:  0.0, z: -3.55, phase: 1.6 },
      { x:  1.2, z: -3.2, phase: 2.4 },
      { x:  2.4, z: -2.8, phase: 3.2 }
    ];

    const reinMat = new THREE.LineBasicMaterial({ color: 0x6a4328 });
    const livery = [
      [0x56362a, 0x241811],
      [0x70432c, 0x2d1b14],
      [0x49332b, 0x1f1815],
      [0x805137, 0x382016],
      [0x56362a, 0x241811]
    ];

    this.horseOffsets.forEach((cfg, index) => {
      const h = this._createSculptedWhiteHorse(...livery[index]);
      h.root.position.set(cfg.x, 0, cfg.z);
      this.horsesPivot.add(h.root);
      this.proceduralHorses.push({ ...h, phaseOffset: cfg.phase });

      // Taut golden reins from each horse's bridle back to the charioteer's hands
      const reinGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(cfg.x, 2.0, cfg.z - 0.8),
        new THREE.Vector3(0, 2.05, 1.85)
      ]);
      this.horsesPivot.add(new THREE.Line(reinGeo, reinMat));
    });
  }

  async _tryUpgradeGLB() {
    const horseGltf = await this.assetLoader.loadOptionalGLB(`${import.meta.env.BASE_URL}models/horse.glb`);
    if (horseGltf) {
      // Remove procedural horses and replace with 5 rigged white GLB horses
      this.proceduralHorses.forEach((h) => this.horsesPivot.remove(h.root));
      this.proceduralHorses = [];

      this.horseOffsets.forEach((cfg) => {
        const { group, animations } = this.assetLoader.cloneNormalized(horseGltf, 2.15, 0xf8fafc);
        group.position.set(cfg.x, 0, cfg.z);
        group.rotation.y = Math.PI;
        this.horsesPivot.add(group);

        if (animations.length > 0) {
          const mixer = new THREE.AnimationMixer(group);
          const clip = animations.find((a) => /gallop|run|trot/i.test(a.name)) || animations[0];
          const action = mixer.clipAction(clip);
          action.play();
          action.time = cfg.phase * 0.25;
          this.glbMixers.push(mixer);
        }
      });
    }
  }

  resetToStart() {
    this.state.x = 0;
    this.state.y = 0;
    this.state.z = 16;
    this.state.vx = 0;
    this.state.vy = 0;
    this.state.vz = 0;
    this.state.heading = 0;
    this.state.speed = 0;
    this.state.driftAmount = 0;
    this.horseStartleTimer = 0;
    this.root.position.set(0, 0, 16);
    this.root.rotation.set(0, 0, 0);
  }

  startleHorses() {
    this.horseStartleTimer = 2.8;
  }

  update(input, mode, physics, dt, elapsed) {
    const maxSpeed = input.boost ? 34 : 21;

    if (mode === 'guided') {
      // Gently align chariot back onto center causeway (x = 0, heading = 0)
      this.state.heading += (0 - this.state.heading) * Math.min(1, dt * 6);
      this.state.x += (0 - this.state.x) * Math.min(1, dt * 4.5);

      const targetSpeed = input.throttle * maxSpeed;
      this.state.speed += (targetSpeed - this.state.speed) * Math.min(1, dt * 5.2);
      this.state.vx = 0;
      this.state.vz = -this.state.speed;
      this.state.driftAmount += (0 - this.state.driftAmount) * Math.min(1, dt * 4);
      this.state.steerVisual *= 0.85;
    } else {
      // Smooth articulated Free Roam physics
      const targetSpeed = input.throttle * maxSpeed;
      this.state.speed += (targetSpeed - this.state.speed) * Math.min(1, dt * 4.8);

      const turnFactor = Math.abs(this.state.speed) > 0.6 ? Math.sign(this.state.speed) : 1;
      const drifting = Boolean(input.drift) && Math.abs(this.state.speed) > 4 && Math.abs(input.steer) > 0.12;
      const turnRate = 1.85 * (0.45 + 0.55 * Math.min(1, Math.abs(this.state.speed) / 14)) * (drifting ? 1.25 : 1);
      this.state.heading += input.steer * turnRate * turnFactor * dt;

      const targetVx = -Math.sin(this.state.heading) * this.state.speed;
      const targetVz = -Math.cos(this.state.heading) * this.state.speed;
      const grip = drifting ? 2.2 : 8.5;
      this.state.vx += (targetVx - this.state.vx) * Math.min(1, dt * grip);
      this.state.vz += (targetVz - this.state.vz) * Math.min(1, dt * grip);
      this.state.driftAmount += ((drifting ? 1 : 0) - this.state.driftAmount) * Math.min(1, dt * 4);
      this.state.steerVisual += (input.steer * (drifting ? 0.58 : 0.28) - this.state.steerVisual) * Math.min(1, dt * 8);
    }

    // Integrate horizontal motion
    this.state.x += this.state.vx * dt;
    this.state.z += this.state.vz * dt;

    // Resolve solid spatial boundaries (trees, boulders, lion crag, portals)
    physics.resolveChariot(this.state, 2.2, elapsed);

    // Jump ramps & gravity
    const water = physics.sampleWaterSurface(this.state.x, this.state.z, elapsed);
    if (water && water.depth > 0.08) {
      const drag = Math.exp(-1.8 * water.coverage * dt);
      this.state.speed *= drag;
      this.state.vx *= drag;
      this.state.vz *= drag;
    }

    const groundY = physics.sampleGroundHeight(this.state.x, this.state.z, elapsed);
    if (this.state.y <= groundY + 0.04) {
      const prevY = this.state.y;
      this.state.y = groundY;
      // Launch upward if cresting a jump ramp at speed
      if (groundY > 1.35 && Math.abs(this.state.speed) > 12) {
        this.state.vy = Math.max(this.state.vy, 9.5);
      } else if (prevY <= groundY + 0.05) {
        this.state.vy = 0;
      }
    } else {
      this.state.vy -= 22 * dt;
      this.state.y += this.state.vy * dt;
      if (this.state.y < groundY) {
        this.state.y = groundY;
        this.state.vy = 0;
      }
    }

    // Apply transform to 3D root
    this.root.position.set(this.state.x, this.state.y, this.state.z);
    this.root.rotation.y = this.state.heading;

    const forwardX = -Math.sin(this.state.heading);
    const forwardZ = -Math.cos(this.state.heading);
    const rightX = Math.cos(this.state.heading);
    const rightZ = -Math.sin(this.state.heading);
    const frontY = physics.sampleGroundHeight(
      this.state.x + forwardX * 2.7,
      this.state.z + forwardZ * 2.7,
      elapsed
    );
    const rearY = physics.sampleGroundHeight(
      this.state.x - forwardX * 2.7,
      this.state.z - forwardZ * 2.7,
      elapsed
    );
    const leftY = physics.sampleGroundHeight(
      this.state.x - rightX * 1.2,
      this.state.z - rightZ * 1.2,
      elapsed
    );
    const rightY = physics.sampleGroundHeight(
      this.state.x + rightX * 1.2,
      this.state.z + rightZ * 1.2,
      elapsed
    );
    const targetPitch = Math.atan2(frontY - rearY, 5.4) * 0.55 - this.state.vy * 0.012;
    const targetRoll = Math.atan2(rightY - leftY, 2.4) * 0.4
      - this.state.steerVisual * 0.06
      - this.state.driftAmount * Math.sign(input.steer) * 0.12;
    const suspensionBlend = Math.min(1, dt * 7);
    this.root.rotation.x += (targetPitch - this.root.rotation.x) * suspensionBlend;
    this.root.rotation.z += (targetRoll - this.root.rotation.z) * suspensionBlend;
    this.horsesPivot.rotation.y = this.state.steerVisual;
    this.horseStartleTimer = Math.max(0, this.horseStartleTimer - dt);

    // Spin spoked wheels
    const absSpeed = Math.abs(this.state.speed);
    this.wheels.forEach((w) => {
      w.rotation.x -= (this.state.speed / 0.92) * dt;
    });

    // Wave crimson pennant
    if (this.pennant) {
      this.pennant.rotation.y = Math.PI / 2 + Math.sin(elapsed * (6 + absSpeed * 0.35)) * 0.16;
    }

    // Animate procedural 5-horse gallop gait
    if (absSpeed > 0.35 || this.horseStartleTimer > 0) {
      const startled = this.horseStartleTimer > 0;
      this.state.gaitPhase += dt * (startled ? 11 : 6.2 + absSpeed * 0.42);
      this.proceduralHorses.forEach((h) => {
        const p = this.state.gaitPhase + h.phaseOffset;
        h.bodyPivot.position.y = 1.38 + Math.abs(Math.sin(p)) * (startled ? 0.22 : 0.14);
        h.bodyPivot.rotation.x = Math.cos(p) * (startled ? 0.1 : 0.06);
        h.neckPivot.rotation.x = startled ? -0.38 + Math.sin(p - 0.5) * 0.24 : Math.sin(p - 0.5) * 0.11;

        const amp = startled ? 1.05 : Math.min(0.82, 0.3 + absSpeed * 0.02);
        h.legs.fl.hip.rotation.x = Math.sin(p) * amp;
        h.legs.fl.knee.rotation.x = Math.max(0, -Math.cos(p)) * 0.9;
        h.legs.fr.hip.rotation.x = Math.sin(p + 0.5) * amp;
        h.legs.fr.knee.rotation.x = Math.max(0, -Math.cos(p + 0.5)) * 0.9;
        h.legs.bl.hip.rotation.x = Math.sin(p + Math.PI) * amp;
        h.legs.bl.knee.rotation.x = Math.max(0, Math.cos(p + Math.PI)) * 0.85;
        h.legs.br.hip.rotation.x = Math.sin(p + Math.PI + 0.5) * amp;
        h.legs.br.knee.rotation.x = Math.max(0, Math.cos(p + Math.PI + 0.5)) * 0.85;
        h.tailPivot.rotation.x = 0.25 + Math.sin(elapsed * 6 + h.phaseOffset) * 0.14;
      });
    } else {
      this.proceduralHorses.forEach((h) => {
        h.bodyPivot.position.y = 1.38 + Math.sin(elapsed * 2.2 + h.phaseOffset) * 0.022;
        h.bodyPivot.rotation.x *= 0.9;
        Object.values(h.legs).forEach((l) => {
          l.hip.rotation.x *= 0.88;
          l.knee.rotation.x *= 0.88;
        });
      });
    }

    // Update optional GLB horse mixers if loaded
    const animRate = absSpeed > 0.4 ? Math.max(0.45, absSpeed / 18) : 0.05;
    this.glbMixers.forEach((m) => m.update(dt * animRate));
  }
}
