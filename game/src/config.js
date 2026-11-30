// Saltwind Corsairs — tuning constants.
// One clear job: every number the game balances on lives here, so the
// rest of the code reads like rules instead of arithmetic.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_W = 3400;
export const WORLD_H = 2500;

export const WIN_GOLD = 600;
export const START_GOLD = 40;
export const START_CREW = 8;
export const MAX_CREW = 20;
export const CARGO_CAP = 6;

export const CARGO_SELL_PRICE = 40;
export const CREW_HIRE_PRICE = 15;
export const REPAIR_PRICE_PER_HULL = 1; // 1 gold repairs 2 hull

export const CANNON_RANGE = 430;
export const CANNON_SPREAD = 0.16; // radians either side of the aim
export const BALL_SPEED = 620;
export const BALL_LIFE = 1.1; // seconds before a ball drops into the sea

// Wind: direction is where the wind blows TOWARD, strength 0..1.
export const WIND = {
  startAngle: -Math.PI * 0.75,
  startStrength: 0.55,
  minStrength: 0.25,
  maxStrength: 0.95,
  // How fast the wind wanders (radians per second, and strength per second).
  drift: 0.012,
  strengthDrift: 0.03,
};

// How the wind treats a heading: tailwind fast, beam reach steady,
// dead into the wind barely crawling. Index by the angle between the
// ship's heading and the wind's direction.
export function windPush(headingAngle, windAngle) {
  const diff = Math.abs(wrapAngle(headingAngle - windAngle));
  if (diff < 0.6) return 1.3; // running before the wind
  if (diff < 1.4) return 1.0; // beam reach
  if (diff < 2.2) return 0.72; // close hauled
  return 0.38; // in irons
}

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Ship blueprints. Each kind is a silhouette the player can read at a
// glance: sail colour, hull length and gun count all differ.
export const SHIP_KINDS = {
  player: {
    name: 'Gilded Gull',
    hull: 100, length: 64, beam: 22, guns: 3,
    topSpeed: 165, turn: 1.9, reload: 1.15,
    sail: '#c0392b', sailTrim: '#f5d76e', hullPaint: '#5d3a1a', flag: '#f5d76e',
    bounty: 0, cargoDrop: 0,
  },
  raider: {
    name: 'Red Raider',
    hull: 45, length: 52, beam: 18, guns: 2,
    topSpeed: 185, turn: 2.3, reload: 1.7,
    sail: '#8e2f26', sailTrim: '#e8e0cc', hullPaint: '#3a2a1c', flag: '#8e2f26',
    bounty: 35, cargoDrop: 1,
  },
  brig: {
    name: 'Black Brig',
    hull: 80, length: 72, beam: 24, guns: 3,
    topSpeed: 145, turn: 1.7, reload: 1.4,
    sail: '#23232e', sailTrim: '#c8c8d8', hullPaint: '#1e1e26', flag: '#d8d8e8',
    bounty: 60, cargoDrop: 2,
  },
  galleon: {
    name: 'Navy Galleon',
    hull: 150, length: 92, beam: 30, guns: 5,
    topSpeed: 115, turn: 1.3, reload: 1.9,
    sail: '#f0ead8', sailTrim: '#1c3d5a', hullPaint: '#2e4a62', flag: '#1c3d5a',
    bounty: 110, cargoDrop: 2,
  },
};

export const ENEMY_KINDS = ['raider', 'brig', 'galleon'];

// Spawn pacing: the sea gets busier the richer you get.
export function spawnInterval(gold) {
  if (gold >= 350) return 9;
  if (gold >= 150) return 12;
  return 16;
}

export function maxFoes(gold) {
  if (gold >= 350) return 4;
  if (gold >= 150) return 3;
  return 2;
}

// Which enemy kinds may appear at this wealth, weighted.
export function foeKindFor(rng, gold) {
  const roll = rng();
  if (gold >= 300) return roll < 0.45 ? 'raider' : roll < 0.8 ? 'brig' : 'galleon';
  if (gold >= 120) return roll < 0.6 ? 'raider' : 'brig';
  return 'raider';
}
