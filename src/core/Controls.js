import { MILESTONES, CAUSEWAY_START_Z, EXIT_GATE_Z } from '../data/milestones.js';

export class Controls {
  constructor(onModeChange) {
    this.mode = 'guided'; // 'guided' by default, user can switch to 'free'
    this.onModeChange = onModeChange;

    this.keys = {};
    this.holdFwd = false;
    this.holdBack = false;
    this.boostBtnDown = false;
    this.driftBtnDown = false;
    this.joyX = 0;
    this.joyY = 0;
    this.joyActive = false;
    this.joyPointerId = null;

    // Auto-ride target Z when clicking Prev/Next Stop
    this.autoTargetZ = null;

    this._cacheDOM();
    this._bindEvents();
  }

  _cacheDOM() {
    this.modeBtn = document.getElementById('mode-toggle-btn');
    this.modeIcon = document.getElementById('mode-icon');
    this.modeLabel = document.getElementById('mode-label');
    this.guidedBar = document.getElementById('guided-controls');
    this.joyZone = document.getElementById('joystick-zone');
    this.joyKnob = document.getElementById('joystick-knob');
    this.boostBtn = document.getElementById('boost-btn');
    this.driftBtn = document.getElementById('drift-btn');
    this.progressWidget = document.querySelector('.progress-widget');
    this.orbPill = document.getElementById('orb-counter');

    this.btnFwd = document.getElementById('btn-hold-fwd');
    this.btnBack = document.getElementById('btn-hold-back');
    this.btnNext = document.getElementById('btn-next-stop');
    this.btnPrev = document.getElementById('btn-prev-stop');
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
        this.autoTargetZ = null;
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    this.modeBtn.addEventListener('click', () => {
      this.setMode(this.mode === 'guided' ? 'free' : 'guided');
    });

    // Guided hold forward / back buttons
    const bindHold = (el, prop) => {
      const start = (e) => {
        e.preventDefault();
        this.autoTargetZ = null;
        this[prop] = true;
      };
      const stop = () => { this[prop] = false; };
      el.addEventListener('pointerdown', start);
      window.addEventListener('pointerup', stop);
      window.addEventListener('pointercancel', stop);
    };
    bindHold(this.btnFwd, 'holdFwd');
    bindHold(this.btnBack, 'holdBack');
    bindHold(this.boostBtn, 'boostBtnDown');
    bindHold(this.driftBtn, 'driftBtnDown');

    // Analog Virtual Joystick
    this.joyZone.addEventListener('pointerdown', (e) => {
      this.joyActive = true;
      this.joyPointerId = e.pointerId;
      this.joyZone.setPointerCapture(e.pointerId);
      this._updateJoystick(e.clientX, e.clientY);
    });
    this.joyZone.addEventListener('pointermove', (e) => {
      if (!this.joyActive || e.pointerId !== this.joyPointerId) return;
      this._updateJoystick(e.clientX, e.clientY);
    });
    const releaseJoy = (e) => {
      if (e && e.pointerId !== this.joyPointerId) return;
      this.joyActive = false;
      this.joyPointerId = null;
      this.joyX = 0;
      this.joyY = 0;
      this._setKnobVisual(0, 0);
    };
    this.joyZone.addEventListener('pointerup', releaseJoy);
    this.joyZone.addEventListener('pointercancel', releaseJoy);
  }

  bindStopNavigation(getCurrentZ) {
    const stops = [CAUSEWAY_START_Z, ...MILESTONES.map((m) => m.z), EXIT_GATE_Z - 4];

    this.btnNext.addEventListener('click', () => {
      const curZ = getCurrentZ();
      const next = stops.find((z) => z < curZ - 6);
      if (next !== undefined) this.autoTargetZ = next;
    });

    this.btnPrev.addEventListener('click', () => {
      const curZ = getCurrentZ();
      const prevStops = stops.filter((z) => z > curZ + 6);
      if (prevStops.length > 0) this.autoTargetZ = prevStops[prevStops.length - 1];
    });
  }

  setMode(newMode) {
    this.mode = newMode;
    this.autoTargetZ = null;
    const isFree = newMode === 'free';

    this.modeIcon.textContent = isFree ? '🕹️' : '🧭';
    this.modeLabel.textContent = isFree ? 'Free Roam' : 'Guided Path';
    this.modeBtn.classList.toggle('active-free', isFree);

    this.guidedBar.classList.toggle('hidden', isFree);
    this.joyZone.classList.toggle('hidden', !isFree);
    this.boostBtn.classList.toggle('hidden', !isFree);
    this.driftBtn.classList.toggle('hidden', !isFree);
    this.orbPill.classList.toggle('hidden', !isFree);
    this.progressWidget.classList.toggle('hidden', isFree);

    if (this.onModeChange) this.onModeChange(newMode);
  }

  _updateJoystick(clientX, clientY) {
    const rect = this.joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2 - 14;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    this.joyX = dx / maxR;
    this.joyY = dy / maxR;
    this._setKnobVisual(this.joyX, this.joyY);
  }

  _setKnobVisual(nx, ny) {
    this.joyKnob.style.transform = `translate3d(${nx * 36}px, ${ny * 36}px, 0)`;
  }

  /**
   * Returns normalized movement input for guided and free-roam controls.
   */
  sample(currentZ) {
    const kFwd = this.keys['KeyW'] || this.keys['ArrowUp'];
    const kBack = this.keys['KeyS'] || this.keys['ArrowDown'];
    const kLeft = this.keys['KeyA'] || this.keys['ArrowLeft'];
    const kRight = this.keys['KeyD'] || this.keys['ArrowRight'];
    const boost = Boolean(this.keys['Space'] || this.boostBtnDown);
    const drift = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.driftBtnDown);

    if (this.mode === 'guided') {
      let throttle = 0;
      if (this.holdFwd || kFwd) throttle = 1;
      else if (this.holdBack || kBack) throttle = -0.8;
      else if (this.autoTargetZ !== null) {
        const diff = this.autoTargetZ - currentZ;
        if (Math.abs(diff) < 1.2) {
          this.autoTargetZ = null;
        } else {
          throttle = diff < 0 ? 1 : -0.85;
        }
      }
      return { throttle, steer: 0, boost, drift: false };
    }

    // Free Roam Mode
    let throttle = 0;
    let steer = 0;
    if (this.joyActive) {
      throttle = -this.joyY;
      steer = -this.joyX;
    } else {
      if (kFwd) throttle += 1;
      if (kBack) throttle -= 0.75;
      if (kLeft) steer += 1;
      if (kRight) steer -= 1;
      this._setKnobVisual(-steer * 0.7, -throttle * 0.7);
    }
    return { throttle, steer, boost, drift };
  }
}
