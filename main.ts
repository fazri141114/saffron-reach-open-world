// main.ts — hands Saffron Reach in: copies game/ and screenshots/ to the output
// directory and writes dossier.json with the kit's buildDossier, byte for byte
// as the scorer rebuilds it. Node 22, standard library only, deterministic.

import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(output, { recursive: true });
cpSync(join(root, "game"), join(output, "game"), { recursive: true });
cpSync(join(root, "screenshots"), join(output, "screenshots"), { recursive: true });

const dossier = buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(output, "dossier.json"), dossier);
console.log("Saffron Reach handed in: game/, screenshots/ and dossier.json written to " + output);
// Two runs write the same bytes: the copy is verbatim and the dossier is canonical.
