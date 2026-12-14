# html-ppt-generator

**用 AI 生成电影级 HTML PPT 演示。**

把一个主题、一份提纲、一篇公众号文章或一堆项目材料交给 Agent，它产出一个浏览器直接打开就能讲的演示：自动播放、空格暂停、方向键翻页、F 全屏、手机滑动，从封面到落幕是一条完整的叙事线。四套风格模板任选，同一份内容还能一次出四种讲法；需要交付时再导出 GIF、PNG、PDF 或整页图片型 PPTX。

这是一个 Agent Skill（`SKILL.md` + 模板 + 脚本），Claude Code / Codex / Cursor / Gemini CLI / WorkBuddy 等支持 skills 目录的客户端都能直接用。

<p>
<img alt="license" src="https://img.shields.io/badge/license-MIT-e8b45a">
<img alt="node" src="https://img.shields.io/badge/node-18%2B-3fb98a">
<img alt="styles" src="https://img.shields.io/badge/styles-4-7aa2ff">
<img alt="offline" src="https://img.shields.io/badge/build-offline%20%C2%B7%20no%20npm-9aa3b2">
</p>

## 效果展示

同一份内容《AI 时代程序员的归宿》，四种讲法。下面是真实录屏，点图进实况演示。

<table>
<tr>
<td width="50%">
<a href="https://275593469.github.io/html-ppt-generator/demo/magazine.html"><img src="docs/demo/gifs/magazine.gif" alt="极简杂志风"></a>
<b>极简杂志风 <code>magazine</code></b><br>
米白纸面、朱红几何块，标题揭幕与纸张叠印。适合观点表达、编辑叙事。
</td>
<td width="50%">
<a href="https://275593469.github.io/html-ppt-generator/demo/tech.html"><img src="docs/demo/gifs/tech.gif" alt="科技发布会风"></a>
<b>科技发布会风 <code>tech</code></b><br>
深蓝近黑、冷光扫过，双路汇流与波形推进。适合技术路径、架构与流程。
</td>
</tr>
<tr>
<td width="50%">
<a href="https://275593469.github.io/html-ppt-generator/demo/bento.html"><img src="docs/demo/gifs/bento.gif" alt="Bento Grid 卡片风"></a>
<b>Bento Grid 卡片风 <code>bento</code></b><br>
错峰翻入、指针点击、结果卡落位。适合操作演示、前后对比。
</td>
<td width="50%">
<a href="https://275593469.github.io/html-ppt-generator/demo/cinema.html"><img src="docs/demo/gifs/cinema.gif" alt="极简发布会风"></a>
<b>极简发布会风 <code>cinema</code></b><br>
光影慢推、双涟漪、远景收束。适合讲故事、开场与落幕。
</td>
</tr>
</table>

## 在线体验

不用装任何东西，直接看：

**→ https://275593469.github.io/html-ppt-generator/**

| 入口 | 说明 |
| --- | --- |
| [连播合集](https://275593469.github.io/html-ppt-generator/demo/showreel.html) | 四套风格 12 页顺序播放，适合一次性看全 |
| [极简杂志风](https://275593469.github.io/html-ppt-generator/demo/magazine.html) | `magazine` |
| [科技发布会风](https://275593469.github.io/html-ppt-generator/demo/tech.html) | `tech` |
| [Bento Grid 卡片风](https://275593469.github.io/html-ppt-generator/demo/bento.html) | `bento` |
| [极简发布会风](https://275593469.github.io/html-ppt-generator/demo/cinema.html) | `cinema` |

## 安装

克隆到你的 Agent 的 skills 目录即可。统一放 `~/.agents/skills/` 可以被多个客户端共享：

```bash
mkdir -p ~/.agents/skills
git clone https://github.com/275593469/html-ppt-generator.git ~/.agents/skills/html-ppt-generator
```

只要某一个客户端用（按需选其一，或做成软链）：

```bash
ln -s ~/.agents/skills/html-ppt-generator ~/.codex/skills/html-ppt-generator
ln -s ~/.agents/skills/html-ppt-generator ~/.claude/skills/html-ppt-generator
```

装好后在对话里直接说「用 html-ppt-generator 把这份材料做成四套演示」，或显式调用 `$html-ppt-generator`。

## 使用示例

准备一份 `deck.json`（字段见 [`references/content.md`](references/content.md)，完整示例见 [`references/example.json`](references/example.json)）：

```json
{
  "brand": "你的品牌",
  "slides": [
    { "type": "cover", "label": "THE FUTURE OF CODE", "title": ["AI 时代", "程序员的归宿"], "subtitle": "从写出代码，到解决问题。" },
    { "type": "case", "label": "DOUBLE CLICK", "title": ["报修连点两次，", "派几张工单？"], "magazine": { "message": "…", "ticket": ["…"] } }
  ]
}
```

构建（无需联网、无需 npm 包）：

```bash
S="${SKILL_DIR:-$HOME/.agents/skills/html-ppt-generator}"
node "$S/scripts/build.cjs" deck.json output all
```

单风格把 `all` 换成 `magazine`、`tech`、`bento` 或 `cinema`，多风格用逗号：`tech,bento`。重新生成同名产物加 `--replace`。

复现上面四张动图：

```bash
node "$S/scripts/build.cjs" "$S/references/example.json" output all
```

## 预览与导出

```bash
node "$S/scripts/export.cjs" "output/连播.html" check --png
node "$S/scripts/export.cjs" "output/连播.html" exports --png --pdf --pptx
node "$S/scripts/export.cjs" "output/04 极简发布会风.html" exports --gif
```

- PNG：逐页 1920×1080 定格，用于逐页审稿。
- PDF：走浏览器打印布局，保留文字，省略 Canvas 动态层。
- PPTX：整页图片型（视觉还原优先）；要原生可编辑的文本框和表格，用 Markdown 演示工具另做。
- GIF：默认 720×405 / 10 fps，按时间录制动画后接回封面，原例每套约 16 秒。文件过大可加 `GIF_WIDTH=640`。

导出是可选步骤，需要 Chrome 与若干依赖：

```bash
npm install --prefix "$HOME/.cache/html-ppt-generator" --no-audit --no-fund --ignore-scripts playwright-core pptxgenjs
```

GIF 另需支持 `palettegen` / `paletteuse` 的 FFmpeg（可选 Gifsicle 压缩）。`CHROME_PATH`、`FFMPEG`、`GIFSICLE` 可指定可执行文件。细节与排查见 [`references/export.md`](references/export.md)。

## 目录结构

```
.
├── SKILL.md                  # 技能说明：何时用、怎么选风格、构建与校验流程
├── agents/openai.yaml        # 客户端展示信息
├── references/
│   ├── content.md            # deck.json 字段、版式选择与主视觉规范
│   ├── example.json          # 可复现的四风格示例
│   └── export.md             # 导出参数、依赖与排查
├── assets/
│   ├── magazine|tech|bento|cinema.html   # 四套模板（含 CSS 与动效）
│   ├── base.css  show.js                 # 公共样式与播放器
│   └── *.webp                            # 内置示范主视觉
├── scripts/
│   ├── build.cjs             # 按风格把 deck.json 渲染成离线 HTML
│   └── export.cjs            # 截帧校验，导出 PNG / PDF / PPTX / GIF
├── docs/                     # GitHub Pages：在线体验页 + 四套实况演示 + 动图
└── ci/build.yml.example      # 构建自检，复制到 .github/workflows/build.yml 即启用
```

## 构建自检

`ci/build.yml.example` 是 GitHub Actions 的构建自检：用内置示例跑 `all`，再核对产物数量。启用时复制到 `.github/workflows/build.yml` 再提交。这一步用网页编辑器做最省事——直接 push 该路径需要 token 带 `workflow` 权限，否则 GitHub 会拒绝。

本机也可以直接用一行命令自查，不需要 CI：

```bash
node "$S/scripts/build.cjs" "$S/references/example.json" /tmp/ppt-check all && ls /tmp/ppt-check
```

## 环境要求

- Node.js 18+
- 现代浏览器（播放）；Chrome（导出）
- FFmpeg（仅 GIF 导出）

## 说明

- 生成的 HTML 内嵌图片（base64），**单个文件即可分发**，不依赖构建产物目录。
- 内置主视觉为示范素材，换主题请换成自己的图；不要沿用旧主题的图硬套新内容。
- 模板以「复制并扩展」为原则修改：需要地图、交互图表等模板没有的页，在本项目里加，不要把这个项目的专用改动写回全局技能。

## 项目署名

**小程数字实验室** · Software · AI · Data · Visualization

公众号同名「小程数字实验室」，持续折腾，持续记录。

## License

MIT，见 [LICENSE](LICENSE)。
