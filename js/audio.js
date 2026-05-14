// ============================================================
// SGSI EM CRISE – Sistema de Áudio (Web Audio API)
// Sem dependências externas – geração procedural de sons
// ============================================================

'use strict';

const AudioSystem = (() => {
  let ctx = null;
  let enabled = true;

  function getCtx() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        enabled = false;
      }
    }
    return ctx;
  }

  // ── Utilitário interno ──────────────────────────────────────
  function playTone({ freq = 440, type = 'sine', duration = 0.15, volume = 0.3,
                      attack = 0.01, decay = 0.05, delay = 0 } = {}) {
    if (!enabled) return;
    const ac = getCtx();
    if (!ac) return;

    setTimeout(() => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain);
      gain.connect(ac.destination);

      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);

      gain.gain.setValueAtTime(0, ac.currentTime);
      gain.gain.linearRampToValueAtTime(volume, ac.currentTime + attack);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration - decay);

      osc.start(ac.currentTime);
      osc.stop(ac.currentTime + duration);
    }, delay * 1000);
  }

  // ── Sons públicos ───────────────────────────────────────────

  /** Alerta padrão (amarelo/laranja) */
  function alert() {
    playTone({ freq: 880, type: 'square', duration: 0.12, volume: 0.2 });
    playTone({ freq: 660, type: 'square', duration: 0.12, volume: 0.2, delay: 0.14 });
  }

  /** Notificação de e-mail */
  function email() {
    playTone({ freq: 523, type: 'sine', duration: 0.1,  volume: 0.25 });
    playTone({ freq: 659, type: 'sine', duration: 0.1,  volume: 0.25, delay: 0.12 });
    playTone({ freq: 784, type: 'sine', duration: 0.15, volume: 0.25, delay: 0.24 });
  }

  /** Sirene de incidente crítico */
  function critical() {
    for (let i = 0; i < 4; i++) {
      playTone({ freq: 1200, type: 'sawtooth', duration: 0.2, volume: 0.25, delay: i * 0.22 });
      playTone({ freq: 800,  type: 'sawtooth', duration: 0.2, volume: 0.25, delay: i * 0.22 + 0.11 });
    }
  }

  /** Confirmação de ação positiva */
  function confirm() {
    playTone({ freq: 523, type: 'sine', duration: 0.1,  volume: 0.25 });
    playTone({ freq: 784, type: 'sine', duration: 0.1,  volume: 0.25, delay: 0.11 });
    playTone({ freq: 1047, type: 'sine', duration: 0.18, volume: 0.25, delay: 0.22 });
  }

  /** Som de ação negativa / erro */
  function error() {
    playTone({ freq: 200, type: 'sawtooth', duration: 0.3, volume: 0.3 });
    playTone({ freq: 150, type: 'sawtooth', duration: 0.3, volume: 0.3, delay: 0.15 });
  }

  /** Transição de fase */
  function phaseChange() {
    const notes = [262, 330, 392, 523, 659, 784, 1047];
    notes.forEach((f, i) => {
      playTone({ freq: f, type: 'sine', duration: 0.15, volume: 0.2, delay: i * 0.08 });
    });
  }

  /** Contagem regressiva (tick) */
  function tick() {
    playTone({ freq: 1000, type: 'sine', duration: 0.05, volume: 0.1 });
  }

  /** Som de vitória / resultado final positivo */
  function victory() {
    const seq = [523, 659, 784, 1047, 784, 1047, 1319];
    seq.forEach((f, i) => {
      playTone({ freq: f, type: 'sine', duration: 0.2, volume: 0.25, delay: i * 0.12 });
    });
  }

  /** Som de derrota / resultado final negativo */
  function defeat() {
    const seq = [392, 349, 330, 262];
    seq.forEach((f, i) => {
      playTone({ freq: f, type: 'sawtooth', duration: 0.3, volume: 0.3, delay: i * 0.2 });
    });
  }

  function toggle() {
    enabled = !enabled;
    return enabled;
  }

  function isEnabled() { return enabled; }

  return { alert, email, critical, confirm, error, phaseChange, tick, victory, defeat, toggle, isEnabled };
})();
