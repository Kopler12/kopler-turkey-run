// The game's rules and state, with no drawing and no browser in it: the turkey runs, jumps
// and ducks while the farm scrolls past, the farmer closes in with every hit, and the run
// ends escaped at the woods or caught by the farmer. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import {
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  LEVEL,
  LIVES,
  OBSTACLES,
  PICKUPS,
  PICKUP_INTERVAL,
  POOL_SIZE,
  SPEED,
  SPAWN,
  TURKEY,
} from './config.js';

export const KIND_OVEN = 'oven';
export const KIND_HAY = 'hay';
export const KIND_FENCE = 'fence';
export const KIND_GROUND_KNIFE = 'groundKnife';
export const KIND_FLYING_KNIFE = 'flyingKnife';
export const KIND_CORN = 'corn';
export const KIND_PIE = 'pie';
export const KIND_FEATHER = 'feather';

const JUMP_KINDS = [KIND_OVEN, KIND_HAY, KIND_FENCE, KIND_GROUND_KNIFE];

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_DODGE = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_OVER = 16;
export const EVENT_JUMP = 32;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = {
    x: TURKEY.x,
    y: FIELD.groundY - TURKEY.height,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    onGround: true,
    jumps: 0,
    ducking: false,
    invulnerable: 0,
    runPhase: 0,
  };
  const obstacles = [];
  const pickups = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    obstacles.push({ active: false, kind: KIND_HAY, x: 0, y: 0, width: 0, height: 0, bob: 0, scored: false });
    pickups.push({ active: false, kind: KIND_CORN, x: 0, y: 0, size: 0, bob: 0 });
  }
  const state = {
    player,
    obstacles,
    pickups,
    score: 0,
    lives: LIVES,
    level: 1,
    elapsed: 0,
    distancePx: 0,
    speed: SPEED.base,
    farmerGap: FARMER.gapStart,
    stumble: 0,
    hitFlash: 0,
    escaped: false,
    over: false,
    obstacleTimer: SPAWN.interval,
    pickupTimer: PICKUP_INTERVAL,
    groundOffset: 0,
  };

  function reset() {
    player.y = FIELD.groundY - TURKEY.height;
    player.vy = 0;
    player.height = TURKEY.height;
    player.onGround = true;
    player.jumps = 0;
    player.ducking = false;
    player.invulnerable = 0;
    player.runPhase = 0;
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.elapsed = 0;
    state.distancePx = 0;
    state.speed = SPEED.base;
    state.farmerGap = FARMER.gapStart;
    state.stumble = 0;
    state.hitFlash = 0;
    state.escaped = false;
    state.over = false;
    state.obstacleTimer = SPAWN.interval;
    state.pickupTimer = PICKUP_INTERVAL * 0.5;
    state.groundOffset = 0;
  }

  function freeObstacle() {
    for (let index = 0; index < obstacles.length; index += 1) {
      if (!obstacles[index].active) return obstacles[index];
    }
    return null;
  }

  function freePickup() {
    for (let index = 0; index < pickups.length; index += 1) {
      if (!pickups[index].active) return pickups[index];
    }
    return null;
  }

  function spawnInterval() {
    return Math.max(SPAWN.minInterval, SPAWN.interval * SPAWN.intervalScale ** (state.level - 1));
  }

  function spawnObstacle() {
    const item = freeObstacle();
    if (item === null) return;
    // Ovens and knives are rarer than hay and fences; flying knives only appear once
    // the run is moving, so the first seconds teach jumping first.
    const roll = random();
    let kind = KIND_HAY;
    if (roll < 0.26) kind = KIND_FENCE;
    else if (roll < 0.48) kind = KIND_OVEN;
    else if (roll < 0.66) kind = KIND_GROUND_KNIFE;
    else if (roll < 0.8 && state.level >= 2) kind = KIND_FLYING_KNIFE;
    else if (roll < 0.9) kind = KIND_HAY;
    else kind = KIND_FENCE;
    const spec = OBSTACLES[kind];
    item.active = true;
    item.kind = kind;
    item.width = spec.width;
    item.height = spec.height;
    item.x = FIELD.width + 40 + random() * 160;
    item.y = kind === KIND_FLYING_KNIFE ? FIELD.groundY - 76 : FIELD.groundY - spec.height;
    item.bob = random() * Math.PI * 2;
    item.scored = false;
  }

  function spawnPickup() {
    // A little trail of corn: one low cob, or three in a jump arc, or a rare pie/feather.
    const roll = random();
    const kind = roll < 0.72 ? KIND_CORN : roll < 0.9 ? KIND_PIE : KIND_FEATHER;
    const count = kind === KIND_CORN && roll < 0.45 ? 3 : 1;
    const high = kind === KIND_CORN && count === 3;
    for (let index = 0; index < count; index += 1) {
      const item = freePickup();
      if (item === null) return;
      const spec = PICKUPS[kind];
      item.active = true;
      item.kind = kind;
      item.size = spec.size;
      item.x = FIELD.width + 40 + index * 64;
      item.y = high
        ? FIELD.groundY - 190 + Math.abs(index - 1) * 46
        : FIELD.groundY - 46 - random() * 60;
      item.bob = random() * Math.PI * 2;
    }
  }

  /**
   * One fixed step. `jump` is an edge-triggered jump press, `duck` is held. With
   * `harmless` set (the title screen's backdrop) things scroll and the turkey hops on
   * its own, but nothing touches the player and nothing scores.
   */
  function step(dt, jump, duck, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.level = Math.min(LEVEL.max, 1 + Math.floor(state.distancePx / 40 / LEVEL.metres));
    state.speed = Math.min(SPEED.max, SPEED.base + SPEED.perLevel * (state.level - 1));
    const speed = state.stumble > 0 ? state.speed * 0.55 : state.speed;
    state.distancePx += speed * dt;
    state.groundOffset = (state.groundOffset + speed * dt) % 96;
    if (state.stumble > 0) state.stumble -= dt;
    if (state.hitFlash > 0) state.hitFlash -= dt;
    if (player.invulnerable > 0) player.invulnerable -= dt;

    // The turkey's legs: the run cycle drives the drawn legs and the bob.
    player.runPhase += dt * (player.onGround ? speed / 34 : 0);

    // Jump and double jump; ducking is ground-only and shrinks the hitbox.
    if (jump && !harmless) {
      if (player.onGround) {
        player.vy = TURKEY.jumpVelocity;
        player.onGround = false;
        player.jumps = 1;
        events |= EVENT_JUMP;
      } else if (player.jumps < 2) {
        player.vy = TURKEY.doubleJumpVelocity;
        player.jumps = 2;
        events |= EVENT_JUMP;
      }
    }
    player.ducking = duck && player.onGround;
    player.height = player.ducking ? TURKEY.duckHeight : TURKEY.height;
    // Ducking crouches the turkey onto the ground: without this the shorter hitbox
    // would float above the dirt and a flying knife would still catch its head.
    if (player.onGround) player.y = FIELD.groundY - player.height;
    if (!player.onGround) {
      player.vy += TURKEY.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - player.height) {
        player.y = FIELD.groundY - player.height;
        player.vy = 0;
        player.onGround = true;
        player.jumps = 0;
      }
    }

    // Title-screen turkey hops over things on its own so the backdrop stays lively.
    if (harmless && player.onGround) {
      for (const item of obstacles) {
        if (item.active && item.kind !== KIND_FLYING_KNIFE && item.x - (player.x + player.width) < 240 && item.x > player.x) {
          player.vy = TURKEY.jumpVelocity;
          player.onGround = false;
          player.jumps = 1;
          break;
        }
      }
    }

    // Spawning: obstacles and pickups arrive from the right on their own timers. A new
    // obstacle waits until the previous one is well into the field, so the turkey can
    // always land between two obstacles instead of landing on the second one.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      const crowded = obstacles.some((item) => item.active && item.x > FIELD.width - 420);
      if (crowded) {
        state.obstacleTimer = 0.15;
      } else {
        spawnObstacle();
        state.obstacleTimer = spawnInterval() * (0.85 + random() * 0.3);
      }
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup();
      state.pickupTimer = PICKUP_INTERVAL * (0.8 + random() * 0.5);
    }

    // Move everything left with the scrolling farm.
    for (const item of obstacles) {
      if (!item.active) continue;
      item.x -= speed * dt;
      if (item.kind === KIND_FLYING_KNIFE) {
        item.bob += dt * 6;
        item.y = FIELD.groundY - 76 + Math.sin(item.bob) * 8;
      }
      if (item.x + item.width < -40) item.active = false;
    }
    for (const item of pickups) {
      if (!item.active) continue;
      item.x -= speed * dt;
      item.bob += dt * 4;
      if (item.x + item.size < -40) item.active = false;
    }

    // The farmer gains with every life lost: the gap is his distance behind the turkey.
    const targetGap = FARMER.minGap + state.lives * FARMER.gapPerLife;
    state.farmerGap += (targetGap - state.farmerGap) * Math.min(1, dt * 3);

    if (harmless) return events;

    // Pickups: a smaller hitbox than the art, so near misses feel fair.
    const playerBox = {
      x: player.x + 10,
      y: player.y + 8,
      width: player.width - 20,
      height: player.height - 12,
    };
    for (const item of pickups) {
      if (!item.active) continue;
      const box = { x: item.x - 6, y: item.y - 6, width: item.size + 12, height: item.size + 12 };
      if (overlaps(playerBox, box)) {
        item.active = false;
        state.score += PICKUPS[item.kind].points;
        events |= EVENT_PICKUP;
      }
    }

    // Obstacles: a hit costs a life and lets the farmer lunge closer.
    for (const item of obstacles) {
      if (!item.active) continue;
      const box = { x: item.x + 6, y: item.y + 6, width: item.width - 12, height: item.height - 10 };
      if (player.invulnerable <= 0 && overlaps(playerBox, box)) {
        item.active = false;
        state.lives -= 1;
        state.stumble = 0.45;
        state.hitFlash = 0.35;
        player.invulnerable = TURKEY.invulnerable;
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          state.over = true;
          events |= EVENT_OVER;
        }
      } else if (!item.scored && item.x + item.width < player.x) {
        item.scored = true;
        state.score += OBSTACLES[item.kind].points;
        events |= EVENT_DODGE;
      }
    }

    // The finish line: the woods at 1500 m, where the farmer gives up.
    if (!state.escaped && state.distancePx / 40 >= ESCAPE_DISTANCE) {
      state.escaped = true;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  reset();

  return {
    state,
    reset,
    step,
    /** The run's distance in whole metres. */
    get distance() {
      return Math.floor(state.distancePx / 40);
    },
    /** True while the turkey is still running and the farmer has not caught it. */
    get running() {
      return !state.over && !state.escaped;
    },
  };
}
