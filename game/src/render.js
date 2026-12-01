// All drawing: the neon field, every entity, the HUD (score top-centre, lives as
// orbs top-left, wave top-right), and the title / wave-clear / game-over screens.
import { COLORS, VIEW } from './config.js';
import { laserHitRect } from './world.js';
import { drawPlayer } from './player.js';

function drawBackground(ctx, time) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Faint drifting grid.
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  const step = 64;
  const drift = (time * 12) % step;
  ctx.beginPath();
  for (let x = -step + drift; x <= VIEW.width; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, VIEW.height);
  }
  for (let y = -step + drift; y <= VIEW.height; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
  }
  ctx.stroke();

  // Soft vignette so the eye stays on the middle of the field.
  const glow = ctx.createRadialGradient(640, 360, 200, 640, 360, 760);
  glow.addColorStop(0, 'rgba(40, 90, 200, 0.10)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawShard(ctx, shard, time) {
  const pulse = 1 + Math.sin(time * 5 + shard.phase) * 0.12;
  const r = shard.radius * pulse;
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(time * 1.2 + shard.phase);
  ctx.shadowColor = COLORS.shard;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.shard;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.7, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.shardCore;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.45);
  ctx.lineTo(r * 0.32, 0);
  ctx.lineTo(0, r * 0.45);
  ctx.lineTo(-r * 0.32, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMine(ctx, mine) {
  ctx.save();
  ctx.translate(mine.x, mine.y);
  ctx.rotate(mine.angle);
  ctx.shadowColor = COLORS.mine;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.mine;
  ctx.beginPath();
  for (let i = 0; i < mine.spikes * 2; i++) {
    const radius = i % 2 === 0 ? mine.radius + 7 : mine.radius - 3;
    const angle = (i / (mine.spikes * 2)) * Math.PI * 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.mineCore;
  ctx.beginPath();
  ctx.arc(0, 0, mine.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.mine;
  ctx.beginPath();
  ctx.arc(0, 0, mine.radius * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLaser(ctx, laser, time) {
  const rect = laserHitRect(laser);
  if (laser.phase === 'warn') {
    // Telegraph: a dashed yellow line where the bar is about to go live.
    const blink = 0.35 + 0.3 * Math.sin(time * 18);
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.strokeStyle = COLORS.laserWarn;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    if (laser.vertical) {
      ctx.moveTo(laser.pos, 0);
      ctx.lineTo(laser.pos, VIEW.height);
    } else {
      ctx.moveTo(0, laser.pos);
      ctx.lineTo(VIEW.width, laser.pos);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (laser.phase !== 'live') return;
  ctx.save();
  ctx.shadowColor = COLORS.laser;
  ctx.shadowBlur = 22;
  ctx.fillStyle = COLORS.laser;
  ctx.globalAlpha = 0.92;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.85;
  if (laser.vertical) ctx.fillRect(laser.pos - 2, 0, 4, VIEW.height);
  else ctx.fillRect(0, laser.pos - 2, VIEW.width, 4);
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = "700 20px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  for (const f of world.floaters) {
    ctx.globalAlpha = 1 - f.age / f.life;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, game) {
  // Lives: glowing orbs top-left, lost ones as dim outlines.
  ctx.textAlign = 'left';
  ctx.font = "700 15px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('LIVES', 24, 24);
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 30;
    const y = 46;
    if (i < game.lives) {
      ctx.save();
      ctx.shadowColor = COLORS.player;
      ctx.shadowBlur = 10;
      ctx.fillStyle = COLORS.player;
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.strokeStyle = COLORS.dim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Score top-centre, big and impossible to miss.
  ctx.textAlign = 'center';
  ctx.font = "700 15px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('SCORE', 640, 24);
  ctx.font = "700 42px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(game.score).padStart(6, '0'), 640, 60);
  ctx.font = "700 15px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillStyle = COLORS.shard;
  const quotaText = `SHARDS ${game.shardsGot}/${game.quota}`;
  const comboText = game.multiplier > 1 ? `  ·  COMBO x${game.multiplier}` : '';
  ctx.fillText(quotaText + comboText, 640, 82);

  // Wave top-right.
  ctx.textAlign = 'right';
  ctx.font = "700 15px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('WAVE', 1256, 24);
  ctx.font = "700 42px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(game.wave), 1256, 60);
  ctx.font = "700 15px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(`BEST ${String(game.best).padStart(6, '0')}`, 1256, 82);
}

function drawHint(ctx, game) {
  if (game.time > 6 || game.state !== 'playing') return;
  ctx.textAlign = 'center';
  ctx.font = "600 17px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillStyle = COLORS.dim;
  ctx.globalAlpha = Math.min(1, 6 - game.time);
  ctx.fillText('ARROWS / WASD / MOUSE — dodge the mines, grab the shards, graze for bonus', 640, 700);
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(2, 5, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 34;
  ctx.fillStyle = COLORS.player;
  ctx.font = "800 96px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillText('LUMEN RUSH', 640, 250);
  ctx.restore();
  ctx.fillStyle = COLORS.text;
  ctx.font = "600 24px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillText('Pilot the light-orb through the neon field.', 640, 310);
  ctx.fillStyle = COLORS.dim;
  ctx.font = "600 19px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillText('Grab shards to clear the wave  ·  Dodge mines and sweeping lasers', 640, 350);
  ctx.fillText('Skim a mine for a GRAZE bonus  ·  Chain pickups to raise your combo', 640, 380);
  ctx.fillStyle = COLORS.good;
  ctx.font = "700 22px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  const blink = 0.65 + 0.35 * Math.sin(game.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('CLICK OR PRESS ENTER TO START', 640, 460);
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.dim;
  ctx.font = "600 16px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillText('ARROWS / WASD / MOUSE to steer  ·  P pause  ·  M mute  ·  R restart', 640, 500);
  if (game.best > 0) {
    ctx.fillStyle = COLORS.shard;
    ctx.font = "700 18px ui-monospace, 'Cascadia Mono', Consolas, monospace";
    ctx.fillText(`BEST SCORE ${String(game.best).padStart(6, '0')}`, 640, 540);
  }
}

function drawWaveClear(ctx, game) {
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = COLORS.good;
  ctx.shadowBlur = 26;
  ctx.fillStyle = COLORS.good;
  ctx.font = "800 64px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillText(`WAVE ${game.wave} CLEAR!`, 640, 330);
  ctx.restore();
  ctx.fillStyle = COLORS.text;
  ctx.font = "600 24px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillText(`Bonus +${250 * game.wave}  —  wave ${game.wave + 1} incoming`, 640, 380);
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(10, 2, 8, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 30;
  ctx.fillStyle = COLORS.danger;
  ctx.font = "800 84px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillText('GAME OVER', 640, 250);
  ctx.restore();
  ctx.fillStyle = COLORS.dim;
  ctx.font = "700 18px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillText('FINAL SCORE', 640, 320);
  ctx.fillStyle = COLORS.text;
  ctx.font = "700 64px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillText(String(game.score).padStart(6, '0'), 640, 390);
  ctx.fillStyle = COLORS.shard;
  ctx.font = "600 22px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillText(`BEST WAVE ${game.wave}  ·  BEST SCORE ${String(game.best).padStart(6, '0')}`, 640, 440);
  ctx.fillStyle = COLORS.good;
  ctx.font = "700 22px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  const blink = 0.65 + 0.35 * Math.sin(game.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', 640, 500);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(2, 5, 20, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = "800 56px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillText('PAUSED', 640, 360);
  ctx.fillStyle = COLORS.dim;
  ctx.font = "600 20px ui-monospace, 'Cascadia Mono', Consolas, monospace";
  ctx.fillText('Press P to resume', 640, 400);
}

export function render(ctx, game) {
  ctx.save();
  if (game.world.shake > 0) {
    const mag = game.world.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawBackground(ctx, game.time);
  for (const shard of game.world.shards) drawShard(ctx, shard, game.time);
  for (const laser of game.world.lasers) drawLaser(ctx, laser, game.time);
  for (const mine of game.world.mines) drawMine(ctx, mine);
  drawParticles(ctx, game.world);
  if (game.state !== 'title') drawPlayer(ctx, game.player, game.time);
  drawFloaters(ctx, game.world);
  ctx.restore();

  drawHud(ctx, game);
  drawHint(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  if (game.state === 'waveclear') drawWaveClear(ctx, game);
  if (game.state === 'gameover') drawGameOver(ctx, game);
  if (game.state === 'paused') drawPaused(ctx);
}
