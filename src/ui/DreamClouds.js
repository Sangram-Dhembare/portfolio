export class DreamClouds {
  constructor(onSwitchToFreeRoam) {
    this.el = document.getElementById('dream-cloud');
    this.titleEl = document.getElementById('cloud-title');
    this.bodyEl = document.getElementById('cloud-body');
    this.ctaEl = document.getElementById('cloud-cta');
    this.dismissBtn = document.getElementById('cloud-dismiss');

    this.onSwitchToFreeRoam = onSwitchToFreeRoam;
    this.hideTimer = null;
    this.shownKeyboardPrompt = false;
    this.shownFreeRoamPrompt = false;

    this.dismissBtn.addEventListener('click', () => this.hide());
    this.ctaEl.addEventListener('click', () => {
      this.hide();
      if (this.onSwitchToFreeRoam) this.onSwitchToFreeRoam();
    });
  }

  show({ title, body, showCta = false, duration = 7500 }) {
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.titleEl.textContent = title;
    this.bodyEl.textContent = body;
    this.ctaEl.classList.toggle('hidden', !showCta);
    this.el.classList.add('visible');

    this.hideTimer = setTimeout(() => this.hide(), duration);
  }

  hide() {
    this.el.classList.remove('visible');
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
  }

  checkJourneyTriggers(chariotZ, mode) {
    if (!this.shownKeyboardPrompt && chariotZ < 6) {
      this.shownKeyboardPrompt = true;
      this.show({
        title: 'Whisper of the Woodland',
        body: 'You can also steer with W / A / S / D or Arrow keys — hold Space to gallop.',
        showCta: false,
        duration: 6800
      });
    }

    if (!this.shownFreeRoamPrompt && mode === 'guided' && chariotZ < -150) {
      this.shownFreeRoamPrompt = true;
      this.show({
        title: 'The Forest Awaits',
        body: 'Switch to Free Roam Joystick to hunt 12 Starlight Orbs, leap jump ramps, or find the Great Golden Lion.',
        showCta: true,
        duration: 9000
      });
    }
  }
}
