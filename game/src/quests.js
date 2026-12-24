// quests.js — the Festival of Returning Light: five beacons, one dotted route,
// star shards to gather on the way, and a journal that remembers what you found.

import { BEACON_ORDER, landmarkById } from "./world.js";

export const QUEST_TEXT = {
  lighthouse:  "Relight Gullwatch Light above the harbor",
  windmill:    "Carry the flame to Tansy Hill Windmill",
  castle:      "Raise the beacon of Castle Aldermere",
  observatory: "Wake the Sunken Observatory's dome",
  oasis:       "Light the last beacon at Caravan Oasis",
};

export function createQuestState() {
  return {
    lit: new Set(),
    shards: 0,
    shardsTaken: new Set(),
    discovered: new Set(["harbor"]),
    talkedTo: new Set(),
    finished: false,
    journal: [
      "Maren mended the sail-cart and pressed the beacon-key into my hand.",
      "Five beacons stand dark across the Wide Vale. The festival waits.",
    ],
  };
}

export function currentObjective(state) {
  for (const id of BEACON_ORDER) {
    if (!state.lit.has(id)) {
      const place = landmarkById(id);
      return { id, x: place.x, y: place.y, name: place.name, text: QUEST_TEXT[id] };
    }
  }
  return null;
}

export function lightBeacon(state, id) {
  state.lit.add(id);
  const place = landmarkById(id);
  state.journal.push(`Lit the beacon at ${place.name}. The vale looks smaller and kinder.`);
  if (state.lit.size === BEACON_ORDER.length) {
    state.finished = true;
    state.journal.push("All five beacons burn. Tonight the Wide Vale dances.");
    return "festival";
  }
  return "lit";
}

export function discover(state, landmark) {
  if (state.discovered.has(landmark.id)) return false;
  state.discovered.add(landmark.id);
  state.journal.push(`Found ${landmark.name}. ${landmark.blurb}`);
  return true;
}

export function routePoints(state, fromX, fromY) {
  // The dotted route: from the traveller, through every dark beacon, in order.
  const points = [[fromX, fromY]];
  for (const id of BEACON_ORDER) {
    if (!state.lit.has(id)) {
      const p = landmarkById(id);
      points.push([p.x, p.y]);
    }
  }
  return points;
}

export function progressLabel(state) {
  return `Beacons ${state.lit.size} / ${BEACON_ORDER.length} · Star shards ${state.shards} · Places found ${state.discovered.size}`;
}

export function festivalScore(state, elapsedSeconds) {
  // A gentle score for the ending card: light first, curiosity second, haste last.
  const minutes = Math.max(1, Math.round(elapsedSeconds / 60));
  return {
    beacons: state.lit.size,
    shards: state.shards,
    places: state.discovered.size,
    minutes,
    title: state.shards >= 10 ? "Star-Collector of the Wide Vale"
      : state.discovered.size >= 12 ? "Cartographer of Every Road"
      : "Keeper of the Returning Light",
  };
}
