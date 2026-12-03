// Keyboard input: arrows/WASD, Shift/Space boost, P pause, Enter confirm.
export function createInput() {
  const keys = {};
  const input = { left: false, right: false, up: false, down: false, boost: false, enter: false, pauseHit: false };
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Enter') input.enter = true;
    if (e.code === 'KeyP') input.pauseHit = true;
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)) e.preventDefault();
    sync();
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; sync(); });
  function sync() {
    input.left = !!(keys.ArrowLeft || keys.KeyA);
    input.right = !!(keys.ArrowRight || keys.KeyD);
    input.up = !!(keys.ArrowUp || keys.KeyW);
    input.down = !!(keys.ArrowDown || keys.KeyS);
    input.boost = !!(keys.ShiftLeft || keys.ShiftRight || keys.Space);
  }
  input.clearEdges = () => { input.enter = false; input.pauseHit = false; };
  input.set = (patch) => Object.assign(input, patch);
  return input;
}
