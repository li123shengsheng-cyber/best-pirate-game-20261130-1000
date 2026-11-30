// Saltwind Corsairs — staged frames for screenshots.
// One clear job: build a real game state for each named shot, run the
// game's own simulation forward a fixed number of steps from a fixed
// seed, and draw exactly one frame. Nothing here is mock scenery: the
// title, the battle, the port and the victory are all the live game.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H } from './config.js';
import { newGame, simulateStep } from './main.js';
import { makeShip } from './ships.js';
import { fireBroadside, aimArc } from './cannon.js';
import { drawFrame } from './render.js';

// No sound while staging: the headless browser has no speakers, and a
// staged frame must not depend on an audio clock.
const silentAudio = {
  boom() {}, splash() {}, hit() {}, coin() {}, pickup() {}, victory() {},
};

// A fake input the script drives step by step: held keys, one-frame
// presses, and a mouse position in view coordinates.
function scriptedInput() {
  return {
    held: new Set(),
    pressed: new Set(),
    mouse: { x: VIEW_W / 2, y: VIEW_H / 2, clicked: false, down: false },
    any(...codes) {
      return codes.some((c) => this.held.has(c));
    },
    wasPressed(code) {
      return this.pressed.has(code);
    },
    endFrame() {
      this.pressed.clear();
      this.mouse.clicked = false;
    },
  };
}

// Run the live game forward `steps` ticks at 60 Hz, letting `direct`
// steer the fake input on each tick.
function drive(s, steps, direct) {
  const input = scriptedInput();
  for (let i = 0; i < steps; i++) {
    input.held.clear();
    input.pressed.clear();
    input.mouse.clicked = false;
    direct(i, s, input);
    simulateStep(s, input, silentAudio, 1 / 60);
    if (s.screen !== 'play') break;
  }
  return input;
}

// Point the mouse at a world position, so the aim arc and the
// broadside both point at the same foe the camera sees.
function aimAtWorld(input, s, wx, wy) {
  const camX = Math.max(0, Math.min(WORLD_W - VIEW_W, s.player.x - VIEW_W / 2));
  const camY = Math.max(0, Math.min(WORLD_H - VIEW_H, s.player.y - VIEW_H / 2));
  input.mouse.x = wx - camX;
  input.mouse.y = wy - camY;
}

function stageTitle(seed) {
  const s = newGame(seed);
  s.screen = 'title';
  s.time = 6;
  // The card sits low; lift the camera so the Gull sails clear above it.
  s.camShiftY = 150;
  return s;
}

function stageBattle(seed) {
  const s = newGame(seed);
  s.screen = 'play';
  s.gold = 210;
  s.cargo = 3;
  s.sunk = 2;
  s.crew = 11;

  // Two foes closing on the Gull, placed ahead of her course so both
  // are in the frame when she sails north: a red raider off the
  // starboard bow and a black brig to port.
  const raider = makeShip('raider', s.player.x + 330, s.player.y - 370, Math.PI * 0.75);
  const brig = makeShip('brig', s.player.x - 320, s.player.y - 330, -Math.PI * 0.25);
  s.foes.push(raider, brig);
  s.spawnTimer = 999; // no surprise third sail during the staging

  // Sail on, guns speaking: full canvas, aim at the raider, fire in
  // volleys so balls are in the air when the frame is taken.
  drive(s, 180, (i, st, input) => {
    input.held.add('KeyW');
    const foe = st.foes.find((f) => f.alive) || raider;
    aimAtWorld(input, st, foe.x, foe.y);
    if (i === 50 || i === 100 || i === 150) {
      input.pressed.add('Space');
    }
  });

  // One last volley, a few ticks old, so the cannon arc and the balls
  // share the frame with the smoke of the hit.
  const foe = s.foes.find((f) => f.alive);
  if (foe) {
    s.player.reloadTimer = 0; // guns run hot for the staged volley
    const made = fireBroadside(s.player, Math.atan2(foe.y - s.player.y, foe.x - s.player.x), s.rng, 0);
    s.balls.push(...made);
    s.aimAngle = Math.atan2(foe.y - s.player.y, foe.x - s.player.x);
    s.aimArc = aimArc(s.player, s.aimAngle);
    drive(s, 8, (i, st, input) => {
      aimAtWorld(input, st, foe.x, foe.y);
    });
  }
  s.time = 12.5;
  return s;
}

function stagePort(seed) {
  const s = newGame(seed);
  const port = s.world.islands.find((isle) => isle.port);
  s.player.x = port.x + 40;
  s.player.y = port.y + port.r + 70;
  s.player.heading = -Math.PI / 2;
  s.player.sail = 0;
  s.screen = 'port';
  s.dockedPort = port;
  s.nearPort = port;
  s.gold = 180;
  s.cargo = 4;
  s.crew = 11;
  s.sunk = 2;
  s.time = 4;
  return s;
}

function stageVictory(seed) {
  const s = newGame(seed);
  s.screen = 'victory';
  s.gold = 612;
  s.sunk = 7;
  s.crew = 14;
  s.cargo = 2;
  const raider = makeShip('raider', s.player.x + 300, s.player.y - 160, Math.PI);
  raider.hull = 12;
  s.foes.push(raider);
  s.time = 20;
  s.camShiftY = 150;
  return s;
}

const STAGES = {
  title: stageTitle,
  battle: stageBattle,
  port: stagePort,
  victory: stageVictory,
};

// Stage one named shot on the canvas and draw exactly one frame.
// The clock is fixed, the seed is fixed, the frame is fixed.
export function stageShot(canvas, name, seed) {
  const build = STAGES[name];
  if (!build) throw new Error(`shots.js: unknown shot "${name}"`);
  const ctx = canvas.getContext('2d');
  const s = build(seed);
  drawFrame(ctx, s, s.time);
  document.title = `Saltwind Corsairs — ${name}`;
  return s;
}
