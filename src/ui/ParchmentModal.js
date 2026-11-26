import { MILESTONES } from '../data/milestones.js';

export class ParchmentModal {
  constructor(audio) {
    this.audio = audio;
    this.wrapper = document.getElementById('parchment-wrapper');
    this.closeBtn = document.getElementById('close-scroll-btn');
    this.reopenBtn = document.getElementById('reopen-scroll-btn');
    this.reopenLabel = document.getElementById('reopen-scroll-label');

    this.animalIconEl = document.getElementById('scroll-animal-icon');
    this.messengerEl = document.getElementById('scroll-messenger');
    this.eyebrowEl = document.getElementById('scroll-eyebrow');
    this.titleEl = document.getElementById('scroll-title');
    this.descEl = document.getElementById('scroll-desc');
    this.tagsEl = document.getElementById('scroll-tags');
    this.linksEl = document.getElementById('scroll-links');
    this.chapterEl = document.getElementById('scroll-chapter-num');

    this.currentStopId = null;
    this.dismissedStopId = null;

    this._bindEvents();
  }

  _bindEvents() {
    this.closeBtn.addEventListener('click', () => this.rollUp(true));
    this.reopenBtn.addEventListener('click', () => {
      this.dismissedStopId = null;
      this.reopenBtn.classList.add('hidden');
      this.wrapper.classList.add('open');
      this.wrapper.setAttribute('aria-hidden', 'false');
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.wrapper.classList.contains('open')) {
        this.rollUp(true);
      }
    });
  }

  updateForStop(milestone) {
    if (!milestone) {
      // Rider left the stop — roll up and clear dismissal memory
      if (this.currentStopId !== null) {
        this.currentStopId = null;
        this.dismissedStopId = null;
        this.rollUp(false);
      }
      return;
    }

    if (this.currentStopId !== milestone.id) {
      this.currentStopId = milestone.id;
      this.dismissedStopId = null;
      this._populate(milestone);
      this.reopenBtn.classList.add('hidden');
      this.wrapper.classList.add('open');
      this.wrapper.setAttribute('aria-hidden', 'false');
      this.audio.playChime(['D5', 'F5', 'A5']);
    }
  }

  _populate(m) {
    const idx = MILESTONES.findIndex((x) => x.id === m.id) + 1;
    this.animalIconEl.textContent = m.animalIcon;
    this.messengerEl.textContent = `Presented by the ${m.messengerName}`;
    this.eyebrowEl.textContent = m.eyebrow;
    this.titleEl.textContent = m.title;
    this.descEl.textContent = m.desc;
    this.chapterEl.textContent = `Stop ${idx} of ${MILESTONES.length}`;
    this.reopenLabel.textContent = `Re-open ${m.messengerName}'s Scroll`;

    this.tagsEl.innerHTML = m.tags
      .map((t) => `<span class="scroll-tag">${t}</span>`)
      .join('');

    this.linksEl.innerHTML = m.links
      .map((l) => `<a href="${l.url}" target="_blank" rel="noopener" class="scroll-link">${l.label}</a>`)
      .join('');
  }

  rollUp(manualDismiss = false) {
    this.wrapper.classList.remove('open');
    this.wrapper.setAttribute('aria-hidden', 'true');
    if (manualDismiss && this.currentStopId) {
      this.dismissedStopId = this.currentStopId;
      this.reopenBtn.classList.remove('hidden');
    } else {
      this.reopenBtn.classList.add('hidden');
    }
  }
}
