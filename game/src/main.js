// main.js — Saffron Reach game loop: movement on foot and by sail-cart, talking,
// lighting beacons, gathering shards, discovering places and framing the camera.

import { WORLD, LANDMARKS, VILLAGERS, SHARD_SPOTS, scatterWorld, villageHouses, biomeAt } from "./world.js";
import { createQuestState, currentObjective, lightBeacon, discover, festivalScore } from "./quests.js";
import {
  VIEW, drawTerrain, drawScatterItem, drawHouse, drawLandmark, drawPerson,
  drawSailCart, drawShard, drawAnimal, drawRouteInWorld, drawMinimap, drawHUD,
  drawFullMap, drawDialogue, drawJournal, drawFestivalCard, drawSkyLife, landmarkNameplate,
} from "./render.js";
import { ValeAudio, harborBell } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const titleCard = document.getElementById("title-card");
const startButton = document.getElementById("start-button");
const toast = document.getElementById("toast");
const audio = new ValeAudio();

const game = {
  started: false,
  paused: false,
  showMap: false,
  showJournal: false,
  riding: false,
  lanternOn: true,
  time: 0,
  startedAt: 0,
  dayPhase: 0.22,
  stamina: 1,
  prompt: null,
  banner: null,
  dialogue: null,
  waypoint: null,
  objective: null,
  quest: createQuestState(),
  player: { x: 760, y: 2560, angle: -Math.PI / 2, walk: 0, facing: 1, speed: 0 },
  cart: { x: 880, y: 2500, angle: -0.5, facing: 1, speed: 0, wheel: 0 },
  cam: { x: 0, y: 0 },
  mouse: { x: VIEW.w / 2, y: VIEW.h / 2, down: false },
  keys: new Set(),
  scatter: scatterWorld(),
  houses: villageHouses(),
  villagers: VILLAGERS.map((v, i) => ({ ...v, homeX: v.x, homeY: v.y, phase: i * 1.7, walk: 0, facing: 1 })),
  animals: [],
  particles: [],
  dayLabel() {
    const names = ["🌅 Dawn over the vale", "☀️ Morning on the road", "🌤️ Bright midday",
      "🌇 Golden afternoon", "🌆 Dusk — lantern weather", "🌙 Starlit vale"];
    return names[Math.floor(this.dayPhase * names.length) % names.length];
  },
};

const animalHomes = [
  ["deer", 1250, 1450], ["deer", 3050, 1650], ["fox", 1650, 1050], ["fox", 3600, 1500],
  ["sheep", 1350, 2280], ["sheep", 1420, 2330], ["sheep", 720, 2380], ["deer", 2350, 950],
  ["fox", 950, 850], ["sheep", 4350, 2180],
];
game.animals = animalHomes.map(([kind, x, y], i) => ({
  kind, x, y, homeX: x, homeY: y, phase: i * 2.3, facing: 1, moving: false, targetX: x, targetY: y, wait: i,
}));

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 3400);
}

function showBanner(title, sub, seconds = 3.4) {
  game.banner = { title, sub, until: game.time + seconds };
}

function burst(x, y, color, count = 26) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 150;
    game.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70,
      life: 0.9 + Math.random() * 0.8, age: 0, color, size: 2.5 + Math.random() * 4,
    });
  }
}

function beginJourney() {
  if (game.started) return;
  game.started = true;
  game.startedAt = game.time;
  titleCard.classList.add("hidden");
  audio.start();
  showBanner("Lantern Harbor", "Maren's sail-cart waits by the green — press E to ride, or walk the dotted route");
  harborBell(audio);
}
startButton.addEventListener("click", beginJourney);

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  game.keys.add(key);
  if (!game.started && (key === "enter" || key === " ")) beginJourney();
  if (key === "m") { game.showMap = !game.showMap; game.showJournal = false; }
  if (key === "j") { game.showJournal = !game.showJournal; game.showMap = false; }
  if (key === "escape") { game.showMap = false; game.showJournal = false; game.dialogue = null; }
  if (key === "f") { game.lanternOn = !game.lanternOn; showToast(game.lanternOn ? "Lantern lit." : "Lantern shuttered."); }
  if (key === "n") showToast(audio.toggleMute() ? "Sound off." : "Sound on — wind, birds and bells.");
  if (key === "p") { game.paused = !game.paused; showToast(game.paused ? "Paused. The vale holds its breath." : "Onward."); }
  if (key === "r" && game.quest.finished) window.location.reload();
  if (key === "e") interact();
});

window.addEventListener("keyup", (event) => game.keys.delete(event.key.toLowerCase()));

canvas.addEventListener("mousemove", (event) => {
  const rect = canvas.getBoundingClientRect();
  game.mouse.x = ((event.clientX - rect.left) / rect.width) * VIEW.w;
  game.mouse.y = ((event.clientY - rect.top) / rect.height) * VIEW.h;
});

canvas.addEventListener("mousedown", (event) => {
  if (!game.started) { beginJourney(); return; }
  const rect = canvas.getBoundingClientRect();
  const sx = ((event.clientX - rect.left) / rect.width) * VIEW.w;
  const sy = ((event.clientY - rect.top) / rect.height) * VIEW.h;
  game.waypoint = { x: game.cam.x + sx, y: game.cam.y + sy };
  showToast("Waypoint pinned. The blue flag marks your chosen road.");
  audio.talk();
});

function nearestInteractable() {
  const p = game.player;
  if (game.dialogue) return { type: "dialogue", label: "E — continue" };
  for (const lm of LANDMARKS) {
    if (lm.kind === "beacon" && !game.quest.lit.has(lm.id)
        && Math.hypot(p.x - lm.x, p.y - lm.y) < 190) {
      const next = currentObjective(game.quest);
      if (next && next.id === lm.id) return { type: "beacon", landmark: lm, label: `E — light the beacon of ${lm.name}` };
      return { type: "early", landmark: lm, label: "This beacon waits for the earlier flames" };
    }
  }
  if (!game.riding && Math.hypot(p.x - game.cart.x, p.y - game.cart.y) < 130) {
    return { type: "ride", label: "E — climb into the sail-cart" };
  }
  if (game.riding) return { type: "dismount", label: "E — hop down from the cart" };
  for (const v of game.villagers) {
    if (Math.hypot(p.x - v.x, p.y - v.y) < 105) {
      return { type: "talk", villager: v, label: `E — talk with ${v.name}` };
    }
  }
  return null;
}

function interact() {
  if (!game.started || game.showMap || game.showJournal) return;
  audio.start();
  const target = nearestInteractable();
  if (!target) return;
  if (target.type === "dialogue") {
    const d = game.dialogue;
    d.index++;
    if (d.index >= d.lines.length) game.dialogue = null;
    else d.line = d.lines[d.index];
    audio.talk();
  } else if (target.type === "beacon") {
    const result = lightBeacon(game.quest, target.landmark.id);
    burst(target.landmark.x, target.landmark.y - 60, "#ffd23d", 60);
    burst(target.landmark.x, target.landmark.y - 60, "#ff9d2e", 40);
    if (result === "festival") {
      audio.festival();
      showBanner("✦ The Festival of Returning Light ✦", "Every beacon in the Wide Vale is burning", 6);
    } else {
      audio.beacon();
      const next = currentObjective(game.quest);
      showBanner(`${target.landmark.name} is lit`, next ? `Next: ${next.text}` : "", 4);
    }
  } else if (target.type === "early") {
    showToast("The beacon-key turns, but the flame must travel in order. Follow the dotted route.");
  } else if (target.type === "ride") {
    game.riding = true;
    showToast("Sail up! The cart is swift on road, dune and meadow alike.");
    audio.discover();
  } else if (target.type === "dismount") {
    game.riding = false;
    game.player.x = game.cart.x + 70;
    game.player.y = game.cart.y + 34;
    showToast("On foot again. The cart will wait where you leave her.");
  } else if (target.type === "talk") {
    const v = target.villager;
    game.quest.talkedTo.add(v.name);
    game.dialogue = { name: v.name, color: v.color, lines: v.lines, index: 0, line: v.lines[0] };
    audio.talk();
  }
}

function updateMovement(dt) {
  const p = game.player;
  let dx = 0, dy = 0;
  if (game.keys.has("a") || game.keys.has("arrowleft")) dx -= 1;
  if (game.keys.has("d") || game.keys.has("arrowright")) dx += 1;
  if (game.keys.has("w") || game.keys.has("arrowup")) dy -= 1;
  if (game.keys.has("s") || game.keys.has("arrowdown")) dy += 1;
  const moving = dx !== 0 || dy !== 0;
  const sprinting = (game.keys.has("shift")) && game.stamina > 0.02;
  if (moving) {
    const len = Math.hypot(dx, dy);
    dx /= len; dy /= len;
    p.angle = Math.atan2(dy, dx);
    p.facing = dx < -0.1 ? -1 : dx > 0.1 ? 1 : p.facing;
    const biome = biomeAt(p.x, p.y);
    const terrainFactor = biome === "snow" || biome === "dunes" ? 0.78 : biome === "pine" ? 0.9 : 1;
    const base = game.riding ? 470 : 235;
    const speed = base * terrainFactor * (sprinting ? 1.55 : 1);
    p.speed += (speed - p.speed) * Math.min(1, dt * 5);
    p.x += dx * p.speed * dt;
    p.y += dy * p.speed * dt;
    p.walk += dt * (game.riding ? 4 : sprinting ? 13 : 9);
    if (sprinting && !game.riding) game.stamina = Math.max(0, game.stamina - dt * 0.22);
    if (game.riding) {
      game.cart.wheel += (p.speed * dt) / 24;
      if (Math.random() < dt * 7) audio.wheel();
      if (Math.random() < dt * 22) {
        game.particles.push({
          x: p.x - dx * 60, y: p.y - dy * 30 + 8, vx: -dx * 36, vy: -18 - Math.random() * 22,
          life: 0.7, age: 0, color: "rgba(217,189,138,.8)", size: 4 + Math.random() * 5,
        });
      }
    } else if (Math.random() < dt * (sprinting ? 3.4 : 2.4)) {
      audio.step(biome === "shore");
    }
  } else {
    p.speed *= Math.max(0, 1 - dt * 6);
    game.stamina = Math.min(1, game.stamina + dt * 0.16);
  }
  if (!sprinting) game.stamina = Math.min(1, game.stamina + dt * 0.07);
  p.x = Math.max(70, Math.min(WORLD.width - 70, p.x));
  p.y = Math.max(90, Math.min(WORLD.height - 60, p.y));
  if (game.riding) {
    game.cart.x = p.x; game.cart.y = p.y;
    game.cart.facing = p.facing; game.cart.speed = p.speed;
  }
  audio.setWind(game.riding ? p.speed / 470 : 0.25);
}

function updateWorld(dt) {
  const p = game.player;
  game.objective = currentObjective(game.quest);
  const target = nearestInteractable();
  game.prompt = target && target.type !== "dialogue" ? target.label : null;

  for (const lm of LANDMARKS) {
    if (Math.hypot(p.x - lm.x, p.y - lm.y) < 330 && discover(game.quest, lm)) {
      showBanner(lm.name, lm.blurb, 3.2);
      audio.discover();
      burst(lm.x, lm.y - 40, "#ffe9a8", 22);
    }
  }
  SHARD_SPOTS.forEach(([x, y], i) => {
    if (!game.quest.shardsTaken.has(i) && Math.hypot(p.x - x, p.y - y) < 62) {
      game.quest.shardsTaken.add(i);
      game.quest.shards++;
      audio.shard();
      burst(x, y - 34, "#bfe8ff", 30);
      showToast(`Star shard gathered — ${game.quest.shards} of 12. It hums a small, bright note.`);
      game.quest.journal.push(`Gathered a star shard (${game.quest.shards} of 12).`);
    }
  });
  if (game.waypoint && Math.hypot(p.x - game.waypoint.x, p.y - game.waypoint.y) < 46) {
    game.waypoint = null;
    showToast("Waypoint reached. Choose another road, cartographer.");
  }
  for (const v of game.villagers) {
    const wander = Math.sin(game.time * 0.24 + v.phase);
    v.x = v.homeX + Math.sin(game.time * 0.11 + v.phase) * 74;
    v.y = v.homeY + Math.cos(game.time * 0.09 + v.phase) * 40;
    v.facing = wander >= 0 ? 1 : -1;
    v.walk += dt * 5;
  }
  for (const a of game.animals) {
    a.wait -= dt;
    const dist = Math.hypot(a.targetX - a.x, a.targetY - a.y);
    if (dist < 18 && a.wait <= 0) {
      a.targetX = a.homeX + (Math.random() - 0.5) * 520;
      a.targetY = a.homeY + (Math.random() - 0.5) * 340;
      a.wait = 2 + Math.random() * 5;
    }
    a.moving = dist >= 18;
    if (a.moving) {
      const speed = a.kind === "fox" ? 92 : 56;
      a.x += ((a.targetX - a.x) / dist) * speed * dt;
      a.y += ((a.targetY - a.y) / dist) * speed * dt;
      a.facing = a.targetX >= a.x ? 1 : -1;
    }
  }
  game.particles = game.particles.filter((pt) => (pt.age += dt) < pt.life);
  for (const pt of game.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 130 * dt;
  }
  game.dayPhase = (game.dayPhase + dt / 420) % 1;
}

function updateCamera(dt) {
  const p = game.player;
  // The camera leans toward the mouse, so the road ahead is always in frame.
  const lookX = (game.mouse.x - VIEW.w / 2) * 0.16;
  const lookY = (game.mouse.y - VIEW.h / 2) * 0.13;
  const targetX = Math.max(0, Math.min(WORLD.width - VIEW.w, p.x - VIEW.w / 2 + lookX));
  const targetY = Math.max(0, Math.min(WORLD.height - VIEW.h, p.y - VIEW.h / 2 + lookY));
  const ease = Math.min(1, dt * 4.2);
  game.cam.x += (targetX - game.cam.x) * ease;
  game.cam.y += (targetY - game.cam.y) * ease;
}

function draw() {
  const cam = game.cam, time = game.time;
  drawTerrain(ctx, cam, time);

  // Everything with height is painted back-to-front by its ground line.
  const painters = [];
  for (const item of game.scatter) painters.push({ y: item.y, draw: () => drawScatterItem(ctx, item, cam, time) });
  for (const house of game.houses) painters.push({ y: house.y, draw: () => drawHouse(ctx, house, cam, time) });
  for (const lm of LANDMARKS) {
    painters.push({ y: lm.y + 6, draw: () => drawLandmark(ctx, lm, cam, time, game.quest.lit.has(lm.id)) });
  }
  SHARD_SPOTS.forEach(([x, y], i) => {
    painters.push({ y, draw: () => drawShard(ctx, x - cam.x, y - cam.y, time, game.quest.shardsTaken.has(i)) });
  });
  for (const a of game.animals) painters.push({ y: a.y, draw: () => drawAnimal(ctx, a, cam, time) });
  for (const v of game.villagers) {
    painters.push({
      y: v.y,
      draw: () => drawPerson(ctx, v.x - cam.x, v.y - cam.y, {
        cloak: v.color, hat: "#5c4a35", walk: v.walk, facing: v.facing, time: time + v.phase,
      }),
    });
  }
  painters.push({ y: game.cart.y + 2, draw: () => drawSailCart(ctx, game.cart, cam, time, game.riding) });
  if (!game.riding) {
    painters.push({
      y: game.player.y + 3,
      draw: () => drawPerson(ctx, game.player.x - cam.x, game.player.y - cam.y, {
        cloak: "#c94f3d", hat: "#3f6d8e", walk: game.player.walk,
        facing: game.player.facing, lantern: game.lanternOn, time,
      }),
    });
  }
  painters.sort((a, b) => a.y - b.y);
  for (const painter of painters) painter.draw();
  drawRouteInWorld(ctx, game, time);

  for (const lm of LANDMARKS) landmarkNameplate(ctx, lm, cam, game.quest.discovered.has(lm.id));
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawSkyLife(ctx, cam, time, game.dayPhase);

  drawHUD(ctx, game, time);
  drawMinimap(ctx, game, time);
  if (game.dialogue) drawDialogue(ctx, game.dialogue);
  if (game.showMap) drawFullMap(ctx, game, time);
  if (game.showJournal) drawJournal(ctx, game);
  if (game.quest.finished && !game.showMap && !game.showJournal) {
    drawFestivalCard(ctx, festivalScore(game.quest, game.time - game.startedAt), time);
  }
  if (game.paused) {
    ctx.fillStyle = "rgba(24,34,30,.45)"; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = "#fff3cf"; ctx.font = "bold 44px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("Paused", VIEW.w / 2, VIEW.h / 2);
    ctx.font = "italic 18px Georgia, serif";
    ctx.fillText("P — keep travelling", VIEW.w / 2, VIEW.h / 2 + 38);
    ctx.textAlign = "left";
  }
}

// Screenshot scenes (?scene=cover|map|vale|peak) place Wren at a real moment of
// the journey, so the maker's screenshots are honest renders of this same code.
function applyScene() {
  const scene = new URLSearchParams(window.location.search).get("scene");
  if (!scene) return;
  game.started = true;
  titleCard.classList.add("hidden");
  if (scene === "cover") {
    game.player.x = 820; game.player.y = 2140; game.player.facing = -1; game.player.angle = Math.PI;
    game.cart.x = 990; game.cart.y = 2230; game.cart.facing = -1;
    game.quest.discovered.add("lighthouse");
    game.banner = { title: "Gullwatch Light", sub: "The first beacon, watching the western water", until: 9999 };
  } else if (scene === "map") {
    game.player.x = 2080; game.player.y = 1600;
    game.cart.x = 2220; game.cart.y = 1660;
    game.quest.lit.add("lighthouse");
    game.quest.shards = 4;
    for (const id of ["lighthouse", "bramblewick", "windmill", "meadow", "bridge", "lake", "pineheart", "frostspire", "emberfall", "dunes", "castle", "observatory"]) {
      game.quest.discovered.add(id);
    }
    game.showMap = true;
  } else if (scene === "vale") {
    game.player.x = 1850; game.player.y = 1460; game.player.facing = 1; game.player.angle = -0.4;
    game.cart.x = 1720; game.cart.y = 1540; game.cart.facing = 1;
    game.quest.lit.add("lighthouse");
    game.quest.shards = 3;
    for (const id of ["lighthouse", "bramblewick", "windmill", "meadow"]) game.quest.discovered.add(id);
    const joss = game.villagers.find((v) => v.name === "Miller Joss");
    game.dialogue = { name: joss.name, color: joss.color, lines: joss.lines, index: 0, line: joss.lines[0] };
  } else if (scene === "peak") {
    game.riding = true;
    game.player.x = 4150; game.player.y = 2150; game.player.facing = 1; game.player.angle = 0.25;
    game.player.speed = 420;
    game.cart.x = 4150; game.cart.y = 2150; game.cart.facing = 1; game.cart.speed = 420; game.cart.wheel = 2.2;
    for (const id of ["lighthouse", "windmill", "castle", "observatory"]) game.quest.lit.add(id);
    game.quest.shards = 7;
    for (const id of ["lighthouse", "bramblewick", "windmill", "castle", "observatory", "emberfall", "pineheart", "frostspire", "dunes", "oasis"]) {
      game.quest.discovered.add(id);
    }
    game.banner = { title: "Saffron Dunes", sub: "Sailing the sand road — one beacon left, at Caravan Oasis", until: 9999 };
  }
  game.objective = currentObjective(game.quest);
  game.cam.x = Math.max(0, Math.min(WORLD.width - VIEW.w, game.player.x - VIEW.w / 2));
  game.cam.y = Math.max(0, Math.min(WORLD.height - VIEW.h, game.player.y - VIEW.h / 2));
  game.time = 14;
}
applyScene();

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!game.paused) {
    game.time += dt;
    if (game.started && !game.showMap && !game.showJournal) {
      updateMovement(dt);
      updateWorld(dt);
    } else {
      game.objective = currentObjective(game.quest);
    }
    updateCamera(dt);
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
