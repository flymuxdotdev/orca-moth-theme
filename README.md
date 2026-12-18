# Moth for Orca

![Moth for Orca showing Graphene, Teal, Deepforest, Palenight and Ocean from left to right in one TypeScript editor.](screenshots/cover.png)

Moth pairs **10 dark color families** with matching terminal palettes and file icons. Each family comes in Standard and High Contrast, with a choice of filled or outlined folders.

[Download](https://github.com/flymuxdotdev/orca-moth-theme/releases) · [Install](#installation) · [Compare all 10 families](#theme-gallery)

## Installation

Requires **Orca 1.4.246** or later. Moth is a data-only plugin and needs no capability approval.

1. Download `moth.zip` from [GitHub Releases](https://github.com/flymuxdotdev/orca-moth-theme/releases) and extract it.
2. In **Settings → Plugins**, select the extracted `moth` folder containing `orca-plugin.json`.

You can also run `orca plugin install /path/to/moth` or, from a local clone, `orca plugin install .`.

## Theme gallery

Open either preview in a row to see the full Orca window. High Contrast makes the sidebar, tabs and code blocks stand out more against the main workspace.

| Family | Tone | Standard background | Previews |
| --- | --- | --- | --- |
| **Anthracite** | Cool blue-black | `#151719` | [Standard](screenshots/anthracite.png) · [High Contrast](screenshots/anthracite-high-contrast.png) |
| **Graphene** | Neutral gray | `#212121` | [Standard](screenshots/graphene.png) · [High Contrast](screenshots/graphene-high-contrast.png) |
| **Teal** | Blue-green slate | `#263238` | [Standard](screenshots/teal.png) · [High Contrast](screenshots/teal-high-contrast.png) |
| **Palenight** | Muted indigo | `#232634` | [Standard](screenshots/palenight.png) · [High Contrast](screenshots/palenight-high-contrast.png) |
| **Ocean** | Deep navy | `#0f111a` | [Standard](screenshots/ocean.png) · [High Contrast](screenshots/ocean-high-contrast.png) |
| **Deepforest** | Forest green | `#111816` | [Standard](screenshots/deepforest.png) · [High Contrast](screenshots/deepforest-high-contrast.png) |
| **Carbon** | Near-black | `#0a0a0a` | [Standard](screenshots/carbon.png) · [High Contrast](screenshots/carbon-high-contrast.png) |
| **Montana** | Deep purple-black | `#130f15` | [Standard](screenshots/montana.png) · [High Contrast](screenshots/montana-high-contrast.png) |
| **Sand** | Warm brown-black | `#131210` | [Standard](screenshots/sand.png) · [High Contrast](screenshots/sand-high-contrast.png) |
| **Clay** | Warm reddish-black | `#1b1818` | [Standard](screenshots/clay.png) · [High Contrast](screenshots/clay-high-contrast.png) |

## Match the app, icons and terminal

When you install or enable Moth, Orca uses **Anthracite** by default. Updating the plugin preserves your existing choices.

| Setting | Selection |
| --- | --- |
| Appearance → App Theme | **Moth** → **Anthracite** |
| Appearance → Icon Theme | **Moth Anthracite** (filled by default) or **Moth Anthracite Outline** |
| Terminal → Dark Theme | **Moth Anthracite** |

For another family, replace Anthracite with its name. When using High Contrast, select the matching High Contrast variant for both the app and terminal. Folder style is independent.

<details>
<summary>Development, customization and releases</summary>

## Project Structure

```text
orca-plugin.json   Plugin manifest
screenshots/       Plugin gallery and README previews
themes/            20 app themes (UI + syntax highlighting), moth-<family>[-high-contrast].json
terminal/          20 terminal ANSI palettes
icons/             20 icon themes (moth-icons-<family>[-outline].json) + SVG assets
tests/             Zero-dependency automated tests (contrast, icon mappings, manifest integrity, maintenance commands)
scripts/           Zero-dependency packaging script (builds dist/moth.zip with plugin files only)
```

The repository itself is a ready-to-use plugin with no build step or third-party dependencies (no `npm install` required).

## Maintenance

Edit the JSON files directly, preview changes live in Orca's development mode, and verify contrast and consistency with the built-in tests:

```sh
orca plugin dev load .      # Watch for file changes and hot-reload; remove in Settings → Plugins → Development folders when done
npm run check               # Run `orca plugin validate .` followed by the zero-dependency test suite
npm test                    # Run automated tests only (or run `orca plugin test .`)
npm run pack                # Package plugin assets into dist/moth.zip (excludes tests and scripts)
orca plugin install .       # Install locally
```

**Watch out for contrast thresholds.** At render time, Orca silently drops any token that fails its contrast checks and falls back to the default color (making edits appear to have no effect). `orca plugin validate` does not check this, but `npm test` verifies it automatically:

- Body / foreground text on its surface: **≥ 4.5:1**
- Git status decorations, diff colors, and syntax highlighting: **≥ 3:1**
- Focus rings (`--ring`, `--sidebar-ring`, `--worktree-sidebar-ring`) on their surface: **≥ 2:1**

### Common Customizations

- **Change the accent color**: The entire plugin uses a single accent color (`#80CBC4`) across all 20 `themes/*.json` files and 98 expanded folder SVGs. Replace it case-insensitively (scoped to `icons/folders` so file icons in `icons/files/` that also use this color remain untouched):
  ```sh
  grep -rli '80cbc4' themes icons/folders | xargs sed -i '' 's/80cbc4/<new-hex>/gI'
  ```
  When switching to a darker accent (indigo, purple, or blue), make sure `--text-link` and `--ring` still pass their contrast thresholds on the editor background, and lighten those tokens individually if needed.
- **Disable italics**: `perl -0777 -pi -e 's/,\n[ \t]*"fontStyle": "italic"//g' themes/*.json`
- **Add or remove icon mappings**: The `fileNames` and `fileExtensions` blocks are identical across all 20 `icons/moth-icons-*.json` files (only folder paths differ). Edit one file and copy those two blocks to the other 19. Limits: ≤ 64 KB per SVG and ≤ 512 total mappings per icon theme.

## Releasing

1. Ensure the `version` field matches in both `orca-plugin.json` and `package.json`.
2. Run `npm run check`. Once all checks pass, run `npm run pack` to generate `dist/moth.zip`.
3. Push the release commit to GitHub, create a matching tag (for example, `v1.0.0`) in [Releases](https://github.com/flymuxdotdev/orca-moth-theme/releases), upload `dist/moth.zip`, and add release notes.

</details>
