import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FAMILIES = [
  "anthracite",
  "graphene",
  "teal",
  "palenight",
  "ocean",
  "deepforest",
  "carbon",
  "montana",
  "sand",
  "clay",
];
const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const HEX6_RE = /^#[0-9a-fA-F]{6}$/;

function readJson(relPath) {
  const full = path.join(ROOT, relPath);
  return JSON.parse(fs.readFileSync(full, "utf8"));
}

function parseHex(hex) {
  assert.match(hex, HEX_COLOR_RE, `Invalid hex color: ${hex}`);
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const a = hex.length === 9 ? parseInt(hex.slice(7, 9), 16) / 255 : 1;
  return { r, g, b, a };
}

function compositeOver(fg, bg) {
  const alpha = fg.a;
  return {
    r: fg.r * alpha + bg.r * (1 - alpha),
    g: fg.g * alpha + bg.g * (1 - alpha),
    b: fg.b * alpha + bg.b * (1 - alpha),
    a: 1,
  };
}

function relativeLuminance({ r, g, b }) {
  const toLinear = (c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(fgHex, bgHex, baseHex = null) {
  let bg = parseHex(bgHex);
  if (bg.a < 1) {
    assert.ok(baseHex, `Translucent background ${bgHex} requires base color`);
    bg = compositeOver(bg, parseHex(baseHex));
  }
  let fg = parseHex(fgHex);
  if (fg.a < 1) {
    fg = compositeOver(fg, bg);
  }
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function listFilesRecursive(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".DS_Store") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listFilesRecursive(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

const manifest = readJson("orca-plugin.json");

test("manifest structure and file registration are complete", () => {
  assert.equal(manifest.manifestVersion, 2);
  assert.equal(manifest.execution, "data");
  assert.deepEqual(manifest.capabilities, []);

  const pkgPath = path.join(ROOT, "package.json");
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    assert.equal(pkg.version, manifest.version, "package.json version must match orca-plugin.json");
  }

  const expectedThemeIds = FAMILIES.flatMap((f) => [`moth-${f}`, `moth-${f}-high-contrast`]);
  const expectedIconIds = [
    ...FAMILIES.map((f) => `moth-icons-${f}`),
    ...FAMILIES.map((f) => `moth-icons-${f}-outline`),
  ];

  const checkGroup = (entries, expectedIds, dirName) => {
    assert.equal(entries.length, expectedIds.length, `${dirName} count mismatch`);
    assert.deepEqual(
      entries.map((e) => e.id),
      expectedIds,
      `${dirName} id list mismatch`,
    );
    assert.equal(new Set(entries.map((e) => e.title)).size, entries.length, `duplicate titles in ${dirName}`);

    const registeredFiles = new Set();
    for (const entry of entries) {
      const full = path.join(ROOT, entry.path);
      assert.ok(fs.existsSync(full), `Missing file: ${entry.path}`);
      registeredFiles.add(path.basename(entry.path));
    }

    const diskJsonFiles = fs
      .readdirSync(path.join(ROOT, dirName))
      .filter((f) => f.endsWith(".json"));
    for (const f of diskJsonFiles) {
      assert.ok(registeredFiles.has(f), `Unregistered JSON file: ${dirName}/${f}`);
    }
  };

  checkGroup(manifest.contributes.themes, expectedThemeIds, "themes");
  checkGroup(manifest.contributes.terminalThemes, expectedThemeIds, "terminal");
  checkGroup(manifest.contributes.iconThemes, expectedIconIds, "icons");
});

test("all 20 app themes share consistent schema and meet Orca contrast thresholds", () => {
  let referenceKeys = null;

  const textPairs = [
    ["--foreground", "--background"],
    ["--foreground", "--editor-surface"],
    ["--card-foreground", "--card"],
    ["--popover-foreground", "--popover"],
    ["--primary-foreground", "--primary"],
    ["--secondary-foreground", "--secondary"],
    ["--muted-foreground", "--muted"],
    ["--muted-foreground", "--background"],
    ["--accent-foreground", "--accent"],
    ["--sidebar-foreground", "--sidebar"],
    ["--sidebar-primary-foreground", "--sidebar-primary"],
    ["--sidebar-accent-foreground", "--sidebar-accent"],
    ["--worktree-sidebar-foreground", "--worktree-sidebar"],
    ["--worktree-sidebar-accent-foreground", "--worktree-sidebar-accent"],
    ["--host-badge-foreground", "--host-badge", "--background"],
    ["--tab-active-foreground", "--tab-active"],
    ["--tab-inactive-foreground", "--tab-inactive"],
    ["--chat-bold-foreground", "--background"],
    ["--chat-bold-foreground", "--chat-user-message"],
    ["--chat-muted-foreground", "--background"],
    ["--chat-muted-foreground", "--chat-user-message"],
    ["--chat-inline-code-foreground", "--chat-inline-code", "--background"],
    ["--chat-inline-code-foreground", "--chat-inline-code", "--chat-user-message"],
    ["--chat-selection-foreground", "--chat-selection"],
    ["--text-link", "--background"],
    ["--text-link", "--editor-surface"],
    ["--theme-accent-foreground", "--primary"],
  ];

  const gitTokens = [
    "--git-decoration-added",
    "--git-decoration-modified",
    "--git-decoration-deleted",
    "--git-decoration-renamed",
    "--git-decoration-untracked",
    "--git-decoration-copied",
    "--git-decoration-ignored",
  ];

  const ringPairs = [
    ["--ring", "--background"],
    ["--sidebar-ring", "--sidebar"],
    ["--worktree-sidebar-ring", "--worktree-sidebar"],
  ];

  const failures = [];

  for (const entry of manifest.contributes.themes) {
    const theme = readJson(entry.path);
    assert.equal(theme.schemaVersion, 1, `${entry.path}: schemaVersion`);
    assert.equal(theme.base, "dark", `${entry.path}: base`);

    const keys = Object.keys(theme.tokens).sort();
    if (!referenceKeys) {
      referenceKeys = keys;
    } else {
      assert.deepEqual(keys, referenceKeys, `${entry.path}: token key set differs`);
    }

    for (const [k, v] of Object.entries(theme.tokens)) {
      assert.match(v, HEX_COLOR_RE, `${entry.path}: invalid hex for ${k}: ${v}`);
    }

    for (const [fgKey, bgKey, baseKey] of textPairs) {
      const ratio = contrastRatio(
        theme.tokens[fgKey],
        theme.tokens[bgKey],
        baseKey ? theme.tokens[baseKey] : null,
      );
      if (ratio < 4.5) {
        failures.push(`${entry.id} ${fgKey} on ${bgKey}: ${ratio.toFixed(2)}:1 (< 4.5:1)`);
      }
    }

    for (const gitKey of gitTokens) {
      const ratio = contrastRatio(theme.tokens[gitKey], theme.tokens["--sidebar"]);
      if (ratio < 3.0) {
        failures.push(`${entry.id} ${gitKey} on --sidebar: ${ratio.toFixed(2)}:1 (< 3.0:1)`);
      }
    }

    for (const diffKey of ["--diff-added", "--diff-removed"]) {
      const ratio = contrastRatio(theme.tokens[diffKey], theme.tokens["--editor-surface"]);
      if (ratio < 3.0) {
        failures.push(`${entry.id} ${diffKey} on --editor-surface: ${ratio.toFixed(2)}:1 (< 3.0:1)`);
      }
    }

    assert.ok(Array.isArray(theme.tokenColors) && theme.tokenColors.length > 0, `${entry.path}: tokenColors`);
    for (const rule of theme.tokenColors) {
      if (rule.settings?.foreground) {
        const ratio = contrastRatio(rule.settings.foreground, theme.tokens["--editor-surface"]);
        if (ratio < 3.0) {
          const scope = Array.isArray(rule.scope) ? rule.scope[0] : rule.scope;
          failures.push(`${entry.id} syntax(${scope}) on --editor-surface: ${ratio.toFixed(2)}:1 (< 3.0:1)`);
        }
      }
    }

    for (const [ringKey, bgKey] of ringPairs) {
      const ratio = contrastRatio(theme.tokens[ringKey], theme.tokens[bgKey]);
      if (ratio < 2.0) {
        failures.push(`${entry.id} ${ringKey} on ${bgKey}: ${ratio.toFixed(2)}:1 (< 2.0:1)`);
      }
    }
  }

  assert.equal(failures.length, 0, `Contrast threshold failures:\n${failures.join("\n")}`);
});

test("all 20 terminal themes have valid palettes and readable contrast", () => {
  const requiredKeys = [
    "background",
    "foreground",
    "cursor",
    "cursorAccent",
    "selectionBackground",
    "black",
    "red",
    "green",
    "yellow",
    "blue",
    "magenta",
    "cyan",
    "white",
    "brightBlack",
    "brightRed",
    "brightGreen",
    "brightYellow",
    "brightBlue",
    "brightMagenta",
    "brightCyan",
    "brightWhite",
  ];

  for (const entry of manifest.contributes.terminalThemes) {
    const term = readJson(entry.path);
    assert.equal(term.schemaVersion, 1, `${entry.path}: schemaVersion`);
    assert.equal(term.mode, "dark", `${entry.path}: mode`);
    assert.deepEqual(
      Object.keys(term.terminal).sort(),
      [...requiredKeys].sort(),
      `${entry.path}: terminal keys mismatch`,
    );
    for (const [k, v] of Object.entries(term.terminal)) {
      assert.match(v, HEX6_RE, `${entry.path}: invalid hex for ${k}: ${v}`);
    }

    const fgRatio = contrastRatio(term.terminal.foreground, term.terminal.background);
    assert.ok(fgRatio >= 4.5, `${entry.id}: terminal fg/bg ${fgRatio.toFixed(2)}:1 < 4.5:1`);

    const cursorRatio = contrastRatio(term.terminal.cursorAccent, term.terminal.cursor);
    assert.ok(cursorRatio >= 4.5, `${entry.id}: cursorAccent/cursor ${cursorRatio.toFixed(2)}:1 < 4.5:1`);
  }
});

test("all 20 icon themes are consistent, within limits, and reference valid SVGs", () => {
  const MAX_SVG_BYTES = 64 * 1024;
  const MAX_MAPPINGS = 512;

  let refFileNames = null;
  let refFileExtensions = null;
  let refFolderKeys = null;
  let refFolderExpandedKeys = null;
  const checkedSvgs = new Set();

  for (const entry of manifest.contributes.iconThemes) {
    const iconTheme = readJson(entry.path);
    const isOutline = entry.id.endsWith("-outline");
    const expectedFolderPrefix = isOutline ? "icons/folders/outlined/" : "icons/folders/filled/";

    assert.equal(iconTheme.schemaVersion, 1, `${entry.path}: schemaVersion`);

    if (!refFileNames) {
      refFileNames = iconTheme.fileNames;
      refFileExtensions = iconTheme.fileExtensions;
      refFolderKeys = Object.keys(iconTheme.folderNames).sort();
      refFolderExpandedKeys = Object.keys(iconTheme.folderNamesExpanded).sort();
    } else {
      assert.deepEqual(iconTheme.fileNames, refFileNames, `${entry.path}: fileNames drifted`);
      assert.deepEqual(iconTheme.fileExtensions, refFileExtensions, `${entry.path}: fileExtensions drifted`);
      assert.deepEqual(Object.keys(iconTheme.folderNames).sort(), refFolderKeys, `${entry.path}: folderNames keys drifted`);
      assert.deepEqual(
        Object.keys(iconTheme.folderNamesExpanded).sort(),
        refFolderExpandedKeys,
        `${entry.path}: folderNamesExpanded keys drifted`,
      );
    }

    const totalMappings =
      Object.keys(iconTheme.icons).length +
      Object.keys(iconTheme.fileNames).length +
      Object.keys(iconTheme.fileExtensions).length +
      Object.keys(iconTheme.folderNames).length +
      Object.keys(iconTheme.folderNamesExpanded).length;
    assert.ok(totalMappings <= MAX_MAPPINGS, `${entry.path}: ${totalMappings} mappings exceeds ${MAX_MAPPINGS}`);

    assert.ok(
      iconTheme.icons.folder.startsWith(expectedFolderPrefix),
      `${entry.path}: icons.folder should use ${expectedFolderPrefix}`,
    );
    assert.ok(
      iconTheme.icons["folder-open"].startsWith(expectedFolderPrefix),
      `${entry.path}: icons.folder-open should use ${expectedFolderPrefix}`,
    );

    for (const [name, p] of Object.entries(iconTheme.folderNames)) {
      assert.ok(p.startsWith(expectedFolderPrefix), `${entry.path}: folderNames[${name}] wrong style: ${p}`);
    }
    for (const [name, p] of Object.entries(iconTheme.folderNamesExpanded)) {
      assert.ok(p.startsWith(expectedFolderPrefix), `${entry.path}: folderNamesExpanded[${name}] wrong style: ${p}`);
    }

    const allPaths = [
      ...Object.values(iconTheme.icons),
      ...Object.values(iconTheme.fileNames),
      ...Object.values(iconTheme.fileExtensions),
      ...Object.values(iconTheme.folderNames),
      ...Object.values(iconTheme.folderNamesExpanded),
    ];

    for (const relSvg of allPaths) {
      if (checkedSvgs.has(relSvg)) continue;
      checkedSvgs.add(relSvg);

      assert.ok(relSvg.startsWith("icons/") && relSvg.endsWith(".svg"), `Invalid SVG path: ${relSvg}`);
      const fullSvg = path.join(ROOT, relSvg);
      assert.ok(fs.existsSync(fullSvg), `Missing SVG file: ${relSvg}`);

      const stat = fs.statSync(fullSvg);
      assert.ok(stat.size > 0 && stat.size <= MAX_SVG_BYTES, `${relSvg}: size ${stat.size} out of bounds`);

      const content = fs.readFileSync(fullSvg, "utf8");
      assert.ok(content.includes("<svg"), `${relSvg}: missing <svg tag`);
    }
  }
});

test("README maintenance commands work accurately on a temporary copy", () => {
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");

  const accentMatch = readme.match(/grep -rli '80cbc4'[^\n]+/);
  assert.ok(accentMatch, "Could not find Accent replacement command in README.md");
  const accentCmd = accentMatch[0].replace("<new-hex>", "ffaa00");

  const italicMatch = readme.match(/\*\*Disable italics\*\*:\s*`([^`]+)`/);
  assert.ok(italicMatch, "Could not find disable-italic command in README.md");
  const italicCmd = italicMatch[1];

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "moth-test-"));
  try {
    fs.cpSync(path.join(ROOT, "themes"), path.join(tmpDir, "themes"), { recursive: true });
    fs.cpSync(path.join(ROOT, "icons"), path.join(tmpDir, "icons"), { recursive: true });

    // 1. Test disable-italic command
    execFileSync("/bin/sh", ["-c", italicCmd], { cwd: tmpDir });

    let italicCount = 0;
    let nonItalicStyleCount = 0;
    for (const f of fs.readdirSync(path.join(tmpDir, "themes"))) {
      const parsed = JSON.parse(fs.readFileSync(path.join(tmpDir, "themes", f), "utf8"));
      for (const rule of parsed.tokenColors) {
        if (rule.settings?.fontStyle === "italic") italicCount += 1;
        else if (rule.settings?.fontStyle) nonItalicStyleCount += 1;
      }
    }
    assert.equal(italicCount, 0, "All italic fontStyle rules should be removed");
    assert.equal(nonItalicStyleCount, 40, "Bold and underline rules across 20 themes should remain intact");

    // 2. Test accent replacement command
    const fileIconsBefore = new Map();
    for (const f of ["agents.svg", "codeowners.svg", "skill.svg", "skills-lock.svg"]) {
      fileIconsBefore.set(f, fs.readFileSync(path.join(tmpDir, "icons/files", f), "utf8"));
    }

    execFileSync("/bin/sh", ["-c", accentCmd], { cwd: tmpDir });

    const remainingInThemes = listFilesRecursive(path.join(tmpDir, "themes")).filter((f) =>
      /80cbc4/i.test(fs.readFileSync(f, "utf8")),
    );
    const remainingInFolders = listFilesRecursive(path.join(tmpDir, "icons/folders")).filter((f) =>
      /80cbc4/i.test(fs.readFileSync(f, "utf8")),
    );
    assert.equal(remainingInThemes.length, 0, "All #80cbc4 occurrences in themes/ should be replaced");
    assert.equal(remainingInFolders.length, 0, "All #80cbc4 occurrences in icons/folders/ should be replaced");

    // Verify all 20 themes are still valid JSON after accent replacement
    for (const f of fs.readdirSync(path.join(tmpDir, "themes"))) {
      assert.doesNotThrow(() => JSON.parse(fs.readFileSync(path.join(tmpDir, "themes", f), "utf8")));
    }

    // Verify the 4 file icons in icons/files/ were NOT modified
    for (const [f, before] of fileIconsBefore.entries()) {
      const after = fs.readFileSync(path.join(tmpDir, "icons/files", f), "utf8");
      assert.equal(after, before, `icons/files/${f} should not be altered by Accent replacement`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
