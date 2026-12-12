// Keyboard turns: arrows/WASD move (bump = strike), B brace, T throw stone,
// G use gear, E interact, . wait, M nine-region map, Enter confirm, R restart.
const DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};
export function attachInput(canvas, handlers) {
  window.addEventListener('keydown', (e) => {
    if (DIRS[e.code]) { handlers.onMove(DIRS[e.code][0], DIRS[e.code][1]); e.preventDefault(); }
    else if (e.code === 'KeyB') handlers.onBrace();
    else if (e.code === 'KeyT') handlers.onThrow();
    else if (e.code === 'KeyG') handlers.onGear();
    else if (e.code === 'KeyE') handlers.onInteract();
    else if (e.code === 'Period') handlers.onWait();
    else if (e.code === 'KeyM' || e.code === 'Tab') { handlers.onMap(); e.preventDefault(); }
    else if (e.code === 'Enter' || e.code === 'Space') handlers.onConfirm();
    else if (e.code === 'KeyR') handlers.onRestart();
    else if (e.code === 'KeyN') handlers.onMute();
  });
  canvas.addEventListener('pointerdown', () => handlers.onConfirm());
}
