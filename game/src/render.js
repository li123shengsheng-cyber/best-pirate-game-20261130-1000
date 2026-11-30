// Saltwind Corsairs — everything the eye sees.
// One clear job: draw the sea, the chart, the ships, the aim arc and
// every panel and screen, from the game state alone. It never changes
// the state, so a screenshot is just one call with a staged state.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, WIN_GOLD, CARGO_CAP } from './config.js';
import { shipReloadTime } from './ships.js';

const SEA_TOP = '#1d6f8e';
const SEA_DEEP = '#0e3a56';
const SAND = '#e8cf9a';
const SAND_EDGE = '#c9a86a';

// The sea breathes: layered sine swells that scroll with time but
// never push the ships around.
export function drawSea(ctx, cam, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, SEA_TOP);
  g.addColorStop(1, SEA_DEEP);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Chart grid: faint lat/long lines over the whole sea.
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  const step = 200;
  const x0 = Math.floor(cam.x / step) * step;
  const y0 = Math.floor(cam.y / step) * step;
  ctx.beginPath();
  for (let x = x0; x < cam.x + VIEW_W + step; x += step) {
    ctx.moveTo(x - cam.x, 0);
    ctx.lineTo(x - cam.x, VIEW_H);
  }
  for (let y = y0; y < cam.y + VIEW_H + step; y += step) {
    ctx.moveTo(0, y - cam.y);
    ctx.lineTo(VIEW_W, y - cam.y);
  }
  ctx.stroke();

  // Swell lines: three drifting sine strokes per screenful.
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const baseY = ((row * 173 + Math.floor(t * 24)) % (VIEW_H + 120)) - 60;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const y = baseY + Math.sin((x + cam.x) * 0.012 + t * 1.1 + row * 2.1) * 7;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawIsland(ctx, isle, cam, t) {
  const x = isle.x - cam.x;
  const y = isle.y - cam.y;
  // Sand ring, then green heart.
  ctx.fillStyle = SAND;
  ctx.beginPath();
  ctx.arc(x, y, isle.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d8a4a';
  ctx.beginPath();
  ctx.arc(x, y, isle.r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = SAND_EDGE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, isle.r, 0, Math.PI * 2);
  ctx.stroke();
  // Palms: little starbursts seeded per island.
  let seed = isle.palmSeed;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < isle.palms; i++) {
    const px = x + (rand() - 0.5) * isle.r * 1.2;
    const py = y + (rand() - 0.5) * isle.r * 1.2;
    ctx.strokeStyle = '#2f5d2a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py - 9);
    ctx.stroke();
    ctx.fillStyle = '#3f7a34';
    for (let f = 0; f < 5; f++) {
      const a = (f / 5) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.ellipse(px + Math.cos(a) * 6, py - 9 + Math.sin(a) * 4, 7, 2.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Name on the chart.
  ctx.fillStyle = 'rgba(20,30,40,0.75)';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(isle.name.toUpperCase(), x, y + isle.r + 18);
  if (isle.port) {
    // A dock jutting into the water, and a little flag.
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(x - 8, y + isle.r * 0.55, 16, 46);
    ctx.fillStyle = '#f5d76e';
    ctx.beginPath();
    ctx.moveTo(x, y + isle.r * 0.55 - 26);
    ctx.lineTo(x + 20, y + isle.r * 0.55 - 19);
    ctx.lineTo(x, y + isle.r * 0.55 - 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + isle.r * 0.55 - 26);
    ctx.lineTo(x, y + isle.r * 0.55);
    ctx.stroke();
  }
}

function drawReef(ctx, reef, cam, t) {
  const x = reef.x - cam.x;
  const y = reef.y - cam.y;
  ctx.strokeStyle = 'rgba(240,230,200,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(x, y, reef.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(200,190,160,0.5)';
  for (let i = 0; i < reef.teeth; i++) {
    const a = (i / reef.teeth) * Math.PI * 2;
    const rx = x + Math.cos(a) * reef.r * 0.8;
    const ry = y + Math.sin(a) * reef.r * 0.8 + Math.sin(t * 2 + i) * 2;
    ctx.beginPath();
    ctx.moveTo(rx, ry - 5);
    ctx.lineTo(rx + 5, ry + 4);
    ctx.lineTo(rx - 5, ry + 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(20,30,40,0.7)';
  ctx.font = '10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('REEF', x, y + reef.r + 12);
}

function drawTreasure(ctx, tr, cam, t) {
  const x = tr.x - cam.x;
  const y = tr.y - cam.y + Math.sin(t * 2 + tr.bob) * 3;
  // A glint ring so treasure reads from far away.
  ctx.strokeStyle = 'rgba(245,215,110,0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, 16 + Math.sin(t * 3 + tr.bob) * 3, 0, Math.PI * 2);
  ctx.stroke();
  if (tr.kind === 'chest') {
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(x - 11, y - 7, 22, 14);
    ctx.fillStyle = '#f5d76e';
    ctx.fillRect(x - 11, y - 2, 22, 3);
    ctx.fillRect(x - 2, y - 7, 4, 14);
  } else {
    ctx.fillStyle = '#8a6a42';
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// One ship, drawn from its silhouette: hull, wake, masts, sails in the
// kind's colours, and a flag that tells friend from foe at a glance.
export function drawShip(ctx, ship, cam, t) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.heading);

  // Wake: a fading V behind the stern.
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-ship.spec.length * 0.5, 0);
  ctx.lineTo(-ship.spec.length * 0.5 - 26 - ship.speed * 0.12, -10);
  ctx.moveTo(-ship.spec.length * 0.5, 0);
  ctx.lineTo(-ship.spec.length * 0.5 - 26 - ship.speed * 0.12, 10);
  ctx.stroke();

  const L = ship.spec.length;
  const B = ship.spec.beam;
  // Hull.
  ctx.fillStyle = ship.flash > 0 ? '#ffffff' : ship.spec.hullPaint;
  ctx.beginPath();
  ctx.moveTo(L * 0.55, 0);
  ctx.quadraticCurveTo(L * 0.3, -B * 0.75, -L * 0.45, -B * 0.5);
  ctx.quadraticCurveTo(-L * 0.55, 0, -L * 0.45, B * 0.5);
  ctx.quadraticCurveTo(L * 0.3, B * 0.75, L * 0.55, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Deck stripe.
  ctx.strokeStyle = 'rgba(245,215,110,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-L * 0.4, 0);
  ctx.lineTo(L * 0.4, 0);
  ctx.stroke();

  // Masts and sails: billow grows with the sail trim.
  const billow = 0.5 + ship.sail * 0.5 + Math.sin(t * 2.2) * 0.04;
  const mastXs = ship.kind === 'galleon' ? [-L * 0.28, 0, L * 0.28] : [-L * 0.18, L * 0.22];
  for (const mx of mastXs) {
    ctx.strokeStyle = '#4a2f18';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(mx, -B * 0.35);
    ctx.lineTo(mx, B * 0.35);
    ctx.stroke();
    ctx.fillStyle = ship.spec.sail;
    ctx.beginPath();
    ctx.moveTo(mx - 2, -B * 0.32);
    ctx.quadraticCurveTo(mx + billow * 10, 0, mx - 2, B * 0.32);
    ctx.quadraticCurveTo(mx - B * 0.5, 0, mx - 2, -B * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ship.spec.sailTrim;
    ctx.fillRect(mx - 3, -B * 0.32, 2, B * 0.64);
  }
  // Stern flag.
  ctx.strokeStyle = '#4a2f18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-L * 0.5, 0);
  ctx.lineTo(-L * 0.5 - 12, 0);
  ctx.stroke();
  ctx.fillStyle = ship.spec.flag;
  ctx.beginPath();
  ctx.moveTo(-L * 0.5 - 12, 0);
  ctx.lineTo(-L * 0.5 - 24, -5);
  ctx.lineTo(-L * 0.5 - 24, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Hull bar over enemy ships; the player's hull lives in the HUD.
  if (ship.kind !== 'player') {
    const w = 54;
    const frac = ship.hull / ship.maxHull;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x - w / 2, y - ship.spec.length * 0.62, w, 6);
    ctx.fillStyle = frac > 0.5 ? '#7fc76a' : frac > 0.25 ? '#e8b23a' : '#d84a3a';
    ctx.fillRect(x - w / 2, y - ship.spec.length * 0.62, w * frac, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(ship.spec.name, x, y - ship.spec.length * 0.62 - 6);
  }
}

// The cannon arc: dashed range lines and a faint cone on the water,
// from the player's ship toward the mouse.
export function drawAimArc(ctx, ship, arc) {
  const cam = arc.cam;
  const x0 = ship.x - cam.x;
  const y0 = ship.y - cam.y;
  const tipX = arc.tipX - cam.x;
  const tipY = arc.tipY - cam.y;
  const lx = arc.left.x - cam.x;
  const ly = arc.left.y - cam.y;
  const rx = arc.right.x - cam.x;
  const ry = arc.right.y - cam.y;

  ctx.fillStyle = 'rgba(245,215,110,0.08)';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(lx, ly);
  ctx.lineTo(rx, ry);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(245,215,110,0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(lx, ly);
  ctx.moveTo(x0, y0);
  ctx.lineTo(rx, ry);
  ctx.stroke();
  ctx.setLineDash([4, 10]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Range ring at the tip.
  ctx.strokeStyle = 'rgba(245,215,110,0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(tipX, tipY, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tipX - 20, tipY);
  ctx.lineTo(tipX + 20, tipY);
  ctx.moveTo(tipX, tipY - 20);
  ctx.lineTo(tipX, tipY + 20);
  ctx.stroke();
}

function drawBalls(ctx, balls, cam) {
  ctx.fillStyle = '#1c1c1c';
  for (const b of balls) {
    if (b.dead) continue;
    ctx.beginPath();
    ctx.arc(b.x - cam.x, b.y - cam.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawSplashes(ctx, splashes, cam) {
  for (const s of splashes) {
    const age = 1 - s.life / s.maxLife;
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - age)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x - cam.x, s.y - cam.y, 6 + age * 22, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ---- HUD ----

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(10,24,38,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#f5d76e';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  if (title) {
    ctx.fillStyle = '#f5d76e';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 12, y + 20);
  }
}

function drawTopBar(ctx, s) {
  panel(ctx, 12, 12, 420, 44, null);
  ctx.fillStyle = '#f5d76e';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`⚓ ${s.gold} gold`, 26, 40);
  ctx.fillStyle = '#e8e0cc';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`☠ ${s.sunk} sunk`, 170, 40);
  ctx.fillText(`Goal ${WIN_GOLD}`, 300, 40);
  // Hull bar.
  const frac = s.player.hull / s.player.maxHull;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(448, 12, 220, 44);
  ctx.strokeStyle = '#f5d76e';
  ctx.strokeRect(448, 12, 220, 44);
  ctx.fillStyle = frac > 0.5 ? '#7fc76a' : frac > 0.25 ? '#e8b23a' : '#d84a3a';
  ctx.fillRect(452, 16, 212 * frac, 18);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`HULL ${Math.ceil(s.player.hull)}`, 558, 30);
  ctx.font = '11px Georgia, serif';
  ctx.fillText(`SAIL ${Math.round(s.player.sail * 100)}%`, 558, 47);
}

// The crew & cargo panel: the heart of the trading game.
function drawCrewPanel(ctx, s) {
  panel(ctx, 12, 68, 230, 168, 'CREW & CARGO');
  ctx.textAlign = 'left';
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#e8e0cc';
  ctx.fillText(`Crew: ${s.crew} / ${20}`, 26, 104);
  ctx.fillText(`Cargo: ${s.cargo} / ${CARGO_CAP} chests`, 26, 128);
  ctx.fillText(`Reload: ${shipReloadTime(s.player, s.crew).toFixed(2)}s`, 26, 152);
  // Cargo slows you: show the price plainly.
  const drag = Math.round((1 - (1 - 0.04 * Math.min(s.cargo, CARGO_CAP))) * 100);
  ctx.fillStyle = drag > 0 ? '#e8b23a' : '#7fc76a';
  ctx.fillText(drag > 0 ? `Heavy hold: −${drag}% speed` : 'Hold light — full speed', 26, 176);
  ctx.fillStyle = '#9fc3d8';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Cargo sells at port: 40g each.', 26, 200);
  ctx.fillText('Crew works the guns faster.', 26, 218);
}

// Wind compass: direction, strength, and what it means for your course.
function drawWindCompass(ctx, s) {
  const cx = VIEW_W - 84;
  const cy = 84;
  panel(ctx, cx - 72, cy - 72, 144, 164, null);
  ctx.save();
  ctx.translate(cx, cy);
  // Rose.
  ctx.strokeStyle = 'rgba(232,224,204,0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e8e0cc';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -52);
  ctx.fillText('S', 0, 64);
  ctx.fillText('E', 54, 4);
  ctx.fillText('W', -54, 4);
  // Wind arrow: points where the wind blows toward.
  const a = s.world.wind.angle;
  ctx.rotate(a);
  ctx.fillStyle = '#f5d76e';
  ctx.beginPath();
  ctx.moveTo(38, 0);
  ctx.lineTo(18, -7);
  ctx.lineTo(18, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-30, -2, 46, 4);
  ctx.restore();
  ctx.fillStyle = '#f5d76e';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WIND', cx, cy - 58);
  ctx.fillStyle = '#e8e0cc';
  ctx.font = '12px Georgia, serif';
  ctx.fillText(`force ${Math.round(s.world.wind.strength * 10)}`, cx, cy + 80);
}

// Chart minimap: the whole sea, ports, foes and you.
function drawMinimap(ctx, s) {
  const w = 210;
  const h = Math.round((w * WORLD_H) / WORLD_W);
  const x = VIEW_W - w - 12;
  const y = VIEW_H - h - 12;
  panel(ctx, x, y, w, h, null);
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;
  ctx.fillStyle = 'rgba(29,111,142,0.9)';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  for (const isle of s.world.islands) {
    ctx.fillStyle = isle.port ? '#f5d76e' : '#e8cf9a';
    ctx.beginPath();
    ctx.arc(x + isle.x * sx, y + isle.y * sy, Math.max(3, isle.r * sx), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const foe of s.foes) {
    if (!foe.alive) continue;
    ctx.fillStyle = '#d84a3a';
    ctx.beginPath();
    ctx.arc(x + foe.x * sx, y + foe.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + s.player.x * sx, y + s.player.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5d76e';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
}

function drawMessages(ctx, s) {
  ctx.textAlign = 'left';
  let y = VIEW_H - 150;
  for (const m of s.messages.slice(-4)) {
    ctx.fillStyle = 'rgba(10,24,38,0.7)';
    const w = ctx.measureText(m).width + 18;
    ctx.fillRect(12, y - 15, w, 20);
    ctx.fillStyle = '#e8e0cc';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(m, 21, y);
    y += 22;
  }
}

function drawHint(ctx, s) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,24,38,0.7)';
  ctx.fillRect(VIEW_W / 2 - 330, VIEW_H - 34, 660, 24);
  ctx.fillStyle = '#e8e0cc';
  ctx.font = '13px Georgia, serif';
  const dock = s.nearPort ? ' — press E to dock at ' + s.nearPort.name : '';
  ctx.fillText(`W/S set sail · A/D rudder · mouse aims · click / Space fires · M mute · P pause${dock}`, VIEW_W / 2, VIEW_H - 17);
}

// ---- Screens ----

function dim(ctx) {
  ctx.fillStyle = 'rgba(6,18,30,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function titleCard(ctx, heading, lines, foot, panelY, headingSize) {
  dim(ctx);
  panel(ctx, VIEW_W / 2 - 340, panelY, 680, 300, null);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5d76e';
  ctx.font = `bold ${headingSize}px Georgia, serif`;
  ctx.fillText(heading, VIEW_W / 2, panelY + 62);
  ctx.fillStyle = '#e8e0cc';
  ctx.font = '16px Georgia, serif';
  let y = panelY + 108;
  for (const line of lines) {
    ctx.fillText(line, VIEW_W / 2, y);
    y += 27;
  }
  ctx.fillStyle = '#9fc3d8';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(foot, VIEW_W / 2, panelY + 268);
}

function drawTitle(ctx, s) {
  // The card sits low so the Gull sails in the open sea above it.
  titleCard(ctx, 'SALTWIND CORSAIRS', [
    'A pirate game on a charted sea.',
    'Sail with the wind, not against it. Cannon balls fly where you aim.',
    'Plunder treasure, dodge the Navy, and sell your cargo at port.',
    `First captain to ${WIN_GOLD} gold takes the Saltwind Crown.`,
  ], 'Press ENTER to weigh anchor', 400, 40);
}

function drawPort(ctx, s) {
  dim(ctx);
  // The panel stands to the right so the Gull and the port stay visible.
  const cx = 960;
  const port = s.dockedPort;
  panel(ctx, 700, 110, 520, 470, null);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5d76e';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(port ? port.name.toUpperCase() : 'PORT', cx, 160);
  ctx.fillStyle = '#e8e0cc';
  ctx.font = '16px Georgia, serif';
  const rows = [
    `Gold: ${s.gold}   ·   Crew: ${s.crew} / 20   ·   Cargo: ${s.cargo} / ${CARGO_CAP}   ·   Hull: ${Math.ceil(s.player.hull)} / ${s.player.maxHull}`,
    '',
    '1 — Sell all cargo (40g a chest)',
    `2 — Hire a hand (15g) — faster guns, steadier helm`,
    `3 — Repair the hull (1g per 2 hull)`,
    '',
    'Cargo slows the ship; crew speeds the guns.',
    'A fat hold is a slow ship — sell before you fight.',
  ];
  let y = 200;
  for (const row of rows) {
    ctx.fillText(row, cx, y);
    y += 30;
  }
  ctx.fillStyle = '#9fc3d8';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Press E or Esc to cast off', cx, 540);
}

function drawEnd(ctx, s, won) {
  titleCard(
    ctx,
    won ? 'THE SALTWIND CROWN IS YOURS' : 'THE GULL GOES DOWN',
    won
      ? [
          `You reached ${s.gold} gold with ${s.sunk} ships sent to the deep.`,
          'The ports sing your name from Freehaven to Port Royalty.',
          '',
          `Final tally — gold ${s.gold} · sunk ${s.sunk} · crew ${s.crew}`,
        ]
      : [
          'Your hull gave out under enemy fire.',
          `You went down with ${s.gold} gold and ${s.sunk} ships sunk.`,
          '',
          'The sea keeps what it takes. Sail again.',
        ],
    'Press R to sail again',
    400, won ? 32 : 40,
  );
}

function drawPaused(ctx) {
  dim(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5d76e';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('BECALMED — PAUSED', VIEW_W / 2, VIEW_H / 2);
  ctx.fillStyle = '#e8e0cc';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Press P to catch the wind again', VIEW_W / 2, VIEW_H / 2 + 36);
}

// ---- Frame ----

// Draw one whole frame from the state. cam follows the player; t is
// the animation clock in seconds (a fixed value for screenshots).
export function drawFrame(ctx, s, t) {
  const cam = {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, s.player.x - VIEW_W / 2 + (s.camShiftX || 0))),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, s.player.y - VIEW_H / 2 + (s.camShiftY || 0))),
  };
  drawSea(ctx, cam, t);

  // Region labels on the chart.
  ctx.fillStyle = 'rgba(232,224,204,0.28)';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'center';
  for (const region of s.world.regions) {
    ctx.fillText(region.label, region.x - cam.x, region.y - cam.y);
  }

  for (const reef of s.world.reefs) drawReef(ctx, reef, cam, t);
  for (const isle of s.world.islands) drawIsland(ctx, isle, cam, t);
  for (const tr of s.world.treasures) {
    if (!tr.taken) drawTreasure(ctx, tr, cam, t);
  }

  // The cannon arc on the water, before the ships, so it reads as sea.
  if (s.screen === 'play' && s.player.alive) {
    const arc = s.aimArc;
    if (arc) drawAimArc(ctx, s.player, { ...arc, cam });
  }

  drawBalls(ctx, s.balls, cam);
  drawSplashes(ctx, s.splashes, cam);
  for (const foe of s.foes) {
    if (foe.alive) drawShip(ctx, foe, cam, t);
  }
  if (s.player.alive) drawShip(ctx, s.player, cam, t);

  // Compass rose painted on the open sea near the player.
  const roseX = s.player.x - cam.x + 260;
  const roseY = s.player.y - cam.y - 180;
  if (roseX > 60 && roseX < VIEW_W - 60 && roseY > 60 && roseY < VIEW_H - 60) {
    ctx.strokeStyle = 'rgba(245,215,110,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(roseX, roseY, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(roseX, roseY - 34);
    ctx.lineTo(roseX, roseY + 34);
    ctx.moveTo(roseX - 34, roseY);
    ctx.lineTo(roseX + 34, roseY);
    ctx.stroke();
  }

  if (s.screen === 'play' || s.screen === 'paused') {
    drawTopBar(ctx, s);
    drawCrewPanel(ctx, s);
    drawWindCompass(ctx, s);
    drawMinimap(ctx, s);
    drawMessages(ctx, s);
    drawHint(ctx, s);
  }
  if (s.screen === 'title') drawTitle(ctx, s);
  if (s.screen === 'port') drawPort(ctx, s);
  if (s.screen === 'victory') drawEnd(ctx, s, true);
  if (s.screen === 'sunk') drawEnd(ctx, s, false);
  if (s.screen === 'paused') drawPaused(ctx);
}
