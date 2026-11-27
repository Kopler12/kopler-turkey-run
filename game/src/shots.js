// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed time, steered by a simple autopilot (jump the ovens, hay,
// fences and ground knives; duck the flying knives), so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER, KIND_FLYING_KNIFE } from './world.js';
import { SCREEN_OVER_CAUGHT, SCREEN_OVER_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const CHASE_SECONDS = 20;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** The nearest obstacle still ahead of the turkey, or null when the road is clear. */
function nextObstacle(state) {
  let nearest = null;
  for (const item of state.obstacles) {
    if (!item.active) continue;
    if (item.x + item.width < state.player.x) continue;
    if (nearest === null || item.x < nearest.x) nearest = item;
  }
  return nearest;
}

/**
 * Steer one step: jump the jumpable obstacles just in time, double-jump when still over
 * something tall while coming down, and duck under a flying knife.
 */
function autopilot(state) {
  const player = state.player;
  const obstacle = nextObstacle(state);
  if (obstacle === null) return { jump: false, duck: false };
  const gap = obstacle.x - (player.x + player.width);
  const overlapping = obstacle.x < player.x + player.width && obstacle.x + obstacle.width > player.x;
  if (obstacle.kind === KIND_FLYING_KNIFE) {
    // Keep ducking until the whole blade has passed the turkey, not just its tip.
    return { jump: false, duck: gap < 160 && gap > -(obstacle.width + player.width) };
  }
  const lead = state.speed * 0.38;
  if (player.onGround && gap < lead && gap > -20) return { jump: true, duck: false };
  // Double-jump only when actually falling onto something tall: firing it at the apex
  // wastes the second jump and leaves the turkey committed to a long blind arc.
  const feet = player.y + player.height;
  if (!player.onGround && player.jumps < 2 && overlapping && player.vy > 250 && feet > obstacle.y - 20) {
    return { jump: true, duck: false };
  }
  return { jump: false, duck: false };
}

/**
 * Set `world` to the named scene (start, play, chase or end; any other name is start) and
 * return the screen to draw over it and the best score to show. The chase scene starts the
 * turkey down to its last life, so the farmer runs right on its tail.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'chase') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, false, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'chase') {
    world.state.lives = 1;
    for (let index = 0; index < CHASE_SECONDS / STEP; index += 1) {
      const move = autopilot(world.state);
      const events = world.step(STEP, move.jump, move.duck, false);
      if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  let events = 0;
  if (name === 'play') {
    // Stop on an action frame: the turkey mid-jump with an obstacle right ahead,
    // so the cover shows the game being played, not an empty stretch of farm.
    for (let index = 0; index < 40 / STEP; index += 1) {
      const move = autopilot(world.state);
      events = world.step(STEP, move.jump, move.duck, false);
      if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
      if (world.state.elapsed >= 20 && !world.state.player.onGround && world.state.player.y < 470) {
        const obstacle = nextObstacle(world.state);
        if (obstacle !== null) {
          const gap = obstacle.x - (world.state.player.x + world.state.player.width);
          if (gap >= -20 && gap <= 320) break;
        }
      }
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  for (let index = 0; index < limit / STEP; index += 1) {
    const move = autopilot(world.state);
    events = world.step(STEP, move.jump, move.duck, false);
    if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
    if (name === 'play' && world.state.elapsed >= PLAY_SECONDS) break;
  }
  if (name === 'end') {
    if (events & EVENT_ESCAPED) return { screen: SCREEN_OVER_ESCAPED, best: world.state.score };
    return { screen: SCREEN_OVER_CAUGHT, best: world.state.score };
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
