import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import { CAUSEWAY_START_Z, EXIT_GATE_Z, CENTRAL_PLAZA_Z } from './data/milestones.js';
import { AssetLoader } from './core/AssetLoader.js';
import { AudioManager } from './core/AudioManager.js';
import { Controls } from './core/Controls.js';
import { PhysicsWorld } from './core/Physics.js';
import { CameraRig } from './core/CameraRig.js';

import { Environment } from './world/Environment.js';
import { PortalsAndCauseway } from './world/Portals.js';
import { RoyalChariot } from './world/Chariot.js';
import { GreatGoldenLion } from './world/LionCrag.js';
import { EnchantedForest } from './world/Forest.js';
import { AnimalMessengers } from './world/Messengers.js';

import { ParchmentModal } from './ui/ParchmentModal.js';
import { DreamClouds } from './ui/DreamClouds.js';

// 1. Renderer & Unreal Bloom Post-Processing Pipeline
const container = document.getElementById('webgl-container');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 720);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
container.appendChild(renderer.domElement);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.3,
  0.55,
  0.82
);
composer.addPass(bloomPass);

// 2. Core Systems
const assetLoader = new AssetLoader();
const audio = new AudioManager();
const physics = new PhysicsWorld();
const cameraRig = new CameraRig(camera);
const parchment = new ParchmentModal(audio);

// 3. World Modules
const environment = new Environment(scene);
const portals = new PortalsAndCauseway(scene, physics, assetLoader);
const chariot = new RoyalChariot(scene, assetLoader);
const messengers = new AnimalMessengers(scene, physics);

const orbCountEl = document.getElementById('orb-count-text');
const forest = new EnchantedForest(
  scene,
  physics,
  assetLoader,
  (count, total) => {
    orbCountEl.textContent = `${count} / ${total}`;
    audio.playOrbCollect(count);
  },
  () => audio.playChime(['G4', 'D5']),
  () => audio.playChime(['E5', 'A5', 'C6'])
);

const lionCrag = new GreatGoldenLion(scene, physics, assetLoader, () => {
  audio.playLionRoar();
  chariot.startleHorses();
  forest.startleWildlife(lionCrag.x, lionCrag.z);
  cameraRig.triggerShake(1.05);
  dreamClouds.show({
    title: 'The Great Golden Lion Roars',
    body: 'The woodland trembles with ancient courage beneath the moon.',
    showCta: false,
    duration: 4200
  });
});

// 4. Controls & Dreamscape Cloud Prompts
const controls = new Controls((newMode) => {
  if (newMode === 'free') {
    dreamClouds.show({
      title: 'Free Roam Unlocked',
      body: 'Ride with W/A/S/D, hold Space to gallop, and hold Shift while steering to drift. Find the 24 starlight orbs and awaken the old runestones.',
      showCta: false,
      duration: 5500
    });
  }
});
controls.bindStopNavigation(() => chariot.state.z);

const dreamClouds = new DreamClouds(() => controls.setMode('free'));

const welcomeScreen = document.getElementById('welcome-screen');
const beginGuidedBtn = document.getElementById('begin-guided-btn');
const beginFreeBtn = document.getElementById('begin-free-btn');

function dismissWelcome(mode) {
  welcomeScreen.classList.add('is-dismissed');
  welcomeScreen.setAttribute('aria-hidden', 'true');
  if (mode === 'free') {
    controls.setMode('free');
    document.getElementById('boost-btn').focus();
  } else {
    document.getElementById('btn-hold-fwd').focus();
  }
}

beginGuidedBtn.addEventListener('click', () => dismissWelcome('guided'));
beginFreeBtn.addEventListener('click', () => dismissWelcome('free'));

// 5. Entrance Banner & Celestial Finale UI
const realmBanner = document.getElementById('realm-banner');
const finaleCard = document.getElementById('finale-card');
const btnReenter = document.getElementById('btn-reenter');
const progressFill = document.getElementById('progress-fill');
const progressPct = document.getElementById('progress-pct');
const zoneLabel = document.getElementById('zone-label');

let enteredRealm = false;
let finaleTriggered = false;

btnReenter.addEventListener('click', () => {
  finaleTriggered = false;
  cameraRig.setFinale(false);
  finaleCard.classList.add('hidden');
  controls.setMode('guided');
  chariot.resetToStart();
  parchment.rollUp(false);
});

// 6. Main Animation Loop
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // Sample controls unless viewing finale sky
  const input = finaleTriggered
    ? { throttle: 0, steer: 0, boost: false }
    : controls.sample(chariot.state.z);

  chariot.update(input, controls.mode, physics, dt, elapsed);
  environment.update(chariot.state, dt, elapsed);
  portals.update(dt, elapsed);
  forest.update(chariot.state, dt, elapsed);
  lionCrag.update(dt, elapsed);

  const activeMilestone = messengers.update(chariot.state, dt, elapsed);
  if (!finaleTriggered) {
    parchment.updateForStop(activeMilestone);
  }

  // Realm entrance welcome toast
  if (!enteredRealm && chariot.state.z < 2) {
    enteredRealm = true;
    realmBanner.classList.add('visible');
    audio.playChime(['D5', 'A5', 'D6']);
    setTimeout(() => realmBanner.classList.remove('visible'), 3600);
  }

  // Dreamscape cloud control prompts
  dreamClouds.checkJourneyTriggers(chariot.state.z, controls.mode);

  // Trigger Celestial Finale when crossing Exit Citadel Gate
  if (!finaleTriggered && chariot.state.z < EXIT_GATE_Z - 2) {
    finaleTriggered = true;
    parchment.rollUp(false);
    dreamClouds.hide();
    cameraRig.setFinale(true);
    finaleCard.classList.remove('hidden');
    audio.playChime(['D5', 'F#5', 'A5', 'D6']);
  }

  // Progress meter & zone label
  const progress = Math.max(0, Math.min(1, (CAUSEWAY_START_Z - chariot.state.z) / (CAUSEWAY_START_Z - EXIT_GATE_Z)));
  progressFill.style.width = `${Math.round(progress * 100)}%`;
  progressPct.textContent = `${Math.round(progress * 100)}%`;

  if (chariot.state.z < EXIT_GATE_Z) zoneLabel.textContent = 'Celestial Sky';
  else if (Math.abs(chariot.state.z - CENTRAL_PLAZA_Z) < 22) zoneLabel.textContent = 'Grand Central Plaza';
  else if (activeMilestone) zoneLabel.textContent = activeMilestone.title;
  else zoneLabel.textContent = controls.mode === 'free' ? 'Enchanted Woodland' : 'Royal Causeway';

  cameraRig.update(chariot.state, dt);
  composer.render();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

animate();
