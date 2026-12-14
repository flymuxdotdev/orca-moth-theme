# Moth for Orca

A dark theme collection for Orca featuring 10 color families—each in standard and `High Contrast` variants—paired with matching **terminal palettes** and **file & folder icon themes** (Filled and Outline styles). Data-only plugin with no executable code.

Requires Orca **1.4.246** or later.

## Installation

### From a Release

1. Open [GitHub Releases](https://github.com/flymuxdotdev/orca-moth-theme/releases) and download `moth.zip` from the **Assets** section of the release you want.
2. Extract the archive and select the `moth` folder (containing `orca-plugin.json`) under **Settings → Plugins** in Orca, or install via the CLI:

```sh
orca plugin install /path/to/moth
```

### From Source

Clone the repository and run `orca plugin install .` inside the project directory. If the repository is private, both downloading releases and cloning require GitHub repository access.

Moth is a data-only plugin, so no capability approval is required during installation.

## Usage

Open **Settings → Appearance**:

- **App Theme**: Choose a family under the `Moth` group. Each family includes a standard variant and a `High Contrast` variant (with darker sidebars, tab bars, and code blocks for stronger visual hierarchy):

| Family | Base Tone | Background | Family | Base Tone | Background |
| --- | --- | --- | --- | --- | --- |
| `Teal` | Blue-green slate | `#263238` | `Carbon` | Near-black | `#0a0a0a` |
| `Graphene` | Neutral gray | `#212121` | `Anthracite` | Cool blue-black | `#151719` |
| `Palenight` | Muted indigo | `#232634` | `Montana` | Deep purple-black | `#130f15` |
| `Ocean` | Deep navy | `#0f111a` | `Sand` | Warm brown-black | `#131210` |
| `Deepforest` | Dark forest green | `#111816` | `Clay` | Warm reddish-black | `#1b1818` |

- **Icon Theme**: Select `Moth <Family>` (filled folders) or `Moth <Family> Outline` (outlined folders).
- **Terminal Theme**: Go to **Settings → Terminal → Dark Theme** and select `Moth <Family>` or `Moth <Family> High Contrast`.

> Tip: Clicking the "Use theme colors" link next to the app theme always applies `Moth Teal` (Orca pairs with the first terminal theme declared by the plugin). To match your active color family, select the corresponding `Moth <Family>` manually in Terminal settings.

## Project Structure

```text
orca-plugin.json   Plugin manifest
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
