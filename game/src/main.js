// FLIPSHOT — main.js — boot + game loop. One job: run the game.
// Shot mode (?shot=slam|opening|boss|gameover, seed 7): stage the sim once,
// render one frame, set window.__shotReady (the screenshot harness reads
// it). Interactive mode: fixed 60 Hz sim steps, keyboard + mouse, WebAudio.
import { VIEW_W, VIEW_H, DT } from './config.js';
import { createSim, startRun, stepSim } from './sim.js';
import { drawGame } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function readQuery() {
  const raw = (typeof window !== 'undefined' && window.__SHOT_QS)
    || (typeof window !== 'undefined' ? window.location.search.slice(1) : '');
  const params = new URLSearchParams(raw);
  return {
    shot: params.get('shot'),
    seed: parseInt(params.get('seed') || '7', 10),
  };
}

const { shot, seed } = readQuery();

if (shot) {
  // --- deterministic screenshot mode ---
  const sim = stageShot(shot, Number.isFinite(seed) ? seed : 7);
  drawGame(ctx, sim);
  window.__shotReady = true;
  window.__shotName = shot;
} else {
  // --- interactive mode ---
  const sim = createSim(7);
  let paused = false;
  let prev = { rings: 0, score: 0, lives: 3, stars: 0, state: 'title', wave: 0 };

  const input = createInput({
    onPause: () => { if (sim.state === 'playing') paused = !paused; },
    onRestart: () => {
      if (sim.state === 'playing' || sim.state === 'gameover') {
        startRun(sim);
        paused = false;
      }
    },
    onMute: () => setMuted(!isMuted()),
  });

  function playDeltas() {
    if (sim.rings.length > prev.rings) sfx.slam();
    if (sim.score > prev.score && sim.stats.shattered > 0) sfx.shatter();
    if (sim.starsCollected > prev.stars) sfx.star();
    if (sim.lives < prev.lives) sfx.hit();
    if (sim.wave > prev.wave && sim.state === 'playing') sfx.waveClear();
    if (sim.state === 'gameover' && prev.state !== 'gameover') sfx.gameOver();
    prev = {
      rings: sim.rings.length, score: sim.score, lives: sim.lives,
      stars: sim.starsCollected, state: sim.state, wave: sim.wave,
    };
  }

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += elapsed;
    if (sim.state === 'title' && input.consumeStart()) {
      startRun(sim);
      sfx.flip();
    }
    if (sim.state === 'playing' && !paused) {
      while (acc >= DT) {
        stepSim(sim, input.read());
        acc -= DT;
      }
      playDeltas();
    } else {
      acc = 0;
      input.read(); // drain queued input while paused / over
    }
    drawGame(ctx, sim, { paused });
    requestAnimationFrame(frame);
  }
  drawGame(ctx, sim);
  requestAnimationFrame(frame);
}

// Keep the canvas crisp on HiDPI without changing the 1280x720 layout.
canvas.style.width = `${VIEW_W}px`;
canvas.style.height = `${VIEW_H}px`;
