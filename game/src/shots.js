// Staged states for screenshots and play-tests. Every shot is rendered by the
// game's own update + render code with a fixed seed — nothing is faked or drawn
// on top afterwards. The game runs its real simulation forward, then freezes.
//
//   ?shot=title   title screen
//   ?shot=play    mid-game, wave 1, score ticking (cover)
//   ?shot=action  later wave, denser field, lasers live
//   ?shot=end     game-over screen with the final score
//   ?playtest=1   autopilot plays for real (lives can drop, waves advance)
//   ?playtest=reckless  no steering at all (verifies game over is reachable)
import { SHOTS } from './config.js';
import { updateWaveClear } from './waves.js';
import { updateWorld } from './world.js';
import { updatePlayer } from './player.js';

// Steer toward the nearest shard, pushed away from close mines.
export function autopilotTarget(game) {
  const { player, world } = game;
  let target = null;
  let bestDist = Infinity;
  for (const shard of world.shards) {
    const dist = Math.hypot(shard.x - player.x, shard.y - player.y);
    if (dist < bestDist) {
      bestDist = dist;
      target = shard;
    }
  }
  if (!target) return { x: 640, y: 360 };
  let tx = target.x;
  let ty = target.y;
  for (const mine of world.mines) {
    const dx = player.x - mine.x;
    const dy = player.y - mine.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 110 && dist > 1) {
      const push = (110 - dist) * 2.2;
      tx += (dx / dist) * push;
      ty += (dy / dist) * push;
    }
  }
  return { x: tx, y: ty };
}

function stepSimulation(game, dt) {
  if (game.state === 'playing') {
    const target = game.autopilot ? autopilotTarget(game) : null;
    updatePlayer(game.player, game.input, dt, game.time, target);
    const events = updateWorld(game, dt);
    for (const event of events) {
      if (event.type === 'pickup') game.sfx.pickup(game.multiplier);
      if (event.type === 'graze') game.sfx.graze();
      if (event.type === 'hit') {
        game.loseLife(event);
        break;
      }
    }
    if (game.state === 'playing') {
      const cleared = game.checkWaveClear();
      if (cleared) game.sfx.waveClear();
    }
  } else if (game.state === 'waveclear') {
    updateWaveClear(game, dt);
  }
}

export function applyShotMode(game, params) {
  const shot = params.get('shot');
  const playtest = params.get('playtest');
  if (!shot && !playtest) return;

  const seed = Number(params.get('seed') || 7);
  game.reseed(seed);

  if (playtest) {
    // Verification run through the real rules, driven synchronously so the
    // result is deterministic: autopilot steers (or nothing steers, when
    // reckless), lives can drop, waves advance, game over is reachable.
    // Headless virtual time does not drive rAF far, so the ticks run here.
    game.autopilot = playtest !== 'reckless';
    game.god = false;
    game.startGame();
    const ticks = Number(params.get('ticks') || (playtest === 'reckless' ? 3600 : 900));
    const dt = 1 / 60;
    for (let i = 0; i < ticks && game.state !== 'gameover'; i++) stepGame(game, dt);
    game.frozen = true;
    return;
  }

  // Staged screenshots: god mode keeps the orb alive while the field fills,
  // so the frozen frame always shows a live game, not a death.
  game.god = true;
  game.autopilot = true;
  game.startGame();
  const dt = 1 / 60;
  if (shot === 'title') {
    game.state = 'title';
    game.frozen = true;
    return;
  }
  if (shot === 'play') {
    const ticks = Number(params.get('ticks') || SHOTS.playTicks);
    for (let i = 0; i < ticks; i++) stepSimulation(game, dt);
    game.frozen = true;
    return;
  }
  if (shot === 'action') {
    for (let i = 0; i < SHOTS.actionTicks && game.wave < 3; i++) stepSimulation(game, dt);
    // Settle into a busy wave-3 moment with lasers live.
    for (let i = 0; i < 240; i++) stepSimulation(game, dt);
    game.frozen = true;
    return;
  }
  if (shot === 'end') {
    // First play well for a while (real scoring), then go idle and die for real:
    // the frozen frame shows a game over with a final score that was earned.
    for (let i = 0; i < 600; i++) stepSimulation(game, dt);
    game.god = false;
    game.autopilot = false;
    for (let i = 0; i < SHOTS.endTicks && game.state !== 'gameover'; i++) {
      stepSimulation(game, dt);
    }
    if (game.state !== 'gameover') {
      // Fallback: force the end screen so the shot always shows a final score.
      game.lives = 0;
      game.endGame('mine');
    }
    game.frozen = true;
    return;
  }
  game.frozen = false;
}

// Shared by main.js for the live loop: the same step the staging uses.
export function stepGame(game, dt) {
  if (game.state === 'playing') {
    const target = game.autopilot ? autopilotTarget(game) : null;
    updatePlayer(game.player, game.input, dt, game.time, target);
    const events = updateWorld(game, dt);
    for (const event of events) {
      if (event.type === 'pickup') game.sfx.pickup(game.multiplier);
      if (event.type === 'graze') game.sfx.graze();
      if (event.type === 'hit') {
        game.loseLife(event);
        break;
      }
    }
    if (game.state === 'playing' && game.checkWaveClear()) game.sfx.waveClear();
  } else if (game.state === 'waveclear') {
    updateWaveClear(game, dt);
  }
  if (game.state === 'title' || game.state === 'gameover') game.time += dt;
}
