const effects = {
  correct: [[540, 0, 0.075], [780, 0.055, 0.095]],
  wrong: [[220, 0, 0.12], [155, 0.06, 0.11]],
  partial: [[435, 0, 0.055]],
  countdown: [[385, 0, 0.09]],
  start: [[710, 0, 0.13]],
  stage: [[440, 0, 0.13], [580, 0.08, 0.12]],
  record: [[523, 0, 0.17], [659, 0.09, 0.18], [784, 0.18, 0.2], [1047, 0.27, 0.23]],
  finish: [[392, 0, 0.14], [523, 0.11, 0.22], [659, 0.2, 0.24]],
};
const vibrations = { correct: 12, wrong: [22, 30, 22], finish: 30, record: [18, 50, 24] };

export class Feedback {
  constructor(settings) {
    this.settings = settings;
  }

  unlock() {
    if (!this.settings.sound) return;
    try {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (Context && !this.context) this.context = new Context();
      if (this.context?.state === 'suspended') this.context.resume().catch(() => {});
    } catch { /* Audio availability varies by device. */ }
  }

  play(name) {
    if (this.settings.vibration && vibrations[name]) {
      try { globalThis.navigator?.vibrate?.(vibrations[name]); } catch { /* Optional feedback. */ }
    }
    const audio = this.context;
    if (!this.settings.sound || audio?.state !== 'running' || !effects[name] || document.hidden) return;
    const time = audio.currentTime;
    for (const [frequency, delay, duration] of effects[name]) {
      const start = time + delay;
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      oscillator.frequency.value = frequency;
      oscillator.type = name === 'wrong' ? 'triangle' : 'sine';
      envelope.gain.setValueAtTime(0.001, start);
      envelope.gain.exponentialRampToValueAtTime(0.105, start + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.001, start + duration);
      oscillator.connect(envelope).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.015);
    }
  }
}
