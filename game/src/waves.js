// Waves: each wave raises the mine count and speed, adds sweeping lasers from
// wave 2, and sets the shard quota that clears it. Clear the quota, take a
// breath, and the next wave starts harder.
import { LASER, MINE, WAVES } from './config.js';
import { spawnLaser, spawnMine } from './world.js';

export function quotaForWave(wave) {
  return WAVES.baseQuota + (wave - 1) * WAVES.quotaPerWave;
}

export function startWave(game, wave) {
  game.wave = wave;
  game.shardsGot = 0;
  game.quota = quotaForWave(wave);
  game.world.shards.length = 0;
  game.world.mines.length = 0;
  game.world.lasers.length = 0;
  const mineCount = Math.min(MINE.maxCount, MINE.baseCount + (wave - 1) * MINE.perWave);
  for (let i = 0; i < mineCount; i++) spawnMine(game.world, game.rng, wave);
  if (wave >= LASER.firstWave) {
    const laserCount = Math.min(4, 1 + Math.floor((wave - LASER.firstWave) / 2) * LASER.perWave);
    for (let i = 0; i < laserCount; i++) spawnLaser(game.world, game.rng, wave);
  }
  game.world.shardTimer = 0.2;
}

export function checkWaveClear(game) {
  if (game.state !== 'playing') return false;
  if (game.shardsGot < game.quota) return false;
  game.state = 'waveclear';
  game.bannerTimer = WAVES.clearBannerSeconds;
  game.score += 250 * game.wave; // wave-clear bonus grows with the wave
  return true;
}

// During the clear banner the field keeps drifting but nothing can hurt the orb.
export function updateWaveClear(game, dt) {
  game.bannerTimer -= dt;
  for (const mine of game.world.mines) {
    mine.x += mine.vx * dt * 0.4;
    mine.y += mine.vy * dt * 0.4;
    if (mine.x < mine.radius || mine.x > 1280 - mine.radius) mine.vx *= -1;
    if (mine.y < mine.radius || mine.y > 720 - mine.radius) mine.vy *= -1;
  }
  if (game.bannerTimer <= 0) {
    startWave(game, game.wave + 1);
    game.state = 'playing';
  }
}
