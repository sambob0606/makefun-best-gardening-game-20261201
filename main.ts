import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const rootDir = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const gameSource = join(rootDir, "game");
const screenshotSource = join(rootDir, "screenshots");
const gameTarget = join(outputDir, "game");
const screenshotTarget = join(outputDir, "screenshots");
const dossierTarget = join(outputDir, "dossier.json");

if (!existsSync(join(gameSource, "index.html"))) {
  throw new Error("game/index.html is required");
}

const screenshotNames = existsSync(screenshotSource)
  ? readdirSync(screenshotSource).filter((name) => !name.startsWith(".")).sort()
  : [];
if (screenshotNames.length < 3 || screenshotNames.length > 4) {
  throw new Error(`screenshots must contain 3 or 4 images, found ${screenshotNames.length}`);
}
for (const name of screenshotNames) {
  const bytes = statSync(join(screenshotSource, name)).size;
  if (bytes > 262144) throw new Error(`screenshot ${name} is ${bytes} bytes, over the 262144 byte cap`);
}

mkdirSync(outputDir, { recursive: true });
rmSync(gameTarget, { recursive: true, force: true });
rmSync(screenshotTarget, { recursive: true, force: true });
rmSync(dossierTarget, { force: true });
cpSync(gameSource, gameTarget, { recursive: true });
mkdirSync(screenshotTarget, { recursive: true });
cpSync(screenshotSource, screenshotTarget, { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(dossierTarget, dossier);
console.log("Moonwater Rows dossier written");
