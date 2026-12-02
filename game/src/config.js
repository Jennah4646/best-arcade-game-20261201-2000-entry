// FLIPSHOT — config.js — every constant, tuning value and palette colour.
// One job: the numbers. Nothing here reads input, draws, or steps the sim.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const HORIZON_Y = 360;

// Physics (fixed 60 Hz step, dt = 1/60)
export const DT = 1 / 60;
export const GRAVITY = 2400; // px/s^2
export const HERO_R = 22;
export const MOVE_ACCEL = 2600; // px/s^2
export const MAX_VX = 420; // px/s
export const AIR_DRAG = 0.995; // per tick
export const FLOOR_Y = VIEW_H - HERO_R; // 698
export const CEIL_Y = HERO_R; // 22

// Gravity flip
export const FLIP_COOLDOWN = 0.25; // s (0.12 s with SWIFT FLIP relic)
export const FLIP_COOLDOWN_SWIFT = 0.12;

// Slam shockwave
export const SLAM_MIN_VY = 520; // |vy| at floor/ceiling contact to fire a ring
export const RING_BASE = 90;
export const RING_PER_FALL_PX = 0.35;
export const RING_CAP = 320;
export const RING_CAP_WIDE = 400; // with WIDE RING relic
export const RING_SPEED = 900; // px/s expansion
export const RING_LIFE = 0.45; // s

// Drifters (spiked enemies)
export const DRIFTER_R_MIN = 18;
export const DRIFTER_R_MAX = 26;
export const DRIFTER_BASE_SPEED = 40; // + wave * 8 px/s toward the hero
export const DRIFTER_SPEED_PER_WAVE = 8;
export const DRIFTER_TURN = 2.2; // rad/s steering limit

// Stars + burst + relics
export const STAR_R = 10;
export const STAR_MAGNET_R = 90;
export const STAR_COLLECT_R = 30;
export const BURST_COST = 100; // stars to charge FLIP BURST
export const BURST_RADIUS = 640;
export const RELIC_STARS = [25, 50, 75];
export const RELIC_NAMES = ['wide-ring', 'swift-flip', 'extra-heart'];
export const RELIC_LABELS = {
  'wide-ring': 'WIDE RING',
  'swift-flip': 'SWIFT FLIP',
  'extra-heart': 'EXTRA HEART',
};

// Boss: THORN KING, every 5th wave
export const BOSS_R = 64;
export const BOSS_HP = 3;
export const BOSS_SPEED = 70;
export const BOSS_SPAWN_EVERY_S = 2.0;
export const BOSS_MAX_MINIONS = 6;
export const BOSS_SCORE = 2000;
export const BOSS_STARS = 12;

// Bolts (auto-fire backup weapon)
export const BOLT_COOLDOWN = 0.28; // s
export const BOLT_SPEED = 720;
export const BOLT_R = 5;
export const BOLT_LIFE = 1.2; // s
export const BOLT_RANGE = 520; // auto-fire only at drifters inside this

// Scoring
export const SHATTER_BASE = 100; // x combo
export const BOLT_KILL_SCORE = 50;
export const BURST_KILL_SCORE = 50;
export const WAVE_CLEAR_PER_WAVE = 500; // x wave number
export const COMBO_WINDOW = 1.5; // s without a shatter resets the combo

// Waves + lives
export const START_LIVES = 3;
export const MAX_LIVES = 4;
export const INVULN_S = 1.2; // s after a hit
export const WAVE_BREATHER_S = 1.0; // s between waves
export const SPAWN_STAGGER_S = 0.5; // s between drifter spawns (visual)

// Palette — signature two-tone FLIPYARD
export const PALETTE = {
  floorTop: '#FFB347',
  floorBottom: '#FF7A18',
  ceilTop: '#141238',
  ceilBottom: '#2A1B5E',
  horizon: '#FFE066',
  heroBody: '#FFFFFF',
  heroFace: '#FF4757',
  heroTrail: '#00E5FF',
  drifterSpike: '#FF2E63',
  drifterCore: '#1A1A2E',
  ringFrom: '#FFE066',
  ringTo: '#FF7A18',
  star: '#FFD32A',
  bossBody: '#8E44AD',
  bossSpike: '#FF2E63',
  hudText: '#FFFFFF',
  hudShadow: '#11142A',
  heart: '#FF4757',
  panelBg: '#11142A',
  panelBorder: '#FFE066',
};
