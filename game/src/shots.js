// FLIPSHOT — shots.js — deterministic staged screenshots (seed 7).
// One job: build the four frozen sim states the screenshots show.
// Staging is sim-only: entities are teleported inside a real sim and the
// sim is stepped with real physics — no faked states, no hand-drawn frames.
import { createSim, startRun, startWave, stepSim } from './sim.js';

export const SHOT_NAMES = ['slam', 'opening', 'boss', 'gameover'];

function base(seed) {
  const s = createSim(seed);
  startRun(s);
  return s;
}

function stageSlam(seed) {
  const s = base(seed);
  // Wave 2, hero high above the floor, gravity down, about to slam.
  // Slam staged LEFT of center (x=420) so the hero + ring stay clear of
  // the bottom-center burst meter.
  s.wave = 2;
  s.toSpawn = 5;
  s.spawned = 5;
  s.drifters.length = 0;
  s.hero.x = 420;
  s.hero.y = 120;
  s.hero.vx = 0;
  s.hero.vy = 0;
  s.hero.grav = 1;
  s.flipY = 120;
  s.fireTimer = 999; // no auto-fire while the slam is staged
  s.invuln = 999; // staging only: drifters steering in must not cost a life
  // Six drifters on the ring's path (190–290 px from the slam point);
  // one sits at 205 px so the frozen ring is mid-shatter on it.
  const spots = [
    [230, 578], [600, 600], [360, 448], [510, 438], [160, 658], [670, 558],
  ];
  for (const [x, y] of spots) {
    s.drifters.push({ x, y, vx: 0, vy: 0, r: 22, hp: 1, kind: 'drifter', t: 0 });
  }
  // Three stars mid-air near the action.
  for (const [x, y] of [[300, 520], [520, 480], [620, 560]]) {
    s.stars.push({ x, y, vx: 0, vy: 0, r: 10, t: 0 });
  }
  // Fall with real physics until the slam fires, then freeze mid-ring.
  let guard = 0;
  while (s.rings.length === 0 && guard++ < 300) stepSim(s, {});
  guard = 0;
  while (s.rings.length > 0 && s.rings[0].r < 210 && guard++ < 30) stepSim(s, {});
  s.score = 1850;
  s.combo = 6;
  s.bestCombo = 6;
  s.comboTimer = 1.5;
  s.lives = 3;
  s.invuln = 0;
  return s;
}

function stageOpening(seed) {
  const s = base(seed);
  // Wave 1 fresh, hero mid-air just after a flip (gravity now up).
  s.hero.x = 640;
  s.hero.y = 300;
  s.hero.vx = 0;
  s.hero.vy = 0;
  s.hero.grav = -1;
  s.flipY = 300;
  s.flipCooldown = 0.2;
  // Four drifters well inside the frame, flying in.
  const spots = [[300, 120], [560, 90], [760, 620], [1020, 600]];
  s.drifters.length = 0;
  for (const [x, y] of spots) {
    s.drifters.push({ x, y, vx: 0, vy: 0, r: 20, hp: 1, kind: 'drifter', t: 0 });
  }
  s.stars.push({ x: 760, y: 420, vx: 0, vy: 0, r: 10, t: 0 });
  s.stars.push({ x: 480, y: 480, vx: 0, vy: 0, r: 10, t: 0 });
  s.score = 0;
  return s;
}

function stageBoss(seed) {
  const s = base(seed);
  startWave(s, 5);
  // THORN KING center-stage, full HP, drifters swarming around it.
  s.boss.x = 640;
  s.boss.y = 300;
  s.boss.hp = 3;
  const spots = [
    [420, 180], [860, 180], [400, 420], [880, 420],
    [500, 105], [300, 300], [980, 300], [640, 500],
  ];
  s.drifters.length = 0;
  for (const [x, y] of spots) {
    s.drifters.push({ x, y, vx: 0, vy: 0, r: 21, hp: 1, kind: 'drifter', t: 0 });
  }
  s.hero.x = 640;
  s.hero.y = 620;
  s.hero.vy = 0;
  s.hero.grav = 1;
  s.starsCollected = 82;
  s.banked = 82;
  s.relics = ['wide-ring', 'swift-flip'];
  s.score = 7400;
  return s;
}

function stageGameOver(seed) {
  const s = base(seed);
  s.state = 'gameover';
  s.wave = 7; // died on wave 7 after surviving 6
  s.lives = 0; // no hearts left — the run ended
  s.score = 12480;
  s.finalScore = 12480;
  s.wavesSurvived = 6;
  s.bestCombo = 8;
  s.combo = 0; // no combo badge behind the panel
  s.stats.slams = 23;
  s.stats.shattered = 61;
  s.drifters.length = 0;
  s.stars.length = 0;
  s.boss = null;
  // Hero wreckage particles around the last position.
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    s.particles.push({
      x: 640 + Math.cos(a) * (30 + (i % 5) * 14),
      y: 360 + Math.sin(a) * (20 + (i % 4) * 12),
      vx: 0, vy: 0, life: 0.9, t: 0.2,
      color: i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? '#FF4757' : '#00E5FF',
      r: 3 + (i % 3),
    });
  }
  return s;
}

export function stageShot(name, seed = 7) {
  switch (name) {
    case 'slam': return stageSlam(seed);
    case 'opening': return stageOpening(seed);
    case 'boss': return stageBoss(seed);
    case 'gameover': return stageGameOver(seed);
    default: throw new Error(`unknown shot: ${name}`);
  }
}
