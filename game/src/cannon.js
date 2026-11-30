// Saltwind Corsairs — cannon fire.
// One clear job: the broadside. Balls fly, splash, and bite hulls;
// the aim arc the player sees on the water is computed here too, so
// the picture and the physics can never disagree.

import { CANNON_RANGE, CANNON_SPREAD, BALL_SPEED, BALL_LIFE } from './config.js';
import { shoreDistance } from './world.js';

// Fire a broadside from a ship toward an aim angle. Returns the balls
// created (empty when the guns are still reloading).
export function fireBroadside(ship, aimAngle, rng, reloadTime) {
  if (ship.reloadTimer > 0 || !ship.alive) return [];
  ship.reloadTimer = reloadTime;
  const balls = [];
  const guns = ship.spec.guns;
  for (let i = 0; i < guns; i++) {
    // Balls leave along the hull, fanned across the aim cone.
    const along = (i - (guns - 1) / 2) * 14;
    const angle = aimAngle + rng.range(-CANNON_SPREAD, CANNON_SPREAD);
    balls.push({
      x: ship.x + Math.cos(ship.heading + Math.PI / 2) * along,
      y: ship.y + Math.sin(ship.heading + Math.PI / 2) * along,
      vx: Math.cos(angle) * BALL_SPEED,
      vy: Math.sin(angle) * BALL_SPEED,
      life: BALL_LIFE,
      from: ship.kind,
      fromId: ship.id,
      dead: false,
    });
  }
  return balls;
}

// The arc the player sees on the water: a centre line to the aim point
// and two dashed edges marking the spread, out to cannon range.
export function aimArc(ship, aimAngle) {
  const tipX = ship.x + Math.cos(aimAngle) * CANNON_RANGE;
  const tipY = ship.y + Math.sin(aimAngle) * CANNON_RANGE;
  return {
    tipX, tipY,
    left: { x: ship.x + Math.cos(aimAngle - CANNON_SPREAD) * CANNON_RANGE, y: ship.y + Math.sin(aimAngle - CANNON_SPREAD) * CANNON_RANGE },
    right: { x: ship.x + Math.cos(aimAngle + CANNON_SPREAD) * CANNON_RANGE, y: ship.y + Math.sin(aimAngle + CANNON_SPREAD) * CANNON_RANGE },
    range: CANNON_RANGE,
  };
}

// Move every ball; report hits and splashes as events the game turns
// into damage, sound and spray.
export function stepBalls(balls, ships, world, dt) {
  const events = [];
  for (const ball of balls) {
    if (ball.dead) continue;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.life -= dt;
    if (ball.life <= 0) {
      ball.dead = true;
      events.push({ type: 'splash', x: ball.x, y: ball.y });
      continue;
    }
    if (shoreDistance(world, ball.x, ball.y) < 0) {
      ball.dead = true;
      events.push({ type: 'thud', x: ball.x, y: ball.y });
      continue;
    }
    for (const ship of ships) {
      if (!ship.alive || ship.id === ball.fromId) continue;
      const hitR = ship.spec.length * 0.42;
      if (Math.hypot(ball.x - ship.x, ball.y - ship.y) < hitR) {
        ball.dead = true;
        const damage = 12; // every ball bites the same; no hidden dice
        ship.hull -= damage;
        ship.flash = 0.18;
        events.push({ type: 'hit', x: ball.x, y: ball.y, ship, damage });
        if (ship.hull <= 0) {
          ship.hull = 0;
          ship.alive = false;
          events.push({ type: 'sunk', x: ship.x, y: ship.y, ship });
        }
        break;
      }
    }
  }
  return events;
}

// Can this ship's guns reach the target? Enemies only fire when the
// answer is yes and their broadside roughly faces the player.
export function canFireAt(ship, target) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist > CANNON_RANGE * 0.95) return false;
  const aim = Math.atan2(dy, dx);
  const diff = Math.abs(((aim - ship.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  return diff > 0.9 && diff < 2.25; // broadside arc, not bow or stern
}

export function aimAt(ship, target) {
  return Math.atan2(target.y - ship.y, target.x - ship.x);
}
