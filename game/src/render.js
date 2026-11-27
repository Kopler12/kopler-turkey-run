// All drawing: the autumn farm, the turkey, the farmer, the obstacles, the HUD and the
// screens. The renderer only paints the state it is handed; it never changes a rule.
// The canvas is a fixed 1280x720 logical field, stretched by CSS to fill the window.
import { ESCAPE_DISTANCE, FIELD, PALETTE, FONT, TURKEY } from './config.js';
import { KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_FLYING_KNIFE, KIND_GROUND_KNIFE, KIND_HAY, KIND_OVEN, KIND_PIE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER_CAUGHT = 'caught';
export const SCREEN_OVER_ESCAPED = 'escaped';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.bezierCurveTo(0, 8, -2, 2, 3, 0);
  ctx.bezierCurveTo(6, -1, 8, 2, 8, 4);
  ctx.bezierCurveTo(8, 2, 10, -1, 13, 0);
  ctx.bezierCurveTo(18, 2, 16, 8, 8, 14);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5a3c' : 'rgba(255,255,255,0.25)';
  ctx.fill();
  ctx.restore();
}

/** The turkey: a plump body, a fanned tail, a head with wattle, and running legs. */
function drawTurkey(ctx, x, y, width, height, phase, ducking, blink) {
  const bodyY = y + height * 0.62;
  const bodyRx = width * 0.42;
  const bodyRy = height * (ducking ? 0.34 : 0.42);
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  // Tail fan: five feathers behind the body.
  for (let i = 0; i < 5; i += 1) {
    const angle = -Math.PI / 2 + (i - 2) * 0.42;
    const tx = x + width * 0.16 + Math.cos(angle) * 46;
    const ty = bodyY - 6 + Math.sin(angle) * 46;
    ctx.strokeStyle = PALETTE.tail[i];
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + width * 0.2, bodyY - 4);
    ctx.lineTo(tx, ty);
    ctx.stroke();
  }
  // Legs: two striding legs, or tucked when airborne.
  const legSwing = Math.sin(phase) * 12;
  ctx.strokeStyle = PALETTE.leg;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + width * 0.42, bodyY + bodyRy - 4);
  ctx.lineTo(x + width * 0.42 + legSwing, y + height + 4);
  ctx.moveTo(x + width * 0.58, bodyY + bodyRy - 4);
  ctx.lineTo(x + width * 0.58 - legSwing, y + height + 4);
  ctx.stroke();
  // Body and wing.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, x + width * 0.48, bodyY, bodyRx, bodyRy);
  ctx.fillStyle = PALETTE.turkeyWing;
  ctx.beginPath();
  ctx.ellipse(x + width * 0.48, bodyY + 2, bodyRx * 0.62, bodyRy * 0.6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak and wattle at the front.
  const headX = x + width * 0.88;
  const headY = y + height * (ducking ? 0.42 : 0.2);
  ctx.fillStyle = PALETTE.head;
  ellipse(ctx, headX, headY, 13, 12);
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(headX + 8, headY - 2);
  ctx.lineTo(headX + 24, headY + 3);
  ctx.lineTo(headX + 8, headY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ellipse(ctx, headX + 6, headY + 12, 4, 7);
  ctx.fillStyle = PALETTE.eye;
  ellipse(ctx, headX + 4, headY - 4, 2.6, 3.4);
  ctx.restore();
}

/** The farmer: straw hat, red plaid shirt, overalls, and a pitchfork, leaning into the chase. */
function drawFarmer(ctx, x, y, phase) {
  const height = 118;
  const top = y - height;
  const legSwing = Math.sin(phase) * 14;
  ctx.save();
  // Legs.
  ctx.strokeStyle = PALETTE.farmerPants;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 18, top + 78);
  ctx.lineTo(x + 18 + legSwing, y + 2);
  ctx.moveTo(x + 34, top + 78);
  ctx.lineTo(x + 34 - legSwing, y + 2);
  ctx.stroke();
  // Shirt and overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, x, top + 34, 52, 48, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerPants;
  ctx.fillRect(x + 10, top + 62, 32, 22);
  // Arms pumping.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 6, top + 44);
  ctx.lineTo(x - 12, top + 62 + legSwing * 0.5);
  ctx.moveTo(x + 46, top + 44);
  ctx.lineTo(x + 62, top + 58 - legSwing * 0.5);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, x + 26, top + 20, 15, 15);
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(x + 26, top + 10, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 12, top - 6, 28, 14);
  // Angry eyes and moustache.
  ctx.strokeStyle = '#2a1a10';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 16, top + 14);
  ctx.lineTo(x + 24, top + 17);
  ctx.moveTo(x + 36, top + 14);
  ctx.lineTo(x + 28, top + 17);
  ctx.stroke();
  ctx.fillStyle = '#6e4a26';
  ellipse(ctx, x + 26, top + 28, 8, 3);
  ctx.restore();
}

function drawOven(ctx, item) {
  ctx.fillStyle = PALETTE.ovenBody;
  roundRect(ctx, item.x, item.y, item.width, item.height, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.ovenTrim;
  ctx.fillRect(item.x + 8, item.y + 8, item.width - 16, 10);
  // The glowing door: dinner is being prepared in there.
  ctx.fillStyle = PALETTE.ovenDoor;
  roundRect(ctx, item.x + 14, item.y + 30, item.width - 28, 52, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(item.x + 20, item.y + 36, item.width - 40, 8);
  ctx.fillStyle = PALETTE.ovenTrim;
  ctx.fillRect(item.x + item.width / 2 - 16, item.y + 90, 32, 6);
  // Chimney with a wisp of smoke.
  ctx.fillStyle = PALETTE.ovenBody;
  ctx.fillRect(item.x + item.width - 26, item.y - 22, 18, 24);
  ctx.fillStyle = 'rgba(247,217,176,0.7)';
  ellipse(ctx, item.x + item.width - 17, item.y - 30, 7, 5);
  ellipse(ctx, item.x + item.width - 12, item.y - 42, 9, 6);
}

function drawHay(ctx, item) {
  ctx.fillStyle = PALETTE.hay;
  ellipse(ctx, item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2);
  ctx.strokeStyle = PALETTE.hayDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2 - 8, item.height / 2 - 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(item.x + 8, item.y + item.height / 2);
  ctx.lineTo(item.x + item.width - 8, item.y + item.height / 2);
  ctx.stroke();
}

function drawFence(ctx, item) {
  ctx.fillStyle = PALETTE.fence;
  ctx.fillRect(item.x, item.y + 10, 8, item.height - 10);
  ctx.fillRect(item.x + item.width - 8, item.y + 10, 8, item.height - 10);
  ctx.fillRect(item.x, item.y + 16, item.width, 10);
  ctx.fillRect(item.x, item.y + 44, item.width, 10);
}

function drawKnife(ctx, item, flying) {
  ctx.save();
  ctx.translate(item.x + item.width / 2, item.y + item.height / 2);
  ctx.rotate(flying ? Math.sin(item.bob) * 0.12 : -0.5);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-item.width / 2 + 22, -9);
  ctx.lineTo(item.width / 2 - 12, -9);
  ctx.lineTo(item.width / 2, 0);
  ctx.lineTo(item.width / 2 - 12, 9);
  ctx.lineTo(-item.width / 2 + 22, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  roundRect(ctx, -item.width / 2, -8, 26, 16, 5);
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, item) {
  const cx = item.x + item.size / 2;
  const cy = item.y + item.size / 2 + Math.sin(item.bob) * 3;
  if (item.kind === KIND_CORN) {
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 12);
    ctx.lineTo(cx - 4, cy - 14);
    ctx.lineTo(cx + 2, cy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    ellipse(ctx, cx + 3, cy, 9, 13);
    ctx.fillStyle = '#d9a91f';
    ctx.fillRect(cx - 2, cy - 8, 10, 2);
    ctx.fillRect(cx - 2, cy - 1, 10, 2);
    ctx.fillRect(cx - 2, cy + 6, 10, 2);
  } else if (item.kind === KIND_PIE) {
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 10);
    ctx.lineTo(cx + 16, cy + 10);
    ctx.lineTo(cx + 10, cy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.pie;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 10);
    ctx.lineTo(cx + 16, cy + 10);
    ctx.lineTo(cx + 10, cy - 10);
    ctx.lineTo(cx - 10, cy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ellipse(ctx, cx, cy - 2, 5, 3);
  } else if (item.kind === KIND_FEATHER) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.6);
    ctx.fillStyle = PALETTE.feather;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c99a1f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 16);
    ctx.stroke();
    ctx.restore();
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground(state) {
    const offset = state.groundOffset;
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // Low autumn sun.
    ctx.fillStyle = PALETTE.sun;
    ellipse(ctx, 1060, 150, 54, 54);
    ctx.fillStyle = 'rgba(255,217,122,0.25)';
    ellipse(ctx, 1060, 150, 84, 84);
    // Drifting clouds, slower than the ground.
    ctx.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 340 - offset * 0.15) % (FIELD.width + 320) + FIELD.width + 320) % (FIELD.width + 320) - 160;
      const cy = 70 + i * 36;
      ellipse(ctx, cx, cy, 70, 18);
      ellipse(ctx, cx + 40, cy + 8, 52, 14);
    }
    // Far hill, barn and trees.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.quadraticCurveTo(320, 420, 700, 510);
    ctx.quadraticCurveTo(1000, 580, FIELD.width, 500);
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    const barnX = ((980 - offset * 0.3) % (FIELD.width + 400) + FIELD.width + 400) % (FIELD.width + 400) - 200;
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(barnX, 420, 150, 110);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(barnX - 10, 422);
    ctx.lineTo(barnX + 75, 370);
    ctx.lineTo(barnX + 160, 422);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f7d9b0';
    ctx.fillRect(barnX + 60, 470, 30, 60);
    for (let i = 0; i < 4; i += 1) {
      const tx = ((i * 420 + 180 - offset * 0.45) % (FIELD.width + 200) + FIELD.width + 200) % (FIELD.width + 200) - 100;
      ctx.fillStyle = PALETTE.hillNear;
      ctx.fillRect(tx, 480, 10, 50);
      ctx.fillStyle = '#c96a1e';
      ellipse(ctx, tx + 5, 470, 34, 30);
      ellipse(ctx, tx - 18, 486, 22, 18);
      ellipse(ctx, tx + 28, 486, 22, 18);
    }
    // Near hill.
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 580);
    ctx.quadraticCurveTo(400, 520, 900, 570);
    ctx.quadraticCurveTo(1150, 595, FIELD.width, 560);
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Ground.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 8);
    // Grass tufts and pumpkins scrolling with the ground.
    for (let x = -96; x < FIELD.width + 96; x += 96) {
      const gx = x - offset;
      ctx.strokeStyle = PALETTE.grassDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gx + 20, FIELD.groundY + 8);
      ctx.lineTo(gx + 16, FIELD.groundY - 6);
      ctx.moveTo(gx + 28, FIELD.groundY + 8);
      ctx.lineTo(gx + 30, FIELD.groundY - 8);
      ctx.stroke();
    }
    for (let i = 0; i < 3; i += 1) {
      const px = ((i * 520 + 260 - offset) % (FIELD.width + 240) + FIELD.width + 240) % (FIELD.width + 240) - 120;
      ctx.fillStyle = PALETTE.pumpkin;
      ellipse(ctx, px, FIELD.groundY + 76, 26, 18);
      ctx.fillStyle = '#4e9b47';
      ctx.fillRect(px - 3, FIELD.groundY + 52, 6, 8);
    }
    // Falling leaves.
    for (let i = 0; i < 14; i += 1) {
      const lx = (i * 173 + state.elapsed * 26) % (FIELD.width + 40) - 20;
      const ly = (i * 97 + state.elapsed * 46) % 560;
      ctx.fillStyle = i % 3 === 0 ? '#e8a33c' : i % 3 === 1 ? '#c0392b' : '#d2691e';
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(state.elapsed * 1.5 + i);
      ctx.fillRect(-5, -2, 10, 4);
      ctx.restore();
    }
  }

  function drawHud(state, distance, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,12,8,0.55)';
    roundRect(ctx, 16, 14, 1248, 64, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 30px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCORE ' + state.score, 36, 46);
    ctx.textAlign = 'center';
    ctx.fillText('DISTANCE ' + distance + ' m', 640, 46);
    ctx.textAlign = 'right';
    ctx.fillText('BEST ' + best, 1050, 46);
    // Lives as hearts.
    for (let i = 0; i < 3; i += 1) {
      heart(ctx, 1100 + i * 40, 46, 30, i < state.lives);
    }
    // Progress to the woods: a thin bar with a tree at the far end.
    const barX = 36;
    const barY = 88;
    const barWidth = 1208;
    const progress = Math.min(1, distance / ESCAPE_DISTANCE);
    ctx.fillStyle = 'rgba(20,12,8,0.55)';
    roundRect(ctx, barX, barY, barWidth, 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.good;
    roundRect(ctx, barX, barY, Math.max(12, barWidth * progress), 12, 6);
    ctx.fill();
    ctx.font = '700 15px ' + FONT;
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.fillText('THE WOODS', barX, barY + 30);
    ctx.textAlign = 'right';
    ctx.fillText('THE FARMER IS ' + Math.round(state.farmerGap / 4) + ' STEPS BEHIND', barX + barWidth, barY + 30);
    ctx.restore();
  }

  function drawPanel(title, lines, accent) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,12,8,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 290, 130, 700, 440, 20);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = '800 64px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 640, 210);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '400 26px ' + FONT;
    lines.forEach((line, index) => {
      ctx.fillText(line, 640, 290 + index * 42);
    });
    ctx.restore();
  }

  function draw(state, screen, best, distance) {
    ctx.save();
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    if (state.hitFlash > 0) {
      const shake = state.hitFlash * 22;
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }
    drawBackground(state);
    for (const item of state.pickups) {
      if (item.active) drawPickup(ctx, item);
    }
    for (const item of state.obstacles) {
      if (!item.active) continue;
      if (item.kind === KIND_OVEN) drawOven(ctx, item);
      else if (item.kind === KIND_HAY) drawHay(ctx, item);
      else if (item.kind === KIND_FENCE) drawFence(ctx, item);
      else if (item.kind === KIND_GROUND_KNIFE) drawKnife(ctx, item, false);
      else if (item.kind === KIND_FLYING_KNIFE) drawKnife(ctx, item, true);
    }
    // The farmer runs behind the turkey whenever the run is on.
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER_CAUGHT) {
      const farmerX = state.player.x - state.farmerGap;
      drawFarmer(ctx, farmerX, FIELD.groundY, state.player.runPhase);
    }
    const blink = state.player.invulnerable > 0 && Math.floor(state.elapsed * 12) % 2 === 0;
    drawTurkey(ctx, state.player.x, state.player.y, state.player.width, state.player.height, state.player.runPhase, state.player.ducking, blink);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, distance, best);
    if (screen === SCREEN_TITLE) {
      drawPanel('TURKEY RUN', ['Escape Thanksgiving! Outrun the farmer,', 'jump the oven and the knives, duck the', 'flying blades, and reach the woods.', '', 'SPACE / CLICK — jump (twice for a double jump)', 'DOWN — duck under flying knives   •   P — pause'], PALETTE.panelEdge);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '700 26px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(best > 0 ? 'BEST SCORE ' + best + '  •  PRESS SPACE OR CLICK TO RUN' : 'PRESS SPACE OR CLICK TO RUN', 640, 612);
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The farmer waits for no turkey.', '', 'P or CLICK — keep running'], PALETTE.muted);
    } else if (screen === SCREEN_OVER_CAUGHT) {
      drawPanel('CAUGHT!', ['The farmer got you at ' + distance + ' m.', 'Score ' + state.score + '  •  Best ' + Math.max(best, state.score), '', 'Thanksgiving dinner is served…', 'SPACE OR CLICK — run again'], PALETTE.danger);
    } else if (screen === SCREEN_OVER_ESCAPED) {
      drawPanel('ESCAPED!', ['You reached the woods at ' + distance + ' m!', 'Score ' + state.score + '  •  Best ' + Math.max(best, state.score), '', 'The farmer gives up. Happy Thanksgiving,', 'free turkey.', 'SPACE OR CLICK — run again'], PALETTE.good);
    }
    ctx.restore();
  }

  return { draw };
}
