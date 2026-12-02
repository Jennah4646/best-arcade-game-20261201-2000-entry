// FLIPSHOT — audio.js — synthesized WebAudio bleeps. One job: sound.
// No audio files, no network. Everything is guarded: in a headless render
// (or before any user gesture) the context may not exist — every call is a
// no-op then. M toggles mute.
let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function beep(freq, dur, type = 'square', vol = 0.12, slideTo = null) {
  const ac = ensureCtx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Sound must never break the game.
  }
}

export const sfx = {
  flip() { beep(300, 0.09, 'square', 0.1, 620); },
  slam() { beep(140, 0.22, 'sawtooth', 0.16, 55); },
  shatter() { beep(880, 0.08, 'triangle', 0.1, 1320); },
  star() { beep(1240, 0.07, 'sine', 0.09, 1560); },
  burst() { beep(220, 0.5, 'sawtooth', 0.16, 1100); },
  hit() { beep(180, 0.25, 'square', 0.16, 70); },
  bossHit() { beep(98, 0.3, 'sawtooth', 0.18, 60); },
  waveClear() { beep(523, 0.12, 'triangle', 0.12); setTimeout(() => beep(784, 0.16, 'triangle', 0.12), 110); },
  gameOver() { beep(392, 0.3, 'triangle', 0.14, 196); setTimeout(() => beep(262, 0.45, 'triangle', 0.14, 131), 280); },
};
