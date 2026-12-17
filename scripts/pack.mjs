import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST_DIR = path.join(ROOT, "dist");
const OUT_ZIP = path.join(DIST_DIR, "moth.zip");

const INCLUDE = [
  "orca-plugin.json",
  "LICENSE",
  "README.md",
  "themes",
  "terminal",
  "icons",
  "screenshots",
];

function copyFiltered(src, dest) {
  fs.cpSync(src, dest, {
    recursive: true,
    filter: (source) => path.basename(source) !== ".DS_Store",
  });
}

const stageRoot = fs.mkdtempSync(path.join(os.tmpdir(), "moth-pack-"));
try {
  const stagePluginDir = path.join(stageRoot, "moth");
  fs.mkdirSync(stagePluginDir, { recursive: true });

  for (const item of INCLUDE) {
    copyFiltered(path.join(ROOT, item), path.join(stagePluginDir, item));
  }

  fs.mkdirSync(DIST_DIR, { recursive: true });
  if (fs.existsSync(OUT_ZIP)) {
    fs.unlinkSync(OUT_ZIP);
  }

  execFileSync("zip", ["-rq", OUT_ZIP, "moth"], { cwd: stageRoot });

  const sizeKB = (fs.statSync(OUT_ZIP).size / 1024).toFixed(1);
  console.log(`Packed ${path.relative(ROOT, OUT_ZIP)} (${sizeKB} KB)`);
} finally {
  fs.rmSync(stageRoot, { recursive: true, force: true });
}
