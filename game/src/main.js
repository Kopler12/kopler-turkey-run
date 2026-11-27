// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// game moves between four screens: title, play, paused and game over (caught or escaped).
//
// ?seed=N fixes the obstacle pattern. ?shot=start|play|chase|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_ESCAPED, EVENT_HIT, EVENT_JUMP, EVENT_OVER, EVENT_PICKUP } from './world.js';
import { ACTION_CONFIRM, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createSound } from './audio.js';
import { createRenderer, SCREEN_OVER_CAUGHT, SCREEN_OVER_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.distance);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();
  let accumulator = 0;

  function setStatus(text) {
    status.textContent = text;
  }

  function startRun() {
    world.reset();
    screen = SCREEN_PLAY;
    sound.unlock();
    sound.gobble();
    setStatus('Running! Jump the oven, duck the knives, reach the woods.');
  }

  function endRun(escaped) {
    screen = escaped ? SCREEN_OVER_ESCAPED : SCREEN_OVER_CAUGHT;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    setStatus(escaped ? 'Escaped! Score ' + world.state.score : 'Caught! Score ' + world.state.score);
  }

  function stepWorld(actions) {
    const scoreBefore = world.state.score;
    const events = world.step(STEP, actions.has(ACTION_JUMP), input.duck, false);
    if (events & EVENT_JUMP) {
      if (world.state.player.jumps === 2) sound.doubleJump();
      else sound.jump();
    }
    if (events & EVENT_PICKUP) {
      const gained = world.state.score - scoreBefore;
      if (gained >= 50) sound.feather();
      else if (gained >= 25) sound.pie();
      else sound.corn();
    }
    if (events & EVENT_HIT) {
      sound.hit();
      setStatus('Ouch! The farmer is closer. ' + world.state.lives + ' lives left.');
    }
    if (events & EVENT_ESCAPED) {
      sound.escape();
      endRun(true);
    } else if (events & EVENT_OVER) {
      sound.caught();
      endRun(false);
    }
  }

  function frame(now) {
    const actions = input.consume();
    if (actions.has(ACTION_MUTE)) sound.toggleMute();
    if (actions.has(ACTION_JUMP) || actions.has(ACTION_CONFIRM)) sound.unlock();
    if (screen === SCREEN_TITLE) {
      if (actions.has(ACTION_CONFIRM)) startRun();
      else world.step(STEP, false, false, true);
    } else if (screen === SCREEN_PLAY) {
      if (actions.has(ACTION_PAUSE)) {
        screen = SCREEN_PAUSED;
        setStatus('Paused.');
      } else {
        accumulator += Math.min(MAX_FRAME, (now - last) / 1000);
        while (accumulator >= STEP) {
          stepWorld(actions);
          accumulator -= STEP;
          if (screen !== SCREEN_PLAY) break;
        }
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actions.has(ACTION_PAUSE) || actions.has(ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        accumulator = 0;
      }
    } else if (actions.has(ACTION_CONFIRM)) {
      startRun();
    }
    last = now;
    renderer.draw(world.state, screen, best, world.distance);
    requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });

  setStatus('Turkey Run. Press Space or click to run from the farmer.');
  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
