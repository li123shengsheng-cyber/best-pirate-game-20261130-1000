// Saltwind Corsairs — ships: physics, steering and the enemy helm.
// One clear job: how a ship moves on the water — sail trim, rudder,
// wind, cargo drag — and how the three enemy kinds hunt the player.

import {
  WORLD_W, WORLD_H, SHIP_KINDS, windPush, wrapAngle, clamp,
} from './config.js';
import { shoreDistance, onReef } from './world.js';

let nextId = 1;

export function makeShip(kind, x, y, heading) {
  const spec = SHIP_KINDS[kind];
  return {
    id: nextId,
    kind,
    spec,
    x, y,
    heading,
    speed: 0,
    sail: 0.6, // sail trim 0..1: how much canvas is set
    hull: spec.hull,
    maxHull: spec.hull,
    reloadTimer: 0,
    alive: true,
    // Enemy helm state.
    aiHold: 0,
    aiHeading: heading,
    flash: 0, // hit flash, seconds remaining
    reefTimer: 0,
  };
}

// Cargo is dead weight: every chest in the hold costs speed and turn.
export function cargoDrag(cargo, cap) {
  return 1 - 0.04 * Math.min(cargo, cap);
}

// The player's helm: W/S set sail, A/D work the rudder. The ship
// answers at once — the swell never takes the helm away.
export function steerPlayer(ship, input, dt, cargo, cap) {
  if (input.any('KeyW', 'ArrowUp')) ship.sail = clamp(ship.sail + dt * 0.9, 0, 1);
  if (input.any('KeyS', 'ArrowDown')) ship.sail = clamp(ship.sail - dt * 0.9, 0, 1);

  const turnRate = ship.spec.turn * cargoDrag(cargo, cap) * (0.35 + 0.65 * Math.min(1, ship.speed / 60));
  if (input.any('KeyA', 'ArrowLeft')) ship.heading -= turnRate * dt;
  if (input.any('KeyD', 'ArrowRight')) ship.heading += turnRate * dt;
}

// Enemy helm: chase the player, but hold a firing range instead of
// ramming, and swing wide around islands instead of beaching.
export function steerEnemy(ship, player, world, dt, rng) {
  ship.aiHold -= dt;
  const dx = player.x - ship.x;
  const dy = player.y - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  const want = Math.atan2(dy, dx);

  if (ship.aiHold <= 0) {
    ship.aiHold = rng.range(0.8, 1.6);
    // Inside 260 the foe turns to bring a broadside to bear;
    // outside it, it closes. A little wobble keeps the chase organic.
    const broadside = dist < 280 ? want + Math.PI / 2 : want;
    ship.aiHeading = broadside + rng.range(-0.25, 0.25);
    ship.sail = dist > 420 ? 1 : 0.75;
  }

  // Islands ahead? Veer off before the shore does the work for you.
  const aheadX = ship.x + Math.cos(ship.heading) * 130;
  const aheadY = ship.y + Math.sin(ship.heading) * 130;
  if (shoreDistance(world, aheadX, aheadY) < 40) {
    ship.aiHeading = ship.heading + (rng.chance(0.5) ? 1.1 : -1.1);
    ship.aiHold = 0.7;
  }

  const turn = wrapAngle(ship.aiHeading - ship.heading);
  ship.heading += clamp(turn, -ship.spec.turn * dt, ship.spec.turn * dt);
}

// One physics step for any ship: wind, sail and cargo set the speed,
// the heading sets the course, the world sets the limits.
export function stepShip(ship, world, wind, dt, cargo, cap) {
  const push = windPush(ship.heading, wind.angle) * (0.55 + 0.45 * wind.strength);
  const target = ship.spec.topSpeed * ship.sail * push * cargoDrag(cargo, cap);
  ship.speed += (target - ship.speed) * Math.min(1, dt * 1.6);
  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;

  // The chart has edges: bounce softly off the world's rim.
  if (ship.x < 60) { ship.x = 60; ship.heading = Math.PI - ship.heading; }
  if (ship.x > WORLD_W - 60) { ship.x = WORLD_W - 60; ship.heading = Math.PI - ship.heading; }
  if (ship.y < 60) { ship.y = 60; ship.heading = -ship.heading; }
  if (ship.y > WORLD_H - 60) { ship.y = WORLD_H - 60; ship.heading = -ship.heading; }

  // Running aground hurts; reefs grind the hull slowly.
  if (shoreDistance(world, ship.x, ship.y) < ship.spec.beam * 0.5) {
    ship.hull -= 14 * dt;
    ship.speed *= 0.92;
    ship.x -= Math.cos(ship.heading) * ship.speed * dt * 1.6;
    ship.y -= Math.sin(ship.heading) * ship.speed * dt * 1.6;
  }
  if (onReef(world, ship.x, ship.y)) {
    ship.reefTimer -= dt;
    if (ship.reefTimer <= 0) {
      ship.hull -= 6;
      ship.reefTimer = 1.2;
    }
    ship.speed *= 0.97;
  }
  if (ship.flash > 0) ship.flash -= dt;
  if (ship.reloadTimer > 0) ship.reloadTimer -= dt;
  if (ship.hull <= 0) {
    ship.hull = 0;
    ship.alive = false;
  }
}

export function shipReloadTime(ship, crew) {
  // A full crew works the guns faster: each hand above the starting
  // eight trims 2% off the reload, down to a 30% cut.
  const bonus = clamp(1 - 0.02 * Math.max(0, crew - 8), 0.7, 1);
  return ship.spec.reload * bonus;
}
