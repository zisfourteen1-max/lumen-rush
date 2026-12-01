// Lumen Rush — tuning constants. One place for every number the game balances on,
// so waves.js, world.js and player.js all read the same values.
export const VIEW = { width: 1280, height: 720 };

export const COLORS = {
  background: '#04081a',
  grid: 'rgba(70, 130, 255, 0.08)',
  player: '#37f5ff',
  playerCore: '#ffffff',
  shard: '#ffc93c',
  shardCore: '#fff3c4',
  mine: '#ff2d78',
  mineCore: '#4a0a24',
  laser: '#ff3355',
  laserWarn: '#ffd23c',
  text: '#eaf6ff',
  dim: '#8fb4d8',
  danger: '#ff4d6d',
  good: '#5cffb1',
};

export const PLAYER = {
  radius: 14,
  speed: 430,          // px per second, keyboard
  mouseFollow: 9.0,    // lerp rate toward the pointer
  accel: 2600,         // px/s^2 while a key is held
  friction: 0.86,      // velocity kept per frame at 60fps when no key held
  invulnerableSeconds: 2.0,
};

export const SHARD = {
  radius: 11,
  collectRadius: 30,   // player centre to shard centre
  baseValue: 100,
  spawnEvery: 0.85,    // seconds between spawns while under the cap
  maxOnField: 7,
  comboWindow: 2.5,    // seconds; a pickup inside it extends the combo
  comboStep: 3,        // pickups per +1 multiplier
  maxMultiplier: 5,
};

export const MINE = {
  baseCount: 3,        // mines at wave 1
  perWave: 2,          // extra mines each wave
  maxCount: 22,
  radiusMin: 15,
  radiusMax: 23,
  speedMin: 55,
  speedMax: 95,
  speedPerWave: 9,     // extra px/s each wave
  grazeRadius: 48,     // near-miss distance that pays the graze bonus
  grazeValue: 25,
};

export const LASER = {
  firstWave: 2,        // lasers appear from wave 2
  perWave: 1,          // one more sweeping bar every two waves
  warnSeconds: 0.7,    // telegraph before the bar goes live
  liveSeconds: 1.4,
  restSeconds: 1.1,
  thickness: 26,
  speed: 190,          // sweep speed px/s
};

export const WAVES = {
  baseQuota: 6,        // shards to clear wave 1
  quotaPerWave: 2,
  clearBannerSeconds: 1.8,
  livesStart: 3,
};

export const SHOTS = {
  playTicks: 480,      // 8s of simulated play for the gameplay screenshot
  actionTicks: 2400,   // up to 40s simulated to reach a later wave
  endTicks: 3600,      // up to 60s simulated with an idle orb to reach game over
};
