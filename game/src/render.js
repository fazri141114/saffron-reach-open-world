// render.js — painting the Wide Vale: terrain, roads, river, landmarks, people,
// the sail-cart, the minimap, the parchment world map and every HUD panel.

import { WORLD, LANDMARKS, ROADS, RIVER, LAKE, biomeAt } from "./world.js";
import { routePoints, progressLabel } from "./quests.js";

export const VIEW = { w: 1280, h: 720 };

const BIOME_FILL = {
  meadow: "#7fb069", pine: "#4e7d4a", snow: "#e8eef2", dunes: "#e3b959",
  ash: "#8a7a6d", savanna: "#c9a94e", shore: "#d9c08a",
};

function hash2(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawTerrain(ctx, cam, time) {
  // Biome ground: large soft regions first, then a seeded speckle of grass and stone.
  ctx.fillStyle = BIOME_FILL.meadow;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const regions = [
    [900, 480, 1250, 620, BIOME_FILL.snow], [1500, 980, 720, 520, BIOME_FILL.pine],
    [4600, 2250, 1050, 950, BIOME_FILL.dunes], [4550, 750, 950, 720, BIOME_FILL.ash],
    [3900, 2250, 950, 620, BIOME_FILL.savanna], [700, 3050, 1250, 520, BIOME_FILL.shore],
    [1150, 1620, 620, 420, "#8fbf6a"], [2750, 1450, 900, 620, "#86b45e"],
  ];
  for (const [x, y, rx, ry, fill] of regions) ellipse(ctx, x - cam.x, y - cam.y, rx, ry, fill);

  const cell = 90;
  const x0 = Math.floor(cam.x / cell), x1 = Math.floor((cam.x + VIEW.w) / cell);
  const y0 = Math.floor(cam.y / cell), y1 = Math.floor((cam.y + VIEW.h) / cell);
  for (let gy = y0; gy <= y1; gy++) {
    for (let gx = x0; gx <= x1; gx++) {
      const wx = gx * cell + hash2(gx, gy) * cell;
      const wy = gy * cell + hash2(gy, gx * 3) * cell;
      const biome = biomeAt(wx, wy);
      const sx = wx - cam.x, sy = wy - cam.y;
      if (biome === "dunes") {
        ctx.strokeStyle = "rgba(180,130,50,.45)"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(sx, sy, 34, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
      } else if (biome === "snow") {
        ellipse(ctx, sx, sy, 30, 9, "rgba(255,255,255,.55)");
      } else if (biome === "ash") {
        ellipse(ctx, sx, sy, 22, 7, "rgba(70,58,50,.35)");
      } else {
        ctx.strokeStyle = biome === "pine" ? "rgba(30,70,35,.5)" : "rgba(52,105,45,.45)";
        ctx.lineWidth = 2;
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath();
          ctx.moveTo(sx + b * 6, sy);
          ctx.quadraticCurveTo(sx + b * 8, sy - 12, sx + b * 11 + Math.sin(time * 2 + gx) * 2, sy - 19);
          ctx.stroke();
        }
      }
    }
  }
  drawSeaAndLake(ctx, cam, time);
  drawRoadsAndRiver(ctx, cam);
}

function drawSeaAndLake(ctx, cam, time) {
  // The western sea and Mirror Lake, with slow moving glints.
  const sea = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sea.addColorStop(0, "#3d8fa8"); sea.addColorStop(1, "#256d8c");
  ctx.fillStyle = sea;
  ctx.beginPath();
  ctx.moveTo(-cam.x - 400, 2050 - cam.y);
  ctx.bezierCurveTo(180 - cam.x, 2450 - cam.y, 320 - cam.x, 2850 - cam.y, 620 - cam.x, 3120 - cam.y);
  ctx.lineTo(1500 - cam.x, WORLD.height - cam.y + 200);
  ctx.lineTo(-cam.x - 400, WORLD.height - cam.y + 200);
  ctx.closePath(); ctx.fill();

  ellipse(ctx, LAKE.x - cam.x, LAKE.y - cam.y, LAKE.rx + 26, LAKE.ry + 20, "#cbb37e");
  const lakeGrad = ctx.createRadialGradient(LAKE.x - cam.x, LAKE.y - cam.y, 40, LAKE.x - cam.x, LAKE.y - cam.y, LAKE.rx);
  lakeGrad.addColorStop(0, "#7fc4c9"); lakeGrad.addColorStop(1, "#3d8fa8");
  ellipse(ctx, LAKE.x - cam.x, LAKE.y - cam.y, LAKE.rx, LAKE.ry, lakeGrad);

  ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const gx = hash2(i, 7) * WORLD.width, gy = 2150 + hash2(7, i) * 1150;
    const sx = gx - cam.x + Math.sin(time * 1.4 + i) * 8, sy = gy - cam.y;
    if (sx < -60 || sx > VIEW.w + 60 || sy < -30 || sy > VIEW.h + 30) continue;
    ctx.beginPath(); ctx.arc(sx, sy, 16, Math.PI * 1.15, Math.PI * 1.7); ctx.stroke();
  }
  // A little jetty and two boats at Lantern Harbor.
  drawBoat(ctx, 470 - cam.x, 2820 - cam.y, "#b4552d", time);
  drawBoat(ctx, 640 - cam.x, 2960 - cam.y, "#3f6d8e", time + 2);
}

function drawBoat(ctx, x, y, color, time) {
  const bob = Math.sin(time * 1.6 + x) * 3;
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(Math.sin(time + x) * 0.03);
  ctx.fillStyle = "rgba(20,40,50,.25)"; ctx.beginPath(); ctx.ellipse(4, 16, 58, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7a4a2b";
  ctx.beginPath(); ctx.moveTo(-58, 0); ctx.quadraticCurveTo(0, 30, 58, 0); ctx.lineTo(42, -12); ctx.lineTo(-42, -12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#5c3a20"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -86); ctx.stroke();
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath(); ctx.moveTo(3, -84); ctx.lineTo(3, -16); ctx.lineTo(42, -16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(-3, -78); ctx.lineTo(-3, -18); ctx.lineTo(-34, -18); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function strokePath(ctx, points, cam, width, style, dash = null) {
  ctx.beginPath();
  points.forEach(([x, y], i) => {
    const sx = x - cam.x, sy = y - cam.y;
    if (i === 0) ctx.moveTo(sx, sy);
    else {
      const [px, py] = points[i - 1];
      ctx.quadraticCurveTo(px - cam.x, py - cam.y, (px + x) / 2 - cam.x, (py + y) / 2 - cam.y);
    }
  });
  ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.setLineDash(dash || []);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawRoadsAndRiver(ctx, cam) {
  strokePath(ctx, RIVER, cam, 64, "#4a9db8");
  strokePath(ctx, RIVER, cam, 44, "#62b3c9");
  strokePath(ctx, RIVER, cam, 12, "rgba(255,255,255,.35)");
  for (const road of ROADS) {
    strokePath(ctx, road, cam, 40, "rgba(146,110,64,.55)");
    strokePath(ctx, road, cam, 30, "#d9bd8a");
    strokePath(ctx, road, cam, 4, "rgba(255,244,214,.65)", [2, 26]);
  }
}

export function drawScatterItem(ctx, item, cam, time) {
  const x = item.x - cam.x, y = item.y - cam.y, s = item.s;
  if (x < -90 || x > VIEW.w + 90 || y < -120 || y > VIEW.h + 60) return;
  const sway = Math.sin(time * 1.7 + item.phase) * 2;
  ctx.fillStyle = "rgba(30,50,30,.22)";
  ctx.beginPath(); ctx.ellipse(x + 8 * s, y + 4, 24 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  if (item.kind === "tree" || item.kind === "acacia") {
    ctx.fillStyle = "#6b4527"; ctx.fillRect(x - 4 * s, y - 34 * s, 8 * s, 36 * s);
    const greens = item.kind === "acacia" ? ["#8aa84b", "#a3bd5a", "#77963f"] : ["#3e7d3a", "#55a04a", "#6db35c"];
    ellipse(ctx, x + sway, y - 58 * s, 34 * s, 27 * s, greens[0]);
    ellipse(ctx, x - 20 * s + sway, y - 44 * s, 24 * s, 19 * s, greens[1]);
    ellipse(ctx, x + 21 * s + sway, y - 46 * s, 25 * s, 20 * s, greens[2]);
    if (item.hue > 0.72) { ctx.fillStyle = "#e86a5e"; for (let i = 0; i < 5; i++) ellipse(ctx, x + (hash2(i, item.x) - .5) * 52 * s, y - (40 + hash2(item.y, i) * 34) * s, 4, 4, "#e86a5e"); }
  } else if (item.kind === "pine" || item.kind === "snowpine" || item.kind === "deadpine") {
    ctx.fillStyle = "#5c3a20"; ctx.fillRect(x - 4 * s, y - 26 * s, 8 * s, 28 * s);
    const dark = item.kind === "deadpine" ? "#6d5a4a" : "#24513a";
    const mid = item.kind === "deadpine" ? "#85705c" : "#2f6b4a";
    for (let i = 0; i < 3; i++) {
      const w = (40 - i * 10) * s, top = y - (52 + i * 30) * s;
      ctx.fillStyle = i % 2 ? mid : dark;
      ctx.beginPath(); ctx.moveTo(x + sway * (i + 1) * .5, top); ctx.lineTo(x - w, top + 44 * s); ctx.lineTo(x + w, top + 44 * s); ctx.closePath(); ctx.fill();
      if (item.kind === "snowpine") ellipse(ctx, x + sway * .5, top + 12 * s, w * .45, 6 * s, "rgba(255,255,255,.85)");
    }
  } else if (item.kind === "palm") {
    ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 7 * s;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 12 * s, y - 42 * s, x + 24 * s, y - 74 * s); ctx.stroke();
    ctx.strokeStyle = "#3e8d4f"; ctx.lineWidth = 5 * s;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + sway * 0.02;
      ctx.beginPath(); ctx.moveTo(x + 24 * s, y - 74 * s);
      ctx.quadraticCurveTo(x + 24 * s + Math.cos(a) * 34 * s, y - 74 * s + Math.sin(a) * 18 * s - 14 * s,
        x + 24 * s + Math.cos(a) * 52 * s, y - 74 * s + Math.sin(a) * 30 * s + 8 * s); ctx.stroke();
    }
  } else if (item.kind === "cactus") {
    ctx.fillStyle = "#3e8d5a";
    ctx.beginPath(); ctx.roundRect(x - 8 * s, y - 58 * s, 16 * s, 60 * s, 8 * s); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x - 26 * s, y - 42 * s, 12 * s, 26 * s, 6 * s); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x + 14 * s, y - 50 * s, 12 * s, 30 * s, 6 * s); ctx.fill();
    ellipse(ctx, x, y - 62 * s, 6 * s, 5 * s, "#e86a9e");
  } else if (item.kind === "rock" || item.kind === "emberrock") {
    ctx.fillStyle = item.kind === "emberrock" ? "#5d4c42" : "#8d9291";
    ctx.beginPath();
    ctx.moveTo(x - 24 * s, y); ctx.lineTo(x - 12 * s, y - 24 * s); ctx.lineTo(x + 8 * s, y - 32 * s);
    ctx.lineTo(x + 25 * s, y - 10 * s); ctx.lineTo(x + 20 * s, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = item.kind === "emberrock" ? "#ff8a3d" : "rgba(255,255,255,.35)";
    ellipse(ctx, x + 2 * s, y - 18 * s, 7 * s, 4 * s, ctx.fillStyle);
  } else if (item.kind === "flower") {
    const colors = ["#f2d16b", "#e86a9e", "#ffffff", "#b48ce8", "#f28c5e"];
    for (let i = 0; i < 6; i++) {
      const fx = x + (hash2(i, item.x) - .5) * 44 * s, fy = y + (hash2(item.y, i) - .5) * 18 * s;
      ctx.strokeStyle = "rgba(52,105,45,.7)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + sway * .4, fy - 10 * s); ctx.stroke();
      ellipse(ctx, fx + sway * .4, fy - 12 * s, 4.5, 4.5, colors[Math.floor(hash2(i * 3, item.y) * colors.length)]);
    }
  } else if (item.kind === "shrub") {
    ellipse(ctx, x, y - 12 * s, 24 * s, 16 * s, "#4a7d43");
    ellipse(ctx, x - 14 * s, y - 8 * s, 16 * s, 11 * s, "#5d9452");
    ellipse(ctx, x + 15 * s, y - 9 * s, 17 * s, 12 * s, "#6da75e");
  } else { // grass tuft
    ctx.strokeStyle = "rgba(70,130,55,.8)"; ctx.lineWidth = 2.4;
    for (let b = -2; b <= 2; b++) {
      ctx.beginPath(); ctx.moveTo(x + b * 5 * s, y);
      ctx.quadraticCurveTo(x + b * 7 * s, y - 14 * s, x + b * 10 * s + sway, y - 22 * s); ctx.stroke();
    }
  }
}

export function drawHouse(ctx, house, cam, time) {
  const x = house.x - cam.x, y = house.y - cam.y;
  if (x < -160 || x > VIEW.w + 160 || y < -160 || y > VIEW.h + 80) return;
  const w = house.w, h = house.h;
  ctx.fillStyle = "rgba(30,50,30,.25)";
  ctx.beginPath(); ctx.ellipse(x + 8, y + 6, w * .62, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f3e3c2"; ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = "#e2c99a"; ctx.fillRect(x - w / 2, y - 8, w, 8);
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 12, y - h); ctx.lineTo(x, y - h - 42); ctx.lineTo(x + w / 2 + 12, y - h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.22)";
  ctx.beginPath(); ctx.moveTo(x, y - h - 42); ctx.lineTo(x + w / 2 + 12, y - h); ctx.lineTo(x, y - h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#6b4527"; ctx.fillRect(x - 11, y - 34, 22, 34);
  const glow = 0.75 + Math.sin(time * 3 + house.x) * 0.25;
  ctx.fillStyle = `rgba(255,205,105,${glow})`;
  ctx.fillRect(x - w / 2 + 12, y - h + 16, 16, 16);
  ctx.fillRect(x + w / 2 - 28, y - h + 16, 16, 16);
  ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 2;
  ctx.strokeRect(x - w / 2 + 12, y - h + 16, 16, 16);
  ctx.strokeRect(x + w / 2 - 28, y - h + 16, 16, 16);
  // chimney smoke
  ctx.fillStyle = "rgba(255,255,255,.55)";
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.35 + i / 3 + hash2(house.x, i)) % 1;
    ellipse(ctx, x + w * .28 + t * 22, y - h - 34 - t * 44, 6 + t * 11, 5 + t * 8, `rgba(255,255,255,${0.5 - t * 0.4})`);
  }
}

function beaconFlame(ctx, x, y, lit, time, scale = 1) {
  if (!lit) {
    ctx.fillStyle = "#5d5648";
    ctx.beginPath(); ctx.moveTo(x - 13 * scale, y); ctx.lineTo(x, y - 30 * scale); ctx.lineTo(x + 13 * scale, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8d8574"; ellipse(ctx, x, y - 34 * scale, 8 * scale, 8 * scale, "#8d8574");
    return;
  }
  const flick = 1 + Math.sin(time * 9 + x) * 0.12;
  const glow = ctx.createRadialGradient(x, y - 34 * scale, 4, x, y - 34 * scale, 120 * scale);
  glow.addColorStop(0, "rgba(255,220,130,.85)"); glow.addColorStop(1, "rgba(255,180,60,0)");
  ellipse(ctx, x, y - 34 * scale, 120 * scale, 120 * scale, glow);
  ctx.fillStyle = "#ff9d2e";
  ctx.beginPath();
  ctx.moveTo(x - 14 * scale, y);
  ctx.quadraticCurveTo(x - 16 * scale, y - 34 * scale * flick, x, y - 62 * scale * flick);
  ctx.quadraticCurveTo(x + 16 * scale, y - 34 * scale, x + 14 * scale, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath();
  ctx.moveTo(x - 7 * scale, y);
  ctx.quadraticCurveTo(x - 7 * scale, y - 24 * scale, x, y - 42 * scale * flick);
  ctx.quadraticCurveTo(x + 7 * scale, y - 24 * scale, x + 7 * scale, y);
  ctx.closePath(); ctx.fill();
}

export function drawLandmark(ctx, lm, cam, time, lit) {
  const x = lm.x - cam.x, y = lm.y - cam.y;
  if (x < -420 || x > VIEW.w + 420 || y < -460 || y > VIEW.h + 220) return;
  ctx.fillStyle = "rgba(30,50,30,.22)";
  ctx.beginPath(); ctx.ellipse(x + 12, y + 10, 95, 20, 0, 0, Math.PI * 2); ctx.fill();

  if (lm.id === "lighthouse") {
    ctx.fillStyle = "#8d9291";
    ctx.beginPath(); ctx.moveTo(x - 90, y + 26); ctx.lineTo(x - 40, y - 26); ctx.lineTo(x + 55, y - 18); ctx.lineTo(x + 95, y + 26); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#c94f3d" : "#fff3cf";
      const wBottom = 52 - i * 5, wTop = 52 - (i + 1) * 5, yy = y - i * 42;
      ctx.beginPath(); ctx.moveTo(x - wBottom, yy); ctx.lineTo(x - wTop, yy - 42); ctx.lineTo(x + wTop, yy - 42); ctx.lineTo(x + wBottom, yy); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#3d4a55"; ctx.fillRect(x - 34, y - 242, 68, 34);
    ctx.fillStyle = lit ? "#ffd98a" : "#9fb4bd"; ctx.fillRect(x - 24, y - 236, 48, 22);
    ctx.fillStyle = "#c94f3d";
    ctx.beginPath(); ctx.moveTo(x - 42, y - 242); ctx.lineTo(x, y - 286); ctx.lineTo(x + 42, y - 242); ctx.closePath(); ctx.fill();
    if (lit) {
      const a = time * 0.55;
      ctx.save(); ctx.globalAlpha = 0.20; ctx.fillStyle = "#ffe9a8";
      for (const dir of [a, a + Math.PI]) {
        ctx.beginPath(); ctx.moveTo(x, y - 225);
        ctx.lineTo(x + Math.cos(dir) * 520, y - 225 + Math.sin(dir) * 150 - 55);
        ctx.lineTo(x + Math.cos(dir) * 520, y - 225 + Math.sin(dir) * 150 + 55);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    beaconFlame(ctx, x + 78, y + 8, lit, time, 0.9);
  } else if (lm.id === "windmill") {
    ellipse(ctx, x, y + 8, 190, 52, "#a8c86a");
    ctx.fillStyle = "#f3e3c2";
    ctx.beginPath(); ctx.moveTo(x - 52, y); ctx.lineTo(x - 34, y - 210); ctx.lineTo(x + 34, y - 210); ctx.lineTo(x + 52, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#b4552d";
    ctx.beginPath(); ctx.moveTo(x - 46, y - 210); ctx.lineTo(x, y - 272); ctx.lineTo(x + 46, y - 210); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#6b4527"; ctx.fillRect(x - 15, y - 52, 30, 52);
    ctx.fillStyle = "#ffd98a"; ctx.fillRect(x - 12, y - 150, 24, 26);
    ctx.save(); ctx.translate(x, y - 232); ctx.rotate(time * 0.45);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.strokeStyle = "#7a4a2b"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -128); ctx.stroke();
      ctx.fillStyle = "rgba(255,243,207,.94)";
      ctx.fillRect(4, -126, 38, 92);
      ctx.strokeStyle = "rgba(122,74,43,.5)"; ctx.lineWidth = 2; ctx.strokeRect(4, -126, 38, 92);
    }
    ctx.restore();
    ellipse(ctx, x, y - 232, 13, 13, "#7a4a2b");
    beaconFlame(ctx, x + 92, y + 4, lit, time, 1);
  } else if (lm.id === "castle") {
    ellipse(ctx, x, y + 16, 260, 64, "#9db877");
    ctx.fillStyle = "#a9b2b8"; ctx.fillRect(x - 150, y - 150, 300, 150);
    ctx.fillStyle = "#8d979e"; ctx.fillRect(x - 150, y - 34, 300, 34);
    for (const tx of [-150, -52, 52, 118]) {
      ctx.fillStyle = "#b7bfc4"; ctx.fillRect(x + tx, y - 238, 64, 238);
      ctx.fillStyle = "#3f6d8e";
      ctx.beginPath(); ctx.moveTo(x + tx - 10, y - 238); ctx.lineTo(x + tx + 32, y - 312); ctx.lineTo(x + tx + 74, y - 238); ctx.closePath(); ctx.fill();
      const wave = Math.sin(time * 5 + tx) * 5;
      ctx.fillStyle = "#c94f3d";
      ctx.beginPath(); ctx.moveTo(x + tx + 32, y - 312); ctx.lineTo(x + tx + 78, y - 300 + wave); ctx.lineTo(x + tx + 32, y - 288); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd98a"; ctx.fillRect(x + tx + 22, y - 200, 20, 30);
    }
    ctx.fillStyle = "#5c4a35";
    ctx.beginPath(); ctx.moveTo(x - 38, y); ctx.lineTo(x - 38, y - 74); ctx.quadraticCurveTo(x, y - 108, x + 38, y - 74); ctx.lineTo(x + 38, y); ctx.closePath(); ctx.fill();
    beaconFlame(ctx, x, y - 168, lit, time, 1.25);
  } else if (lm.id === "observatory") {
    ellipse(ctx, x, y + 12, 240, 66, "#7d9a68");
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const sx = x + Math.cos(a) * 185, sy = y + Math.sin(a) * 58;
      ctx.fillStyle = "#8d9291"; ctx.fillRect(sx - 15, sy - 74 - hash2(i, 4) * 26, 30, 78);
      ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.fillRect(sx - 15, sy - 74 - hash2(i, 4) * 26, 9, 78);
    }
    ctx.fillStyle = "#d9c9a8"; ctx.fillRect(x - 92, y - 104, 184, 104);
    const dome = ctx.createLinearGradient(x, y - 230, x, y - 100);
    dome.addColorStop(0, "#e8c877"); dome.addColorStop(1, "#a87f35");
    ctx.fillStyle = dome;
    ctx.beginPath(); ctx.arc(x, y - 104, 98, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#4a3a20"; ctx.fillRect(x + 18, y - 212, 30, 112);
    ctx.save(); ctx.translate(x + 52, y - 168); ctx.rotate(-0.6);
    ctx.fillStyle = "#7a5a28"; ctx.fillRect(0, -11, 128, 22);
    ctx.fillStyle = "#c9a94e"; ctx.fillRect(112, -15, 24, 30);
    ctx.restore();
    ctx.fillStyle = "#6b4527"; ctx.fillRect(x - 17, y - 56, 34, 56);
    beaconFlame(ctx, x - 128, y + 6, lit, time, 1);
  } else if (lm.id === "emberfall") {
    ctx.fillStyle = "#6d5a4f";
    ctx.beginPath(); ctx.moveTo(x - 330, y + 30); ctx.lineTo(x - 80, y - 330); ctx.lineTo(x + 80, y - 330); ctx.lineTo(x + 330, y + 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#85705c";
    ctx.beginPath(); ctx.moveTo(x, y - 330); ctx.lineTo(x + 80, y - 330); ctx.lineTo(x + 330, y + 30); ctx.lineTo(x + 60, y + 30); ctx.closePath(); ctx.fill();
    ellipse(ctx, x, y - 332, 84, 24, "#4a3a32");
    ellipse(ctx, x, y - 334, 58, 15, "#ff7a2e");
    ellipse(ctx, x, y - 336, 32, 8, "#ffd23d");
    ctx.strokeStyle = "#ff8a3d"; ctx.lineWidth = 9; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - 24, y - 322); ctx.quadraticCurveTo(x - 70, y - 190, x - 48, y - 60); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 36, y - 320); ctx.quadraticCurveTo(x + 96, y - 200, x + 78, y - 44); ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const t = (time * 0.16 + hash2(i, 9)) % 1;
      const sx = x + (hash2(i, 3) - .5) * 110 + t * 90, sy = y - 345 - t * 190;
      ellipse(ctx, sx, sy, 12 + t * 34, 9 + t * 22, `rgba(240,238,232,${0.55 - t * 0.45})`);
      if (i % 3 === 0) ellipse(ctx, x + (hash2(i, 5) - .5) * 180, y - 330 - t * 120, 3.5, 3.5, "#ffb03d");
    }
  } else if (lm.id === "frostspire") {
    ctx.fillStyle = "#b9c9d4";
    ctx.beginPath(); ctx.moveTo(x - 330, y + 34); ctx.lineTo(x, y - 390); ctx.lineTo(x + 330, y + 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#d7e5ec";
    ctx.beginPath(); ctx.moveTo(x, y - 390); ctx.lineTo(x + 330, y + 34); ctx.lineTo(x + 70, y + 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(x - 92, y - 278); ctx.lineTo(x, y - 390); ctx.lineTo(x + 92, y - 278);
    ctx.lineTo(x + 42, y - 246); ctx.lineTo(x, y - 282); ctx.lineTo(x - 44, y - 244); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c94f3d"; ctx.fillRect(x - 2, y - 438, 4, 50);
    ctx.beginPath(); ctx.moveTo(x + 2, y - 438); ctx.lineTo(x + 46, y - 428 + Math.sin(time * 6) * 4); ctx.lineTo(x + 2, y - 416); ctx.closePath(); ctx.fill();
  } else if (lm.id === "oasis") {
    ellipse(ctx, x, y + 10, 230, 72, "#d9a94e");
    ellipse(ctx, x - 40, y + 16, 128, 40, "#4a9db8");
    ellipse(ctx, x - 40, y + 12, 104, 30, "#62b3c9");
    for (const [px, py, ps] of [[-170, -10, 1.1], [120, -34, 1.25], [185, 22, 0.95], [-215, 34, 0.9]]) {
      drawScatterItem(ctx, { kind: "palm", x: lm.x + px, y: lm.y + py, s: ps, hue: 0, phase: px }, cam, time);
    }
    for (const [tx, ty, tc] of [[70, 44, "#a03d5c"], [150, 66, "#3f6d8e"], [-150, 70, "#c98a2d"]]) {
      ctx.fillStyle = tc;
      ctx.beginPath(); ctx.moveTo(x + tx - 52, y + ty); ctx.lineTo(x + tx, y + ty - 62); ctx.lineTo(x + tx + 52, y + ty); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.28)";
      ctx.beginPath(); ctx.moveTo(x + tx - 14, y + ty); ctx.lineTo(x + tx, y + ty - 34); ctx.lineTo(x + tx + 14, y + ty); ctx.closePath(); ctx.fill();
    }
    beaconFlame(ctx, x + 96, y - 6, lit, time, 1.1);
  } else if (lm.id === "bridge") {
    ctx.fillStyle = "#9aa0a2"; ctx.fillRect(x - 190, y - 26, 380, 34);
    ctx.fillStyle = "#7d8588";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(x - 144 + i * 72, y + 26, 30, Math.PI, 0); ctx.lineTo(x - 114 + i * 72, y + 44); ctx.lineTo(x - 174 + i * 72, y + 44); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#b7bfc4"; ctx.fillRect(x - 196, y - 44, 392, 12);
    for (let i = 0; i <= 10; i++) ctx.fillRect(x - 190 + i * 38, y - 44, 7, 20);
    for (const lx of [-160, 0, 160]) {
      ctx.strokeStyle = "#5c4a35"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x + lx, y - 44); ctx.lineTo(x + lx, y - 96); ctx.stroke();
      beaconFlame(ctx, x + lx, y - 92, true, time + lx, 0.55);
    }
  } else if (lm.kind === "village") {
    ellipse(ctx, x, y + 14, 230, 70, "rgba(217,189,138,.8)");
    ellipse(ctx, x, y + 10, 92, 34, "#cbb37e");
    ctx.fillStyle = "#8d9291"; ctx.fillRect(x - 34, y - 34, 68, 38);
    ctx.fillStyle = "#b4552d";
    ctx.beginPath(); ctx.moveTo(x - 46, y - 34); ctx.lineTo(x, y - 74); ctx.lineTo(x + 46, y - 34); ctx.closePath(); ctx.fill();
    beaconFlame(ctx, x, y - 70, true, time, 0.6);
  } else if (lm.id === "dunes") {
    ctx.strokeStyle = "rgba(180,130,50,.65)"; ctx.lineWidth = 7; ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(x - 160 + i * 105, y + 40 - i * 22, 120, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
    }
  } else if (lm.id === "meadow") {
    for (let i = 0; i < 22; i++) {
      const fx = x + (hash2(i, 2) - .5) * 460, fy = y + (hash2(2, i) - .5) * 190;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.2 + i * 1.7));
      ellipse(ctx, fx, fy - 14 - Math.sin(time + i) * 6, 4, 4, `rgba(255,240,150,${glow})`);
    }
  }
}

export function drawPerson(ctx, x, y, opts) {
  const { cloak = "#c94f3d", skin = "#f0c297", hat = "#3f6d8e", walk = 0, facing = 1, lantern = false, time = 0 } = opts;
  ctx.fillStyle = "rgba(30,50,30,.3)";
  ctx.beginPath(); ctx.ellipse(x + 4, y + 3, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
  const bob = Math.abs(Math.sin(walk)) * 4;
  const legSwing = Math.sin(walk) * 11;
  ctx.strokeStyle = "#4a3a2b"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - 5, y - 26 - bob); ctx.lineTo(x - 5 + legSwing, y - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6, y - 26 - bob); ctx.lineTo(x + 6 - legSwing, y - 2); ctx.stroke();
  // cloak with a wind-blown hem
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 28 - bob);
  ctx.quadraticCurveTo(x - 20 - facing * 7, y - 58 - bob, x - 9, y - 74 - bob);
  ctx.lineTo(x + 11, y - 74 - bob);
  ctx.quadraticCurveTo(x + 19, y - 54 - bob, x + 16 - facing * 4, y - 28 - bob);
  ctx.quadraticCurveTo(x, y - 20 - bob, x - 16, y - 28 - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.20)";
  ctx.beginPath(); ctx.moveTo(x + 2, y - 74 - bob); ctx.lineTo(x + 11, y - 74 - bob); ctx.lineTo(x + 15, y - 30 - bob); ctx.lineTo(x + 4, y - 30 - bob); ctx.closePath(); ctx.fill();
  // satchel and belt
  ctx.fillStyle = "#8a6238"; ctx.fillRect(x - 15, y - 48 - bob, 30, 7);
  ctx.fillStyle = "#a8743c"; ctx.fillRect(x - facing * 17 - 7, y - 44 - bob, 15, 18);
  // head, hood and scarf
  ellipse(ctx, x + facing * 2, y - 86 - bob, 13, 14, skin);
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.arc(x + facing * 1, y - 90 - bob, 15, Math.PI * 0.95, Math.PI * 2.05); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 16, y - 92 - bob); ctx.quadraticCurveTo(x + facing * 4, y - 112 - bob, x + 17, y - 92 - bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd98a"; ctx.fillRect(x - 12, y - 76 - bob, 25, 7);
  const scarfWave = Math.sin(time * 6 + x * 0.01) * 5;
  ctx.fillStyle = "#f2a541";
  ctx.beginPath();
  ctx.moveTo(x - facing * 10, y - 72 - bob);
  ctx.quadraticCurveTo(x - facing * 34, y - 66 - bob + scarfWave, x - facing * 40, y - 50 - bob + scarfWave);
  ctx.lineTo(x - facing * 22, y - 54 - bob);
  ctx.closePath(); ctx.fill();
  // arm and lantern
  const handX = x + facing * 22, handY = y - 46 - bob + Math.sin(walk) * 3;
  ctx.strokeStyle = cloak; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x + facing * 10, y - 66 - bob); ctx.lineTo(handX, handY); ctx.stroke();
  if (lantern) {
    const sway = Math.sin(time * 3.2) * 3;
    const glow = ctx.createRadialGradient(handX + sway, handY + 16, 3, handX + sway, handY + 16, 74);
    glow.addColorStop(0, "rgba(255,225,150,.75)"); glow.addColorStop(1, "rgba(255,190,80,0)");
    ellipse(ctx, handX + sway, handY + 16, 74, 74, glow);
    ctx.strokeStyle = "#5c4a35"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(handX + sway, handY + 8); ctx.stroke();
    ctx.fillStyle = "#5c4a35"; ctx.fillRect(handX + sway - 9, handY + 8, 18, 22);
    ctx.fillStyle = "#ffe9a8"; ctx.fillRect(handX + sway - 6, handY + 12, 12, 14);
  }
}

export function drawSailCart(ctx, cart, cam, time, rider) {
  const x = cart.x - cam.x, y = cart.y - cam.y;
  const dir = cart.facing >= 0 ? 1 : -1;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  ctx.fillStyle = "rgba(30,50,30,.3)";
  ctx.beginPath(); ctx.ellipse(4, 8, 86, 16, 0, 0, Math.PI * 2); ctx.fill();
  // wheels with spokes
  for (const wx of [-48, 48]) {
    ctx.fillStyle = "#5c3a20";
    ctx.beginPath(); ctx.arc(wx, -8, 25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#8a6238";
    ctx.beginPath(); ctx.arc(wx, -8, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#5c3a20"; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = cart.wheel + (i * Math.PI) / 4;
      ctx.beginPath(); ctx.moveTo(wx - Math.cos(a) * 17, -8 - Math.sin(a) * 17);
      ctx.lineTo(wx + Math.cos(a) * 17, -8 + Math.sin(a) * 17); ctx.stroke();
    }
    ellipse(ctx, wx, -8, 6, 6, "#c9a94e");
  }
  // hull and bench
  ctx.fillStyle = "#a0522d";
  ctx.beginPath();
  ctx.moveTo(-78, -34); ctx.quadraticCurveTo(0, -14, 84, -40); ctx.lineTo(66, -58); ctx.lineTo(-58, -58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c97a45"; ctx.fillRect(-62, -66, 132, 12);
  ctx.fillStyle = "#7a4a2b"; ctx.fillRect(-46, -84, 58, 20);
  // crates, map roll and a spare lantern
  ctx.fillStyle = "#b98a52"; ctx.fillRect(28, -86, 34, 30);
  ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 3; ctx.strokeRect(28, -86, 34, 30);
  ctx.beginPath(); ctx.moveTo(28, -86); ctx.lineTo(62, -56); ctx.moveTo(62, -86); ctx.lineTo(28, -56); ctx.stroke();
  ctx.fillStyle = "#f3e3c2";
  ctx.save(); ctx.translate(-56, -72); ctx.rotate(0.5); ctx.fillRect(-5, -30, 10, 44); ctx.restore();
  // mast and the great saffron sail
  ctx.strokeStyle = "#5c3a20"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(6, -58); ctx.lineTo(6, -218); ctx.stroke();
  const billow = 16 + Math.sin(time * 2.6) * 7 + Math.min(26, Math.abs(cart.speed) * 0.05);
  const sail = ctx.createLinearGradient(6, -218, 130, -70);
  sail.addColorStop(0, "#ffd98a"); sail.addColorStop(0.55, "#f2a541"); sail.addColorStop(1, "#e07b2e");
  ctx.fillStyle = sail;
  ctx.beginPath();
  ctx.moveTo(10, -214);
  ctx.quadraticCurveTo(96 + billow, -168, 118 + billow * 0.5, -76);
  ctx.quadraticCurveTo(58, -96, 10, -70);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(150,80,25,.55)"; ctx.lineWidth = 3;
  for (const t of [0.3, 0.55, 0.8]) {
    ctx.beginPath(); ctx.moveTo(10, -214 + t * 144);
    ctx.quadraticCurveTo(70 + billow * t, -190 + t * 110, 112 - t * 8, -84 + t * 6); ctx.stroke();
  }
  // sun emblem on the sail
  ellipse(ctx, 58 + billow * 0.4, -146, 21, 21, "#fff3cf");
  ellipse(ctx, 58 + billow * 0.4, -146, 13, 13, "#c94f3d");
  // pennant
  const wave = Math.sin(time * 7) * 5;
  ctx.fillStyle = "#3f6d8e";
  ctx.beginPath(); ctx.moveTo(6, -218); ctx.lineTo(52, -208 + wave); ctx.lineTo(6, -196); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (rider) {
    drawPerson(ctx, x - dir * 18, y - 52, {
      cloak: "#c94f3d", hat: "#3f6d8e", walk: 0, facing: dir, lantern: true, time,
    });
  }
}

export function drawShard(ctx, x, y, time, taken) {
  if (taken) return;
  const bob = Math.sin(time * 2.6 + x * 0.01) * 7;
  const glow = ctx.createRadialGradient(x, y - 34 + bob, 2, x, y - 34 + bob, 52);
  glow.addColorStop(0, "rgba(190,230,255,.85)"); glow.addColorStop(1, "rgba(120,190,255,0)");
  ellipse(ctx, x, y - 34 + bob, 52, 52, glow);
  ctx.save(); ctx.translate(x, y - 34 + bob); ctx.rotate(time * 1.4 + x);
  ctx.fillStyle = "#bfe8ff";
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 8 : 22, a = (i / 8) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ellipse(ctx, x, y + 4, 18, 5, "rgba(30,60,80,.25)");
}

export function drawAnimal(ctx, animal, cam, time) {
  const x = animal.x - cam.x, y = animal.y - cam.y;
  if (x < -80 || x > VIEW.w + 80 || y < -80 || y > VIEW.h + 60) return;
  const dir = animal.facing >= 0 ? 1 : -1;
  const step = Math.sin(time * 7 + animal.phase) * (animal.moving ? 6 : 0);
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  ctx.fillStyle = "rgba(30,50,30,.25)";
  ctx.beginPath(); ctx.ellipse(2, 4, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  const body = animal.kind === "fox" ? "#d97742" : animal.kind === "sheep" ? "#f3ead8" : "#a8743c";
  ctx.strokeStyle = "#5c4a35"; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (const [lx, ph] of [[-16, 0], [16, 1], [-8, 1], [22, 0]]) {
    ctx.beginPath(); ctx.moveTo(lx, -18); ctx.lineTo(lx + (ph ? step : -step), 0); ctx.stroke();
  }
  ellipse(ctx, 0, -30, 34, 20, body);
  if (animal.kind === "sheep") {
    for (let i = 0; i < 7; i++) ellipse(ctx, -24 + i * 8, -42 + (i % 2) * 8, 13, 11, "#fff8ea");
    ellipse(ctx, 38, -36, 11, 9, "#5c4a35");
  } else if (animal.kind === "fox") {
    ellipse(ctx, 36, -40, 14, 11, body);
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(28, -50); ctx.lineTo(34, -66); ctx.lineTo(40, -50); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-32, -34); ctx.quadraticCurveTo(-62, -44, -58, -18); ctx.quadraticCurveTo(-42, -14, -30, -22); ctx.closePath(); ctx.fill();
    ellipse(ctx, -56, -20, 9, 7, "#fff3cf");
  } else { // deer
    ctx.strokeStyle = body; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(26, -38); ctx.lineTo(42, -62); ctx.stroke();
    ellipse(ctx, 48, -66, 14, 10, body);
    ctx.strokeStyle = "#7a5a38"; ctx.lineWidth = 4;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(44, -74); ctx.lineTo(38 + s * 8, -98); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(41 + s * 4, -88); ctx.lineTo(30 + s * 10, -94); ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,.75)";
    for (let i = 0; i < 5; i++) ellipse(ctx, -20 + i * 11, -36 + (i % 2) * 9, 4, 3, "rgba(255,255,255,.75)");
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = "rgba(34,48,40,.88)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,217,138,.85)"; ctx.lineWidth = 2; ctx.stroke();
}

function text(ctx, value, x, y, size, color = "#fff7df", align = "left", weight = "") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, serif`.trim();
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
  ctx.textAlign = "left";
}

export function drawRouteInWorld(ctx, game, time) {
  // The dotted golden route, drawn on the ground toward the next dark beacon.
  const points = routePoints(game.quest, game.player.x, game.player.y);
  if (points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = "rgba(120,70,20,.55)"; ctx.lineWidth = 11; ctx.lineCap = "round";
  ctx.setLineDash([1, 24]); ctx.lineDashOffset = -time * 55;
  ctx.beginPath();
  points.forEach(([x, y], i) => {
    const sx = x - game.cam.x, sy = y - game.cam.y;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  });
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,205,90,.98)"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.setLineDash([1, 24]); ctx.lineDashOffset = -time * 55;
  ctx.beginPath();
  points.forEach(([x, y], i) => {
    const sx = x - game.cam.x, sy = y - game.cam.y;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  const [tx, ty] = points[1];
  const pulse = 26 + Math.sin(time * 4) * 6;
  ctx.strokeStyle = "rgba(255,217,138,.95)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(tx - game.cam.x, ty - game.cam.y + 8, pulse, pulse * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  if (game.waypoint) {
    const wx = game.waypoint.x - game.cam.x, wy = game.waypoint.y - game.cam.y;
    ctx.strokeStyle = "#bfe8ff"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx, wy - 56); ctx.stroke();
    ctx.fillStyle = "#62b3c9";
    ctx.beginPath(); ctx.moveTo(wx, wy - 56); ctx.lineTo(wx + 34, wy - 46); ctx.lineTo(wx, wy - 36); ctx.closePath(); ctx.fill();
  }
}

export function drawMinimap(ctx, game, time) {
  const mx = VIEW.w - 292, my = 18, mw = 274, mh = 196;
  panel(ctx, mx - 8, my - 8, mw + 16, mh + 42, 16);
  text(ctx, "THE WIDE VALE", mx + mw / 2, my + 14, 13, "#ffd98a", "center", "bold");
  const px = (x) => mx + (x / WORLD.width) * mw;
  const py = (y) => my + 22 + (y / WORLD.height) * (mh - 22);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my + 20, mw, mh - 20, 10); ctx.clip();
  ctx.fillStyle = "#7fb069"; ctx.fillRect(mx, my + 20, mw, mh);
  ellipse(ctx, px(900), py(480), 52, 26, "#e8eef2");
  ellipse(ctx, px(4650), py(2300), 44, 38, "#e3b959");
  ellipse(ctx, px(4600), py(700), 40, 30, "#8a7a6d");
  ellipse(ctx, px(1500), py(980), 34, 24, "#4e7d4a");
  ctx.fillStyle = "#3d8fa8";
  ctx.beginPath(); ctx.moveTo(mx, py(2050)); ctx.lineTo(px(620), py(3120)); ctx.lineTo(px(1500), my + mh); ctx.lineTo(mx, my + mh); ctx.closePath(); ctx.fill();
  ellipse(ctx, px(LAKE.x), py(LAKE.y), 24, 14, "#62b3c9");
  ctx.strokeStyle = "rgba(217,189,138,.95)"; ctx.lineWidth = 2.4;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => i === 0 ? ctx.moveTo(px(x), py(y)) : ctx.lineTo(px(x), py(y)));
    ctx.stroke();
  }
  const route = routePoints(game.quest, game.player.x, game.player.y);
  ctx.strokeStyle = "#ffcf5a"; ctx.lineWidth = 3; ctx.setLineDash([2, 6]); ctx.lineDashOffset = -time * 18;
  ctx.beginPath();
  route.forEach(([x, y], i) => i === 0 ? ctx.moveTo(px(x), py(y)) : ctx.lineTo(px(x), py(y)));
  ctx.stroke(); ctx.setLineDash([]);
  for (const lm of LANDMARKS) {
    const found = game.quest.discovered.has(lm.id);
    const isBeacon = lm.kind === "beacon";
    ctx.fillStyle = isBeacon ? (game.quest.lit.has(lm.id) ? "#ffd23d" : "#8d8574") : found ? "#fff3cf" : "rgba(255,243,207,.45)";
    ctx.beginPath(); ctx.arc(px(lm.x), py(lm.y), isBeacon ? 5.5 : 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(40,50,40,.7)"; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // player arrow
  ctx.save(); ctx.translate(px(game.player.x), py(game.player.y)); ctx.rotate(game.player.angle);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-7, -6); ctx.lineTo(-4, 0); ctx.lineTo(-7, 6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#c94f3d"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.restore();
  text(ctx, "M — parchment map", mx + mw / 2, my + mh + 26, 12, "#e8d9b8", "center", "italic");
}

export function drawHUD(ctx, game, time) {
  const objective = game.objective;
  panel(ctx, 18, 18, 398, objective ? 118 : 92, 16);
  text(ctx, "✦  SAFFRON REACH", 38, 48, 19, "#ffd98a", "left", "bold");
  if (objective) {
    const dist = Math.round(Math.hypot(objective.x - game.player.x, objective.y - game.player.y) / 10);
    text(ctx, objective.text, 38, 76, 16.5, "#fff7df");
    const ang = Math.atan2(objective.y - game.player.y, objective.x - game.player.x);
    ctx.save(); ctx.translate(52, 106); ctx.rotate(ang);
    ctx.fillStyle = "#ffcf5a";
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, 0); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fill();
    ctx.restore();
    text(ctx, `${objective.name} · ${dist} paces`, 76, 112, 15, "#ffe9a8");
  } else {
    text(ctx, "All five beacons burn — the festival begins!", 38, 78, 16.5, "#ffe9a8");
  }
  text(ctx, progressLabel(game.quest), 38, objective ? 130 : 106, 13.5, "#cfe3c8");

  // compass ribbon
  const cx = VIEW.w / 2;
  panel(ctx, cx - 190, 16, 380, 40, 20);
  const heading = ((game.player.angle * 180 / Math.PI) + 90 + 360) % 360;
  const points = [[0, "N"], [45, "NE"], [90, "E"], [135, "SE"], [180, "S"], [225, "SW"], [270, "W"], [315, "NW"]];
  for (const [deg, label] of points) {
    let rel = ((deg - heading + 540) % 360) - 180;
    if (Math.abs(rel) > 82) continue;
    text(ctx, label, cx + rel * 2.05, 43, label.length === 1 ? 17 : 13,
      label === "N" ? "#ff9d7a" : "#fff7df", "center", "bold");
  }
  ctx.fillStyle = "#ffcf5a";
  ctx.beginPath(); ctx.moveTo(cx, 20); ctx.lineTo(cx - 7, 30); ctx.lineTo(cx + 7, 30); ctx.closePath(); ctx.fill();

  // stamina, shards and mode, bottom left
  panel(ctx, 18, VIEW.h - 96, 300, 78, 16);
  text(ctx, game.riding ? "⛵ Riding the sail-cart" : "🥾 On foot — Wren, cartographer", 36, VIEW.h - 66, 15.5, "#fff7df", "left", "bold");
  ctx.fillStyle = "rgba(255,255,255,.22)";
  ctx.beginPath(); ctx.roundRect(36, VIEW.h - 54, 190, 13, 7); ctx.fill();
  ctx.fillStyle = game.stamina > 0.25 ? "#8fbf6a" : "#e86a5e";
  ctx.beginPath(); ctx.roundRect(36, VIEW.h - 54, 190 * game.stamina, 13, 7); ctx.fill();
  text(ctx, `✧ ${game.quest.shards} shards`, 238, VIEW.h - 42, 15, "#bfe8ff", "left", "bold");
  const clock = game.dayLabel();
  text(ctx, clock, 36, VIEW.h - 24, 13.5, "#e8d9b8", "left", "italic");

  // controls, bottom right
  panel(ctx, VIEW.w - 342, VIEW.h - 96, 324, 78, 16);
  text(ctx, "WASD move · Shift sprint · E interact", VIEW.w - 324, VIEW.h - 66, 14.5, "#fff7df");
  text(ctx, "Mouse lantern · click waypoint · M map", VIEW.w - 324, VIEW.h - 44, 14.5, "#fff7df");
  text(ctx, "J journal · F lantern · N sound · P pause", VIEW.w - 324, VIEW.h - 22, 14.5, "#e8d9b8");

  if (game.prompt) {
    const label = game.prompt;
    ctx.font = "bold 17px Georgia, serif";
    const w = ctx.measureText(label).width + 44;
    panel(ctx, VIEW.w / 2 - w / 2, VIEW.h - 158, w, 46, 23);
    text(ctx, label, VIEW.w / 2, VIEW.h - 129, 17, "#ffe9a8", "center", "bold");
  }
  if (game.banner && time < game.banner.until) {
    const a = Math.min(1, (game.banner.until - time) / 0.6);
    ctx.save(); ctx.globalAlpha = a;
    text(ctx, game.banner.title, VIEW.w / 2, 128, 40, "#fff3cf", "center", "bold");
    text(ctx, game.banner.sub, VIEW.w / 2, 158, 18, "#ffe9a8", "center", "italic");
    ctx.restore();
  }
}

export function drawFullMap(ctx, game, time) {
  ctx.fillStyle = "rgba(24,34,30,.72)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const mx = 90, my = 52, mw = VIEW.w - 180, mh = VIEW.h - 118;
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 22);
  const parchment = ctx.createLinearGradient(mx, my, mx + mw, my + mh);
  parchment.addColorStop(0, "#f3e3c2"); parchment.addColorStop(0.55, "#ecd7ab"); parchment.addColorStop(1, "#dfc28d");
  ctx.fillStyle = parchment; ctx.fill();
  ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(mx + 16, my + 16, mw - 32, mh - 32, 16);
  ctx.strokeStyle = "rgba(138,98,56,.55)"; ctx.lineWidth = 2; ctx.stroke();

  const px = (x) => mx + 46 + (x / WORLD.width) * (mw - 92);
  const py = (y) => my + 74 + (y / WORLD.height) * (mh - 128);
  text(ctx, "✦  THE WIDE VALE  ✦", VIEW.w / 2, my + 48, 30, "#5c3a20", "center", "bold");
  text(ctx, "charted by Wren, lantern-cartographer · dotted gold: the beacon route",
    VIEW.w / 2, my + 72, 14.5, "#7a5a38", "center", "italic");

  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx + 30, my + 84, mw - 60, mh - 116, 14); ctx.clip();
  ctx.fillStyle = "#a8c86a"; ctx.fillRect(mx, my, mw, mh);
  ellipse(ctx, px(900), py(480), 118, 58, "#eef3f6");
  ellipse(ctx, px(1500), py(980), 78, 54, "#5d8a52");
  ellipse(ctx, px(4650), py(2300), 98, 82, "#e8c26a");
  ellipse(ctx, px(4620), py(700), 88, 66, "#9a8878");
  ellipse(ctx, px(3900), py(2250), 88, 58, "#d9bc6a");
  ctx.fillStyle = "#5aa7bd";
  ctx.beginPath(); ctx.moveTo(mx, py(2000)); ctx.lineTo(px(620), py(3120)); ctx.lineTo(px(1600), my + mh); ctx.lineTo(mx, my + mh); ctx.closePath(); ctx.fill();
  ellipse(ctx, px(LAKE.x), py(LAKE.y), 58, 34, "#62b3c9");
  ctx.strokeStyle = "#5aa7bd"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath();
  RIVER.forEach(([x, y], i) => i === 0 ? ctx.moveTo(px(x), py(y)) : ctx.lineTo(px(x), py(y)));
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,248,225,.95)"; ctx.lineWidth = 4;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => i === 0 ? ctx.moveTo(px(x), py(y)) : ctx.lineTo(px(x), py(y)));
    ctx.stroke();
  }
  const route = routePoints(game.quest, game.player.x, game.player.y);
  ctx.strokeStyle = "#d98a1d"; ctx.lineWidth = 5; ctx.setLineDash([2, 11]); ctx.lineDashOffset = -time * 26;
  ctx.beginPath();
  route.forEach(([x, y], i) => i === 0 ? ctx.moveTo(px(x), py(y)) : ctx.lineTo(px(x), py(y)));
  ctx.stroke(); ctx.setLineDash([]);
  // little drawn trees and dunes for the cartographer's hand
  ctx.fillStyle = "#3e7d3a";
  for (let i = 0; i < 46; i++) {
    const tx = px(1100 + hash2(i, 1) * 900), ty = py(650 + hash2(1, i) * 700);
    ctx.beginPath(); ctx.moveTo(tx, ty - 13); ctx.lineTo(tx - 8, ty + 5); ctx.lineTo(tx + 8, ty + 5); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "rgba(180,130,50,.8)"; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.arc(px(3900 + hash2(i, 8) * 1100), py(1850 + hash2(8, i) * 1100), 26, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
  }
  ctx.restore();

  for (const lm of LANDMARKS) {
    const found = game.quest.discovered.has(lm.id);
    const isBeacon = lm.kind === "beacon";
    const lit = game.quest.lit.has(lm.id);
    const x = px(lm.x), y = py(lm.y);
    if (isBeacon) {
      const pulse = lit ? 13 + Math.sin(time * 4 + lm.x) * 3 : 10;
      ellipse(ctx, x, y, pulse, pulse, lit ? "rgba(255,190,60,.45)" : "rgba(120,110,95,.35)");
      text(ctx, "✦", x, y + 8, 24, lit ? "#d98a1d" : "#8d8574", "center", "bold");
    } else {
      ellipse(ctx, x, y, 7, 7, found ? "#fff8ea" : "rgba(255,248,234,.5)");
      ctx.strokeStyle = "#7a5a38"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.stroke();
      text(ctx, lm.icon, x, y + 5, 13, "#5c3a20", "center", "bold");
    }
    if (found || isBeacon) {
      ctx.font = "bold 14.5px Georgia, serif";
      const w = ctx.measureText(lm.name).width;
      ctx.fillStyle = "rgba(243,227,194,.88)";
      ctx.beginPath(); ctx.roundRect(x - w / 2 - 7, y + 12, w + 14, 22, 8); ctx.fill();
      text(ctx, lm.name, x, y + 28, 14.5, "#4a2c12", "center", "bold");
    }
  }
  // compass rose
  const rx = mx + mw - 84, ry = my + 128;
  ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(rx, ry, 40, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    ctx.fillStyle = i % 2 ? "#c9a94e" : "#8a6238";
    ctx.beginPath();
    ctx.moveTo(rx + Math.cos(a) * 38, ry + Math.sin(a) * 38);
    ctx.lineTo(rx + Math.cos(a + 0.32) * 12, ry + Math.sin(a + 0.32) * 12);
    ctx.lineTo(rx + Math.cos(a - 0.32) * 12, ry + Math.sin(a - 0.32) * 12);
    ctx.closePath(); ctx.fill();
  }
  text(ctx, "N", rx, ry - 48, 17, "#5c3a20", "center", "bold");
  // player marker
  ctx.save(); ctx.translate(px(game.player.x), py(game.player.y)); ctx.rotate(game.player.angle);
  ctx.fillStyle = "#c94f3d";
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-10, -9); ctx.lineTo(-6, 0); ctx.lineTo(-10, 9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#fff8ea"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  text(ctx, "you are here, Wren", px(game.player.x), py(game.player.y) - 22, 14, "#a03d2a", "center", "bold italic");
  text(ctx, progressLabel(game.quest) + "   ·   M or Esc to fold the map away",
    VIEW.w / 2, my + mh - 20, 15, "#5c3a20", "center", "bold");
}

export function drawDialogue(ctx, dialogue) {
  panel(ctx, 270, VIEW.h - 222, 740, 116, 18);
  ellipse(ctx, 332, VIEW.h - 164, 32, 32, dialogue.color);
  text(ctx, dialogue.name.split(" ")[0][0], 332, VIEW.h - 153, 28, "#fff7df", "center", "bold");
  text(ctx, dialogue.name, 380, VIEW.h - 188, 19, "#ffd98a", "left", "bold");
  const words = dialogue.line.split(" ");
  let line = "", row = 0;
  for (const word of words) {
    if ((line + word).length > 58) {
      text(ctx, line, 380, VIEW.h - 158 + row * 26, 17.5, "#fff7df");
      line = ""; row++;
    }
    line += word + " ";
  }
  text(ctx, line, 380, VIEW.h - 158 + row * 26, 17.5, "#fff7df");
  text(ctx, "E — continue", 986, VIEW.h - 122, 14, "#e8d9b8", "right", "italic");
}

export function drawJournal(ctx, game) {
  ctx.fillStyle = "rgba(24,34,30,.66)"; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 330, 92, 620, 520, 20);
  text(ctx, "Wren's Journal", VIEW.w / 2, 146, 30, "#ffd98a", "center", "bold");
  text(ctx, progressLabel(game.quest), VIEW.w / 2, 178, 15, "#cfe3c8", "center");
  const entries = game.quest.journal.slice(-9);
  entries.forEach((entry, i) => {
    text(ctx, "✦", 376, 224 + i * 42, 15, "#ffcf5a");
    const short = entry.length > 66 ? entry.slice(0, 66) + "…" : entry;
    text(ctx, short, 402, 224 + i * 42, 15.5, "#fff7df");
  });
  text(ctx, "J or Esc — close the journal", VIEW.w / 2, 586, 14, "#e8d9b8", "center", "italic");
}

export function drawFestivalCard(ctx, score, time) {
  ctx.fillStyle = "rgba(24,30,44,.58)"; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  for (let i = 0; i < 90; i++) {
    const x = hash2(i, 11) * VIEW.w;
    const y = (hash2(11, i) * VIEW.h + time * (24 + hash2(i, 3) * 40)) % VIEW.h;
    const colors = ["#ffd98a", "#e86a9e", "#62b3c9", "#8fbf6a", "#f2a541"];
    ctx.save(); ctx.translate(x, y); ctx.rotate(time * 2 + i);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(-5, -2, 10, 4);
    ctx.restore();
  }
  panel(ctx, 340, 150, 600, 400, 24);
  text(ctx, "✦ ✦ ✦", VIEW.w / 2, 216, 26, "#ffcf5a", "center", "bold");
  text(ctx, "The Festival of Returning Light", VIEW.w / 2, 262, 33, "#fff3cf", "center", "bold");
  text(ctx, "Five beacons burn from Gullwatch to the Oasis.", VIEW.w / 2, 298, 18, "#ffe9a8", "center", "italic");
  text(ctx, `Beacons lit  ${score.beacons} / 5`, VIEW.w / 2, 348, 19, "#fff7df", "center");
  text(ctx, `Star shards gathered  ${score.shards} / 12`, VIEW.w / 2, 382, 19, "#fff7df", "center");
  text(ctx, `Places discovered  ${score.places} / 14`, VIEW.w / 2, 416, 19, "#fff7df", "center");
  text(ctx, `Journey time  ${score.minutes} min`, VIEW.w / 2, 450, 19, "#fff7df", "center");
  text(ctx, score.title, VIEW.w / 2, 500, 22, "#ffd98a", "center", "bold italic");
  text(ctx, "Keep wandering the vale, or press R to journey again.", VIEW.w / 2, 532, 14.5, "#e8d9b8", "center");
}

export function drawSkyLife(ctx, cam, time, dayPhase) {
  // Drifting cloud shadows, swallows and two festival balloons on the horizon wind.
  for (let i = 0; i < 7; i++) {
    const cx = ((hash2(i, 21) * (WORLD.width + 900) + time * 26) % (WORLD.width + 900)) - 450 - cam.x;
    const cy = hash2(21, i) * WORLD.height - cam.y;
    if (cx < -320 || cx > VIEW.w + 320 || cy < -180 || cy > VIEW.h + 180) continue;
    ellipse(ctx, cx, cy, 190, 52, "rgba(40,70,60,.13)");
    ellipse(ctx, cx - 90, cy - 26, 110, 40, "rgba(40,70,60,.10)");
    ellipse(ctx, cx + 100, cy - 18, 120, 42, "rgba(40,70,60,.10)");
  }
  ctx.strokeStyle = "rgba(40,55,60,.75)"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const bx = ((hash2(i, 31) * 2400 + time * (46 + i * 4)) % 2600) - 200;
    const by = 90 + hash2(31, i) * 260 + Math.sin(time * 2 + i * 2) * 16;
    const flap = Math.sin(time * 11 + i * 2.4) * 7;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
  for (const [seed, colorA, colorB] of [[3, "#c94f3d", "#ffd98a"], [8, "#3f6d8e", "#fff3cf"]]) {
    const bx = ((seed * 900 + time * 17) % (WORLD.width + 700)) - 350 - cam.x;
    const by = 520 + seed * 210 + Math.sin(time * 0.6 + seed) * 26 - cam.y;
    if (bx < -140 || bx > VIEW.w + 140 || by < -220 || by > VIEW.h + 80) continue;
    ctx.save(); ctx.translate(bx, by);
    ctx.fillStyle = "rgba(30,50,30,.18)";
    ctx.beginPath(); ctx.ellipse(26, 128, 42, 10, 0, 0, Math.PI * 2); ctx.fill();
    for (let stripe = 0; stripe < 5; stripe++) {
      ctx.fillStyle = stripe % 2 ? colorB : colorA;
      ctx.beginPath();
      ctx.ellipse(0, -58, 52 - Math.abs(stripe - 2) * 13, 62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#5c4a35"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-22, -8); ctx.lineTo(-13, 26); ctx.moveTo(22, -8); ctx.lineTo(13, 26); ctx.stroke();
    ctx.fillStyle = "#8a6238"; ctx.fillRect(-16, 26, 32, 24);
    ctx.restore();
  }
  // A warm dusk wash as the day turns; the lantern earns its keep after dark.
  const dusk = Math.max(0, Math.sin(dayPhase * Math.PI * 2 - 0.6)) * 0.16;
  if (dusk > 0.01) {
    ctx.fillStyle = `rgba(70,50,110,${dusk})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  const vignette = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.42, VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.95);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(24,34,28,.30)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

export function landmarkNameplate(ctx, lm, cam, discovered) {
  if (!discovered) return;
  const x = lm.x - cam.x, y = lm.y - cam.y;
  if (x < -160 || x > VIEW.w + 160 || y < -40 || y > VIEW.h + 60) return;
  ctx.font = "bold 16px Georgia, serif";
  const w = ctx.measureText(lm.name).width + 30;
  panel(ctx, x - w / 2, y + 34, w, 34, 17);
  text(ctx, `${lm.icon} ${lm.name}`, x, y + 56, 16, "#ffe9a8", "center", "bold");
}
