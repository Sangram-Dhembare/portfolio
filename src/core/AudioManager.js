import * as Tone from 'tone';

export class AudioManager {
  constructor() {
    this.enabled = true; // ON by default per user preference
    this.started = false;
    this.fluteSynth = null;
    this.harpSynth = null;
    this.padSynth = null;
    this.roarNoise = null;
    this.roarFormant = null;
    this.roarSub = null;
    this.roarBreathFilter = null;
    this.roarFormantFilter = null;
    this.bgmAudio = null;
    this.roarAudio = null;
    this.loopId = null;

    this.uiBtn = document.getElementById('audio-toggle-btn');
    this.uiIcon = document.getElementById('audio-icon');
    this.uiLabel = document.getElementById('audio-label');

    this._bindEvents();
  }

  _bindEvents() {
    // Auto-start soothing Celtic flute & harp on the very first user gesture
    const unlock = async () => {
      if (!this.started && this.enabled) {
        await this.start();
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    if (this.uiBtn) {
      this.uiBtn.addEventListener('click', async () => {
        if (!this.started) {
          this.enabled = true;
          await this.start();
        } else {
          this.enabled = !this.enabled;
          Tone.getDestination().mute = !this.enabled;
          if (this.bgmAudio) {
            if (this.enabled) this.bgmAudio.play().catch(() => {});
            else this.bgmAudio.pause();
          }
        }
        this._updateUI();
      });
    }
  }

  _updateUI() {
    if (!this.uiIcon || !this.uiLabel) return;
    this.uiIcon.textContent = this.enabled ? '♫' : '🔇';
    this.uiLabel.textContent = this.enabled ? 'Music On' : 'Music Off';
  }

  async _checkCustomAudio(url) {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      const ct = res.headers.get('content-type') || '';
      return res.ok && !ct.includes('text/html');
    } catch {
      return false;
    }
  }

  async start() {
    if (this.started) return;
    this.started = true;
    await Tone.start();

    // Check for optional user-supplied royalty-free MP3s in public/audio/
    const audioBase = `${import.meta.env.BASE_URL}audio/`;
    const fluteUrl = `${audioBase}celtic-flute.mp3`;
    const roarUrl = `${audioBase}lion-roar.mp3`;

    if (await this._checkCustomAudio(fluteUrl)) {
      this.bgmAudio = new Audio(fluteUrl);
      this.bgmAudio.loop = true;
      this.bgmAudio.volume = 0.42;
      this.bgmAudio.play().catch(() => {});
    } else {
      this._initProceduralCelticScore();
    }

    if (await this._checkCustomAudio(roarUrl)) {
      this.roarAudio = new Audio(roarUrl);
      this.roarAudio.volume = 0.75;
    }

    this._initSFX();
    this._updateUI();
  }

  _initProceduralCelticScore() {
    const reverb = new Tone.Reverb({ decay: 5.5, wet: 0.58 }).toDestination();
    const delay = new Tone.FeedbackDelay('8n.', 0.25).connect(reverb);

    // Warm breathy wooden pan-flute voice
    const fluteFilter = new Tone.Filter(1600, 'lowpass').connect(delay);
    this.fluteSynth = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.28, decay: 0.35, sustain: 0.65, release: 1.4 }
    }).connect(fluteFilter);
    this.fluteSynth.volume.value = -16;

    // Gentle Celtic harp plucks
    this.harpSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.015, decay: 0.9, sustain: 0.08, release: 1.8 }
    }).connect(reverb);
    this.harpSynth.volume.value = -19;

    // Ethereal moonlit string pad
    this.padSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sine' },
      envelope: { attack: 2.2, decay: 1.5, sustain: 0.5, release: 3.5 }
    }).connect(reverb);
    this.padSynth.volume.value = -27;

    // Soothing D-Dorian Narnia-inspired original motif
    const flutePhrase = [
      'D5', null, 'F5', 'G5', 'A5', null, 'G5', 'F5',
      'E5', null, 'C5', 'D5', null, null, 'A4', null,
      'D5', null, 'E5', 'F5', 'A5', null, 'C6', 'A5',
      'G5', null, 'F5', 'E5', 'D5', null, null, null
    ];
    const harpArp = [
      ['D3', 'A3', 'D4'], ['F3', 'A3', 'C4'], ['C3', 'G3', 'C4'], ['A2', 'E3', 'A3']
    ];

    let step = 0;
    Tone.getTransport().bpm.value = 72;
    this.loopId = new Tone.Loop((time) => {
      const note = flutePhrase[step % flutePhrase.length];
      if (note) {
        this.fluteSynth.triggerAttackRelease(note, '2n', time, 0.72);
      }
      if (step % 4 === 0) {
        const chord = harpArp[Math.floor(step / 8) % harpArp.length];
        chord.forEach((n, idx) => {
          this.harpSynth.triggerAttackRelease(n, '2n', time + idx * 0.14, 0.55);
        });
      }
      if (step % 16 === 0) {
        const padChord = (step % 32 === 0) ? ['D3', 'A3', 'F4'] : ['C3', 'G3', 'E4'];
        this.padSynth.triggerAttackRelease(padChord, '1m', time, 0.45);
      }
      step++;
    }, '4n').start(0);

    Tone.getTransport().start();
  }

  _initSFX() {
    const sfxReverb = new Tone.Reverb({ decay: 2.4, wet: 0.4 }).toDestination();
    this.chimeSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sine' },
      envelope: { attack: 0.01, decay: 0.4, sustain: 0.05, release: 1.1 }
    }).connect(sfxReverb);
    this.chimeSynth.volume.value = -13;

    const roarReverb = new Tone.Reverb({ decay: 2.8, wet: 0.48 }).toDestination();
    this.roarBreathFilter = new Tone.Filter({ type: 'bandpass', frequency: 360, Q: 1.7 }).connect(roarReverb);
    this.roarNoise = new Tone.NoiseSynth({
      noise: { type: 'brown' },
      envelope: { attack: 0.06, decay: 0.72, sustain: 0.2, release: 0.75 }
    }).connect(this.roarBreathFilter);
    this.roarNoise.volume.value = -8;

    this.roarFormantFilter = new Tone.Filter({ type: 'bandpass', frequency: 820, Q: 2.3 }).connect(roarReverb);
    this.roarFormant = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.08, decay: 0.58, sustain: 0.12, release: 0.72 }
    }).connect(this.roarFormantFilter);
    this.roarFormant.volume.value = -15;

    this.roarSub = new Tone.MonoSynth({
      oscillator: { type: 'sawtooth' },
      filter: { type: 'lowpass', frequency: 260, Q: 3.2 },
      envelope: { attack: 0.07, decay: 1.1, sustain: 0.18, release: 0.85 }
    }).connect(roarReverb);
    this.roarSub.volume.value = -7;
  }

  playChime(notes = ['D5', 'A5']) {
    if (!this.started || !this.enabled || !this.chimeSynth) return;
    this.chimeSynth.triggerAttackRelease(notes, '8n');
  }

  playOrbCollect(count) {
    if (!this.started || !this.enabled || !this.chimeSynth) return;
    const scale = ['D5', 'E5', 'F5', 'G5', 'A5', 'C6', 'D6'];
    const n = scale[count % scale.length];
    this.chimeSynth.triggerAttackRelease([n, 'D6'], '16n');
  }

  playLionRoar() {
    if (!this.started || !this.enabled) return;
    if (this.roarAudio) {
      this.roarAudio.currentTime = 0;
      this.roarAudio.play().catch(() => {});
      return;
    }
    if (this.roarNoise && this.roarFormant && this.roarSub) {
      const now = Tone.now();
      this.roarBreathFilter.frequency.setValueAtTime(460, now);
      this.roarBreathFilter.frequency.exponentialRampToValueAtTime(210, now + 1.45);
      this.roarFormantFilter.frequency.setValueAtTime(980, now);
      this.roarFormantFilter.frequency.exponentialRampToValueAtTime(470, now + 1.35);
      this.roarSub.frequency.setValueAtTime(78, now);
      this.roarSub.frequency.exponentialRampToValueAtTime(43, now + 1.55);
      this.roarNoise.triggerAttackRelease('1.65', now, 0.9);
      this.roarFormant.triggerAttackRelease('1.35', now, 0.72);
      this.roarFormant.triggerAttackRelease('0.75', now + 0.55, 0.88);
      this.roarSub.triggerAttackRelease('D2', '1.65', now, 0.92);
    }
  }
}
