// world.js — the Wide Vale itself: its size, landmarks, roads, river and seeded scatter.
// Everything is placed by hand or by a fixed seed, so the map the player reads is the
// world the player crosses, every visit identical.

export const WORLD = { width: 5200, height: 3400 };

export const LANDMARKS = [
  { id: "harbor",    name: "Lantern Harbor",      x: 680,  y: 2620, kind: "village",  icon: "⚓", blurb: "Fishing boats, rope walks and the cartwright's yard." },
  { id: "lighthouse",name: "Gullwatch Light",     x: 430,  y: 2210, kind: "beacon",   icon: "✦", blurb: "The first beacon, watching the western water." },
  { id: "bramblewick",name:"Bramblewick",         x: 1520, y: 2110, kind: "village",  icon: "⌂", blurb: "Hedge lanes, plum orchards and a very proud well." },
  { id: "windmill",  name: "Tansy Hill Windmill", x: 2080, y: 1480, kind: "beacon",   icon: "✦", blurb: "Its sails turn even when the vale holds its breath." },
  { id: "lake",      name: "Mirror Lake",         x: 2750, y: 2300, kind: "lake",     icon: "≈", blurb: "Still water that keeps a second sky." },
  { id: "bridge",    name: "Stonebridge",         x: 2430, y: 1920, kind: "bridge",   icon: "∩", blurb: "Nine arches over the River Liss." },
  { id: "pineheart", name: "Pineheart Forest",    x: 1480, y: 920,  kind: "forest",   icon: "♣", blurb: "Old pines, fox paths and resin-sweet air." },
  { id: "frostspire",name: "Frostspire Peak",     x: 880,  y: 560,  kind: "peak",     icon: "△", blurb: "Snow all year; the wind writes in it." },
  { id: "castle",    name: "Castle Aldermere",    x: 2620, y: 720,  kind: "beacon",   icon: "✦", blurb: "Banner towers above the northern road." },
  { id: "observatory",name:"Sunken Observatory",  x: 3400, y: 1220, kind: "beacon",   icon: "✦", blurb: "A brass dome sunk in a ring of standing stones." },
  { id: "emberfall", name: "Emberfall",           x: 4360, y: 820,  kind: "volcano",  icon: "▲", blurb: "A gentle volcano that sighs sparks at dusk." },
  { id: "oasis",     name: "Caravan Oasis",       x: 4520, y: 2380, kind: "beacon",   icon: "✦", blurb: "Palms, sweet water and the last beacon in the dunes." },
  { id: "dunes",     name: "Saffron Dunes",       x: 4050, y: 2050, kind: "dunes",    icon: "∿", blurb: "Gold sand in long, slow waves." },
  { id: "meadow",    name: "Firefly Meadow",      x: 1150, y: 1620, kind: "meadow",   icon: "❀", blurb: "A thousand small lights after sundown." },
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Roads join the places people actually travel between; the quest route follows them.
export const ROADS = [
  [[680, 2620], [900, 2400], [560, 2260], [430, 2210]],
  [[680, 2620], [1080, 2440], [1520, 2110], [1850, 1780], [2080, 1480]],
  [[1520, 2110], [1980, 2050], [2430, 1920], [2750, 2300]],
  [[2080, 1480], [2380, 1120], [2620, 720]],
  [[2620, 720], [3050, 950], [3400, 1220], [3900, 1050], [4360, 820]],
  [[3400, 1220], [3750, 1650], [4050, 2050], [4520, 2380]],
  [[2750, 2300], [3400, 2450], [4050, 2320], [4520, 2380]],
  [[1520, 2110], [1400, 1650], [1480, 920], [1150, 700], [880, 560]],
  [[680, 2620], [1150, 2850], [1900, 2780], [2750, 2300]],
];

// The River Liss runs from Frostspire's meltwater to the harbor sea.
export const RIVER = [
  [880, 700], [1250, 1050], [1700, 1420], [2150, 1750], [2430, 1920],
  [2280, 2280], [1850, 2620], [1250, 2880], [700, 2920], [260, 3050],
];

export const LAKE = { x: 2750, y: 2300, rx: 430, ry: 250 };
export const SEA_EDGE = 3050; // south-west waterline, drawn as a soft shore

// Deterministic scatter: one seed, so trees and rocks never move between visits.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function biomeAt(x, y) {
  if (y < 780 && x < 1900) return "snow";
  if (x > 3700 && y > 1500) return "dunes";
  if (x > 3800 && y < 1400) return "ash";
  if (x > 1050 && x < 2050 && y > 620 && y < 1350) return "pine";
  if (y > 2750 && x < 1500) return "shore";
  if (x > 2900 && y > 1750 && y < 2750) return "savanna";
  return "meadow";
}

const nearRoadOrWater = (x, y) => {
  const dLake = ((x - LAKE.x) / (LAKE.rx + 70)) ** 2 + ((y - LAKE.y) / (LAKE.ry + 70)) ** 2;
  if (dLake < 1) return true;
  for (const [rx, ry] of RIVER) if (Math.hypot(x - rx, y - ry) < 120) return true;
  for (const road of ROADS) for (const [rx, ry] of road) if (Math.hypot(x - rx, y - ry) < 95) return true;
  for (const l of LANDMARKS) if (Math.hypot(x - l.x, y - l.y) < 210) return true;
  return false;
};

// Trees, rocks, flowers and reeds, scattered once at load from the fixed seed.
export function scatterWorld() {
  const rnd = seeded(20261224);
  const items = [];
  for (let i = 0; i < 2600; i++) {
    const x = 80 + rnd() * (WORLD.width - 160);
    const y = 80 + rnd() * (WORLD.height - 160);
    if (nearRoadOrWater(x, y)) continue;
    const biome = biomeAt(x, y);
    const roll = rnd();
    let kind = "flower";
    if (biome === "pine") kind = roll < 0.82 ? "pine" : "rock";
    else if (biome === "snow") kind = roll < 0.45 ? "snowpine" : roll < 0.7 ? "rock" : "shrub";
    else if (biome === "dunes") kind = roll < 0.3 ? "palm" : roll < 0.55 ? "cactus" : "rock";
    else if (biome === "ash") kind = roll < 0.5 ? "deadpine" : "emberrock";
    else if (biome === "savanna") kind = roll < 0.4 ? "acacia" : roll < 0.7 ? "grass" : "flower";
    else kind = roll < 0.42 ? "tree" : roll < 0.62 ? "flower" : roll < 0.8 ? "grass" : "shrub";
    items.push({ kind, x, y, s: 0.75 + rnd() * 0.65, hue: rnd(), phase: rnd() * Math.PI * 2 });
  }
  items.sort((a, b) => a.y - b.y);
  return items;
}

// Cottages ring each village green; roofs take the village colour.
export function villageHouses() {
  const rnd = seeded(77003);
  const houses = [];
  const villages = [
    { x: 680, y: 2620, roof: "#b4552d", n: 9 },
    { x: 1520, y: 2110, roof: "#7a4a8c", n: 10 },
    { x: 4520, y: 2380, roof: "#c98a2d", n: 7 },
    { x: 2620, y: 860, roof: "#3f6d8e", n: 6 },
  ];
  for (const v of villages) {
    for (let i = 0; i < v.n; i++) {
      const a = (i / v.n) * Math.PI * 2 + rnd() * 0.4;
      const r = 150 + rnd() * 150;
      houses.push({
        x: v.x + Math.cos(a) * r, y: v.y + Math.sin(a) * r * 0.72,
        w: 74 + rnd() * 40, h: 54 + rnd() * 26, roof: v.roof, flip: rnd() > 0.5,
      });
    }
  }
  return houses.sort((a, b) => a.y - b.y);
}

export const VILLAGERS = [
  { name: "Maren the Cartwright", x: 760, y: 2540, color: "#b4552d", home: "harbor",
    lines: ["Your sail-cart is mended and eager, Wren. Press E beside her to ride.",
            "Follow the dotted route on your map. Five beacons, one festival."] },
  { name: "Old Tam, Fisher", x: 560, y: 2720, color: "#3f6d8e", home: "harbor",
    lines: ["Gullwatch went dark on Tuesday. Gulls have been gossiping ever since.",
            "Star shards fall where the road bends. Worth collecting, those."] },
  { name: "Priya of the Plums", x: 1460, y: 2030, color: "#7a4a8c", home: "bramblewick",
    lines: ["Bramblewick jam for the festival, if the beacons light in time.",
            "Tansy Hill's miller owes me three sacks of flour and one apology."] },
  { name: "Miller Joss", x: 2160, y: 1560, color: "#c98a2d", home: "windmill",
    lines: ["Sails turn, grain sighs, beacon waits. Light her up, cartographer.",
            "Castle Aldermere keeps the northern road. Mind the snow foxes."] },
  { name: "Sister Alba", x: 3340, y: 1300, color: "#4a7a5c", home: "observatory",
    lines: ["The Observatory counts stars the way misers count coins.",
            "Emberfall is gentle, truly. It only sighs. Mostly."] },
  { name: "Yusuf the Caravaneer", x: 4440, y: 2300, color: "#a03d5c", home: "oasis",
    lines: ["Last beacon, last dune, first cup of mint tea. You are nearly there.",
            "The cart loves the dunes. Let her sail, Wren."] },
];

export const SHARD_SPOTS = [
  [980, 2380], [1180, 1620], [1850, 1780], [2430, 1830], [2380, 1120],
  [3050, 950], [3750, 1650], [4050, 2050], [3400, 2450], [1150, 700],
  [1900, 2780], [3900, 1050],
];

export const BEACON_ORDER = ["lighthouse", "windmill", "castle", "observatory", "oasis"];
