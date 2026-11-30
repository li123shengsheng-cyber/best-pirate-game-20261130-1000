// Saltwind Corsairs — keyboard and mouse input.
// One clear job: listen once, and hand the game a plain snapshot of
// what the player is holding, where the mouse is, and what was just
// pressed. Nothing else in the game touches the DOM events directly.

export function makeInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 640, y: 360, worldX: 0, worldY: 0, clicked: false, down: false };

  function codeOf(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(codeOf(e));
    held.add(codeOf(e));
  });
  window.addEventListener('keyup', (e) => held.delete(codeOf(e)));
  window.addEventListener('blur', () => held.clear());

  function trackMouse(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  }
  canvas.addEventListener('mousemove', trackMouse);
  canvas.addEventListener('mousedown', (e) => {
    trackMouse(e);
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    held,
    pressed,
    mouse,
    // True while any of the given codes is held down.
    any(...codes) {
      return codes.some((c) => held.has(c));
    },
    // True only on the frame the key went down; the game clears it.
    wasPressed(code) {
      return pressed.has(code);
    },
    // End-of-frame housekeeping: forget one-frame presses and clicks.
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
