// When the Mountain Calls — entry point: canvas scaling and screen flow.
// Pass generation in pass.js, turn rules in world.js, drawing in render.js.
import { VIEW_W, VIEW_H } from './config.js';
import { createRun, startRun, playerMove, brace, throwStone, useGear, interact, waitTurn } from './world.js';
import { drawGame, drawOverview, drawTitle, drawOutcome } from './render.js';
import { attachInput } from './input.js';
import { ensureAudio, playSound } from './audio.js';
import { shotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = Math.round(VIEW_W * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(VIEW_H * scale * (window.devicePixelRatio || 1));
  canvas.style.width = Math.round(VIEW_W * scale) + 'px';
  canvas.style.height = Math.round(VIEW_H * scale) + 'px';
  canvas.style.margin = Math.round((window.innerHeight - VIEW_H * scale) / 2) + 'px auto';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || (Date.now() % 100000);
let run = params.get('shot') ? shotScene(params.get('shot'), seed) : createRun(seed);
run.muted = false;
const frozen = Boolean(params.get('shot'));

function announce(t) { status.textContent = t; }
function act(event) { if (event) playSound(event, run.muted); }
function confirm() {
  ensureAudio();
  if (run.screen === 'title') { startRun(run); announce('Quest: ' + run.pass.questType); }
  else if (run.screen === 'overview') run.screen = 'play';
  else if (run.screen === 'outcome') restart();
}
function restart() {
  const muted = run.muted;
  run = createRun((Date.now() % 100000) + 1);
  run.muted = muted;
  startRun(run);
  announce('New run.');
}

attachInput(canvas, {
  onMove(dx, dy) { ensureAudio(); if (run.screen === 'play') act(playerMove(run, dx, dy)); },
  onBrace() { ensureAudio(); if (run.screen === 'play') act(brace(run)); },
  onThrow() { ensureAudio(); if (run.screen === 'play') act(throwStone(run)); },
  onGear() { ensureAudio(); if (run.screen === 'play') act(useGear(run)); },
  onInteract() { ensureAudio(); if (run.screen === 'play') act(interact(run)); },
  onWait() { ensureAudio(); if (run.screen === 'play') act(waitTurn(run)); },
  onMap() {
    if (run.screen === 'play') run.screen = 'overview';
    else if (run.screen === 'overview') run.screen = 'play';
  },
  onConfirm: confirm,
  onRestart() { ensureAudio(); restart(); },
  onMute() { run.muted = !run.muted; announce(run.muted ? 'Sound off' : 'Sound on'); },
});

function frame(now) {
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  if (run.screen === 'title') drawTitle(ctx, run);
  else if (run.screen === 'overview') drawOverview(ctx, run);
  else if (run.screen === 'outcome') drawOutcome(ctx, run);
  else drawGame(ctx, run, frozen ? 1000 : now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
