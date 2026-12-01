// The field itself: shards to collect, mines to dodge, sweeping lasers, plus the
// particles and floating score text that make every pickup and hit read clearly.
import { COLORS, LASER, MINE, SHARD, VIEW } from './config.js';
import { randomPoint, range } from './random.js';
import { isInvulnerable } from './player.js';

export function createWorld() {
  return {
    shards: [],
    mines: [],
    lasers: [],
    particles: [],
    floaters: [],
    shardTimer: 0,
    shake: 0,
  };
}

export function spawnShard(world, rng) {
  if (world.shards.length >= SHARD.maxOnField) return;
  const point = randomPoint(rng, 60, VIEW.width, VIEW.height);
  world.shards.push({
    x: point.x,
    y: point.y,
    radius: SHARD.radius,
    phase: rng() * Math.PI * 2,
    born: 0,
  });
}

export function spawnMine(world, rng, wave) {
  const radius = range(rng, MINE.radiusMin, MINE.radiusMax);
  const speed = range(rng, MINE.speedMin, MINE.speedMax + (wave - 1) * MINE.speedPerWave);
  const angle = rng() * Math.PI * 2;
  // Spawn away from the centre so a new mine never appears on top of the orb.
  let point = randomPoint(rng, 50, VIEW.width, VIEW.height);
  let guard = 0;
  while (Math.hypot(point.x - VIEW.width / 2, point.y - VIEW.height / 2) < 190 && guard < 12) {
    point = randomPoint(rng, 50, VIEW.width, VIEW.height);
    guard++;
  }
  world.mines.push({
    x: point.x,
    y: point.y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    spikes: 8 + Math.floor(rng() * 3),
    spin: range(rng, -1.2, 1.2),
    angle: rng() * Math.PI * 2,
    grazed: false,
  });
}

// A sweeping bar: telegraphs (warning) then goes live, then rests, then sweeps again.
export function spawnLaser(world, rng, wave) {
  const vertical = rng() < 0.5;
  world.lasers.push({
    vertical,
    pos: vertical ? range(rng, 120, VIEW.width - 120) : range(rng, 120, VIEW.height - 120),
    dir: rng() < 0.5 ? 1 : -1,
    speed: LASER.speed + (wave - 1) * 12,
    phase: 'warn', // warn -> live -> rest -> warn ...
    timer: LASER.warnSeconds,
    thickness: LASER.thickness,
  });
}

export function addParticles(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = (0.3 + Math.random() * 0.7) * speed;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life: 0.5 + Math.random() * 0.4,
      age: 0,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, age: 0, life: 1.1 });
}

// One simulation step. Returns 'hit' when the orb died this step, else null.
// `events` collects what happened so main.js can score and play sounds.
export function updateWorld(game, dt) {
  const { world, player, rng } = game;
  const events = [];
  if (game.state !== 'playing') return events;

  game.time += dt;

  // Shard spawner.
  world.shardTimer -= dt;
  if (world.shardTimer <= 0) {
    spawnShard(world, rng);
    world.shardTimer = SHARD.spawnEvery;
  }

  // Mines drift and bounce off the walls, with a faint pull toward the orb:
  // standing still in the middle is never safe forever.
  for (const mine of world.mines) {
    const dx = player.x - mine.x;
    const dy = player.y - mine.y;
    const dist = Math.hypot(dx, dy) || 1;
    mine.vx += (dx / dist) * 14 * dt;
    mine.vy += (dy / dist) * 14 * dt;
    const speed = Math.hypot(mine.vx, mine.vy);
    const maxSpeed = MINE.speedMax + (game.wave - 1) * MINE.speedPerWave + 40;
    if (speed > maxSpeed) {
      mine.vx = (mine.vx / speed) * maxSpeed;
      mine.vy = (mine.vy / speed) * maxSpeed;
    }
    mine.x += mine.vx * dt;
    mine.y += mine.vy * dt;
    mine.angle += mine.spin * dt;
    if (mine.x < mine.radius || mine.x > VIEW.width - mine.radius) mine.vx *= -1;
    if (mine.y < mine.radius || mine.y > VIEW.height - mine.radius) mine.vy *= -1;
    mine.x = Math.max(mine.radius, Math.min(VIEW.width - mine.radius, mine.x));
    mine.y = Math.max(mine.radius, Math.min(VIEW.height - mine.radius, mine.y));
  }

  // Lasers cycle warn -> live -> rest and sweep across the field.
  for (const laser of world.lasers) {
    laser.timer -= dt;
    if (laser.timer <= 0) {
      if (laser.phase === 'warn') {
        laser.phase = 'live';
        laser.timer = LASER.liveSeconds;
      } else if (laser.phase === 'live') {
        laser.phase = 'rest';
        laser.timer = LASER.restSeconds;
      } else {
        laser.phase = 'warn';
        laser.timer = LASER.warnSeconds;
      }
    }
    if (laser.phase === 'live') {
      laser.pos += laser.dir * laser.speed * dt;
      const limit = laser.vertical ? VIEW.width : VIEW.height;
      if (laser.pos < 60 || laser.pos > limit - 60) laser.dir *= -1;
    }
  }

  // Shard pickup: score pays the combo multiplier, and the combo clock restarts.
  for (let i = world.shards.length - 1; i >= 0; i--) {
    const shard = world.shards[i];
    shard.born += dt;
    const dist = Math.hypot(shard.x - player.x, shard.y - player.y);
    if (dist < SHARD.collectRadius + shard.radius * 0.4) {
      world.shards.splice(i, 1);
      game.combo += 1;
      game.comboTimer = SHARD.comboWindow;
      game.multiplier = Math.min(SHARD.maxMultiplier, 1 + Math.floor(game.combo / SHARD.comboStep));
      const value = SHARD.baseValue * game.multiplier;
      game.score += value;
      game.shardsGot += 1;
      addParticles(world, shard.x, shard.y, COLORS.shard, 12, 180);
      addFloater(world, shard.x, shard.y - 14, `+${value}`, COLORS.shard);
      events.push({ type: 'pickup', value });
    }
  }

  // Combo clock: let it lapse and the multiplier falls back to x1.
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) {
      game.combo = 0;
      game.multiplier = 1;
    }
  }

  // Mines: graze pays for risk, a hit costs a life.
  const vulnerable = !isInvulnerable(player, game.time) && !game.god;
  for (const mine of world.mines) {
    const dist = Math.hypot(mine.x - player.x, mine.y - player.y);
    const touch = mine.radius + player.radius - 4;
    if (dist < MINE.grazeRadius && dist >= touch && !mine.grazed) {
      mine.grazed = true;
      game.score += MINE.grazeValue;
      addFloater(world, player.x, player.y - 26, `GRAZE +${MINE.grazeValue}`, COLORS.good);
      events.push({ type: 'graze' });
    }
    if (dist > MINE.grazeRadius + 40) mine.grazed = false;
    if (vulnerable && dist < touch) {
      events.push({ type: 'hit', x: player.x, y: player.y, cause: 'mine' });
      break;
    }
  }

  // Live lasers kill on contact; warning and resting bars are harmless.
  if (vulnerable) {
    for (const laser of world.lasers) {
      if (laser.phase !== 'live') continue;
      const across = laser.vertical
        ? Math.abs(player.x - laser.pos)
        : Math.abs(player.y - laser.pos);
      if (across < laser.thickness / 2 + player.radius - 4) {
        events.push({ type: 'hit', x: player.x, y: player.y, cause: 'laser' });
        break;
      }
    }
  }

  // Particles and floating text age out.
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    if (p.age >= p.life) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.age += dt;
    f.y -= 34 * dt;
    if (f.age >= f.life) world.floaters.splice(i, 1);
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 3);

  return events;
}

export function laserHitRect(laser) {
  if (laser.vertical) {
    return { x: laser.pos - laser.thickness / 2, y: 0, w: laser.thickness, h: VIEW.height };
  }
  return { x: 0, y: laser.pos - laser.thickness / 2, w: VIEW.width, h: laser.thickness };
}
