// Keyboard and mouse (and touch) input, with no drawing and no browser in it beyond the
// listeners: the game polls the actions each frame, so a jump pressed between frames is
// never lost. Every action is edge-triggered except duck, which is held.
export const ACTION_JUMP = 'jump';
export const ACTION_DUCK = 'duck';
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Enter', 'Space', 'ArrowUp', 'KeyW']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

/**
 * Attach listeners to `element` and return the live input state. `pressed` holds the
 * edge-triggered actions since the last `consume()`; `duck` is true while a duck key or
 * the pointer is held down.
 */
export function createInput(element) {
  const pressed = new Set();
  let duck = false;
  let pointerDuck = false;

  function press(action) {
    pressed.add(action);
  }

  function onKeyDown(event) {
    if (JUMP_KEYS.has(event.code)) {
      press(ACTION_JUMP);
      press(ACTION_CONFIRM);
      event.preventDefault();
    } else if (CONFIRM_KEYS.has(event.code)) {
      press(ACTION_CONFIRM);
    }
    if (DUCK_KEYS.has(event.code)) {
      duck = true;
      event.preventDefault();
    }
    if (PAUSE_KEYS.has(event.code)) press(ACTION_PAUSE);
    if (MUTE_KEYS.has(event.code)) press(ACTION_MUTE);
  }

  function onKeyUp(event) {
    if (DUCK_KEYS.has(event.code)) duck = false;
  }

  function onPointerDown(event) {
    event.preventDefault();
    press(ACTION_JUMP);
    press(ACTION_CONFIRM);
    pointerDuck = false;
  }

  function onPointerUp() {
    pointerDuck = false;
  }

  function onBlur() {
    duck = false;
    pointerDuck = false;
    pressed.clear();
  }

  element.addEventListener('keydown', onKeyDown);
  element.addEventListener('keyup', onKeyUp);
  element.addEventListener('pointerdown', onPointerDown);
  element.addEventListener('pointerup', onPointerUp);
  element.addEventListener('blur', onBlur);
  window.addEventListener('blur', onBlur);

  return {
    /** True while a duck key is held down. */
    get duck() {
      return duck || pointerDuck;
    },
    /** The actions pressed since the last consume(), then cleared. */
    consume() {
      const actions = new Set(pressed);
      pressed.clear();
      return actions;
    },
  };
}
