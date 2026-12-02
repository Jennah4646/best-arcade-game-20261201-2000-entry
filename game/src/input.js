// FLIPSHOT — input.js — keyboard + mouse. One job: turn device events
// into one sim input per tick. Edge-triggered actions (flip, burst) fire
// once per key press; held keys steer. P pause, R restart, M mute are
// callbacks the boot code owns.
export function createInput(hooks = {}) {
  const keys = new Set();
  let flipQueued = false;
  let burstQueued = false;
  let click = null;

  function onKeyDown(e) {
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') { flipQueued = true; e.preventDefault(); }
    if (e.code === 'KeyB') burstQueued = true;
    if (e.code === 'KeyP' && hooks.onPause) hooks.onPause();
    if (e.code === 'KeyR' && hooks.onRestart) hooks.onRestart();
    if (e.code === 'KeyM' && hooks.onMute) hooks.onMute();
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'Space') e.preventDefault();
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onMouseDown(e) {
    click = { x: e.offsetX, y: e.offsetY };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousedown', onMouseDown);

  // Read + clear the queued edge actions for this tick.
  function read() {
    const move = (keys.has('ArrowLeft') || keys.has('KeyA') ? -1 : 0)
      + (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0);
    const out = { move, flip: flipQueued, burst: burstQueued };
    if (click) { out.clickX = click.x; out.clickY = click.y; click = null; }
    flipQueued = false;
    burstQueued = false;
    return out;
  }

  // SPACE on the title screen starts the run (same key as flip).
  function consumeStart() {
    if (flipQueued) { flipQueued = false; return true; }
    return false;
  }

  return { read, consumeStart };
}
