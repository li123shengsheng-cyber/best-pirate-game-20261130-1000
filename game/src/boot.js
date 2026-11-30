// Saltwind Corsairs — boot.
// One clear job: decide whether this load is a game or a photograph.
// A plain load starts the live game; ?shot=<name>&seed=<n> stages one
// fixed frame of it instead, for the screenshots.

import { startGame } from './main.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('sea');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

if (shot) {
  const seed = Number(params.get('seed') || 1) || 1;
  stageShot(canvas, shot, seed);
} else {
  startGame(canvas);
}
