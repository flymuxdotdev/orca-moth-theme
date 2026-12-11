# Moth for Orca

一套 Orca 暗色主题：10 个色系（每个含标准版和 HC 高对比版），每个色系都配有对应的**终端配色**和**文件 / 文件夹图标**（Filled 与 Outline 两种风格）。纯数据插件，不含任何代码。

需要 Orca **1.4.246** 或更新版本。

## 安装

### 从发布包安装

版本发布后，可以用以下方式安装：

1. 打开 [GitHub Releases](https://github.com/flymuxdotdev/orca-moth-theme/releases)，从所需版本的 **Assets** 下载 `moth.zip`。
2. 解压后，在 Orca 的 **Settings → Plugins** 里选择包含 `orca-plugin.json` 的 `moth` 文件夹。也可以在终端安装：

```sh
orca plugin install /path/to/moth
```

### 从源码安装

克隆仓库后，在项目目录执行 `orca plugin install .`。如果仓库仍为私有，下载发布包和克隆源码都需要 GitHub 仓库访问权限。

Moth 是纯数据插件，安装时无需审批。

## 使用

**Settings → Appearance**

- **App 主题**：在 `Moth` 分组下选择色系，每个色系有标准版和 `HC` 版：

| 色系 | 底色 | 色系 | 底色 |
| --- | --- | --- | --- |
| `Celadon` 青瓷 | 蓝绿板岩 | `Jet` 煤精 | 近黑 |
| `Graphite` 石墨 | 中性灰 | `Basalt` 玄武岩 | 蓝黑 |
| `Iolite` 堇青石 | 靛紫 | `Sapphire` 蓝宝石 | 紫黑 |
| `Lapis` 青金石 | 深海军蓝 | `Ochre` 赭石 | 暖棕黑 |
| `Nephrite` 软玉 | 绿黑 | `Sienna` 赭黄 | 红暖黑 |

- **图标主题**：`Moth <色系>`（实心文件夹）或 `Moth <色系> Outline`（线框文件夹）。
- **终端配色**：**Settings → 终端 → 深色主题**，选 `Moth <色系>`。

> 小提示：App 主题旁边的"使用主题配色"链接会把终端配色固定套用为插件里排在第一的 `Moth Celadon`（Orca 按"同插件的第一个终端主题"配对），想和当前色系一致的话，在终端设置里手动选一下对应的 `Moth <色系>` 即可。

## 目录结构

```
orca-plugin.json   插件清单
themes/            20 套 App 主题（界面 + 代码高亮），moth-<色系>[-hc].json
terminal/          20 套终端 ANSI 调色板
icons/             20 套图标主题（moth-icons-<色系>[-outline].json）+ SVG 图标
tests/             零依赖自动化测试（对比度、图标映射、清单完整性、维护命令回归）
scripts/           零依赖打包脚本（构建 dist/moth.zip 时仅包含插件本体）
```

仓库本身就是插件，没有构建步骤和第三方依赖（无需 `npm install`）。

## 维护

直接改 JSON，用 Orca 的开发模式实时看效果，并用内置测试校验对比度与一致性：

```sh
orca plugin dev load .      # 监听文件变化并热重载；改完 Settings → Plugins → Development folders 里移除
npm run check               # 依次运行 orca plugin validate . 和零依赖自动化测试
npm test                    # 仅运行自动化测试（也可直接运行 orca plugin test .）
npm run pack                # 打包插件本体到 dist/moth.zip（不含测试与脚本）
orca plugin install .       # 正式安装到本机
```

**唯一要注意的是对比度**。Orca 渲染时会把不达标的 token 静默丢弃、回退成默认色（表现是"改的颜色没生效"），`orca plugin validate` 查不出来，但 `npm test` 会自动校验。三条线：正文 / 前景色对所在背景 ≥ **4.5:1**；Git 状态色、语法高亮色 ≥ **3:1**；焦点框（`--ring`、`--sidebar-ring` 等）对所在背景 ≥ **2:1**。

常见改动：

- **换 Accent**：整个插件的 Accent 就是 `#80CBC4` 一个色值，出现在 20 个 `themes/*.json` 和 98 个展开文件夹 SVG 里，大小写不敏感地整体替换即可（限定 `icons/folders` 以免误改 `icons/files/` 里本身使用该色值的图标）：
  ```sh
  grep -rli '80cbc4' themes icons/folders | xargs sed -i '' 's/80cbc4/新色值/gI'
  ```
  换成偏暗的 Accent（靛 / 紫 / 蓝）时，记得确认 `--text-link`、`--ring` 在编辑区背景上仍 ≥ 4.5:1，必要时把这几个 token 单独调亮一点。
- **关掉斜体**：`perl -0777 -pi -e 's/,\n[ \t]*"fontStyle": "italic"//g' themes/*.json`
- **增删图标映射**：20 份 `icons/moth-icons-*.json` 的 `fileNames` / `fileExtensions` 两块是完全相同的，改好一份后把这两块复制到其余 19 份（它们只有文件夹路径不同）。单个 SVG ≤ 64 KB，每套映射 ≤ 512 条。

## 发布新版本

1. 确认 `orca-plugin.json` 和 `package.json` 的版本号一致。
2. 执行 `npm run check`，全部通过后运行 `npm run pack`，生成 `dist/moth.zip`。
3. 将版本对应的提交推送到 GitHub。在 [Releases](https://github.com/flymuxdotdev/orca-moth-theme/releases) 为该提交创建对应标签（例如 `v1.0.0`），上传 `dist/moth.zip` 并附上更新说明。
