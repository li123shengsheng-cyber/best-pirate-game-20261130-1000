// Saltwind Corsairs — the game itself.
// One clear job: own the state, run the loop, and turn input, physics
// and combat into a pirate game: sail, fight, plunder, trade, win or
// go down. Rendering lives in render.js; this file only decides.

import {
  VIEW_W, VIEW_H, WORLD_W, WORLD_H,
  WIN_GOLD, START_GOLD, START_CREW, MAX_CREW, CARGO_CAP,
  CARGO_SELL_PRICE, CREW_HIRE_PRICE, REPAIR_PRICE_PER_HULL,
  spawnInterval, maxFoes, foeKindFor,
} from './config.js';
import { makeRng, DEFAULT_SEED } from './random.js';
import { makeInput } from './input.js';
import { buildWorld, nearestPort } from './world.js';
import { makeShip, steerPlayer, steerEnemy, stepShip, shipReloadTime } from './ships.js';
import { fireBroadside, aimArc, stepBalls, canFireAt, aimAt } from './cannon.js';
import { makeAudio } from './audio.js';
import { drawFrame } from './render.js';

// A fresh game: the Gilded Gull at anchor mid-chart, a fair wind,
// empty hold, and the whole sea ahead.
export function newGame(seed) {
  const rng = makeRng(seed);
  const world = buildWorld(rng);
  const player = makeShip('player', 1700, 1250, -Math.PI / 2);
  player.sail = 0.7;
  return {
    seed,
    rng,
    world,
    player,
    foes: [],
    balls: [],
    splashes: [],
    messages: ['Weigh anchor, captain — the Saltwind Crown waits.'],
    screen: 'title',
    gold: START_GOLD,
    crew: START_CREW,
    cargo: 0,
    sunk: 0,
    spawnTimer: 6,
    nearPort: null,
    dockedPort: null,
    aimAngle: -Math.PI / 2,
    aimArc: null,
    time: 0,
    muted: false,
  };
}

function say(s, text) {
  s.messages.push(text);
  if (s.messages.length > 8) s.messages.shift();
}

// Where a foe appears: just past the edge of what the player can see,
// so every enemy arrives as a sail on the horizon.
function spawnFoe(s) {
  const side = s.rng.int(0, 3);
  const margin = 120;
  let x = 0, y = 0;
  if (side === 0) { x = s.player.x + s.rng.range(-900, 900); y = s.player.y - 620; }
  if (side === 1) { x = s.player.x + s.rng.range(-900, 900); y = s.player.y + 620; }
  if (side === 2) { x = s.player.x - 620; y = s.player.y + s.rng.range(-600, 600); }
  if (side === 3) { x = s.player.x + 620; y = s.player.y + s.rng.range(-600, 600); }
  x = Math.max(120, Math.min(WORLD_W - 120, x));
  y = Math.max(120, Math.min(WORLD_H - 120, y));
  const kind = foeKindFor(s.rng, s.gold);
  const foe = makeShip(kind, x, y, Math.atan2(s.player.y - y, s.player.x - x));
  s.foes.push(foe);
  say(s, `Sail ho! A ${foe.spec.name} on the horizon.`);
}

function dropTreasure(s, x, y) {
  const free = s.world.treasures.find((t) => t.taken);
  if (free) {
    free.taken = false;
    free.x = Math.max(150, Math.min(WORLD_W - 150, x + s.rng.range(-60, 60)));
    free.y = Math.max(150, Math.min(WORLD_H - 150, y + s.rng.range(-60, 60)));
    free.kind = 'chest';
  }
}

// One combat-event pass: damage numbers become messages, sounds and
// spray, and a sunk foe pays its bounty and spills its cargo.
function handleEvents(s, events, audio) {
  for (const ev of events) {
    if (ev.type === 'splash') {
      s.splashes.push({ x: ev.x, y: ev.y, life: 0.5, maxLife: 0.5 });
      audio.splash();
    } else if (ev.type === 'thud') {
      s.splashes.push({ x: ev.x, y: ev.y, life: 0.4, maxLife: 0.4 });
    } else if (ev.type === 'hit') {
      audio.hit();
      if (ev.ship.kind === 'player') {
        say(s, `Hit! The hull groans — ${Math.ceil(ev.ship.hull)} left.`);
      }
    } else if (ev.type === 'sunk') {
      const foe = ev.ship;
      if (foe.kind === 'player') {
        s.screen = 'sunk';
        audio.victory();
        return;
      }
      s.sunk += 1;
      s.gold += foe.spec.bounty;
      say(s, `Sunk the ${foe.spec.name}! +${foe.spec.bounty} gold in plunder.`);
      audio.coin();
      for (let i = 0; i < foe.spec.cargoDrop; i++) dropTreasure(s, foe.x, foe.y);
      if (s.gold >= WIN_GOLD) {
        s.screen = 'victory';
        audio.victory();
      }
    }
  }
}

// One simulation step of live play, exported so the screenshot stager
// (shots.js) can run the exact same game forward a fixed number of
// steps from a fixed seed — a staged frame is a real frame.
export function simulateStep(s, input, audio, dt) {
  s.time += dt;
  s.world.driftWind(dt, s.rng);

  // Helm and sail.
  steerPlayer(s.player, input, dt, s.cargo, CARGO_CAP);
  stepShip(s.player, s.world, s.world.wind, dt, s.cargo, CARGO_CAP);

  // Aim follows the mouse; the arc on the water follows the aim.
  const camX = Math.max(0, Math.min(WORLD_W - VIEW_W, s.player.x - VIEW_W / 2));
  const camY = Math.max(0, Math.min(WORLD_H - VIEW_H, s.player.y - VIEW_H / 2));
  const mouseWorldX = camX + input.mouse.x;
  const mouseWorldY = camY + input.mouse.y;
  s.aimAngle = Math.atan2(mouseWorldY - s.player.y, mouseWorldX - s.player.x);
  s.aimArc = aimArc(s.player, s.aimAngle);

  // Fire: Space or a mouse click, straight down the aim line.
  if (input.wasPressed('Space') || input.mouse.clicked) {
    const made = fireBroadside(s.player, s.aimAngle, s.rng, shipReloadTime(s.player, s.crew));
    if (made.length > 0) {
      s.balls.push(...made);
      audio.boom();
    }
  }

  // Foes: spawn on a timer, steer, and fire when the broadside bears.
  s.spawnTimer -= dt;
  const living = s.foes.filter((f) => f.alive).length;
  if (s.spawnTimer <= 0 && living < maxFoes(s.gold)) {
    spawnFoe(s);
    s.spawnTimer = spawnInterval(s.gold) * s.rng.range(0.85, 1.15);
  }
  for (const foe of s.foes) {
    if (!foe.alive) continue;
    steerEnemy(foe, s.player, s.world, dt, s.rng);
    stepShip(foe, s.world, s.world.wind, dt, 0, CARGO_CAP);
    if (canFireAt(foe, s.player)) {
      const made = fireBroadside(foe, aimAt(foe, s.player), s.rng, foe.spec.reload);
      if (made.length > 0) {
        s.balls.push(...made);
        audio.boom();
      }
    }
  }
  s.foes = s.foes.filter((f) => f.alive || f.hull > 0);

  // Balls and their consequences.
  const events = stepBalls(s.balls, [s.player, ...s.foes], s.world, dt);
  s.balls = s.balls.filter((b) => !b.dead);
  handleEvents(s, events, audio);
  if (s.screen !== 'play') return;

  // Treasure pickup: sail over a chest and it joins the hold.
  for (const tr of s.world.treasures) {
    if (tr.taken) continue;
    if (Math.hypot(tr.x - s.player.x, tr.y - s.player.y) < 46) {
      if (s.cargo < CARGO_CAP) {
        tr.taken = true;
        s.cargo += 1;
        say(s, 'Treasure aboard! The hold grows heavier — sell at port.');
        audio.pickup();
      } else {
        say(s, 'Hold is full — sell this cargo at a port first.');
        tr.taken = true; // cleared so the message does not spam
      }
    }
  }

  // Port: drift close and the dock offers itself.
  const { port, distance } = nearestPort(s.world, s.player.x, s.player.y);
  s.nearPort = port && distance < port.r + 90 ? port : null;
  if (s.nearPort && input.wasPressed('KeyE')) {
    s.dockedPort = s.nearPort;
    s.screen = 'port';
    say(s, `Docked at ${s.dockedPort.name}. The traders are waiting.`);
  }

  // Spray fades.
  for (const sp of s.splashes) sp.life -= dt;
  s.splashes = s.splashes.filter((sp) => sp.life > 0);

  // The crown: gold alone can end the game, even without a sinking.
  if (s.gold >= WIN_GOLD) {
    s.screen = 'victory';
    audio.victory();
  }
}

// The port's three trades, bound to keys 1/2/3 on the dock screen.
function trade(s, input, audio) {
  if (input.wasPressed('Digit1')) {
    if (s.cargo > 0) {
      const earned = s.cargo * CARGO_SELL_PRICE;
      s.gold += earned;
      say(s, `Sold ${s.cargo} chests for ${earned} gold.`);
      s.cargo = 0;
      audio.coin();
    } else {
      say(s, 'Hold is empty — nothing to sell.');
    }
  }
  if (input.wasPressed('Digit2')) {
    if (s.crew >= MAX_CREW) {
      say(s, 'Crew is full — twenty hands is all she holds.');
    } else if (s.gold >= CREW_HIRE_PRICE) {
      s.gold -= CREW_HIRE_PRICE;
      s.crew += 1;
      say(s, `A new hand signs on. Crew ${s.crew} — the guns load faster.`);
      audio.coin();
    } else {
      say(s, 'Not enough gold to hire.');
    }
  }
  if (input.wasPressed('Digit3')) {
    const missing = s.player.maxHull - s.player.hull;
    if (missing <= 0) {
      say(s, 'Hull is sound — nothing to repair.');
    } else {
      const points = Math.min(missing, Math.floor(s.gold / REPAIR_PRICE_PER_HULL) * 2);
      const cost = Math.ceil(points / 2) * REPAIR_PRICE_PER_HULL;
      if (points <= 0) {
        say(s, 'Not enough gold to repair.');
      } else {
        s.player.hull += points;
        s.gold -= cost;
        say(s, `Shipwrights patch ${points} hull for ${cost} gold.`);
        audio.coin();
      }
    }
  }
  if (input.wasPressed('KeyE') || input.wasPressed('Escape')) {
    s.screen = 'play';
    s.dockedPort = null;
    say(s, 'Cast off! The sea is waiting.');
  }
  if (s.gold >= WIN_GOLD) {
    s.screen = 'victory';
    audio.victory();
  }
}

// Boot the game: wire the canvas, start the loop, and keep the loop
// honest — a fixed step, so a slow frame never teleports a ship.
export function startGame(canvas) {
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || DEFAULT_SEED) || DEFAULT_SEED;
  const input = makeInput(canvas);
  const audio = makeAudio();
  let s = newGame(seed);

  function restart() {
    s = newGame(seed);
    s.screen = 'play';
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, 1 / 60);

    // The pause toggle lives in one place, so one press can never both
    // pause and unpause in the same frame.
    if (input.wasPressed('KeyP')) {
      if (s.screen === 'play') s.screen = 'paused';
      else if (s.screen === 'paused') s.screen = 'play';
    }

    if (s.screen === 'title') {
      s.time += dt;
      s.world.driftWind(dt, s.rng);
      if (input.wasPressed('Enter') || input.wasPressed('Space') || input.mouse.clicked) {
        audio.unlock();
        s.screen = 'play';
        say(s, 'Full sail! Mind the wind — it fills or fights you.');
      }
    } else if (s.screen === 'play') {
      simulateStep(s, input, audio, dt);
    } else if (s.screen === 'port') {
      trade(s, input, audio);
    } else if (s.screen === 'victory' || s.screen === 'sunk') {
      if (input.wasPressed('KeyR')) restart();
    } else if (s.screen === 'paused') {
      // Nothing sails while becalmed; P (handled above) resumes.
    }

    if (input.wasPressed('KeyM')) {
      s.muted = audio.toggleMute();
      say(s, s.muted ? 'Sound off.' : 'Sound on.');
    }
    if (input.wasPressed('KeyR') && s.screen === 'play') restart();

    drawFrame(ctx, s, s.time);
    input.endFrame();
  }
  requestAnimationFrame(frame);

  // Screenshot staging hooks: shots.js drives these.
  return {
    get state() {
      return s;
    },
    restart,
    drawOnce(t) {
      drawFrame(ctx, s, t);
    },
  };
}
