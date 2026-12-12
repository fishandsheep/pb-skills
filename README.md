# pb-skills — 鹈鹕踩车 AI 短片技能套件

**「鹈鹕踩车 / 醍醐踩车」（Pelican Riding a Bicycle）致敬短片生成器。**

一套 AI Agent 技能（skills），让你的编码代理（OpenCode、Claude Code 等支持技能的代理）一句话生成完整的高规格程序化动画短片：一只白色鹈鹕骑着复古公路自行车，从左到右穿越任意主题的经典名场面——电视剧、武侠、网游资料片、动作游戏、Dota 2 TI 电竞、动漫、电影皆可。

## 成片规格

| 项 | 规格 |
|---|---|
| 分辨率 / 帧率 | 1920 × 1080 @ 24 fps |
| 时长 | 100–120 秒（Intro + 8–12 个场景） |
| 编码 | H.264 + AAC 48 kHz 立体声（BT.709） |
| 素材 | **零外部素材**——画面全部程序化绘制，音乐/音效全部纯代码合成 |
| 构图 | 相邻场景鹈鹕交替左右停留、交替朝向，避免呆板 |
| 声音 | 每个场景独立的 BGM 编配（调性、节奏、主奏乐器各异）+ 逐帧同步音效（车铃、打击、环境声、戏剧性静默） |

## 技能列表

| 技能 | 用法 | 作用 |
|---|---|---|
| **pb**（主技能） | `pb <主题>` | 全流程：联网调研 → 写剧本 → 搭工程 → 绘场景 → 作曲 → 渲染 → 编码出 MP4 |
| **pb-pre** | `pb-pre <主题>` | 先联网调研并列出 15–20 个候选名场面菜单，你勾选后再生成剧本 |
| **pb-spec** | `pb-spec <主题>` | 先产出完整可审阅的分镜剧本 `pb-spec.md`，你逐条改完批准后再开拍 |
| **pb-ask** | `pb-ask <主题>` | 3–4 轮轻量问答共创：风格、场景、音乐一起敲定后生成剧本 |

三个规划技能（pb-pre / pb-spec / pb-ask）的最终产物都是 `pb-spec.md`，可直接喂给 `pb` 开拍。

## 环境要求

- **Node.js ≥ 22**（渲染器用 Node 内置 WebSocket / fetch 直驱 Chromium CDP，零 npm 依赖）
- **Chromium 或 Chrome**（自动探测常见路径；找不到时设 `CHROME_PATH=/path/to/chrome`）
- **Python 3**（仅标准库，负责音频合成）
- **ffmpeg**（视频编码 + 音频重采样）
- **支持技能机制的 AI 编码代理**（OpenCode / Claude Code 等）

## 安装

```bash
git clone https://github.com/fishandsheep/pb-skills.git
cd pb-skills
./install.sh        # 默认软链接到 ~/.agents/skills/
```

- 以**软链接**方式安装，之后 `git pull` 更新仓库即自动生效。
- 也可指定安装目录，例如 OpenCode 用户：`./install.sh ~/.config/opencode/skills`
- 卸载：删除 `~/.agents/skills/` 下的 `pb`、`pb-ask`、`pb-pre`、`pb-spec` 链接即可。

## 使用方法

> 建议为每部片子单独新建一个空目录再开工——技能会把渲染工程复制到当前工作目录。

在已加载技能的 AI 代理里直接说人话即可：

**方式一：全自动（最省事）**

```
你: pb 金庸武侠
```

代理自动完成调研、剧本、绘制、配乐、渲染，产出 `out/<slug>.mp4`。

**方式二：先选场景（推荐）**

```
你: pb-pre 甄嬛传
代理: (联网调研后列出 15–20 个名场面菜单)
你: 1, 3, 5, 8, 12, 16          # 或「全选」
代理: (锁定 ./pb-spec.md)
你: pb                           # 开拍
```

**方式三：先审剧本**

```
你: pb-spec Dota 2 TI
代理: (产出完整分镜剧本 pb-spec.md 并总结)
你: 把第 5 场换成 TI10 决赛抢盾，结尾改成夕阳骑走
代理: (改完剧本)
你: 可以，开拍
```

**方式四：问答共创**

```
你: pb-ask 火影忍者
代理: 每轮最多 2 个问题（各带 2–4 个选项 + 推荐默认），3–4 轮敲定风格/场景/音乐
你: 1A 2B ...
代理: (产出 ./pb-spec.md)
你: pb
```

## 工作流程原理

`pb` 的六步流水线（详见 `skills/pb/SKILL.md`）：

1. **读剧本或联网调研**——优先读取工作区已有的 `pb-spec.md`；否则联网核实 8–12 个经典时刻、人物造型（发色、服装配色、武器/同伴）、对手/搭档配对，并把剧本写入 `pb-spec.md`。
2. **模板脚手架**——复制零依赖模板（p5.js 绘制 + CDP 渲染 + 合成器），生成 `public/timeline.json`（24 fps / 120 BPM 时间轴）。
3. **主题美术库**——在 `src/theme.js` 中实现多层视差背景、人物、技能特效，并用 `V.setPelicanTheme()` 锁定鹈鹕全套造型。
4. **场景实现 + 视觉自检**——每个场景是纯函数 `draw(t, u, meta)`；每 3–4 个场景渲染接触表和 1080p 特写自查（脚踩踏板、翅膀扶把、人物双臂可见、造型符合考据）。
5. **逐场景配乐**——`audio/build_audio.py` 调用内置合成引擎（古筝/笛子/二胡/琵琶/锣 + 管弦 + 电吉他/贝斯等 18 种乐器），导出 `audio/mix.wav`。
6. **渲染 + 编码**——多 worker 无头 Chromium 逐帧渲染约 2400–2880 张 PNG，ffmpeg 合成最终 MP4。

## 仓库结构

```
pb-skills/
├── README.md / README.en.md        # 中/英文说明
├── install.sh                      # 安装脚本（软链接到技能目录）
└── skills/
    ├── pb/                         # 主技能
    │   ├── SKILL.md                # 六步流水线指令
    │   ├── references/
    │   │   ├── style-matrix.md     # 风格× wardrobe ×转场×配乐矩阵 + 节奏蓝图
    │   │   └── art-and-rig-guide.md# 美术/绑定/质量规范
    │   └── assets/template/        # 零依赖渲染工程模板
    │       ├── public/             # index.html + p5.js
    │       ├── src/                # 鹈鹕骨架/姿势/场景引擎
    │       ├── tools/              # 渲染、截图、接触表、编码脚本
    │       └── audio/              # 纯 Python 音频合成引擎
    ├── pb-pre/SKILL.md
    ├── pb-spec/SKILL.md
    └── pb-ask/SKILL.md
```

## 常见问题

- **找不到 Chrome？** `export CHROME_PATH=/path/to/chromium`（macOS 默认会探测 `/Applications/Google Chrome.app/...`）。
- **渲染太慢？** 加 worker：`node tools/render.mjs --workers 6`；中断后可用 `--resume` 断点续渲。
- **想调画质？** `CRF=16 tools/encode.sh ...`（默认 18，越小越清晰、文件越大）。
- **想要不同画风？** 让代理读 `skills/pb/references/style-matrix.md`（宫斗/武侠/仙侠/冒险/电竞/动漫六套预设，可混搭）。
- **改模板？** 直接改 `skills/pb/assets/template/` 下的文件，对所有新项目生效。

## 许可

[MIT](LICENSE)。生成短片（视频、音频）归生成者自由使用。
