// Lumen Rush — bootstrap, state machine and the main loop.
// One rule learned in ten seconds: steer the orb, grab shards, dodge everything
// else. The score pays for risk: grazing a mine and chaining pickups multiply it.
import { COLORS, VIEW, WAVES } from './config.js';
import { mulberry32 } from './random.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { createPlayer } from './player.js';
import { createWorld, addParticles } from './world.js';
import { startWave, checkWaveClear } from './waves.js';
import { render } from './render.js';
import { applyShotMode, stepGame } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const debug = document.getElementById('debug');

const game = {
  state: 'title', // title | playing | waveclear | paused | gameover
  time: 0,
  score: 0,
  best: 0,
  combo: 0,
  comboTimer: 0,
  multiplier: 1,
  lives: WAVES.livesStart,
  wave: 1,
  shardsGot: 0,
  quota: 0,
  bannerTimer: 0,
  player: createPlayer(),
  world: createWorld(),
  rng: mulberry32(20261202),
  input: new Input(canvas),
  sfx: new Sfx(),
  god: false,
  autopilot: false,
  frozen: false,
  stateBeforePause: 'playing',
};

game.reseed = (seed) => {
  game.rng = mulberry32(seed);
};

game.startGame = () => {
  game.score = 0;
  game.combo = 0;
  game.comboTimer = 0;
  game.multiplier = 1;
  game.lives = WAVES.livesStart;
  game.player = createPlayer();
  game.world = createWorld();
  game.time = 0;
  startWave(game, 1);
  game.state = 'playing';
};

game.endGame = (cause) => {
  game.state = 'gameover';
  game.best = Math.max(game.best, game.score);
  addParticles(game.world, game.player.x, game.player.y, COLORS.danger, 40, 320);
  game.world.shake = 1;
  game.sfx.gameOver();
  if (cause) {
    game.world.floaters.push({
      x: game.player.x,
      y: game.player.y - 40,
      text: cause === 'laser' ? 'ZAPPED BY A LASER' : 'HIT BY A MINE',
      color: COLORS.danger,
      age: 0,
      life: 1.6,
    });
  }
};

game.loseLife = (event) => {
  game.lives -= 1;
  game.combo = 0;
  game.multiplier = 1;
  game.comboTimer = 0;
  addParticles(game.world, event.x, event.y, COLORS.danger, 30, 300);
  addParticles(game.world, event.x, event.y, COLORS.player, 16, 200);
  game.world.shake = 1;
  game.sfx.hit();
  game.player.x = VIEW.width / 2;
  game.player.y = VIEW.height / 2 + 60;
  game.player.vx = 0;
  game.player.vy = 0;
  game.player.trail.length = 0;
  game.player.invulnerableUntil = game.time + 2.0;
  if (game.lives <= 0) {
    game.endGame(event.cause);
  }
};

game.checkWaveClear = () => checkWaveClear(game);

function handleMenuInput() {
  const input = game.input;
  const startKey = input.wasPressed('enter') || input.wasPressed(' ') || input.wasPressed('click');
  if (game.state === 'title' && startKey) {
    game.sfx.ensure();
    game.startGame();
  } else if (game.state === 'gameover' && (input.wasPressed('r') || input.wasPressed('click'))) {
    game.sfx.ensure();
    game.startGame();
  }
  if (input.wasPressed('p') && (game.state === 'playing' || game.state === 'paused')) {
    if (game.state === 'playing') {
      game.stateBeforePause = 'playing';
      game.state = 'paused';
    } else {
      game.state = game.stateBeforePause;
    }
  }
  if (input.wasPressed('m')) game.sfx.toggleMute();
  if (input.wasPressed('r') && game.state === 'playing') game.startGame();
}

function exportDebug() {
  const snapshot = {
    state: game.state,
    score: game.score,
    lives: game.lives,
    wave: game.wave,
    shardsGot: game.shardsGot,
    quota: game.quota,
    multiplier: game.multiplier,
    time: Math.round(game.time * 100) / 100,
  };
  window.__lumen = snapshot;
  if (debug) debug.textContent = JSON.stringify(snapshot);
}

window.addEventListener('error', (event) => {
  if (debug) debug.textContent = JSON.stringify({ error: String(event.message) });
});

function frame(now) {
  const dt = 1 / 60;
  handleMenuInput();
  if (!game.frozen && game.state !== 'paused') {
    stepGame(game, dt);
  }
  render(ctx, game);
  exportDebug();
  game.input.endFrame();
  requestAnimationFrame(frame);
}

// Title backdrop: a few mines drifting so the menu is alive, not static.
startWave(game, 1);
game.state = 'title';
game.world.shards.length = 0;
for (let i = 0; i < 3; i++) {
  const shard = { x: 200 + i * 380, y: 600, radius: 11, phase: i, born: 0 };
  game.world.shards.push(shard);
}

const params = new URLSearchParams(window.location.search);
applyShotMode(game, params);
exportDebug(); // write state synchronously: a headless --dump-dom may fire before the first frame

requestAnimationFrame(frame);
