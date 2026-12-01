// The light-orb the player pilots: one glowing sphere, keyboard velocity plus
// pointer chasing, clamped inside the field.
import { COLORS, PLAYER, VIEW } from './config.js';

export function createPlayer() {
  return {
    x: VIEW.width / 2,
    y: VIEW.height / 2 + 60,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    trail: [], // fading afterimages
    invulnerableUntil: 0,
    alive: true,
  };
}

export function updatePlayer(player, input, dt, time, steerOverride) {
  const keys = input.keyVector();
  if (steerOverride) {
    // Autopilot / staging: steer straight at a target point.
    const dx = steerOverride.x - player.x;
    const dy = steerOverride.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      player.vx = (dx / dist) * PLAYER.speed;
      player.vy = (dy / dist) * PLAYER.speed;
    } else {
      player.vx *= 0.8;
      player.vy *= 0.8;
    }
  } else if (keys) {
    player.vx += keys.x * PLAYER.accel * dt;
    player.vy += keys.y * PLAYER.accel * dt;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.speed) {
      player.vx = (player.vx / speed) * PLAYER.speed;
      player.vy = (player.vy / speed) * PLAYER.speed;
    }
  } else if (input.pointer.active) {
    const dx = input.pointer.x - player.x;
    const dy = input.pointer.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      const pull = Math.min(1, dist / 90) * PLAYER.mouseFollow;
      player.vx += dx * pull * dt;
      player.vy += dy * pull * dt;
      const speed = Math.hypot(player.vx, player.vy);
      if (speed > PLAYER.speed) {
        player.vx = (player.vx / speed) * PLAYER.speed;
        player.vy = (player.vy / speed) * PLAYER.speed;
      }
    } else {
      player.vx *= PLAYER.friction;
      player.vy *= PLAYER.friction;
    }
  } else {
    player.vx *= PLAYER.friction;
    player.vy *= PLAYER.friction;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.max(player.radius, Math.min(VIEW.width - player.radius, player.x));
  player.y = Math.max(player.radius, Math.min(VIEW.height - player.radius, player.y));

  player.trail.push({ x: player.x, y: player.y, t: time });
  while (player.trail.length > 14) player.trail.shift();
}

export function drawPlayer(ctx, player, time) {
  const blink = player.invulnerableUntil > time && Math.floor(time * 14) % 2 === 0;
  if (blink) return; // invulnerability blink: the orb flickers so the player sees it
  for (let i = 0; i < player.trail.length; i++) {
    const point = player.trail[i];
    const alpha = (i / player.trail.length) * 0.25;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.arc(point.x, point.y, player.radius * (0.4 + 0.6 * (i / player.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 26;
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function isInvulnerable(player, time) {
  return player.invulnerableUntil > time;
}
