// Saltwind Corsairs — the charted sea.
// One clear job: build the world the ships sail on — islands with
// names, two trading ports, reefs to wreck on, drifting treasure — and
// the wind that rules it all. Everything here is placed by the seeded
// rng, so the same seed draws the same chart.

import { WORLD_W, WORLD_H, WIND, clamp, wrapAngle } from './config.js';

const ISLAND_NAMES = [
  'Turtle Back', 'Widow’s Reef', 'Gull Rock', 'Cask Island',
  'Dead Man’s Cay', 'Salt Tooth', 'Parrot Point',
];

const PORT_NAMES = ['Port Royalty', 'Freehaven'];

const CHART_REGIONS = [
  { x: 500, y: 420, label: 'THE GILDED SHOALS' },
  { x: 2600, y: 500, label: 'WIDOW’S WATER' },
  { x: 700, y: 2050, label: 'THE LONG CALM' },
  { x: 2700, y: 2000, label: 'SMUGGLER’S REACH' },
];

export function buildWorld(rng) {
  const islands = [];
  const placed = [];

  // Keep islands apart and away from the player's starting anchorage.
  function clearOf(x, y, r) {
    if (Math.hypot(x - 1700, y - 1250) < r + 420) return false;
    return placed.every((p) => Math.hypot(x - p.x, y - p.y) > r + p.r + 260);
  }

  // Two ports on opposite sides of the chart, so trading means sailing.
  const portSpots = [
    { x: 520, y: 480 },
    { x: 2900, y: 2050 },
  ];
  portSpots.forEach((spot, i) => {
    const island = {
      x: spot.x, y: spot.y, r: 150,
      name: PORT_NAMES[i], port: true,
      palms: Math.floor(rng.range(5, 9)),
      palmSeed: rng.int(1, 99999),
    };
    islands.push(island);
    placed.push(island);
  });

  // Wild islands: scenery, cover, and something to wreck on.
  for (let i = 0; i < 7; i++) {
    let x = 0, y = 0, r = 0, tries = 0;
    do {
      x = rng.range(260, WORLD_W - 260);
      y = rng.range(260, WORLD_H - 260);
      r = rng.range(70, 130);
      tries += 1;
    } while (!clearOf(x, y, r) && tries < 60);
    if (tries >= 60) continue;
    const island = {
      x, y, r,
      name: ISLAND_NAMES[i % ISLAND_NAMES.length],
      port: false,
      palms: Math.floor(rng.range(3, 8)),
      palmSeed: rng.int(1, 99999),
    };
    islands.push(island);
    placed.push(island);
  }

  // Reefs: shallow, ship-breaking, drawn as broken rings on the chart.
  const reefs = [];
  for (let i = 0; i < 9; i++) {
    let x = 0, y = 0, tries = 0;
    do {
      x = rng.range(200, WORLD_W - 200);
      y = rng.range(200, WORLD_H - 200);
      tries += 1;
    } while (tries < 60 && placed.some((p) => Math.hypot(x - p.x, y - p.y) < p.r + 160));
    reefs.push({ x, y, r: rng.range(45, 80), teeth: Math.floor(rng.range(6, 11)) });
  }

  // Drifting treasure: chests and barrels the sea gives up.
  const treasures = [];
  for (let i = 0; i < 10; i++) {
    treasures.push({
      x: rng.range(200, WORLD_W - 200),
      y: rng.range(200, WORLD_H - 200),
      kind: rng.chance(0.6) ? 'chest' : 'barrel',
      bob: rng.range(0, Math.PI * 2),
      taken: false,
    });
  }

  return {
    islands,
    reefs,
    treasures,
    regions: CHART_REGIONS,
    wind: { angle: WIND.startAngle, strength: WIND.startStrength },
    // The wind wanders: a slow random walk, never a snap.
    driftWind(dt, rng) {
      this.wind.angle = wrapAngle(
        this.wind.angle + rng.range(-1, 1) * WIND.drift * dt * 8,
      );
      this.wind.strength = clamp(
        this.wind.strength + rng.range(-1, 1) * WIND.strengthDrift * dt,
        WIND.minStrength, WIND.maxStrength,
      );
    },
  };
}

// Distance from a point to the nearest island shore (negative = ashore).
export function shoreDistance(world, x, y) {
  let best = Infinity;
  for (const isle of world.islands) {
    const d = Math.hypot(x - isle.x, y - isle.y) - isle.r;
    if (d < best) best = d;
  }
  return best;
}

export function nearestPort(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const isle of world.islands) {
    if (!isle.port) continue;
    const d = Math.hypot(x - isle.x, y - isle.y);
    if (d < bestD) {
      bestD = d;
      best = isle;
    }
  }
  return { port: best, distance: bestD };
}

export function onReef(world, x, y) {
  return world.reefs.some((reef) => Math.hypot(x - reef.x, y - reef.y) < reef.r);
}
