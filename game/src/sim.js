// FLIPSHOT — sim.js — the pure game simulation. One job: the rules.
// No rendering, no input devices, no Date, no Math.random — every random
// draw comes from the seeded RNG, so a seeded run replays identically.
// Fixed 60 Hz step (DT). All state lives in the sim object; stepSim mutates
// it one tick at a time from an input { move, flip, burst, clickX, clickY }.
import {
  VIEW_W, VIEW_H, DT, GRAVITY, HERO_R, MOVE_ACCEL, MAX_VX, AIR_DRAG,
  FLOOR_Y, CEIL_Y, FLIP_COOLDOWN, FLIP_COOLDOWN_SWIFT, SLAM_MIN_VY,
  RING_BASE, RING_PER_FALL_PX, RING_CAP, RING_CAP_WIDE, RING_SPEED, RING_LIFE,
  DRIFTER_R_MIN, DRIFTER_R_MAX, DRIFTER_BASE_SPEED, DRIFTER_SPEED_PER_WAVE,
  DRIFTER_TURN, STAR_R, STAR_MAGNET_R, STAR_COLLECT_R, BURST_COST,
  BURST_RADIUS, RELIC_STARS, RELIC_NAMES, BOSS_R, BOSS_HP, BOSS_SPEED,
  BOSS_SPAWN_EVERY_S, BOSS_MAX_MINIONS, BOSS_SCORE, BOSS_STARS,
  BOLT_COOLDOWN, BOLT_SPEED, BOLT_R, BOLT_LIFE, BOLT_RANGE,
  SHATTER_BASE, BOLT_KILL_SCORE, BURST_KILL_SCORE, WAVE_CLEAR_PER_WAVE,
  COMBO_WINDOW, START_LIVES, MAX_LIVES, INVULN_S, WAVE_BREATHER_S,
} from './config.js';
import { mulberry32, range, intRange } from './rng.js';

export function createSim(seed) {
  return {
    seed,
    rng: mulberry32(seed),
    tick: 0,
    time: 0,
    state: 'title', // title | playing | gameover
    hero: { x: VIEW_W / 2, y: 300, vx: 0, vy: 0, grav: 1, r: HERO_R },
    flipCooldown: 0,
    flipY: 300,
    drifters: [],
    bolts: [],
    stars: [],
    rings: [],
    particles: [],
    boss: null,
    wave: 0,
    toSpawn: 0,
    spawned: 0,
    breather: 0,
    score: 0,
    lives: START_LIVES,
    invuln: 0,
    combo: 0,
    bestCombo: 0,
    comboTimer: 0,
    starsCollected: 0,
    banked: 0,
    burstReady: false,
    burstFlash: 0,
    relics: [],
    stats: { shattered: 0, boltKills: 0, burstKills: 0, slams: 0, wavesCleared: 0 },
    finalScore: 0,
    wavesSurvived: 0,
    fireTimer: 0,
  };
}

// Start a fresh run: reset everything, state playing, wave 1 spawned.
export function startRun(s) {
  const seed = s.seed;
  const fresh = createSim(seed);
  Object.assign(s, fresh);
  s.rng = mulberry32(seed);
  s.state = 'playing';
  startWave(s, 1);
}

// Begin wave n: n+3 drifters at the edges, THORN KING on every 5th wave.
export function startWave(s, n) {
  s.wave = n;
  s.toSpawn = n + 3;
  s.spawned = 0;
  s.breather = 0;
  if (n % 5 === 0) {
    s.boss = {
      x: VIEW_W / 2, y: 200, vx: 0, vy: 0, r: BOSS_R, hp: BOSS_HP,
      spawnTimer: 0, kind: 'boss', t: 0,
    };
  }
  for (let i = 0; i < s.toSpawn; i++) spawnDrifter(s);
}

function spawnDrifter(s, nearX = null, nearY = null) {
  const top = s.rng() < 0.5;
  const d = {
    x: nearX !== null ? nearX : range(s.rng, 40, VIEW_W - 40),
    y: nearY !== null ? nearY : (top ? -30 : VIEW_H + 30),
    vx: 0, vy: 0,
    r: intRange(s.rng, DRIFTER_R_MIN, DRIFTER_R_MAX),
    hp: 1, kind: 'drifter', t: 0,
  };
  s.drifters.push(d);
  s.spawned++;
  return d;
}

// Shockwave radius for a slam after falling fallDist px (relics widen it).
export function slamRadius(fallDist, opts = {}) {
  const wide = (opts.relics || []).includes('wide-ring');
  const cap = wide ? RING_CAP_WIDE : RING_CAP;
  return Math.min(RING_BASE + fallDist * RING_PER_FALL_PX, cap);
}

// Flip gravity now (respects the cooldown). Exported for tests + staging.
export function flipGravity(s) {
  if (s.flipCooldown > 0) return false;
  s.hero.grav *= -1;
  const swift = s.relics.includes('swift-flip');
  s.flipCooldown = swift ? FLIP_COOLDOWN_SWIFT : FLIP_COOLDOWN;
  s.flipY = s.hero.y;
  return true;
}

function slam(s, vyImpact) {
  const fallDist = Math.abs(s.hero.y - s.flipY);
  const maxR = slamRadius(fallDist, { relics: s.relics });
  s.rings.push({
    x: s.hero.x, y: s.hero.y, r: 0, maxR, speed: RING_SPEED,
    life: RING_LIFE, t: 0, hitBoss: false,
  });
  s.stats.slams++;
  s.flipY = s.hero.y;
  burstParticles(s, s.hero.x, s.hero.y, 14, '#FFE066');
}

function burstParticles(s, x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = s.rng() * Math.PI * 2;
    const sp = range(s.rng, 60, 320);
    s.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: range(s.rng, 0.25, 0.6), t: 0, color, r: range(s.rng, 2, 5),
    });
  }
}

function dropStars(s, x, y) {
  const roll = s.rng();
  const n = roll < 0.6 ? 1 : roll < 0.85 ? 2 : 0;
  for (let i = 0; i < n; i++) {
    s.stars.push({
      x: x + range(s.rng, -12, 12), y: y + range(s.rng, -12, 12),
      vx: range(s.rng, -40, 40), vy: range(s.rng, -40, 40),
      r: STAR_R, t: 0,
    });
  }
}

function shatterDrifter(s, idx) {
  const d = s.drifters[idx];
  s.drifters.splice(idx, 1);
  s.combo = s.comboTimer > 0 ? s.combo + 1 : 1;
  s.comboTimer = COMBO_WINDOW;
  if (s.combo > s.bestCombo) s.bestCombo = s.combo;
  s.score += SHATTER_BASE * s.combo;
  s.stats.shattered++;
  dropStars(s, d.x, d.y);
  burstParticles(s, d.x, d.y, 8, '#FF2E63');
}

function grantRelicCrossings(s, prevBanked) {
  for (let i = 0; i < RELIC_STARS.length; i++) {
    const t = RELIC_STARS[i];
    const name = RELIC_NAMES[i];
    if (prevBanked < t && s.banked >= t && !s.relics.includes(name)) {
      s.relics.push(name);
      if (name === 'extra-heart') s.lives = Math.min(s.lives + 1, MAX_LIVES);
    }
  }
}

function collectStar(s, idx) {
  s.stars.splice(idx, 1);
  const prev = s.banked;
  s.starsCollected++;
  s.banked++;
  grantRelicCrossings(s, prev);
  if (s.starsCollected >= BURST_COST) s.burstReady = true;
}

function doBurst(s) {
  if (!s.burstReady) return;
  s.burstReady = false;
  s.starsCollected -= BURST_COST;
  s.burstFlash = 0.5;
  for (const d of s.drifters) {
    s.score += BURST_KILL_SCORE;
    s.stats.burstKills++;
    burstParticles(s, d.x, d.y, 4, '#FFD32A');
  }
  s.drifters.length = 0;
}

function hitHero(s, fromX, fromY) {
  if (s.invuln > 0 || s.state !== 'playing') return;
  s.lives--;
  s.invuln = INVULN_S;
  // Knockback away from the attacker.
  const dx = s.hero.x - fromX;
  const dy = s.hero.y - fromY;
  const len = Math.hypot(dx, dy) || 1;
  s.hero.vx += (dx / len) * 320;
  s.hero.vy += (dy / len) * 220;
  burstParticles(s, s.hero.x, s.hero.y, 10, '#FF4757');
  if (s.lives <= 0) {
    s.state = 'gameover';
    s.finalScore = s.score;
    s.wavesSurvived = s.stats.wavesCleared;
    burstParticles(s, s.hero.x, s.hero.y, 26, '#FFFFFF');
  }
}

function fireBolt(s, tx, ty) {
  const dx = tx - s.hero.x;
  const dy = ty - s.hero.y;
  const len = Math.hypot(dx, dy) || 1;
  s.bolts.push({
    x: s.hero.x, y: s.hero.y,
    vx: (dx / len) * BOLT_SPEED, vy: (dy / len) * BOLT_SPEED,
    r: BOLT_R, life: BOLT_LIFE,
  });
  s.fireTimer = BOLT_COOLDOWN;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// One fixed 60 Hz tick. input: { move: -1|0|1, flip, burst, clickX, clickY }
export function stepSim(s, input = {}) {
  if (s.state !== 'playing') return;
  s.tick++;
  s.time += DT;

  if (s.comboTimer > 0) {
    s.comboTimer -= DT;
    if (s.comboTimer <= 0) s.combo = 0;
  }
  if (s.invuln > 0) s.invuln -= DT;
  if (s.burstFlash > 0) s.burstFlash -= DT;
  if (s.flipCooldown > 0) s.flipCooldown -= DT;
  if (s.fireTimer > 0) s.fireTimer -= DT;

  // --- input ---
  const move = input.move || 0;
  if (move !== 0) s.hero.vx += move * MOVE_ACCEL * DT;
  if (input.flip) flipGravity(s);
  if (input.burst) doBurst(s);

  // --- hero physics ---
  s.hero.vx *= AIR_DRAG;
  if (s.hero.vx > MAX_VX) s.hero.vx = MAX_VX;
  if (s.hero.vx < -MAX_VX) s.hero.vx = -MAX_VX;
  s.hero.vy += GRAVITY * s.hero.grav * DT;
  s.hero.x += s.hero.vx * DT;
  s.hero.y += s.hero.vy * DT;
  if (s.hero.x < HERO_R) { s.hero.x = HERO_R; if (s.hero.vx < 0) s.hero.vx = 0; }
  if (s.hero.x > VIEW_W - HERO_R) { s.hero.x = VIEW_W - HERO_R; if (s.hero.vx > 0) s.hero.vx = 0; }
  if (s.hero.y >= FLOOR_Y) {
    const impact = s.hero.vy;
    s.hero.y = FLOOR_Y;
    if (impact >= SLAM_MIN_VY && s.hero.grav === 1) slam(s, impact);
    s.hero.vy = 0;
  } else if (s.hero.y <= CEIL_Y) {
    const impact = s.hero.vy;
    s.hero.y = CEIL_Y;
    if (-impact >= SLAM_MIN_VY && s.hero.grav === -1) slam(s, impact);
    s.hero.vy = 0;
  }

  // --- auto-fire / click fire (bolts spawn here, collide later) ---
  if (s.fireTimer <= 0) {
    if (typeof input.clickX === 'number' && typeof input.clickY === 'number') {
      fireBolt(s, input.clickX, input.clickY);
    } else {
      let best = null;
      let bestD = BOLT_RANGE;
      for (const d of s.drifters) {
        const dd = dist(d.x, d.y, s.hero.x, s.hero.y);
        if (dd < bestD) { bestD = dd; best = d; }
      }
      if (best) fireBolt(s, best.x, best.y);
    }
  }

  // --- drifters: steer toward the hero (turn-limited), then contact ---
  const speed = DRIFTER_BASE_SPEED + s.wave * DRIFTER_SPEED_PER_WAVE;
  for (let i = s.drifters.length - 1; i >= 0; i--) {
    const d = s.drifters[i];
    d.t += DT;
    const want = Math.atan2(s.hero.y - d.y, s.hero.x - d.x);
    const cur = Math.atan2(d.vy, d.vx);
    let diff = want - cur;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turn = Math.max(-DRIFTER_TURN * DT, Math.min(DRIFTER_TURN * DT, diff));
    const na = cur + turn;
    d.vx = Math.cos(na) * speed;
    d.vy = Math.sin(na) * speed;
    d.x += d.vx * DT;
    d.y += d.vy * DT;
    // Contact with the hero: kamikaze — drifter dies, hero loses a life.
    if (s.invuln <= 0 && dist(d.x, d.y, s.hero.x, s.hero.y) < d.r + s.hero.r) {
      s.drifters.splice(i, 1);
      hitHero(s, d.x, d.y);
      if (s.state !== 'playing') return;
    }
  }

  // --- boss: chase the hero, spawn minions, contact hurts ---
  if (s.boss) {
    const b = s.boss;
    b.t += DT;
    const want = Math.atan2(s.hero.y - b.y, s.hero.x - b.x);
    b.vx = Math.cos(want) * BOSS_SPEED;
    b.vy = Math.sin(want) * BOSS_SPEED;
    b.x += b.vx * DT;
    b.y += b.vy * DT;
    if (b.x < BOSS_R) b.x = BOSS_R;
    if (b.x > VIEW_W - BOSS_R) b.x = VIEW_W - BOSS_R;
    if (b.y < BOSS_R) b.y = BOSS_R;
    if (b.y > VIEW_H - BOSS_R) b.y = VIEW_H - BOSS_R;
    b.spawnTimer += DT;
    if (b.spawnTimer >= BOSS_SPAWN_EVERY_S) {
      b.spawnTimer = 0;
      if (s.drifters.length < BOSS_MAX_MINIONS) {
        spawnDrifter(s, b.x + range(s.rng, -80, 80), b.y + range(s.rng, -80, 80));
      }
    }
    if (s.invuln <= 0 && dist(b.x, b.y, s.hero.x, s.hero.y) < b.r + s.hero.r) {
      hitHero(s, b.x, b.y);
      if (s.state !== 'playing') return;
    }
  }

  // --- shockwave rings: expand, shatter drifters, crack the boss ---
  for (let i = s.rings.length - 1; i >= 0; i--) {
    const r = s.rings[i];
    r.t += DT;
    r.r += r.speed * DT;
    r.life -= DT;
    if (r.r > r.maxR) r.r = r.maxR;
    for (let j = s.drifters.length - 1; j >= 0; j--) {
      const d = s.drifters[j];
      if (dist(d.x, d.y, r.x, r.y) <= r.r) shatterDrifter(s, j);
    }
    if (s.boss && !r.hitBoss && dist(s.boss.x, s.boss.y, r.x, r.y) <= r.r + s.boss.r) {
      r.hitBoss = true;
      s.boss.hp--;
      burstParticles(s, s.boss.x, s.boss.y, 12, '#8E44AD');
      if (s.boss.hp <= 0) {
        const bx = s.boss.x;
        const by = s.boss.y;
        s.boss = null;
        s.score += BOSS_SCORE;
        for (let k = 0; k < BOSS_STARS; k++) {
          s.stars.push({
            x: bx + range(s.rng, -50, 50), y: by + range(s.rng, -50, 50),
            vx: range(s.rng, -60, 60), vy: range(s.rng, -60, 60), r: STAR_R, t: 0,
          });
        }
        s.rings.push({
          x: bx, y: by, r: 0, maxR: 400, speed: RING_SPEED,
          life: RING_LIFE, t: 0, hitBoss: true,
        });
        burstParticles(s, bx, by, 22, '#FFE066');
      }
    }
    if (r.life <= 0 || r.r >= r.maxR) s.rings.splice(i, 1);
  }

  // --- bolts: fly, kill drifters (+50), bounce off the boss ---
  for (let i = s.bolts.length - 1; i >= 0; i--) {
    const b = s.bolts[i];
    b.x += b.vx * DT;
    b.y += b.vy * DT;
    b.life -= DT;
    let dead = b.life <= 0 || b.x < -20 || b.x > VIEW_W + 20 || b.y < -20 || b.y > VIEW_H + 20;
    if (!dead) {
      for (let j = s.drifters.length - 1; j >= 0; j--) {
        const d = s.drifters[j];
        if (dist(b.x, b.y, d.x, d.y) < d.r + b.r) {
          s.drifters.splice(j, 1);
          s.score += BOLT_KILL_SCORE;
          s.stats.boltKills++;
          dropStars(s, d.x, d.y);
          burstParticles(s, d.x, d.y, 5, '#00E5FF');
          dead = true;
          break;
        }
      }
    }
    if (!dead && s.boss && dist(b.x, b.y, s.boss.x, s.boss.y) < s.boss.r + b.r) {
      dead = true; // bolts bounce off THORN KING — slams only
    }
    if (dead) s.bolts.splice(i, 1);
  }

  // --- stars: drift, magnet toward the hero, collect ---
  for (let i = s.stars.length - 1; i >= 0; i--) {
    const st = s.stars[i];
    st.t += DT;
    const dd = dist(st.x, st.y, s.hero.x, s.hero.y);
    if (dd < STAR_MAGNET_R && dd > 0.01) {
      const pull = 300 * DT;
      st.x += ((s.hero.x - st.x) / dd) * pull;
      st.y += ((s.hero.y - st.y) / dd) * pull;
    } else {
      st.x += st.vx * DT;
      st.y += st.vy * DT;
      st.vx *= 0.98;
      st.vy *= 0.98;
    }
    if (dist(st.x, st.y, s.hero.x, s.hero.y) < STAR_COLLECT_R) collectStar(s, i);
  }

  // --- particles: fade ---
  for (let i = s.particles.length - 1; i >= 0; i--) {
    const p = s.particles[i];
    p.t += DT;
    p.x += p.vx * DT;
    p.y += p.vy * DT;
    p.vx *= 0.98;
    p.vy *= 0.98;
    if (p.t >= p.life) s.particles.splice(i, 1);
  }

  // --- wave clear / breather ---
  if (s.breather > 0) {
    s.breather -= DT;
    if (s.breather <= 0) startWave(s, s.wave + 1);
  } else if (s.spawned >= s.toSpawn && s.drifters.length === 0 && !s.boss) {
    s.score += WAVE_CLEAR_PER_WAVE * s.wave;
    s.stats.wavesCleared++;
    s.wave++;
    s.breather = WAVE_BREATHER_S;
  }
}

// Deterministic hash of the sim state (FNV-1a over rounded values).
export function stateHash(s) {
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const parts = [
    s.tick, s.state, r3(s.hero.x), r3(s.hero.y), r3(s.hero.vx), r3(s.hero.vy),
    s.hero.grav, s.score, s.wave, s.lives, s.starsCollected, s.banked,
    s.combo, s.boss ? `${r3(s.boss.x)},${r3(s.boss.y)},${s.boss.hp}` : 'noboss',
  ];
  for (const d of s.drifters) parts.push(`${r3(d.x)},${r3(d.y)},${d.r}`);
  for (const st of s.stars) parts.push(`s${r3(st.x)},${r3(st.y)}`);
  for (const rg of s.rings) parts.push(`r${r3(rg.r)}`);
  const str = parts.join('|');
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
